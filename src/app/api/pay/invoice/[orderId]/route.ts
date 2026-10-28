import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { generateGstInvoice, renderInvoiceHtml } from "@/lib/invoice";
import { PAY_CATALOG } from "@/lib/cashfree";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const rl = await rateLimitShared(`invoice:${clientKey(req)}`, 30, 60, { capacity: 30, refillPerMinute: 10 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests — please wait a minute" }, { status: 429 });
  }

  const { orderId } = await params;
  if (!orderId || !/^[a-zA-Z0-9_-]{4,64}$/.test(orderId)) {
    return NextResponse.json({ error: "invalid order id" }, { status: 400 });
  }

  const format = req.nextUrl.searchParams.get("format");
  const admin = supabaseConfigured() ? supabaseAdmin() : null;

  let email = "customer@taxsense.mnbresearch.com";
  let planKey = "pro-yearly";
  let amount = 3999;
  let name: string | undefined;
  let companyName: string | undefined;
  let gstin: string | undefined;
  let stateCode: string | undefined;

  if (admin) {
    const { data: payment } = await admin
      .from("payments")
      .select("order_id, email, plan_key, amount, status, created_at")
      .eq("order_id", orderId)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    email = String(payment.email ?? email).trim().toLowerCase();
    planKey = String(payment.plan_key ?? planKey);
    amount = Number(payment.amount) || amount;

    // Check access_requests for name / company details
    const { data: lead } = await admin
      .from("access_requests")
      .select("name")
      .eq("email", email)
      .maybeSingle();
    if (lead?.name) name = lead.name;
  } else {
    // In demo / test mode without database, accept params
    const qEmail = req.nextUrl.searchParams.get("email");
    if (qEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(qEmail)) email = qEmail.trim().toLowerCase();
    const qPlan = req.nextUrl.searchParams.get("plan");
    if (qPlan && PAY_CATALOG[qPlan]) {
      planKey = qPlan;
      amount = PAY_CATALOG[qPlan].amount;
    }
  }

  // Supplementary B2B parameters (e.g. customer downloading with their company GSTIN)
  const qName = req.nextUrl.searchParams.get("name");
  if (qName && !name) name = qName.trim().slice(0, 80);
  const qCompany = req.nextUrl.searchParams.get("company");
  if (qCompany) companyName = qCompany.trim().slice(0, 100);
  const qGstin = req.nextUrl.searchParams.get("gstin");
  if (qGstin) {
    const cleanGst = qGstin.trim().toUpperCase();
    if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGst)) {
      gstin = cleanGst;
    }
  }
  const qState = req.nextUrl.searchParams.get("state");
  if (qState && /^\d{2}$/.test(qState.trim())) stateCode = qState.trim();

  const cat = PAY_CATALOG[planKey] ?? {
    amount,
    planLabel: `TaxSense Plan (${planKey})`,
    blurb: planKey,
  };

  const invoice = generateGstInvoice({
    orderId,
    amount: cat.amount || amount,
    planLabel: cat.planLabel,
    customerEmail: email,
    customerName: name,
    companyName,
    customerGstin: gstin,
    customerStateCode: stateCode,
  });

  if (format === "json") {
    return NextResponse.json(invoice);
  }

  const html = renderInvoiceHtml(invoice);
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-cache, no-store",
    },
  });
}
