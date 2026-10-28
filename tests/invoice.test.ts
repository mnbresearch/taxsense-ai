import { describe, it, expect } from "vitest";
import { generateGstInvoice, renderInvoiceHtml, TAXSENSE_SELLER } from "../src/lib/invoice";

describe("GST Tax Invoice Generator", () => {
  it("generates intra-state invoice (Delhi to Delhi) with CGST 9% and SGST 9%", () => {
    const inv = generateGstInvoice({
      orderId: "ts_order_delhi_123",
      amount: 3999, // Pro yearly (tax inclusive)
      planLabel: "Pro (₹3,999/yr — paid online)",
      customerEmail: "delhi.user@example.com",
      customerStateCode: "07", // Delhi
    });

    expect(inv.seller.legalName).toBe(TAXSENSE_SELLER.legalName);
    expect(inv.seller.gstin).toBe(TAXSENSE_SELLER.gstin);
    expect(inv.item.sacCode).toBe("998313");
    expect(inv.item.grossAmount).toBe(3999);
    expect(inv.item.totalAmount).toBe(3999);
    expect(inv.item.cgstRate).toBe(9);
    expect(inv.item.sgstRate).toBe(9);
    expect(inv.item.igstRate).toBe(0);
    expect(inv.item.cgstAmount).toBeGreaterThan(0);
    expect(inv.item.sgstAmount).toBeGreaterThan(0);
    expect(inv.item.cgstAmount + inv.item.sgstAmount + inv.item.taxableAmount).toBeCloseTo(3999, 1);
  });

  it("generates inter-state invoice (Delhi to Karnataka/Maharashtra) with IGST 18%", () => {
    const inv = generateGstInvoice({
      orderId: "ts_order_blr_456",
      amount: 9999, // Business yearly
      planLabel: "Business (₹9,999/yr — paid online)",
      customerEmail: "blr.startup@example.com",
      customerStateCode: "29", // Karnataka
    });

    expect(inv.item.cgstRate).toBe(0);
    expect(inv.item.sgstRate).toBe(0);
    expect(inv.item.igstRate).toBe(18);
    expect(inv.item.igstAmount).toBeGreaterThan(0);
    expect(inv.item.taxableAmount + inv.item.igstAmount).toBeCloseTo(9999, 1);
  });

  it("records customer GSTIN and flags as B2B (ITC Eligible)", () => {
    const validGstin = "27AAACB1234F1Z5"; // Maharashtra B2B GSTIN
    const inv = generateGstInvoice({
      orderId: "ts_b2b_789",
      amount: 49999, // Enterprise yearly
      planLabel: "Enterprise (₹49,999/yr — paid online)",
      customerEmail: "cfo@enterpriseco.in",
      companyName: "Enterprise Co Pvt Ltd",
      customerGstin: validGstin,
    });

    expect(inv.isB2B).toBe(true);
    expect(inv.buyer.gstin).toBe(validGstin);
    expect(inv.buyer.companyName).toBe("Enterprise Co Pvt Ltd");
    expect(inv.buyer.stateCode).toBe("27");
  });

  it("renders valid HTML containing all statutory details", () => {
    const inv = generateGstInvoice({
      orderId: "ts_html_test",
      amount: 399,
      planLabel: "Pro monthly",
      customerEmail: "user@test.com",
    });
    const html = renderInvoiceHtml(inv);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(inv.invoiceNumber);
    expect(html).toContain("998313");
    expect(html).toContain(TAXSENSE_SELLER.gstin);
    expect(html).toContain("TaxSense AI");
    expect(html).toContain("Statutory Declarations");
  });

  it("escapes all user-supplied strings preventing HTML injection / XSS", () => {
    const inv = generateGstInvoice({
      orderId: "ts_xss_test",
      amount: 3999,
      planLabel: "Pro plan <script>alert(1)</script>",
      customerEmail: "user@test.com",
      customerName: "John <img src=x onerror=alert(2)> Doe",
      companyName: "Acme & Co <svg onload=alert(3)>",
    });
    const html = renderInvoiceHtml(inv);

    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).not.toContain("<img src=x onerror=alert(2)>");
    expect(html).not.toContain("<svg onload=alert(3)>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&lt;img src=x onerror=alert(2)&gt;");
  });
});
