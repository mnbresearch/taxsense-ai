import { CHANGELOG } from "@/lib/changelog";
import { upcomingDeadlines } from "@/lib/deadlines";
import { NextRequest, NextResponse } from "next/server";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";
import { supabaseAdmin } from "@/lib/supabase/server";
import { remindClients, remindSubscribers, remindTheOldWay, weekForFirms } from "@/lib/reminders";
import { ADMIN_EMAIL, brandedShell, sendOne, sendCampaign } from "@/lib/email";
import { escHtml } from "@/lib/html";
import { failedSteps } from "@/lib/nightly";
import { runCheckoutFollowups } from "@/lib/followups";
import { retryFailedDeliveries } from "@/lib/api/webhooks";
import { supabaseStore } from "@/lib/api/store";
import { timingSafeEqual } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Constant-time bearer check. Fails CLOSED: no CRON_SECRET configured → nobody gets in. */
function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

/**
 * Keep-alive + nightly ops (batch 14). Runs daily via Vercel Cron (vercel.json).
 *
 * 1. Touches the database so the Supabase free-tier project never pauses
 *    (free projects pause after ~7 days without activity).
 * 2. Runs the data-retention jobs that were previously manual:
 *    execute_pending_deletions() and purge_stale_intake_messages().
 * 3. Runs the tax-engine self-test and logs the run to audit_events, so the
 *    admin panel can show when the last keep-alive happened.
 *
 * Security: Vercel Cron sends "Authorization: Bearer <CRON_SECRET>"; the route
 * refuses every request when the secret is missing or wrong. Email-sending
 * steps also run at most once per ~20h even if the job is retried.
 */
export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const out: Record<string, unknown> = { time: new Date().toISOString() };

  // 1. Engine self-test (₹12.75L anchor)
  const p = emptyProfile();
  p.salary = {
    grossSalary: 1_275_000, basicPlusDA: 637_500, hraReceived: 0, rentPaid: 0,
    isMetroCity: false, employerNpsContribution: 0, professionalTax: 0,
  };
  const c = computeBoth(p);
  out.engine = c.new.totalTaxLiability === 0 && c.old.totalTaxLiability === 187_200 ? "pass" : "FAIL";

  const sb = supabaseAdmin();
  if (!sb) {
    out.supabase = "demo-mode (nothing to keep alive)";
    return NextResponse.json(out);
  }

  // 2. DB keep-alive touch
  try {
    const { count, error } = await sb.from("access_requests").select("*", { count: "exact", head: true });
    out.dbTouch = error ? `error: ${error.message}` : `ok (${count} leads)`;
  } catch (e) {
    out.dbTouch = String(e).slice(0, 120);
  }

  // Once-per-day guard for everything that sends email.
  let alreadyRan = false;
  try {
    const since20h = new Date(Date.now() - 20 * 3_600_000).toISOString();
    const { count } = await sb.from("audit_events").select("*", { count: "exact", head: true }).eq("event", "cron_keepalive").gte("created_at", since20h);
    alreadyRan = (count ?? 0) > 0;
  } catch { /* if the check fails, proceed — the job is otherwise idempotent */ }
  out.alreadyRanToday = alreadyRan;

  // Housekeeping: expire old rate-limit windows.
  try {
    const { error } = await sb.from("rate_limits").delete().lt("window_start", new Date(Date.now() - 86_400_000).toISOString());
    out.rateLimitsPurge = error ? "error" : "ok";
  } catch { out.rateLimitsPurge = "skipped"; }

  // 3. Retention jobs (formerly the manual pg_cron runbook items)
  for (const fn of ["execute_pending_deletions", "purge_stale_intake_messages", "purge_old_product_events"] as const) {
    try {
      const { error } = await sb.rpc(fn);
      out[fn] = error ? `error: ${error.message}` : "ok";
    } catch (e) {
      out[fn] = String(e).slice(0, 120);
    }
  }

  // 4. Reminders: what is due for each subscriber and each firm's clients.
  //    What went out is kept in reminder_sends, so these are safe to run twice
  //    and make good a day that was missed. Emails stop at `until`, the rest wait a day.
  const until = Date.now() + 200_000, step = async (name: string, f: () => Promise<unknown>) => {
    try { out[name] = await f(); } catch (e) { out[name] = `error: ${String((e as Error)?.message ?? e).slice(0, 160)}`; }
  };
  await step("reminders", () => remindSubscribers(sb, { until }));
  if (/^error: .*(applies|reminder_sends)/.test(String(out.reminders))) {
    // Migration 0018 has not been run: the old way, on the exact day, once.
    out.needsMigration = "0018_due_dates.sql"; if (alreadyRan) out.reminders = "skipped (already ran today)"; else await step("reminders", () => remindTheOldWay(sb));
  } else {
    await step("clientReminders", () => remindClients(sb, { until }));
    await step("firmWeek", () => weekForFirms(sb, { until }));
    await step("reminderHistory", async () => { const { error } = await sb.from("reminder_sends").delete().lt("sent_at", new Date(Date.now() - 400 * 86_400_000).toISOString()); if (error) throw new Error(error.message); return "ok"; });
  }

  // 5. Founder daily digest: last-24h activity straight to the admin inbox
  try {
    const since = new Date(Date.now() - 86_400_000).toISOString();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- supabase builder generics are impractical here
    type Q = any;
    const cnt = async (table: string, extra?: (q: Q) => Q) => {
      let q: Q = sb.from(table).select("*", { count: "exact", head: true }).gte("created_at", since);
      if (extra) q = extra(q);
      const { count } = await q;
      return count ?? 0;
    };
    const [leads24, plans24, emails24, subs24, opens24, unsubs24, activations24] = await Promise.all([
      cnt("access_requests"),
      cnt("access_requests", (q) => q.not("plan", "is", null)),
      cnt("email_log"),
      cnt("tax_reminders"),
      // Batch 56 — email intelligence: opens are stamped on the log row
      (async () => {
        const { count } = await sb.from("email_log").select("*", { count: "exact", head: true }).gte("opened_at", since);
        return count ?? 0;
      })(),
      cnt("email_suppressions"),
      (async () => {
        const { count } = await sb.from("audit_events").select("*", { count: "exact", head: true }).eq("event", "admin_lead_activated").gte("created_at", since);
        return count ?? 0;
      })(),
    ]);
    // Revenue snapshot (all-time, not 24h): active vs pipeline MRR from plan text
    let activeMrr = 0, pipeMrr = 0;
    try {
      const { data: allLeads } = await sb.from("access_requests").select("plan, status").not("plan", "is", null).limit(1000);
      for (const l of allLeads ?? []) {
        const mo = /₹([\d,]+)\/mo/.exec(l.plan ?? "");
        const yr = /₹([\d,]+)\/yr\)/.exec(l.plan ?? "");
        const val = mo ? Number(mo[1].replace(/,/g, "")) : yr ? Math.round(Number(yr[1].replace(/,/g, "")) / 12) : 0;
        if (l.status === "active") activeMrr += val; else pipeMrr += val;
      }
    } catch { /* revenue rows are optional in the digest */ }
    if (!alreadyRan && leads24 + emails24 + subs24 > 0) {
      const row = (k: string, v: number) =>
        `<tr><td style="padding:7px 0;color:#78716c;border-bottom:1px solid #f5f5f4;">${k}</td><td style="padding:7px 0;color:#1c1917;font-weight:700;text-align:right;border-bottom:1px solid #f5f5f4;">${v}</td></tr>`;
      const mail = await sendOne({
        to: ADMIN_EMAIL,
        subject: `📊 TaxSense daily: ${leads24} lead${leads24 === 1 ? "" : "s"}${plans24 ? `, ${plans24} plan request${plans24 === 1 ? "" : "s"} 💰` : ""}`,
        kind: "admin_notify",
        html: brandedShell(
          "Your last 24 hours",
          `<table style="width:100%;border-collapse:collapse;font-size:14px;">
             ${row("New access requests", leads24)}${row("Plan requests (revenue!)", plans24)}${row("Leads activated (₹ Paid)", activations24)}${row("Emails sent by the system", emails24)}${row("Emails opened (24h)", opens24)}${row("New unsubscribes", unsubs24)}${row("New reminder subscribers", subs24)}
           </table>
           <p style="margin:14px 0 0;font-size:13px;color:#57534e;">
             <strong style="color:#166534;">Active MRR ₹${activeMrr.toLocaleString("en-IN")}</strong>
             &nbsp;·&nbsp; Pipeline ₹${pipeMrr.toLocaleString("en-IN")} waiting on your calls
           </p>
           <p style="margin-top:16px;"><a href="https://taxsense.mnbresearch.com/admin" style="color:#0d5947;font-weight:600;">Open the admin panel →</a></p>`
        ),
      });
      out.digest = !mail.ok ? `error: ${mail.error}` : `sent (${leads24} leads, ${plans24} plans)`;
    } else {
      out.digest = "no activity in 24h — skipped";
    }
  } catch (e) {
    out.digest = String(e).slice(0, 120);
  }

  // 6b. Batch 63 — Monday weekly digest to opted-in subscribers (suppression-aware).
  try {
    const istNow = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    if (istNow.getDay() === 1 && !alreadyRan) {
      // Marketing digest goes ONLY to people who explicitly ticked the opt-in.
      // If the opt-in column doesn't exist yet the query errors → nobody is mailed.
      const { data: list, error: listErr } = await sb
        .from("access_requests")
        .select("email, name")
        .eq("marketing_opt_in", true)
        .limit(500);
      if (listErr) throw new Error("opt-in column missing — digest skipped");
      const recipients = (list ?? []).map((l: { email: string; name: string | null }) => ({ email: l.email, name: l.name }));
      if (recipients.length > 0) {
        const latest = CHANGELOG[0];
        const dl = upcomingDeadlines(new Date(), 2);
        const body = [
          `Hi {name},`,
          `Here's what shipped on TaxSense AI recently — ${latest.title.toLowerCase()}:`,
          latest.items.map((i) => `• ${i}`).join("\n"),
          dl.length
            ? `⏳ Coming up:\n` + dl.map((d) => `• ${new Date(d.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })} — ${d.label}`).join("\n")
            : "",
          `Everything is live at taxsense.mnbresearch.com — the app updates itself, so you already have all of it.`,
        ].filter(Boolean).join("\n\n");
        const results = await sendCampaign({
          subject: "This week at TaxSense AI — what's new & what's due",
          body,
          recipients,
          templateName: "weekly-digest",
        });
        out.weekly = `sent ${results.filter((r) => r.ok).length}/${recipients.length}`;
      } else {
        out.weekly = "no recipients";
      }
    } else {
      out.weekly = "not Monday — skipped";
    }
  } catch (e) {
    out.weekly = String(e).slice(0, 120);
  }

  // 7. Abandoned-checkout follow-ups (respects admin config: disabled + dry-run by default).
  try {
    out.checkoutFollowups = alreadyRan ? { status: "skipped (already ran today)" } : await runCheckoutFollowups(sb);
  } catch (e) {
    out.checkoutFollowups = String(e).slice(0, 120);
  }

  // 8. One more delivery pass for webhooks that failed in the last 24h.
  try {
    out.webhookRetries = await retryFailedDeliveries(supabaseStore(sb));
  } catch (e) {
    out.webhookRetries = String(e).slice(0, 120);
  }

  // 9. A step that failed says so to a person, not only to a log nobody opens.
  const failed = failedSteps(out);
  out.failed = failed;
  if (failed.length && !alreadyRan) {
    await sendOne({
      to: ADMIN_EMAIL, kind: "admin_notify", subject: `TaxSense nightly job: ${failed.length} ${failed.length === 1 ? "step" : "steps"} failed`,
      html: brandedShell("The nightly job needs a look", `<table style="width:100%;border-collapse:collapse;font-size:14px;">${failed.map((f) => `<tr><td style="padding:8px 16px 8px 0;border-bottom:1px solid #f5f5f4;font-weight:700;vertical-align:top;">${escHtml(f.step)}</td><td style="padding:8px 0;border-bottom:1px solid #f5f5f4;color:#57534e;">${escHtml(f.why)}</td></tr>`).join("")}</table><p style="color:#57534e;font-size:13px;">Everything else ran. It tries again tomorrow at 7:30 am.</p>`),
    });
  }

  // 6. Log the run so the admin panel can display "last keep-alive"
  try {
    await sb.from("audit_events").insert({ event: "cron_keepalive", meta: out });
  } catch {
    /* non-fatal */
  }

  return NextResponse.json(out);
}
