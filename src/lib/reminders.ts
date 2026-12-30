/**
 * The nightly reminders. Server only.
 *
 * Each email is claimed in reminder_sends before it goes, so two runs cannot
 * send it twice, and released if it fails, so tomorrow tries again. A person
 * with four things due gets one email, not four.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { getEntitlementsForEmail } from "@/lib/entitlements";
import { brandedShell, sendOne, unsubUrl, type SendResult } from "@/lib/email";
import { escHtml } from "@/lib/html";
import { addDays, cleanApplies, daysBetween, dues, inWords, longDate, todayIn, toRemind, type Applies, type Due, type Stage } from "@/lib/dueDates";

/** For people who signed up before they were asked what applies to them. */
export const DEFAULT_APPLIES: Applies[] = ["itr", "advance-tax", "business", "audit"];
type Item = { due: Due; stage: Stage; days: number };
export type Sender = (m: Parameters<typeof sendOne>[0]) => Promise<SendResult>;
export interface Run { people: number; sent: number; failed: number; left: number; error?: string }

const row = (i: Item) => `<tr><td style="padding:10px 0;border-bottom:1px solid #f5f5f4;color:#0d5947;font-weight:700;white-space:nowrap;vertical-align:top;padding-right:16px;">${longDate(i.due.date)}<br/><span style="color:#78716c;font-weight:400;font-size:12px;">${inWords(i.days)}</span></td><td style="padding:10px 0;border-bottom:1px solid #f5f5f4;color:#1c1917;"><strong>${escHtml(i.due.title)}</strong><br/><span style="color:#57534e;font-size:13px;">${escHtml(i.due.detail)}</span></td></tr>`;
export const reminderSubject = (items: Item[]) => { const [a, ...rest] = items; return `${a.due.title}: due ${inWords(a.days)}${rest.length ? `, and ${rest.length} more` : ""}`; };

export function reminderEmail(items: Item[], to: string, who?: { firm: string; client: string }): { subject: string; html: string } {
  const foot = who
    ? `Reply to this email to reach ${escHtml(who.firm)}.`
    : `You asked for these at taxsense.mnbresearch.com/deadlines.`;
  return {
    subject: reminderSubject(items),
    html: brandedShell(who ? `Coming up for ${escHtml(who.client)}` : "Coming up", `<table style="width:100%;border-collapse:collapse;font-size:14px;line-height:1.5;">${items.map(row).join("")}</table>
      ${who ? "" : `<p style="margin:18px 0;"><a href="https://taxsense.mnbresearch.com/deadlines" style="background:#0d5947;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;display:inline-block;">See every date</a></p>`}
      <p style="color:#78716c;font-size:12px;">${foot} If something has been filed already, there is nothing to do. <a href="${unsubUrl(to)}" style="color:#78716c;">Stop these emails</a></p>`, { behalfOf: who?.firm }),
  };
}

/** Takes the ones nobody has taken. Sorted by date, the nearest first. */
async function claim(sb: SupabaseClient, recipient: string, source: string, items: Item[]): Promise<Item[]> {
  if (!items.length) return [];
  const { data, error } = await sb.from("reminder_sends").upsert(items.map((i) => ({ recipient, source, due_key: i.due.key, stage: i.stage })), { onConflict: "recipient,source,due_key,stage", ignoreDuplicates: true }).select("due_key, stage");
  if (error) throw new Error(error.message);
  const got = new Set((data ?? []).map((d) => `${d.due_key}|${d.stage}`)); return items.filter((i) => got.has(`${i.due.key}|${i.stage}`));
}
async function release(sb: SupabaseClient, recipient: string, source: string, items: Item[]) {
  for (const i of items) await sb.from("reminder_sends").delete().match({ recipient, source, due_key: i.due.key, stage: i.stage });
}

async function every<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = []; for (let i = 0; i < 20_000; i += 500) { const { data, error } = await page(i, i + 499); if (error) throw new Error(error.message); out.push(...(data ?? [])); if ((data ?? []).length < 500) break; } return out;
}
async function stopped(sb: SupabaseClient): Promise<Set<string>> { return new Set((await every<{ email: string }>((a, b) => sb.from("email_suppressions").select("email").order("email").range(a, b))).map((r) => r.email.toLowerCase())); }

interface Job { to: string; source: string; items: Item[]; email: () => { subject: string; html: string }; fromName?: string; replyTo?: string }
/** Nearest dates first, so when the day's allowance or the time runs out it is the later ones that wait. */
async function sendAll(sb: SupabaseClient, jobs: Job[], opt: { until: number; send: Sender }): Promise<Run> {
  const run: Run = { people: jobs.length, sent: 0, failed: 0, left: 0 }; let quota = false;
  jobs.sort((a, b) => Math.min(...a.items.map((i) => i.days)) - Math.min(...b.items.map((i) => i.days)));
  for (const j of jobs) {
    if (quota || Date.now() > opt.until) { run.left++; continue; }
    const mine = await claim(sb, j.to, j.source, j.items); if (!mine.length) { run.people--; continue; }
    j.items = mine; const m = j.email(), r = await opt.send({ to: j.to, ...m, kind: "custom", fromName: j.fromName, replyTo: j.replyTo });
    if (r.ok) run.sent++; else { await release(sb, j.to, j.source, mine); if (/429/.test(r.error ?? "")) { quota = true; run.left++; } else { run.failed++; run.error ??= r.error; } }
  }
  return run;
}

/** People who asked on the deadlines page. */
export async function remindSubscribers(sb: SupabaseClient, opt: { today?: string; until: number; send?: Sender }): Promise<Run> {
  const today = opt.today ?? todayIn(), end = addDays(today, 7), stop = await stopped(sb);
  const people = await every<{ email: string; applies: string[] | null; state: string | null }>((a, b) => sb.from("tax_reminders").select("email, applies, state").eq("active", true).order("id").range(a, b));
  const jobs = people.flatMap((p): Job[] => {
    const to = p.email.toLowerCase(), items = toRemind(dues(p.applies?.length ? cleanApplies(p.applies) : DEFAULT_APPLIES, today, end, { state: p.state }), today); if (!items.length || stop.has(to)) return [];
    const j: Job = { to, source: "self", items, email: () => reminderEmail(j.items, to) }; return [j];
  });
  return sendAll(sb, jobs, { until: opt.until, send: opt.send ?? sendOne });
}

type ClientRow = { profile_id: string; owner_id: string; applies: string[]; state: string | null; email: string | null; auto_remind: boolean; tax_profiles: { label: string } | null };
interface Owner { email: string; firm: string }
async function ownerOf(sb: SupabaseClient, id: string): Promise<Owner | null> {
  const { data } = await sb.auth.admin.getUserById(id); const email = data?.user?.email; if (!email || !(await getEntitlementsForEmail(email)).features.clientWorkbook) return null;
  const { data: f } = await sb.from("workspace_configs").select("name").eq("owner_id", id).maybeSingle(); return { email, firm: (f?.name as string | undefined) ?? String(data.user!.user_metadata?.full_name ?? email.split("@")[0]) };
}
async function clientBook(sb: SupabaseClient) {
  const rows = await every<ClientRow>((a, b) => sb.from("client_dues").select("profile_id, owner_id, applies, state, email, auto_remind, tax_profiles(label)").order("profile_id").range(a, b) as never);
  const done = new Set((await every<{ profile_id: string; due_key: string }>((a, b) => sb.from("client_due_done").select("profile_id, due_key").gte("done_at", new Date(Date.now() - 200 * 86_400_000).toISOString()).order("profile_id").order("due_key").range(a, b))).map((d) => `${d.profile_id}|${d.due_key}`));
  const owners = new Map<string, Owner | null>(); for (const id of new Set(rows.map((r) => r.owner_id))) owners.set(id, await ownerOf(sb, id));
  return { rows, done, owners };
}

/** A firm's clients, where the firm switched it on. What the firm ticked as done is left out. */
export async function remindClients(sb: SupabaseClient, opt: { today?: string; until: number; send?: Sender }): Promise<Run> {
  const today = opt.today ?? todayIn(), end = addDays(today, 7), stop = await stopped(sb), { rows, done, owners } = await clientBook(sb);
  const jobs = rows.flatMap((c): Job[] => {
    const firm = owners.get(c.owner_id), to = c.email?.toLowerCase(); if (!c.auto_remind || !to || !firm || stop.has(to)) return [];
    const items = toRemind(dues(cleanApplies(c.applies), today, end, { state: c.state }), today).filter((i) => !done.has(`${c.profile_id}|${i.due.key}`)); if (!items.length) return [];
    const client = c.tax_profiles?.label ?? "you", j: Job = { to, source: c.profile_id, items, email: () => reminderEmail(j.items, to, { firm: firm.firm, client }), fromName: firm.firm, replyTo: firm.email }; return [j];
  });
  return sendAll(sb, jobs, { until: opt.until, send: opt.send ?? sendOne });
}

/** Monday morning, to the firm: what the week holds, and what the last month left open. */
export async function weekForFirms(sb: SupabaseClient, opt: { today?: string; until: number; send?: Sender; force?: boolean }): Promise<Run | { status: string }> {
  const today = opt.today ?? todayIn(); if (!opt.force && new Date(`${today}T00:00:00Z`).getUTCDay() !== 1) return { status: "not Monday" };
  const { rows, done, owners } = await clientBook(sb), send = opt.send ?? sendOne, stop = await stopped(sb), run: Run = { people: 0, sent: 0, failed: 0, left: 0 };
  for (const [id, firm] of owners) {
    if (!firm || stop.has(firm.email.toLowerCase())) continue; const open = new Map<string, { due: Due; clients: string[] }>();
    for (const c of rows.filter((r) => r.owner_id === id)) for (const due of dues(cleanApplies(c.applies), addDays(today, -30), addDays(today, 6), { state: c.state })) { if (done.has(`${c.profile_id}|${due.key}`)) continue; const k = `${due.key}|${due.date}`, at = open.get(k) ?? { due, clients: [] }; at.clients.push(c.tax_profiles?.label ?? "Client"); open.set(k, at); }
    if (!open.size) continue; run.people++; if (Date.now() > opt.until) { run.left++; continue; }
    const mark: Item = { due: { key: `week-${today}`, date: today, title: "", detail: "", law: "", applies: "itr" }, stage: "week", days: 0 }, to = firm.email.toLowerCase(); if (!(await claim(sb, to, id, [mark])).length) { run.people--; continue; }
    const list = [...open.values()].sort((a, b) => a.due.date.localeCompare(b.due.date)), late = list.filter((x) => x.due.date < today), now = list.filter((x) => x.due.date >= today);
    const names = (c: string[]) => escHtml(c.slice(0, 6).join(", ")) + (c.length > 6 ? ` and ${c.length - 6} more` : ""), table = (t: string, x: typeof list) => (x.length ? `<h2 style="font-size:15px;color:#1c1917;margin:18px 0 4px;">${t}</h2><table style="width:100%;border-collapse:collapse;font-size:14px;">${x.slice(0, 25).map((q) => `<tr><td style="padding:8px 16px 8px 0;border-bottom:1px solid #f5f5f4;color:#0d5947;font-weight:700;white-space:nowrap;vertical-align:top;">${longDate(q.due.date)}</td><td style="padding:8px 0;border-bottom:1px solid #f5f5f4;color:#1c1917;"><strong>${escHtml(q.due.title)}</strong> · ${q.clients.length} ${q.clients.length === 1 ? "client" : "clients"}<br/><span style="color:#57534e;font-size:13px;">${names(q.clients)}</span></td></tr>`).join("")}</table>` : "");
    const r = await send({ to, kind: "custom", subject: `This week: ${now.length} due ${now.length === 1 ? "date" : "dates"}${late.length ? `, ${late.length} not ticked from before` : ""}`, html: brandedShell(`The week for ${escHtml(firm.firm)}`, `${table("Due this week", now)}${table("Not ticked as done", late)}<p style="margin:18px 0;"><a href="https://taxsense.mnbresearch.com/pro/due" style="background:#0d5947;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;display:inline-block;">Open the board</a></p><p style="color:#78716c;font-size:12px;"><a href="${unsubUrl(to)}" style="color:#78716c;">Stop these emails</a></p>`) });
    if (r.ok) run.sent++; else { run.failed++; run.error ??= r.error; await release(sb, to, id, [mark]); }
  }
  return run;
}

/** Before migration 0018: the public list, on the exact day, with nothing kept. */
export async function remindTheOldWay(sb: SupabaseClient, send: Sender = sendOne): Promise<string> {
  const today = todayIn(), items = dues(DEFAULT_APPLIES, today, addDays(today, 7)).flatMap((due): Item[] => { const days = daysBetween(today, due.date); return days === 7 ? [{ due, stage: "week", days }] : days === 1 ? [{ due, stage: "day", days }] : []; });
  if (!items.length) return "nothing due in 7 days or tomorrow";
  const { data, error } = await sb.from("tax_reminders").select("email").eq("active", true).limit(1000); if (error) throw new Error(error.message);
  let sent = 0; for (const s of data ?? []) if ((await send({ to: s.email, kind: "custom", ...reminderEmail(items, s.email) })).ok) sent++; return `${items.length} due, ${sent} email(s) sent`;
}
