import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";
import { backOnToken, brandedShell, isUndeliverable, sendOne, unsubUrl } from "@/lib/email";
import { escHtml } from "@/lib/html";
import { addDays, cleanApplies, dues, longDate, todayIn } from "@/lib/dueDates";
import { DEFAULT_APPLIES } from "@/lib/reminders";

export const runtime = "nodejs";

const Input = z.object({ email: z.string().email().max(120), consent: z.boolean().optional(), applies: z.array(z.string().max(30)).max(20).optional(), state: z.string().regex(/^\d{2}$/).nullish() });

/** Turn on deadline emails for an address, or change what they cover. */
export async function POST(req: NextRequest) {
  const rl = await rateLimitShared(`rem:${clientKey(req)}`, 5, 60, { capacity: 5, refillPerMinute: 2 });
  if (!rl.allowed) return NextResponse.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  try {
    const parsed = Input.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "valid email required" }, { status: 400 });
    if (parsed.data.consent !== true) return NextResponse.json({ error: "Please tick the consent box to continue." }, { status: 400 });
    const email = parsed.data.email.toLowerCase(), chosen = cleanApplies(parsed.data.applies), applies = chosen.length ? chosen : DEFAULT_APPLIES, state = parsed.data.state ?? null;
    if (isUndeliverable(email)) return NextResponse.json({ error: "valid email required" }, { status: 400 });
    const perEmail = await rateLimitShared(`rem-e:${email}`, 3, 600, { capacity: 3, refillPerMinute: 0.3 });
    if (!perEmail.allowed) return NextResponse.json({ error: "A reminder confirmation was already sent to this email address recently." }, { status: 429 });
    const sb = supabaseAdmin();
    if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });

    const [{ data: old }, { data: stop }] = await Promise.all([sb.from("tax_reminders").select("id, active").eq("email", email).maybeSingle(), sb.from("email_suppressions").select("email").eq("email", email).maybeSingle()]);
    // They told us to stop. Whoever is typing now may not be them, so only the inbox can undo it.
    const stopped = !!stop || old?.active === false, row: Record<string, unknown> = { email, active: !stopped, applies, state };
    const save = (r: Record<string, unknown>) => (old ? sb.from("tax_reminders").update(r).eq("id", old.id) : sb.from("tax_reminders").insert(r));
    let { error } = await save(row);
    if (error && /applies|state/.test(error.message)) ({ error } = await save({ email, active: !stopped })); // before migration 0018
    if (error && !error.message.includes("duplicate")) return NextResponse.json({ error: "could not save" }, { status: 500 });

    if (stopped) {
      const link = `https://taxsense.mnbresearch.com/api/reminders/on?e=${encodeURIComponent(email)}&t=${backOnToken(email)}`;
      await sendOne({ to: email, subject: "Turn deadline reminders back on?", kind: "confirmation", html: brandedShell("Turn reminders back on?", `<p style="color:#44403c;font-size:14px;line-height:1.6;">You stopped our emails earlier. Somebody has now asked for deadline reminders to this address. If that was you, press the button. If not, do nothing and you will not hear from us.</p><p style="margin:18px 0;"><a href="${link}" style="background:#0d5947;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;display:inline-block;">Turn them back on</a></p>`) });
      return NextResponse.json({ ok: true, message: "This address stopped our emails before. Press the link we just sent it to turn reminders back on." });
    }
    const today = todayIn(), next = dues(applies, today, addDays(today, 120), { state }).slice(0, 4);
    const sent = await sendOne({
      to: email, kind: "custom", subject: "Your tax reminders are on",
      html: brandedShell("Your reminders are on", `<p style="color:#44403c;font-size:14px;line-height:1.6;">You get one email a week before each date and one the day before. The next ones:</p><ul style="color:#44403c;font-size:14px;line-height:1.8;padding-left:18px;">${next.map((n) => `<li><strong>${longDate(n.date)}</strong>: ${escHtml(n.title)}</li>`).join("")}</ul><p style="color:#78716c;font-size:12px;"><a href="${unsubUrl(email)}" style="color:#78716c;">Stop these emails</a></p>`),
    });
    return NextResponse.json({ ok: true, message: sent.ok ? "Reminders are on. A confirmation is in your inbox." : "Reminders are on. The confirmation email could not be sent just now." });
  } catch {
    return NextResponse.json({ error: "could not save" }, { status: 400 });
  }
}
