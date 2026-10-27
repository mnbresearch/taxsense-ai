import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { generateGstInvoice, renderInvoiceHtml } from "@/lib/invoice";
import { PAY_CATALOG } from "@/lib/cashfree";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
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

    if (payment) {
      email = payment.email ?? email;
      planKey = payment.plan_key ?? planKey;
      amount = payment.amount ?? amount;

      // Check access_requests for name / company details
      const { data: lead } = await admin
        .from("access_requests")
        .select("name")
        .eq("email", email)
        .maybeSingle();
      if (lead?.name) name = lead.name;
    }
  }

  // Also accept query params overrides (e.g. for self-service invoice downloads)
  const qEmail = req.nextUrl.searchParams.get("email");
  if (qEmail) email = qEmail;
  const qName = req.nextUrl.searchParams.get("name");
  if (qName) name = qName;
  const qCompany = req.nextUrl.searchParams.get("company");
  if (qCompany) companyName = qCompany;
  const qGstin = req.nextUrl.searchParams.get("gstin");
  if (qGstin) gstin = qGstin;
  const qState = req.nextUrl.searchParams.get("state");
  if (qState) stateCode = qState;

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
