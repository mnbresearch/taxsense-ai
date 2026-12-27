/**
 * A firm's team: who is in it, who is invited, and whose client book a request
 * is about. Server only. Everything here runs with the service role, so every
 * function takes the signed-in person and checks what they may do.
 */
import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getEntitlementsForEmail } from "@/lib/entitlements";
import { clientsFor, may, ROLES, type Book, type WorkspaceInvite, type WorkspaceMember, type WorkspaceRole } from "./types";

export const MAX_TEAM = 25;
const INVITE_DAYS = 7;

/** A refusal in words for the person, with the status to send. */
export class TeamError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}
const must = <T,>(r: { data: T; error: { message: string } | null }, doing: string): T => {
  if (r.error) { console.error(`team: ${doing}: ${r.error.message}`); throw new TeamError("That did not go through. Nothing was changed; try again.", 500); }
  return r.data;
};
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const cleanEmail = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
const nameOf = (u: Pick<User, "email" | "user_metadata">) => String(u.user_metadata?.full_name ?? u.user_metadata?.name ?? u.email?.split("@")[0] ?? "Member").slice(0, 120);

interface Firm { id: string; name: string; owner_id: string }
type Membership = { role: WorkspaceRole; assigned_clients: string[] | null; workspace_configs: Firm | null };

/** The firms a person belongs to, their own first. */
export async function firmsOf(db: SupabaseClient, userId: string): Promise<Book[]> {
  const rows = must(await db.from("workspace_members")
    .select("role, assigned_clients, workspace_configs(id, name, owner_id)").eq("user_id", userId).order("joined_at").limit(20), "read firms") as unknown as Membership[];
  return rows.filter((r) => r.workspace_configs?.owner_id)
    .map((r) => ({ ownerId: r.workspace_configs!.owner_id, firmId: r.workspace_configs!.id, firmName: r.workspace_configs!.name, role: r.role, clients: clientsFor(r.role, r.assigned_clients) }))
    .sort((a, b) => Number(b.ownerId === userId) - Number(a.ownerId === userId));
}

/**
 * Whose clients this request is about. With no firm named: the person's own
 * book when their plan has one, else the firm that invited them.
 * Null when there is no book they may open.
 */
export async function bookFor(db: SupabaseClient, user: Pick<User, "id" | "email">, firmId?: string | null): Promise<Book | null> {
  const firms = await firmsOf(db, user.id);
  const mine = (await getEntitlementsForEmail(user.email)).features.clientWorkbook;
  const own: Book = { ownerId: user.id, firmId: null, firmName: null, role: "partner", clients: null };
  const wanted = firmId ? firms.find((f) => f.firmId === firmId) : mine ? own : firms.find((f) => f.ownerId !== user.id);
  if (!wanted) return null;
  if (wanted.ownerId === user.id) return mine ? { ...own, firmId: wanted.firmId, firmName: wanted.firmName } : null;
  // The firm's plan carries its team; when it lapses, so does their access.
  const { data } = await db.auth.admin.getUserById(wanted.ownerId);
  return data?.user && (await getEntitlementsForEmail(data.user.email)).features.clientWorkbook ? wanted : null;
}

/** The firm this person manages, made on first use for a plan that includes one. */
export async function managedFirm(db: SupabaseClient, user: User, firmId?: string | null): Promise<Firm> {
  const firms = await firmsOf(db, user.id);
  const wanted = firmId ? firms.find((f) => f.firmId === firmId) : firms.find((f) => f.ownerId === user.id) ?? firms.find((f) => f.role === "partner");
  if (wanted) {
    if (!may(wanted.role, "team")) throw new TeamError("Only a partner can change the team.", 403);
    if (!(await bookFor(db, user, wanted.firmId))) throw new TeamError("Teams are part of the Business plan.", 402);
    return { id: wanted.firmId!, name: wanted.firmName!, owner_id: wanted.ownerId };
  }
  if (firmId) throw new TeamError("You are not in that firm.", 404);
  if (!(await getEntitlementsForEmail(user.email)).features.clientWorkbook) throw new TeamError("Teams are part of the Business plan.", 402);
  let firm = must(await db.from("workspace_configs").select("id, name, owner_id").eq("owner_id", user.id).maybeSingle(), "read firm") as Firm | null;
  firm ??= must(await db.from("workspace_configs").insert({ name: `${nameOf(user)}'s firm`.slice(0, 120), owner_id: user.id }).select("id, name, owner_id").single(), "make firm") as Firm;
  must(await db.from("workspace_members").upsert({ workspace_id: firm.id, user_id: user.id, role: "partner" }, { onConflict: "workspace_id,user_id" }).select("id"), "join own firm");
  return firm;
}

export async function roster(db: SupabaseClient, firm: Firm, youId: string): Promise<{ members: WorkspaceMember[]; invites: WorkspaceInvite[]; clients: string[] }> {
  const [m, i, c] = await Promise.all([
    db.from("workspace_members").select("id, user_id, role, assigned_clients, joined_at").eq("workspace_id", firm.id).order("joined_at").limit(MAX_TEAM + 5),
    db.from("workspace_invites").select("id, email, role, created_at, expires_at").eq("workspace_id", firm.id).eq("status", "pending").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(50),
    db.from("tax_profiles").select("label").eq("user_id", firm.owner_id).order("label").limit(500),
  ]);
  const rows = must(m, "read members") ?? [];
  const members = await Promise.all(rows.map(async (r): Promise<WorkspaceMember> => {
    const { data } = await db.auth.admin.getUserById(r.user_id);
    return {
      id: r.id, name: data?.user ? nameOf(data.user) : "Former user", email: data?.user?.email ?? "", role: r.role as WorkspaceRole,
      assignedClients: r.assigned_clients ?? [], joinedAt: r.joined_at, isOwner: r.user_id === firm.owner_id, isYou: r.user_id === youId,
    };
  }));
  return {
    members,
    invites: (must(i, "read invites") ?? []).map((x) => ({ id: x.id, email: x.email, role: x.role as WorkspaceRole, invitedAt: x.created_at, expiresAt: x.expires_at })),
    clients: [...new Set((must(c, "read clients") ?? []).map((x) => x.label as string))].filter((l) => l !== "My profile"),
  };
}

/** Makes an invitation and returns the secret for its link. The database keeps only a hash. */
export async function invite(db: SupabaseClient, firm: Firm, by: User, rawEmail: unknown, role: unknown): Promise<{ email: string; role: WorkspaceRole; token: string }> {
  const email = cleanEmail(rawEmail);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new TeamError("Please provide a valid email address.");
  if (!ROLES.includes(role as WorkspaceRole)) throw new TeamError("Choose a role from the list.");
  const now = await roster(db, firm, by.id);
  if (now.members.some((m) => m.email.toLowerCase() === email)) throw new TeamError("That person is already in your team.");
  if (now.members.length + now.invites.filter((i) => i.email !== email).length >= MAX_TEAM) throw new TeamError(`A team can have ${MAX_TEAM} people. Remove someone, or write to us for more.`);
  // Inviting the same address again replaces the old link.
  must(await db.from("workspace_invites").update({ status: "revoked" }).eq("workspace_id", firm.id).eq("email", email).eq("status", "pending").select("id"), "replace invite");
  const token = randomBytes(32).toString("base64url");
  must(await db.from("workspace_invites").insert({
    workspace_id: firm.id, email, role, invited_by: by.id, token: hashToken(token), expires_at: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString(),
  }).select("id").single(), "invite");
  await log(db, by.id, "team_invited", { firm: firm.id, role });
  return { email, role: role as WorkspaceRole, token };
}

export async function cancelInvite(db: SupabaseClient, firm: Firm, by: User, id: string): Promise<void> {
  const gone = must(await db.from("workspace_invites").update({ status: "revoked" }).eq("id", id).eq("workspace_id", firm.id).eq("status", "pending").select("id"), "cancel invite");
  if (!gone?.length) throw new TeamError("That invitation is no longer open.", 404);
  await log(db, by.id, "team_invite_cancelled", { firm: firm.id });
}

export async function changeMember(db: SupabaseClient, firm: Firm, by: User, id: string, change: { role?: unknown; clients?: unknown }): Promise<void> {
  const set: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (change.role !== undefined) {
    if (!ROLES.includes(change.role as WorkspaceRole)) throw new TeamError("Choose a role from the list.");
    set.role = change.role;
  }
  if (change.clients !== undefined) {
    if (!Array.isArray(change.clients) || change.clients.length > 500 || change.clients.some((c) => typeof c !== "string" || c.length > 120)) throw new TeamError("Choose clients from the list.");
    set.assigned_clients = change.clients;
  }
  const done = must(await db.from("workspace_members").update(set).eq("id", id).eq("workspace_id", firm.id).neq("user_id", firm.owner_id).select("id"), "change member");
  if (!done?.length) throw new TeamError("That person is not in the team, or owns the firm.", 404);
  await log(db, by.id, "team_member_changed", { firm: firm.id, member: id, ...(change.role !== undefined ? { role: change.role } : {}) });
}

export async function removeMember(db: SupabaseClient, firm: Firm, by: User, id: string): Promise<void> {
  const done = must(await db.from("workspace_members").delete().eq("id", id).eq("workspace_id", firm.id).neq("user_id", firm.owner_id).select("id"), "remove member");
  if (!done?.length) throw new TeamError("That person is not in the team, or owns the firm.", 404);
  await log(db, by.id, "team_member_removed", { firm: firm.id, member: id });
}

export async function renameFirm(db: SupabaseClient, firm: Firm, raw: unknown): Promise<string> {
  const name = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  if (name.length < 2) throw new TeamError("Give the firm a name.");
  must(await db.from("workspace_configs").update({ name }).eq("id", firm.id).select("id").single(), "rename firm");
  return name;
}

type OpenInvite = { id: string; workspace_id: string; email: string; role: WorkspaceRole; workspace_configs: Firm | null };
export async function openInvite(db: SupabaseClient, token: string): Promise<OpenInvite | null> {
  if (!/^[\w-]{40,60}$/.test(token)) return null;
  const { data } = await db.from("workspace_invites").select("id, workspace_id, email, role, workspace_configs(id, name, owner_id)")
    .eq("token", hashToken(token)).eq("status", "pending").gt("expires_at", new Date().toISOString()).maybeSingle();
  return data as unknown as OpenInvite | null;
}

/** Only the address that was invited can use the link. */
export async function acceptInvite(db: SupabaseClient, user: User, token: string): Promise<{ firmId: string; firmName: string }> {
  const inv = await openInvite(db, token);
  if (!inv?.workspace_configs) throw new TeamError("This invitation has expired or was withdrawn. Ask for a new one.", 404);
  if (cleanEmail(user.email) !== inv.email.toLowerCase()) throw new TeamError(`This invitation is for ${inv.email}. Sign in with that address to accept it.`, 403);
  if (!user.email_confirmed_at) throw new TeamError("Confirm your email address first, then open the link again.", 403);
  // Taken first, and only once: two clicks cannot both win.
  const taken = must(await db.from("workspace_invites").update({ status: "accepted", accepted_by: user.id, accepted_at: new Date().toISOString() }).eq("id", inv.id).eq("status", "pending").select("id"), "take invite");
  if (!taken?.length) throw new TeamError("This invitation has already been used.", 409);
  if (inv.workspace_configs.owner_id !== user.id) {
    must(await db.from("workspace_members").upsert({ workspace_id: inv.workspace_id, user_id: user.id, role: inv.role }, { onConflict: "workspace_id,user_id" }).select("id"), "join");
  }
  await log(db, user.id, "team_joined", { firm: inv.workspace_id, role: inv.role });
  return { firmId: inv.workspace_id, firmName: inv.workspace_configs.name };
}

/** Best effort: a missing audit line never undoes what was done. */
export async function log(db: SupabaseClient, userId: string, event: string, meta: Record<string, unknown>): Promise<void> {
  const { error } = await db.from("audit_events").insert({ user_id: userId, event, meta });
  if (error) console.error(`team: audit ${event}: ${error.message}`);
}
