import { track } from "@/lib/analytics";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { cashfreeConfigured, cashfreeMode, createCashfreeOrder, createPaymentLink, PAY_CATALOG } from "@/lib/cashfree";
import { supabaseAdmin } from "@/lib/supabase/server";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";
import { affiliateLead } from "@/lib/affiliate-client";

export const runtime = "nodejs";

/** Batch 82 — is online payment live? (Also lets the UI degrade gracefully.) */
export async function GET() {
  return NextResponse.json({ enabled: cashfreeConfigured(), mode: cashfreeMode() });
}

/** Create a Cashfree order for a catalog plan. Amounts are server-side only. */
export async function POST(req: NextRequest) {
  const rl = await rateLimitShared(`payorder:${clientKey(req)}`, 6, 60, { capacity: 6, refillPerMinute: 2 });
  if (!rl.allowed) return NextResponse.json({ error: "too many attempts — wait a minute" }, { status: 429 });
  if (!cashfreeConfigured())
    return NextResponse.json({ enabled: false, error: "Online payment isn't live yet — use Request and we'll set you up personally." }, { status: 503 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const planKey = typeof body.planKey === "string" ? body.planKey : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const phoneRaw = typeof body.phone === "string" ? body.phone.replace(/[^\d]/g, "") : "";
  const phone = phoneRaw.length > 10 ? phoneRaw.slice(-10) : phoneRaw;

  const cat = PAY_CATALOG[planKey];
  if (!cat) return NextResponse.json({ error: "unknown plan" }, { status: 400 });
  if (body.consent !== true) return NextResponse.json({ error: "Please tick the consent box to continue." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "valid email required" }, { status: 400 });
  if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: "valid 10-digit Indian mobile required" }, { status: 400 });

  const origin = req.nextUrl.origin;
  const wantLink = !!body.link; // SDK blocked client-side → hosted Payment Link
  const orderId = (wantLink ? "tsl" : "ts_") + randomUUID().replace(/-/g, "").slice(0, 24);

  // Partner programme: a buyer who arrived on a partner link (mnb_aff cookie)
  // is attributed now, keyed by their email as everything here is. Never fatal.
  await affiliateLead({ product: "taxsense", customerKey: email, code: req.cookies.get("mnb_aff")?.value, label: email });

  // Ledger row FIRST: fulfilment trusts only orders we recorded, at catalog price.
  const admin = supabaseAdmin();
  if (admin) {
    const ledgerRow = { order_id: orderId, email, plan_key: planKey, amount: cat.amount, status: "created", via: wantLink ? "checkout-link" : "checkout" };
    // consent_at = documented consent record (needed before any checkout follow-up email).
    let led = await admin.from("payments").insert({ ...ledgerRow, consent_at: new Date().toISOString() });
    if (led.error && /consent_at|column/i.test(led.error.message)) led = await admin.from("payments").insert(ledgerRow); // migration 0014 not yet applied
    if (led.error) {
      console.error("payments ledger insert failed", led.error.message);
      return NextResponse.json({ error: "could not start payment — try again" }, { status: 500 });
    }
  }

  let paymentSessionId: string | null = null;
  let linkUrl: string | null = null;
  if (wantLink) {
    const link = await createPaymentLink({
      linkId: orderId, amount: cat.amount, email, phone, name, planKey,
      purpose: `TaxSense AI — ${cat.blurb}`,
      returnUrl: `${origin}/pay/return?order_id=${orderId}`,
    });
    if (!link.ok) {
      console.error("cashfree link failed", link.error);
      return NextResponse.json({ error: "payment gateway unavailable — try again or use Request" }, { status: 502 });
    }
    linkUrl = link.linkUrl;
  } else {
    const created = await createCashfreeOrder({
      orderId, amount: cat.amount, email, phone, name, planKey,
      returnUrl: `${origin}/pay/return?order_id=${orderId}`,
    });
    if (!created.ok) {
      console.error("cashfree order failed", created.error);
      return NextResponse.json({ error: "payment gateway unavailable — try again or use Request" }, { status: 502 });
    }
    paymentSessionId = created.paymentSessionId;
  }

  // Make the lead visible to the admin panel immediately (best-effort).
  if (admin) {
    const row = { email, name: name || null, phone: phone || null, source: "pay-online", plan: cat.planLabel };
    const { error } = await admin.from("access_requests").insert(row);
    if (error) await admin.from("access_requests").update({ plan: cat.planLabel }).eq("email", email).eq("status", "lead");
    await admin.from("audit_events").insert({ event: "pay_order_created", meta: { orderId, planKey, amount: cat.amount } });
    await track("checkout_started", { props: { plan_key: planKey, amount: cat.amount } });
  }

  return NextResponse.json({ enabled: true, orderId, paymentSessionId, linkUrl, mode: cashfreeMode() });
}
