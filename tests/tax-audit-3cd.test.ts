import { describe, expect, it } from "vitest";
import {
  evaluateMsmeInvoices,
  evaluateCashExpenditures,
  evaluateTdsDefaults,
  evaluateStatutoryLiabilities,
  calculateTaxAudit3Cd,
  type TaxAuditInput,
} from "../src/lib/taxAudit3cd";

describe("Form 3CD Tax Audit Engine", () => {
  it("MSME interest runs at the rate in force and stops at the year end", () => {
    const bill = { id: "i", supplierName: "A", supplierType: "micro" as const, invoiceAmount: 1_000_000, invoiceDate: "2026-02-13", hasWrittenAgreement: false };
    // Due 28 February 2026, Bank Rate 5.5%: 31 days to 31 March at 16.5%
    const unpaid = evaluateMsmeInvoices([bill]).ineligibleInterest;
    const later = evaluateMsmeInvoices([{ ...bill, actualPaymentDate: "2026-09-30" }]).ineligibleInterest;
    expect(unpaid).toBe(later);
    expect(unpaid).toBeGreaterThan(13_700);
    expect(unpaid).toBeLessThan(15_400);
  });

  it("the ₹10 crore audit limit is only for businesses with little cash", () => {
    const at = (grossTurnover: number, mostlyDigital?: boolean) => calculateTaxAudit3Cd({ financialYear: "2025-26", assessmentYear: "2026-27", entityName: "A", pan: "", entityType: "llp", grossTurnover, mostlyDigital, netProfitPerProfitLoss: 0, msmeInvoices: [], cashExpenditures: [], tdsDefaults: [], statutoryLiabilities: [], personalExpensesChargedToPl: 0, penaltiesAndFinesChargedToPl: 0, csrExpenditureChargedToPl: 0 }).isAuditMandatory;
    expect([at(42_500_000), at(42_500_000, true), at(100_000_001, true), at(10_000_000)]).toEqual([true, false, true, false]);
  });

  describe("Clause 43B(h): MSME Overdue Payments", () => {
    it("disallows delayed payment to micro enterprise unpaid by FY end", () => {
      const res = evaluateMsmeInvoices([
        {
          id: "1",
          supplierName: "Apex Tooling (Micro)",
          supplierType: "micro",
          invoiceAmount: 250_000,
          invoiceDate: "2026-01-10",
          hasWrittenAgreement: true,
          agreedDays: 30, // Due 2026-02-09
          actualPaymentDate: "2026-05-15", // Paid after FY end!
        },
      ]);
      expect(res.disallowedAmount).toBe(250_000);
      expect(res.overdueInvoices[0].isDisallowedCurrentYear).toBe(true);
      expect(res.ineligibleInterest).toBeGreaterThan(0);
    });

    it("does not disallow payment made within statutory limit (15 days without agreement)", () => {
      const res = evaluateMsmeInvoices([
        {
          id: "2",
          supplierName: "Bhavna Packaging (Small)",
          supplierType: "small",
          invoiceAmount: 180_000,
          invoiceDate: "2026-03-20",
          hasWrittenAgreement: false,
          actualPaymentDate: "2026-03-28", // Within 8 days (<=15)
        },
      ]);
      expect(res.disallowedAmount).toBe(0);
      expect(res.overdueInvoices[0].isDisallowedCurrentYear).toBe(false);
    });

    it("does not disallow payments to medium enterprises under 43B(h)", () => {
      const res = evaluateMsmeInvoices([
        {
          id: "3",
          supplierName: "Titan Forgings (Medium)",
          supplierType: "medium",
          invoiceAmount: 1_200_000,
          invoiceDate: "2026-01-01",
          hasWrittenAgreement: true,
          agreedDays: 60,
          actualPaymentDate: "2026-06-01",
        },
      ]);
      expect(res.disallowedAmount).toBe(0);
      expect(res.overdueInvoices[0].isDisallowedCurrentYear).toBe(false);
    });
  });

  describe("Clause 40A(3): Cash Payments Ceiling", () => {
    it("disallows cash payment exceeding ₹10,000", () => {
      const res = evaluateCashExpenditures([
        {
          id: "c1",
          payeeName: "Local Vendor",
          natureOfPayment: "Office repairs",
          amount: 25_000,
          paymentDate: "2025-11-12",
          isGoodsCarriage: false,
          coveredByRule6DD: false,
        },
      ]);
      expect(res.disallowedAmount).toBe(25_000);
      expect(res.breachedItems).toHaveLength(1);
    });

    it("respects higher ₹35,000 ceiling for goods carriage transport contractors", () => {
      const res = evaluateCashExpenditures([
        {
          id: "c2",
          payeeName: "National Freight Carrier",
          natureOfPayment: "Freight cartage",
          amount: 32_000, // Below 35,000
          paymentDate: "2025-12-05",
          isGoodsCarriage: true,
          coveredByRule6DD: false,
        },
        {
          id: "c3",
          payeeName: "Fast Track Logistics",
          natureOfPayment: "Truck hire",
          amount: 45_000, // Exceeds 35,000
          paymentDate: "2025-12-10",
          isGoodsCarriage: true,
          coveredByRule6DD: false,
        },
      ]);
      expect(res.disallowedAmount).toBe(45_000);
      expect(res.breachedItems).toHaveLength(1);
    });

    it("respects Rule 6DD statutory exemptions", () => {
      const res = evaluateCashExpenditures([
        {
          id: "c4",
          payeeName: "Kisan Mandi Producer",
          natureOfPayment: "Purchase of agricultural produce",
          amount: 80_000,
          paymentDate: "2026-02-14",
          isGoodsCarriage: false,
          coveredByRule6DD: true,
          rule6DdReason: "Rule 6DD(e) purchase of agricultural produce directly from cultivator",
        },
      ]);
      expect(res.disallowedAmount).toBe(0);
      expect(res.breachedItems).toHaveLength(0);
    });
  });

  describe("Clause 40(a)(ia): TDS Defaults (30% Disallowance)", () => {
    it("disallows 30% when TDS not deducted", () => {
      const res = evaluateTdsDefaults([
        {
          id: "t1",
          payeeName: "Legal Consultant",
          natureOfExpense: "Legal fees",
          section: "194J",
          amount: 200_000,
          tdsDeductible: 20_000,
          tdsDeducted: 0,
          tdsPaidToGovt: 0,
          returnDueDate: "2026-10-31",
        },
      ]);
      expect(res.disallowedAmount).toBe(60_000); // 30% of 200,000
      expect(res.breachedItems).toHaveLength(1);
    });

    it("disallows 30% when TDS deducted but deposited after return filing due date", () => {
      const res = evaluateTdsDefaults([
        {
          id: "t2",
          payeeName: "Cloud Services India",
          natureOfExpense: "Technical services",
          section: "194J",
          amount: 500_000,
          tdsDeductible: 10_000,
          tdsDeducted: 10_000,
          tdsPaidToGovt: 10_000,
          returnDueDate: "2026-10-31",
          dateOfDepositWithGovt: "2026-11-15", // After 31 Oct!
        },
      ]);
      expect(res.disallowedAmount).toBe(150_000); // 30% of 500,000
    });
  });

  describe("Clause 26: Section 43B Unpaid Dues", () => {
    it("disallows statutory dues unpaid on or before return filing due date", () => {
      const res = evaluateStatutoryLiabilities([
        {
          id: "s1",
          head: "GST",
          amountPayableAsOnMarch31: 300_000,
          paidBeforeDueDate139: 200_000,
          paidAfterDueDate: 100_000,
          unpaidAmount: 100_000,
          dueDate139: "2026-10-31",
        },
      ]);
      expect(res.disallowedAmount).toBe(100_000);
    });
  });

  describe("Master Form 3CD Computation & Audit Qualifications", () => {
    it("computes complete business income adjustments and produces audit qualifications", () => {
      const input: TaxAuditInput = {
        financialYear: "2025-26",
        assessmentYear: "2026-27",
        entityName: "Sterling Precision Engineering LLP",
        pan: "AALFS1234F",
        entityType: "llp",
        grossTurnover: 45_000_000,
        netProfitPerProfitLoss: 3_500_000,
        msmeInvoices: [
          {
            id: "m1",
            supplierName: "Micro Fasteners",
            supplierType: "micro",
            invoiceAmount: 150_000,
            invoiceDate: "2026-01-15",
            hasWrittenAgreement: true,
            agreedDays: 45,
            actualPaymentDate: "2026-05-10",
          },
        ],
        cashExpenditures: [
          {
            id: "c1",
            payeeName: "Machinery Mover",
            natureOfPayment: "Site shifting",
            amount: 22_000,
            paymentDate: "2025-10-10",
            isGoodsCarriage: false,
            coveredByRule6DD: false,
          },
        ],
        tdsDefaults: [
          {
            id: "t1",
            payeeName: "Marketing Consultant",
            natureOfExpense: "Social media marketing",
            section: "194C",
            amount: 100_000,
            tdsDeductible: 2_000,
            tdsDeducted: 0,
            tdsPaidToGovt: 0,
            returnDueDate: "2026-10-31",
          },
        ],
        statutoryLiabilities: [
          {
            id: "s1",
            head: "Provident_Fund",
            amountPayableAsOnMarch31: 50_000,
            paidBeforeDueDate139: 0,
            paidAfterDueDate: 50_000,
            unpaidAmount: 50_000,
            dueDate139: "2026-10-31",
          },
        ],
        personalExpensesChargedToPl: 40_000,
        penaltiesAndFinesChargedToPl: 15_000,
        csrExpenditureChargedToPl: 100_000,
      };

      const result = calculateTaxAudit3Cd(input);

      // Check disallowances:
      // MSME 43B(h): 150,000 + compound interest
      // Cash 40A(3): 22,000
      // TDS 40(a)(ia): 30% of 100,000 = 30,000
      // Stat 43B: 50,000
      // Inadmissible 37: 40,000 + 15,000 + 100,000 = 155,000
      expect(result.msmeClause43BhDisallowance).toBe(150_000);
      expect(result.cashDisallowance40A3).toBe(22_000);
      expect(result.tdsDisallowance40a_ia).toBe(30_000);
      expect(result.statutoryDisallowance43B).toBe(50_000);
      expect(result.inadmissibleGeneral37).toBe(155_000);

      expect(result.taxableIncomeFromBusiness).toBeGreaterThan(result.netProfitBeforeAdjustments);
      expect(result.auditQualifications.length).toBeGreaterThanOrEqual(4);
      expect(result.clauses.some((c) => c.section2025 === "Sec. 37(2)(g)")).toBe(true);
    });
  });
});
