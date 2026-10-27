import { describe, it, expect } from "vitest";
import {
  TDS_STATUTORY_REGISTRY,
  validateTdsTransaction,
  computeTdsLateFiling,
} from "../src/lib/tdsCompliance";

describe("Enterprise TDS Compliance & 194T Suite", () => {
  it("registry includes new Section 194T for partner payments at 10%", () => {
    const s194T = TDS_STATUTORY_REGISTRY["194T"];
    expect(s194T).toBeDefined();
    expect(s194T.section).toBe("194T");
    expect(s194T.standardRatePct).toBe(10);
    expect(s194T.thresholdAnnual).toBe(20_000);
    expect(s194T.form).toBe("26Q");
  });

  it("registry includes Section 194H at the reduced 2% rate", () => {
    const s194H = TDS_STATUTORY_REGISTRY["194H"];
    expect(s194H.standardRatePct).toBe(2);
    expect(s194H.thresholdAnnual).toBe(15_000);
  });

  it("registry includes Section 194Q purchase of goods at 0.1% above ₹50L", () => {
    const s194Q = TDS_STATUTORY_REGISTRY["194Q"];
    expect(s194Q.standardRatePct).toBe(0.1);
    expect(s194Q.thresholdAnnual).toBe(5_000_000);
  });

  it("flags Section 206AA rate escalation (20%) when PAN is invalid or missing", () => {
    const issues = validateTdsTransaction({
      id: "tx_1",
      payeeName: "Apex Contractors",
      payeePan: "INVALID_PAN",
      sectionCode: "194C_CORP", // Normally 2%
      amountPaid: 500_000,
      tdsDeducted: 10_000, // Deducted only 2%
    });
    expect(issues.length).toBeGreaterThan(0);
    const panIssue = issues.find((i) => i.code === "MISSING_PAN");
    expect(panIssue).toBeDefined();
    expect(panIssue!.message).toContain("20%");
  });

  it("flags under-deduction when valid PAN is present but deduction is below statutory rate", () => {
    const issues = validateTdsTransaction({
      id: "tx_2",
      payeeName: "Legal Minds LLP",
      payeePan: "AAFFA1234F",
      sectionCode: "194J_PROF", // Standard rate 10%
      amountPaid: 200_000,
      tdsDeducted: 4_000, // Shortfall (expected 20k)
    });
    expect(issues.length).toBe(1);
    expect(issues[0].code).toBe("UNDER_DEDUCTION");
    expect(issues[0].message).toContain("Shortfall");
  });

  it("calculates Section 234E late fee of ₹200 per day capped at total TDS amount", () => {
    const dueDate = new Date("2025-07-31T23:59:59Z");
    const filingDate = new Date(dueDate.getTime() + 15 * 86_400_000); // 15 days late
    const late = computeTdsLateFiling({
      quarter: "Q1",
      filingYear: 2025,
      actualFilingDate: filingDate,
      totalTdsAmount: 50_000,
    });
    expect(late.daysDelayed).toBe(15);
    expect(late.lateFee234E).toBe(15 * 200); // ₹3,000
    expect(late.potentialPenalty271H).toBe(false);
  });

  it("caps Section 234E late fee at total TDS amount in return", () => {
    const dueDate = new Date("2025-07-31T23:59:59Z");
    const filingDate = new Date(dueDate.getTime() + 100 * 86_400_000); // 100 days = ₹20,000 fee
    const late = computeTdsLateFiling({
      quarter: "Q1",
      filingYear: 2025,
      actualFilingDate: filingDate,
      totalTdsAmount: 5_000, // Total TDS is only ₹5,000
    });
    expect(late.lateFee234E).toBe(5_000); // Capped at ₹5,000
  });

  it("flags Section 271H penalty risk when delay exceeds 365 days", () => {
    const dueDate = new Date("2025-07-31T23:59:59Z");
    const filingDate = new Date(dueDate.getTime() + 400 * 86_400_000); // > 1 year
    const late = computeTdsLateFiling({
      quarter: "Q1",
      filingYear: 2025,
      actualFilingDate: filingDate,
      totalTdsAmount: 100_000,
    });
    expect(late.potentialPenalty271H).toBe(true);
    expect(late.summary).toContain("271H");
  });
});
