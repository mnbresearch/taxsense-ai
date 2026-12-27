import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/http";
import { computeBoth } from "@/lib/tax-engine";
import { safeParseProfile } from "@/lib/tax-engine/validate";
import { demoStore, supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { getEntitlementsForEmail } from "@/lib/entitlements";
import { later } from "@/lib/api/later";
import { getApiStore } from "@/lib/api/store";
import { profileEventData } from "@/lib/api/profiles";
import { emitWebhook } from "@/lib/api/webhooks";
import { bookFor, log } from "@/lib/workspace/team";
import { may, type Book } from "@/lib/workspace/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FIRM = /^[0-9a-f-]{36}$/i;
const PERSONAL = "My profile";

/**
 * A request naming a firm is about that firm's client book, and the person's
 * role there decides. Everything else is the person's own, through RLS.
 */
async function firmBook(user: { id: string; email?: string }, firm: unknown, action: "read" | "save" | "delete", label: string | null): Promise<{ book: Book } | NextResponse | null> {
  if (typeof firm !== "string" || !FIRM.test(firm)) return null;
  const db = supabaseAdmin();
  const book = db ? await bookFor(db, user, firm) : null;
  if (!db || !book) return NextResponse.json({ error: "You no longer have access to this firm's clients." }, { status: 403 });
  if (!label || label === PERSONAL) return NextResponse.json({ error: "Choose a client." }, { status: 400 });
  if (!may(book.role, action)) return NextResponse.json({ error: action === "delete" ? "Your role cannot delete clients. Ask a partner." : "Your role can read clients but not change them." }, { status: 403 });
  // A new client is judged where it is saved: whoever adds one is given it.
  if (action !== "save" && book.clients && !book.clients.includes(label)) return NextResponse.json({ error: "This client is not assigned to you." }, { status: 403 });
  return { book };
}

/** Save (upsert) the user's profile + cached computation. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ error: "profile too large" }, { status: 413 });
  let body: { profile?: unknown; intakeState?: unknown; label?: unknown; firm?: unknown; create?: unknown };
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "invalid JSON body" }, { status: 400 }); }
  const { profile: rawProfile, intakeState } = body;
  const label = typeof body.label === "string" && body.label.trim() ? body.label.trim().slice(0, 120) : "My profile";
  if (!rawProfile) return NextResponse.json({ error: "profile required" }, { status: 400 });
  const parsed = safeParseProfile(rawProfile);
  if (!parsed.ok) return NextResponse.json({ error: `invalid profile — ${parsed.error}` }, { status: 400 });
  const profile = parsed.profile;
  const computation = computeBoth(profile);

  const sb = await supabaseServer();
  if (!sb) {
    const record = {
      profile,
      computation,
      intake_state: intakeState ?? null,
      updated_at: new Date().toISOString(),
    };
    demoStore.set(label, record);
    if (label === "My profile") {
      demoStore.set("demo-user", record);
    }
    return NextResponse.json({ saved: true, mode: "demo" });
  }
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "sign in to save" }, { status: 401 });

  const firm = await firmBook(auth.user, body.firm, "save", label);
  if (firm instanceof NextResponse) return firm;
  const ownerId = firm?.book.ownerId ?? auth.user.id;
  const db = firm ? supabaseAdmin()! : sb;

  // Server-side plan limit on how many separate profiles/clients can be stored
  // (UI limits alone are bypassable). Updating an existing label is always fine.
  const ent = await getEntitlementsForEmail(auth.user.email);
  const maxProfiles = firm || ent.features.clientWorkbook ? 500 : ent.features.scenarios + 1;
  const { data: existing, error: listError } = await db
    .from("tax_profiles")
    .select("label")
    .eq("user_id", ownerId)
    .eq("fy", "FY2025-26")
    .limit(600);
  if (listError) return serverError("profile", listError);
  const labels = (existing ?? []).map((r: { label: string }) => r.label);
  // "Add client" must never replace a client who is already there.
  if (body.create === true && labels.includes(label)) return NextResponse.json({ error: `There is already a client called ${label}. Open them, or use another name.` }, { status: 409 });
  const own = firm?.book.clients;
  if (own && labels.includes(label) && !own.includes(label)) return NextResponse.json({ error: "This client is not assigned to you." }, { status: 403 });
  if (!labels.includes(label) && labels.length >= maxProfiles) {
    return NextResponse.json(
      { error: `Your plan stores up to ${maxProfiles} profile${maxProfiles === 1 ? "" : "s"} — delete one or upgrade.`, upgrade: true },
      { status: 402 }
    );
  }

  const { data: saved, error } = await db.from("tax_profiles").upsert(
    {
      user_id: ownerId,
      fy: "FY2025-26",
      label,
      profile,
      computation,
      intake_state: intakeState ?? null,
    },
    { onConflict: "user_id,fy,label" }
  ).select("id, label, fy, profile, computation, created_at, updated_at").single();
  if (error) return serverError("profile", error);
  if (own && !own.includes(label)) await db.from("workspace_members").update({ assigned_clients: [...own, label] }).eq("workspace_id", firm!.book.firmId!).eq("user_id", auth.user.id);
  const uid = ownerId;
  if (firm && ownerId !== auth.user.id) await log(db, auth.user.id, "client_saved", { firm: firm.book.firmId, client: saved?.id });
  if (saved) later(() => emitWebhook(getApiStore(), uid, "profile.saved", profileEventData(saved)));
  return NextResponse.json({ saved: true, mode: "supabase" });
}

/** Load the user's latest profile — or a specific one via ?label= (Batch 38). */
export async function GET(req: NextRequest) {
  const sb = await supabaseServer();
  const label = req.nextUrl.searchParams.get("label");
  if (!sb) {
    const rec = (label ? demoStore.get(label) : null) ?? demoStore.get("My profile") ?? demoStore.get("demo-user");
    return NextResponse.json({ record: rec ?? null, mode: "demo" });
  }
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ record: null, mode: "anonymous" });
  const firm = await firmBook(auth.user, req.nextUrl.searchParams.get("firm"), "read", label);
  if (firm instanceof NextResponse) return firm;
  let q = (firm ? supabaseAdmin()! : sb)
    .from("tax_profiles")
    .select("profile, computation, intake_state, updated_at, label")
    .eq("user_id", firm?.book.ownerId ?? auth.user.id)
    .eq("fy", "FY2025-26");
  if (label) q = q.eq("label", label.slice(0, 120));
  const { data } = await q.order("updated_at", { ascending: false }).limit(1).maybeSingle();
  return NextResponse.json({ record: data ?? null, mode: "supabase", canSave: firm ? may(firm.book.role, "save") : true });
}

/** Batch 57 — remove a saved profile/client by label. RLS scopes to the owner; a firm's book is scoped by role. */
export async function DELETE(req: NextRequest) {
  const label = req.nextUrl.searchParams.get("label");
  if (!label) return NextResponse.json({ error: "label required" }, { status: 400 });

  const sb = await supabaseServer();
  if (!sb) {
    demoStore.delete(label);
    if (label === "My profile") demoStore.delete("demo-user");
    return NextResponse.json({ deleted: true, mode: "demo" });
  }
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "sign in required" }, { status: 401 });

  const firm = await firmBook(auth.user, req.nextUrl.searchParams.get("firm"), "delete", label);
  if (firm instanceof NextResponse) return firm;
  const ownerId = firm?.book.ownerId ?? auth.user.id;
  const db = firm ? supabaseAdmin()! : sb;

  const { data: gone, error } = await db
    .from("tax_profiles")
    .delete()
    .eq("user_id", ownerId)
    .eq("fy", "FY2025-26")
    .eq("label", label.slice(0, 120))
    .select("id, label, fy");
  if (error) return serverError("profile", error);
  const uid = ownerId;
  if (firm && ownerId !== auth.user.id) await log(db, auth.user.id, "client_deleted", { firm: firm.book.firmId, clients: (gone ?? []).map((g) => g.id) });
  for (const g of gone ?? []) later(() => emitWebhook(getApiStore(), uid, "profile.deleted", { profileId: g.id, label: g.label, financialYear: g.fy }));
  return NextResponse.json({ deleted: true });
}
