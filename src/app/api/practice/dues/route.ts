import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isUndeliverable } from "@/lib/email";
import { serverError } from "@/lib/http";
import { cleanApplies } from "@/lib/dueDates";
import { teamRequest } from "@/lib/workspace/request";
import { bookFor, log } from "@/lib/workspace/team";
import { may, type Book } from "@/lib/workspace/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FIRM = /^[0-9a-f-]{36}$/i, WAIT = "The due-date board needs a database update first (0018_due_dates.sql).";
const refuse = (error: string, status: number, more = {}) => NextResponse.json({ error, ...more }, { status });
const failed = (e: { message: string }) => (/client_dues|client_due_done|schema cache/.test(e.message) ? refuse(WAIT, 503) : serverError("practice/dues", new Error(e.message)));

/** Everything is about one client book, and the person's role in it decides. */
async function open(firm: string | null): Promise<{ db: SupabaseClient; user: User; book: Book } | NextResponse> {
  const who = await teamRequest(); if (who instanceof NextResponse) return who;
  const book = await bookFor(who.db, who.user, firm && FIRM.test(firm) ? firm : null);
  if (!book) return firm ? refuse("You no longer have access to this firm's clients.", 403) : refuse("The due-date board is part of the Business plan.", 402, { upgrade: true });
  return { ...who, book };
}
async function clientOf(db: SupabaseClient, book: Book, label: unknown): Promise<{ id: string; label: string } | NextResponse> {
  if (typeof label !== "string" || !label || label === "My profile") return refuse("Choose a client.", 400);
  if (!may(book.role, "save")) return refuse("Your role can read clients but not change them.", 403);
  if (book.clients && !book.clients.includes(label)) return refuse("This client is not assigned to you.", 403);
  const { data, error } = await db.from("tax_profiles").select("id, label").eq("user_id", book.ownerId).eq("fy", "FY2025-26").eq("label", label.slice(0, 120)).maybeSingle();
  return error ? serverError("practice/dues", new Error(error.message)) : data ?? refuse("That client is not in the book. Reload the page.", 404);
}

export async function GET(req: NextRequest) {
  const o = await open(req.nextUrl.searchParams.get("firm")); if (o instanceof NextResponse) return o; const { db, book, user } = o;
  let q = db.from("tax_profiles").select("id, label").eq("user_id", book.ownerId).eq("fy", "FY2025-26").neq("label", "My profile").order("label").limit(500); if (book.clients) q = q.in("label", book.clients);
  const people = await q; if (people.error) return serverError("practice/dues", new Error(people.error.message));
  const mine = new Set((people.data ?? []).map((p) => p.id as string));
  const [set, done] = await Promise.all([
    db.from("client_dues").select("profile_id, applies, state, email, auto_remind").eq("owner_id", book.ownerId).limit(500),
    db.from("client_due_done").select("profile_id, due_key, done_at, tax_profiles!inner(user_id)").eq("tax_profiles.user_id", book.ownerId).gte("done_at", new Date(Date.now() - 200 * 86_400_000).toISOString()).limit(20_000),
  ]);
  if (set.error) return failed(set.error); if (done.error) return failed(done.error);
  const by = new Map((set.data ?? []).map((s) => [s.profile_id as string, s]));
  return NextResponse.json({
    clients: (people.data ?? []).map((p) => { const s = by.get(p.id); return { id: p.id, label: p.label, applies: cleanApplies(s?.applies ?? []), state: s?.state ?? null, email: s?.email ?? "", autoRemind: s?.auto_remind ?? false }; }),
    done: (done.data ?? []).filter((d) => mine.has(d.profile_id)).map((d) => ({ id: d.profile_id, key: d.due_key, at: d.done_at })),
    book: { firm: book.ownerId === user.id ? null : book.firmId, name: book.firmName, canSave: may(book.role, "save") },
  }, { headers: { "cache-control": "no-store" } });
}

/** What applies to a client, and whether to email them. */
export async function PUT(req: NextRequest) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null; if (!b) return refuse("That could not be read.", 400);
  const o = await open(typeof b.firm === "string" ? b.firm : null); if (o instanceof NextResponse) return o;
  const c = await clientOf(o.db, o.book, b.label); if (c instanceof NextResponse) return c;
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase().slice(0, 254) : "", auto = b.autoRemind === true;
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || isUndeliverable(email))) return refuse("That email address does not look right.", 400);
  if (auto && !email) return refuse("Add the client's email address first.", 400);
  const { error } = await o.db.from("client_dues").upsert({ profile_id: c.id, owner_id: o.book.ownerId, applies: cleanApplies(b.applies), state: typeof b.state === "string" && /^\d{2}$/.test(b.state) ? b.state : null, email: email || null, auto_remind: auto, updated_at: new Date().toISOString() }, { onConflict: "profile_id" });
  if (error) return failed(error); await log(o.db, o.user.id, "client_dues_set", { firm: o.book.firmId, client: c.id, auto }); return NextResponse.json({ ok: true });
}

/** Tick, or take the tick back. */
export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null; if (!b || typeof b.key !== "string" || !/^[a-z0-9-]{4,40}$/.test(b.key)) return refuse("That could not be read.", 400);
  const o = await open(typeof b.firm === "string" ? b.firm : null); if (o instanceof NextResponse) return o;
  const c = await clientOf(o.db, o.book, b.label); if (c instanceof NextResponse) return c;
  const t = o.db.from("client_due_done"), { error } = b.done === false ? await t.delete().match({ profile_id: c.id, due_key: b.key }) : await t.upsert({ profile_id: c.id, due_key: b.key, done_by: o.user.id, done_at: new Date().toISOString() }, { onConflict: "profile_id,due_key" });
  if (error) return failed(error); return NextResponse.json({ ok: true });
}
