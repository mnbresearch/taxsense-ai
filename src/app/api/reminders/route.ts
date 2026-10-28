import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";
import { brandedShell, isUndeliverable, sendOne, unsubUrl } from "@/lib/email";
import { upcomingDeadlines } from "@/lib/deadlines";

export const runtime = "nodejs";

const Input = z.object({ email: z.string().email().max(120), consent: z.boolean().optional() });

/** Subscribe to deadline reminder emails (batch 16). */
export async function POST(req: NextRequest) {
  const rl = await rateLimitShared(`rem:${clientKey(req)}`, 5, 60, { capacity: 5, refillPerMinute: 2 });
  if (!rl.allowed) return NextResponse.json({ error: "rate limited" }, { status: 429 });
  try {
    const parsed = Input.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "valid email required" }, { status: 400 });
    if (parsed.data.consent !== true) return NextResponse.json({ error: "Please tick the consent box to continue." }, { status: 400 });
    const email = parsed.data.email.toLowerCase();
    if (isUndeliverable(email)) return NextResponse.json({ error: "valid email required" }, { status: 400 });
    const perEmail = await rateLimitShared(`rem-e:${email}`, 3, 600, { capacity: 3, refillPerMinute: 0.3 });
    if (!perEmail.allowed) {
      return NextResponse.json({ error: "A reminder confirmation was already sent to this email address recently." }, { status: 429 });
    }
    const sb = supabaseAdmin();
    if (!sb) return NextResponse.json({ error: "not configured" }, { status: 500 });
    const { error } = await sb.from("tax_reminders").insert({ email });
    if (error && !error.message.includes("duplicate")) {
      return NextResponse.json({ error: "could not save" }, { status: 500 });
    }
    if (!error) {
      const next = upcomingDeadlines(new Date(), 3);
      await sendOne({
        to: email,
        subject: "🔔 Deadline reminders are on — TaxSense AI",
        kind: "custom",
        html: brandedShell(
          "You'll never miss a tax deadline again",
          `<p style="color:#44403c;font-size:14px;line-height:1.6;">We'll email you 7 days and 1 day before every income-tax deadline. The next ones on your calendar:</p>
           <ul style="color:#44403c;font-size:14px;line-height:1.8;padding-left:18px;">
             ${next.map((n) => `<li><strong>${new Date(n.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong> — ${n.label}</li>`).join("")}
           </ul>
           <p style="color:#78716c;font-size:12px;">Don't want these? <a href="${unsubUrl(email)}" style="color:#78716c;">Unsubscribe in one click</a>.</p>`
        ),
      });
    }
    return NextResponse.json({ ok: true, message: "Reminders on — confirmation sent to your inbox." });
  } catch {
    return NextResponse.json({ error: "could not save" }, { status: 400 });
  }
}
