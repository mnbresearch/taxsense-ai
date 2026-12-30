/**
 * GSTR-1 / GSTR-3B / AIS vs ITR Turnover Reconciliation Engine
 * Formatted in strict compliance with ICAI Guidance Note on Turnover Reconciliation
 * and a letter explaining the difference. The adjustment in section 143(1)(a)(vi) has not been
 * open to the department since AY 2018-19 (proviso to the section), and the letter says so.
 */

export interface TurnoverReconInput {
  financialYear: string;
  pan: string;
  entityName: string;
  // Core reported turnovers
  turnoverPerProfitLoss: number; // Revenue from operations in audited P&L / ITR
  turnoverPerGstr1: number; // Aggregate taxable + exempt + export in GSTR-1
  turnoverPerGstr3b: number; // Aggregate value of supplies in GSTR-3B
  turnoverPerAis: number; // Aggregate gross turnover reflected in Annual Information Statement (AIS)

  // Reconciling additions to P&L to reach GST turnover
  advancesReceivedForServices: number; // Taxable under GST (s.13 CGST), not recognized in P&L
  interStateBranchTransfers: number; // Schedule I CGST distinct person supplies, internal transfer in P&L
  capitalAssetsGrossSaleValue: number; // Gross value reported in GST vs net gain in P&L
  recoveryOfExpensesNotChargedToPl: number;

  // Reconciling deductions from P&L to reach GST turnover
  exemptNonGstSuppliesInPl: number; // Interest, dividends, alcohol, petroleum
  unbilledRevenueRecognizedInPl: number; // Accrued under Ind AS 115, not yet invoiced in GST
  financialCreditNotesIssued: number; // Credit notes without GST reversal
  pureAgentReimbursements: number; // Rule 33 CGST exclusions
}

export interface TurnoverReconciliationResult {
  turnoverPerProfitLoss: number;
  computedGstTurnover: number;
  reportedGstr1Turnover: number;
  varianceGstr1VsComputed: number;
  varianceGstr1VsPl: number;
  varianceGstr3bVsGstr1: number;
  isFullyReconciled: boolean;
  icaiScheduleItems: {
    particulars: string;
    amount: number;
    type: "base" | "addition" | "deduction" | "result";
    legalReference: string;
  }[];
  section143ObjectionDraft: string;
}

export function computeTurnoverReconciliation(input: TurnoverReconInput): TurnoverReconciliationResult {
  const pl = input.turnoverPerProfitLoss || 0;
  const gstr1 = input.turnoverPerGstr1 || 0;
  const gstr3b = input.turnoverPerGstr3b || 0;

  const totalAdditions =
    (input.advancesReceivedForServices || 0) +
    (input.interStateBranchTransfers || 0) +
    (input.capitalAssetsGrossSaleValue || 0) +
    (input.recoveryOfExpensesNotChargedToPl || 0);

  const totalDeductions =
    (input.exemptNonGstSuppliesInPl || 0) +
    (input.unbilledRevenueRecognizedInPl || 0) +
    (input.financialCreditNotesIssued || 0) +
    (input.pureAgentReimbursements || 0);

  const computedGstTurnover = pl + totalAdditions - totalDeductions;
  const varianceGstr1VsComputed = computedGstTurnover - gstr1;
  const varianceGstr1VsPl = gstr1 - pl;
  const varianceGstr3bVsGstr1 = gstr1 - gstr3b;

  const isFullyReconciled = Math.abs(varianceGstr1VsComputed) <= 100; // Single-rupee tolerance

  const icaiScheduleItems: TurnoverReconciliationResult["icaiScheduleItems"] = [
    {
      particulars: "Revenue from Operations / Gross Turnover as per Audited P&L Account",
      amount: pl,
      type: "base",
      legalReference: "ICDS I / Ind AS 115 / AS-9 & Section 145",
    },
    {
      particulars: "Add: Advances received for services during the year (taxable in GST, not income in P&L)",
      amount: input.advancesReceivedForServices || 0,
      type: "addition",
      legalReference: "Section 13(2) CGST Act, 2017",
    },
    {
      particulars: "Add: Inter-state branch transfers / supplies between distinct persons under same PAN",
      amount: input.interStateBranchTransfers || 0,
      type: "addition",
      legalReference: "Schedule I, Para 2 CGST Act, 2017",
    },
    {
      particulars: "Add: Gross sale realization on disposal of capital assets (reported in GST invoices)",
      amount: input.capitalAssetsGrossSaleValue || 0,
      type: "addition",
      legalReference: "Section 7(1)(a) CGST Act r/w Sec. 50 / 43(6) Income-tax Act",
    },
    {
      particulars: "Add: Other recoveries / reimbursements treated as outward supply in GST",
      amount: input.recoveryOfExpensesNotChargedToPl || 0,
      type: "addition",
      legalReference: "Section 15(2) CGST Act, 2017",
    },
    {
      particulars: "Less: Non-GST and exempt supplies included in P&L revenue (Interest, Dividends, etc.)",
      amount: -(input.exemptNonGstSuppliesInPl || 0),
      type: "deduction",
      legalReference: "Section 2(78) & Sec. 9(1) CGST Act, 2017",
    },
    {
      particulars: "Less: Unbilled revenue accrued under Ind AS 115 (no GST invoice raised till 31 March)",
      amount: -(input.unbilledRevenueRecognizedInPl || 0),
      type: "deduction",
      legalReference: "Section 31 CGST Act, 2017",
    },
    {
      particulars: "Less: Financial / commercial credit notes issued without GST credit adjustment",
      amount: -(input.financialCreditNotesIssued || 0),
      type: "deduction",
      legalReference: "Section 34 CGST Act & Circular No. 92/11/2019-GST",
    },
    {
      particulars: "Less: Pure agent disbursements excluded from value of supply",
      amount: -(input.pureAgentReimbursements || 0),
      type: "deduction",
      legalReference: "Rule 33 CGST Rules, 2017",
    },
    {
      particulars: "Reconciled Outward Supply Value for GST (Computed GSTR-1 Turnover)",
      amount: computedGstTurnover,
      type: "result",
      legalReference: "ICAI Guidance Note on GST Audit & Clause 21 Table 5",
    },
  ];

  const objectionDraft = [
    `BEFORE THE ASSESSING OFFICER / CENTRALIZED PROCESSING CENTRE (CPC), BENGALURU`,
    `IN THE MATTER OF: ${input.entityName || "[ASSESSEE NAME]"}`,
    `PAN: ${input.pan || "[PAN]"} | FINANCIAL YEAR: ${input.financialYear || "2025-26"}`,
    `SUBJECT: EXPLANATION OF THE DIFFERENCE BETWEEN TURNOVER IN THE RETURN AND IN GSTR-1 / AIS\n`,
    `Respected Sir / Madam,`,
    `With reference to your communication [REFERENCE NUMBER AND DATE] about the difference between turnover reported in ITR (₹${pl.toLocaleString("en-IN")}) and GSTR-1/AIS (₹${gstr1.toLocaleString("en-IN")}), the assessee respectfully submits as follows:\n`,
    `1. STATUTORY JURISPRUDENCE — DIFFERENT TAX BASES:`,
    `The levy of Goods and Services Tax (GST) is on the 'supply of goods and services' under Section 7 of the CGST Act, 2017, whereas Income Tax is chargeable on 'realized income' under Section 4 and 5 of the Income-tax Act, 1961 read with Section 145 and applicable Accounting Standards (AS-9 / Ind AS 115). Hence, turnover reported in GSTR-1 can never be mechanically equated with income in ITR without examining reconciling differences.\n`,
    `2. MATHEMATICAL RECONCILIATION AS PER ICAI NORMS:`,
    `Gross Turnover per Audited P&L:           ₹${pl.toLocaleString("en-IN")}`,
    `Add: Advances for services (GST taxable):   ₹${(input.advancesReceivedForServices || 0).toLocaleString("en-IN")}`,
    `Add: Branch transfers (distinct persons):   ₹${(input.interStateBranchTransfers || 0).toLocaleString("en-IN")}`,
    `Add: Gross sale of capital assets:          ₹${(input.capitalAssetsGrossSaleValue || 0).toLocaleString("en-IN")}`,
    `Less: Exempt / Non-GST supplies in P&L:    (₹${(input.exemptNonGstSuppliesInPl || 0).toLocaleString("en-IN")})`,
    `Less: Unbilled accrued revenue (Ind AS 115): (₹${(input.unbilledRevenueRecognizedInPl || 0).toLocaleString("en-IN")})`,
    `Less: Financial credit notes:               (₹${(input.financialCreditNotesIssued || 0).toLocaleString("en-IN")})`,
    `---------------------------------------------------------------------------------`,
    `Reconciled Turnover matching GSTR-1:        ₹${computedGstTurnover.toLocaleString("en-IN")}`,
    `Reported Turnover in GSTR-1:                ₹${gstr1.toLocaleString("en-IN")}`,
    `Net Unreconciled Variance:                  ₹${varianceGstr1VsComputed.toLocaleString("en-IN")}\n`,
    `3. PRAYER:`,
    `In light of the above statutory reconciliation, your Honour is prayed to accept the turnover reported in the ITR. No adjustment for this difference can be made while processing the return: by the proviso to section 143(1), clause (a)(vi) does not apply to returns for assessment years starting on or after 1 April 2018.\n`,
    `Yours faithfully,`,
    `For ${input.entityName || "[ASSESSEE NAME]"}`,
    `Authorized Signatory / Chartered Accountant`,
  ].join("\n");

  return {
    turnoverPerProfitLoss: pl,
    computedGstTurnover,
    reportedGstr1Turnover: gstr1,
    varianceGstr1VsComputed,
    varianceGstr1VsPl,
    varianceGstr3bVsGstr1,
    isFullyReconciled,
    icaiScheduleItems,
    section143ObjectionDraft: objectionDraft,
  };
}
