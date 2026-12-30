import { describe, expect, it } from "vitest";
import { computeTurnoverReconciliation, type TurnoverReconInput } from "../src/lib/turnoverRecon";

describe("GSTR vs ITR Turnover Reconciliation Engine", () => {
  it("reconciles branch transfers, advances, and exempt income with zero variance", () => {
    const input: TurnoverReconInput = {
      financialYear: "2025-26",
      pan: "AAACL1234D",
      entityName: "Nexus Logistics Private Limited",
      turnoverPerProfitLoss: 50_000_000, // 5 Cr P&L
      turnoverPerGstr1: 58_500_000, // 5.85 Cr reported in GSTR-1
      turnoverPerGstr3b: 58_500_000,
      turnoverPerAis: 58_500_000,

      // Additions
      advancesReceivedForServices: 4_000_000, // +40L
      interStateBranchTransfers: 6_000_000, // +60L
      capitalAssetsGrossSaleValue: 500_000, // +5L
      recoveryOfExpensesNotChargedToPl: 0,

      // Deductions
      exemptNonGstSuppliesInPl: 1_200_000, // -12L interest
      unbilledRevenueRecognizedInPl: 500_000, // -5L
      financialCreditNotesIssued: 300_000, // -3L
      pureAgentReimbursements: 0,
    };

    // Expected computed: 50,000,000 + (4M + 6M + 0.5M) - (1.2M + 0.5M + 0.3M)
    // 50M + 10.5M - 2M = 58.5M
    const res = computeTurnoverReconciliation(input);

    expect(res.computedGstTurnover).toBe(58_500_000);
    expect(res.varianceGstr1VsComputed).toBe(0);
    expect(res.isFullyReconciled).toBe(true);
    expect(res.section143ObjectionDraft).toMatch(/clause \(a\)\(vi\) does not apply to returns for assessment years starting on or after 1 April 2018/);
    expect(res.section143ObjectionDraft).toContain("Ind AS 115");
  });

  it("flags unreconciled variance when figures do not match", () => {
    const input: TurnoverReconInput = {
      financialYear: "2025-26",
      pan: "AAACL1234D",
      entityName: "Nexus Logistics",
      turnoverPerProfitLoss: 10_000_000,
      turnoverPerGstr1: 15_000_000,
      turnoverPerGstr3b: 15_000_000,
      turnoverPerAis: 15_000_000,
      advancesReceivedForServices: 0,
      interStateBranchTransfers: 0,
      capitalAssetsGrossSaleValue: 0,
      recoveryOfExpensesNotChargedToPl: 0,
      exemptNonGstSuppliesInPl: 0,
      unbilledRevenueRecognizedInPl: 0,
      financialCreditNotesIssued: 0,
      pureAgentReimbursements: 0,
    };

    const res = computeTurnoverReconciliation(input);
    expect(res.isFullyReconciled).toBe(false);
    expect(res.varianceGstr1VsComputed).toBe(-5_000_000);
  });
});
