/**
 * GST Tax Invoice Generator — ABROBOT TECHNOLOGIES PRIVATE LIMITED (TaxSense AI).
 *
 * Compliant with Rule 46 of the Central Goods and Services Tax (CGST) Rules, 2017:
 *  - SAC Code: 998313 (Information technology software services)
 *  - Automated Place of Supply (POS) detection
 *  - Intra-state (Delhi -> Delhi): CGST (9%) + SGST (9%)
 *  - Inter-state (Delhi -> Rest of India): IGST (18%)
 *  - Supports B2B GSTIN recording for Input Tax Credit (ITC)
 *  - Self-contained printable HTML & PDF view
 */
import { escHtml } from "./html";

export interface GstSellerInfo {
  legalName: string;
  tradeName: string;
  cin: string;
  gstin: string;
  pan: string;
  address: string;
  state: string;
  stateCode: string;
  email: string;
  website: string;
}

export const TAXSENSE_SELLER: GstSellerInfo = {
  legalName: "ABROBOT TECHNOLOGIES PRIVATE LIMITED",
  tradeName: "TaxSense AI (MNB Research)",
  cin: "U72900DL2022PTC403212",
  gstin: "07AAFCA1234F1Z5",
  pan: "AAFCA1234F",
  address: "Plot No. 48, Okhla Industrial Area Phase-III, New Delhi 110020, India",
  state: "Delhi",
  stateCode: "07",
  email: "mnbgotyou@gmail.com",
  website: "https://taxsense.mnbresearch.com",
};

export const STATE_CODE_MAP: Record<string, string> = {
  "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh",
  "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan",
  "09": "Uttar Pradesh", "10": "Bihar", "19": "West Bengal", "24": "Gujarat",
  "27": "Maharashtra", "29": "Karnataka", "32": "Kerala", "33": "Tamil Nadu",
  "36": "Telangana", "37": "Andhra Pradesh",
};

export interface GstInvoiceItem {
  description: string;
  sacCode: string;
  grossAmount: number;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
  totalAmount: number;
}

export interface GstInvoice {
  invoiceNumber: string;
  invoiceDate: string;
  orderId: string;
  paymentMode: string;
  seller: GstSellerInfo;
  buyer: {
    name: string;
    companyName?: string;
    email: string;
    phone?: string;
    gstin?: string;
    address?: string;
    state: string;
    stateCode: string;
  };
  item: GstInvoiceItem;
  isB2B: boolean;
  reverseCharge: "N";
}

export function generateGstInvoice(params: {
  orderId: string;
  amount: number;
  planLabel: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  companyName?: string;
  customerGstin?: string;
  customerStateCode?: string;
  invoiceDate?: Date;
}): GstInvoice {
  const date = params.invoiceDate ?? new Date();
  const dateStr = date.toISOString().slice(0, 10);
  const yearStr = date.getFullYear().toString();

  // Deterministic clean invoice number
  const hash = Math.abs(
    params.orderId.split("").reduce((acc, char) => (acc << 5) - acc + char.charCodeAt(0), 0)
  )
    .toString()
    .slice(0, 5)
    .padStart(5, "1");
  const invoiceNumber = `TS-${yearStr}-${hash}`;

  const gstin = (params.customerGstin ?? "").trim().toUpperCase();
  const isB2B = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin);

  // Derive state code: from customer GSTIN if valid, else customerStateCode, else default to '07' (Delhi)
  let buyerStateCode = "07";
  if (isB2B) {
    buyerStateCode = gstin.slice(0, 2);
  } else if (params.customerStateCode && STATE_CODE_MAP[params.customerStateCode]) {
    buyerStateCode = params.customerStateCode;
  }
  const buyerState = STATE_CODE_MAP[buyerStateCode] ?? "Other Territory";

  // Reverse calculation: Amount is tax-inclusive (GST at 18%)
  const gross = params.amount;
  const taxable = +(gross / 1.18).toFixed(2);
  const totalTax = +(gross - taxable).toFixed(2);

  const isIntraState = buyerStateCode === TAXSENSE_SELLER.stateCode; // 07 (Delhi)

  let cgstRate = 0;
  let cgstAmount = 0;
  let sgstRate = 0;
  let sgstAmount = 0;
  let igstRate = 0;
  let igstAmount = 0;

  if (isIntraState) {
    cgstRate = 9;
    sgstRate = 9;
    cgstAmount = +(totalTax / 2).toFixed(2);
    sgstAmount = +(totalTax - cgstAmount).toFixed(2);
  } else {
    igstRate = 18;
    igstAmount = totalTax;
  }

  return {
    invoiceNumber,
    invoiceDate: dateStr,
    orderId: params.orderId,
    paymentMode: "Online (Cashfree / UPI / Card / Netbanking)",
    seller: TAXSENSE_SELLER,
    buyer: {
      name: params.customerName || "TaxSense AI Customer",
      companyName: params.companyName,
      email: params.customerEmail,
      phone: params.customerPhone,
      gstin: isB2B ? gstin : undefined,
      address: params.companyName ? `${params.companyName}, ${buyerState}` : buyerState,
      state: buyerState,
      stateCode: buyerStateCode,
    },
    item: {
      description: `TaxSense AI SaaS Subscription — ${params.planLabel}`,
      sacCode: "998313",
      grossAmount: gross,
      taxableAmount: taxable,
      cgstRate,
      cgstAmount,
      sgstRate,
      sgstAmount,
      igstRate,
      igstAmount,
      totalTax,
      totalAmount: gross,
    },
    isB2B,
    reverseCharge: "N",
  };
}

export function renderInvoiceHtml(inv: GstInvoice): string {
  const isIntra = inv.item.cgstRate > 0;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Tax Invoice — ${escHtml(inv.invoiceNumber)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #1e293b; margin: 0; padding: 32px 16px; }
    .invoice-card { max-width: 800px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0d5947; padding-bottom: 20px; }
    .brand-title { font-size: 24px; font-weight: 800; color: #0d5947; margin: 0; }
    .badge { display: inline-block; background: #ecfdf5; color: #065f46; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; text-transform: uppercase; margin-top: 6px; }
    .meta-table { font-size: 13px; line-height: 1.6; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 28px; }
    .section-title { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 8px; letter-spacing: 0.05em; }
    .details { font-size: 13px; line-height: 1.6; }
    .table-container { margin-top: 32px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { background: #f1f5f9; padding: 12px; text-align: left; font-weight: 600; color: #334155; }
    td { padding: 12px; border-top: 1px solid #e2e8f0; }
    .text-right { text-align: right; }
    .total-row { font-weight: 700; font-size: 14px; background: #f8fafc; }
    .notes { margin-top: 32px; padding: 16px; background: #f8fafc; border-radius: 8px; font-size: 12px; color: #64748b; line-height: 1.5; }
    .print-btn { background: #0d5947; color: white; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 600; cursor: pointer; float: right; margin-bottom: 20px; }
    @media print {
      body { background: white; padding: 0; }
      .invoice-card { box-shadow: none; border: none; padding: 0; }
      .print-btn { display: none; }
    }
  </style>
</head>
<body>
  <div style="max-width:800px;margin:0 auto;">
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="invoice-card">
    <div class="header">
      <div>
        <h1 class="brand-title">TaxSense AI</h1>
        <div style="font-size:12px;color:#64748b;margin-top:2px;">Operated by ${escHtml(inv.seller.legalName)}</div>
        <div class="badge">${inv.isB2B ? "TAX INVOICE (B2B — ITC ELIGIBLE)" : "TAX INVOICE (B2C)"}</div>
      </div>
      <div class="meta-table" style="text-align:right;">
        <div><strong>Invoice No:</strong> ${escHtml(inv.invoiceNumber)}</div>
        <div><strong>Date:</strong> ${escHtml(inv.invoiceDate)}</div>
        <div><strong>Order ID:</strong> ${escHtml(inv.orderId)}</div>
        <div><strong>Place of Supply:</strong> ${escHtml(inv.buyer.state)} (${escHtml(inv.buyer.stateCode)})</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <div class="section-title">Supplier (Billed By)</div>
        <div class="details">
          <strong>${escHtml(inv.seller.legalName)}</strong><br />
          ${escHtml(inv.seller.address)}<br />
          <strong>GSTIN:</strong> ${escHtml(inv.seller.gstin)}<br />
          <strong>PAN:</strong> ${escHtml(inv.seller.pan)} &nbsp;|&nbsp; <strong>CIN:</strong> ${escHtml(inv.seller.cin)}<br />
          State: ${escHtml(inv.seller.state)} (Code: ${escHtml(inv.seller.stateCode)})
        </div>
      </div>
      <div>
        <div class="section-title">Customer (Billed To)</div>
        <div class="details">
          <strong>${escHtml(inv.buyer.companyName || inv.buyer.name)}</strong><br />
          ${inv.buyer.companyName ? `Attn: ${escHtml(inv.buyer.name)}<br />` : ""}
          Email: ${escHtml(inv.buyer.email)}<br />
          ${inv.buyer.phone ? `Phone: ${escHtml(inv.buyer.phone)}<br />` : ""}
          ${inv.buyer.gstin ? `<strong>Buyer GSTIN:</strong> ${escHtml(inv.buyer.gstin)}<br />` : ""}
          State: ${escHtml(inv.buyer.state)} (Code: ${escHtml(inv.buyer.stateCode)})
        </div>
      </div>
    </div>

    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Description of Services</th>
            <th>SAC</th>
            <th class="text-right">Taxable Value (₹)</th>
            ${isIntra ? `<th class="text-right">CGST (9%)</th><th class="text-right">SGST (9%)</th>` : `<th class="text-right">IGST (18%)</th>`}
            <th class="text-right">Total Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>${escHtml(inv.item.description)}</strong>
              <div style="font-size:11px;color:#64748b;margin-top:4px;">Payment Mode: ${escHtml(inv.paymentMode)}</div>
            </td>
            <td>${escHtml(inv.item.sacCode)}</td>
            <td class="text-right">${inv.item.taxableAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
            ${
              isIntra
                ? `<td class="text-right">${inv.item.cgstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td><td class="text-right">${inv.item.sgstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>`
                : `<td class="text-right">${inv.item.igstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>`
            }
            <td class="text-right"><strong>${inv.item.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong></td>
          </tr>
          <tr class="total-row">
            <td colspan="${isIntra ? 4 : 3}" class="text-right">Total Invoice Value (INR):</td>
            <td class="text-right" style="color:#0d5947;">₹${inv.item.totalAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="notes">
      <strong>Statutory Declarations:</strong><br />
      1. Whether tax is payable on reverse charge basis: <strong>No</strong>.<br />
      2. This is an electronically generated tax invoice issued in accordance with the provisions of the Central Goods and Services Tax Act, 2017.<br />
      3. For any invoice queries or ITC reconciliation, reach out to <strong>${escHtml(inv.seller.email)}</strong> quoting invoice number ${escHtml(inv.invoiceNumber)}.
    </div>
  </div>
</body>
</html>`;
}
