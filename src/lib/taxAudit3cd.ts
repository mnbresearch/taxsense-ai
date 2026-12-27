/**
 * Form 3CD Tax Audit Engine & Clause Disallowance Analyzer (AY 2026-27 & TY 2026-27)
 * Implements deterministic statutory computations and audit observations for
 * Section 44AB of Income-tax Act, 1961 and Sections 58/59 of Income-tax Act, 2025.
 */

import { indiaToday, msmedInterest } from "./bankRate";

export interface MsmeInvoice {
  id: string;
  supplierName: string;
  supplierType: "micro" | "small" | "medium";
  invoiceAmount: number;
  invoiceDate: string; // YYYY-MM-DD
  paymentDueDate?: string; // If agreement exists, max 45 days; if no agreement, 15 days
  actualPaymentDate?: string; // YYYY-MM-DD, or empty if unpaid
  hasWrittenAgreement: boolean;
  agreedDays?: number; // Capped at 45 days statutory max
}

export interface CashExpenditureItem {
  id: string;
  payeeName: string;
  natureOfPayment: string;
  amount: number;
  paymentDate: string;
  isGoodsCarriage: boolean; // limit is ₹35,000 instead of ₹10,000
  coveredByRule6DD: boolean;
  rule6DdReason?: string;
}

export interface TdsDefaultItem {
  id: string;
  payeeName: string;
  natureOfExpense: string;
  section: string; // e.g. 194C, 194J, 194H, 194I
  amount: number;
  tdsDeductible: number;
  tdsDeducted: number;
  tdsPaidToGovt: number;
  dateOfPayment?: string;
  returnDueDate: string; // e.g. 2026-10-31
  dateOfDepositWithGovt?: string;
}

export interface StatutoryLiabilityItem {
  id: string;
  head: "GST" | "Provident_Fund" | "ESI" | "Bonus_Commission" | "Bank_Interest" | "Leave_Encashment";
  amountPayableAsOnMarch31: number;
  paidBeforeDueDate139: number;
  paidAfterDueDate: number;
  unpaidAmount: number;
  dueDate139: string;
}

export interface TaxAuditInput {
  financialYear: string;
  assessmentYear: string;
  entityName: string;
  pan: string;
  entityType: "proprietorship" | "partnership" | "llp" | "private_limited" | "public_limited";
  grossTurnover: number;
  /** Cash is 5% or less of receipts and of payments. Left out: the ₹1 crore limit applies. */
  mostlyDigital?: boolean;
  netProfitPerProfitLoss: number;
  msmeInvoices: MsmeInvoice[];
  cashExpenditures: CashExpenditureItem[];
  tdsDefaults: TdsDefaultItem[];
  statutoryLiabilities: StatutoryLiabilityItem[];
  personalExpensesChargedToPl: number;
  penaltiesAndFinesChargedToPl: number;
  csrExpenditureChargedToPl: number;
}

export interface ClauseDisallowanceSummary {
  clauseNumber: string;
  clauseTitle: string;
  section1961: string;
  section2025: string;
  disallowedAmount: number;
  statutoryNote: string;
  auditObservation: string;
}

export interface TaxAuditReportResult {
  isAuditMandatory: boolean;
  turnoverLimit: number;
  netProfitBeforeAdjustments: number;
  totalDisallowances: number;
  taxableIncomeFromBusiness: number;
  clauses: ClauseDisallowanceSummary[];
  msmeClause43BhDisallowance: number;
  msmeDelayedInterestSection23: number;
  cashDisallowance40A3: number;
  tdsDisallowance40a_ia: number;
  statutoryDisallowance43B: number;
  inadmissibleGeneral37: number;
  auditQualifications: string[];
}

/**
 * Computes MSME delayed payment disallowance under Section 43B(h) / Section 57(h)
 * and mandatory compound interest under Section 16 of MSMED Act (disallowed u/s 23).
 */
export function evaluateMsmeInvoices(
  invoices: MsmeInvoice[],
  fyEnd: string = "2026-03-31"
): {
  disallowedAmount: number;
  ineligibleInterest: number;
  overdueInvoices: Array<MsmeInvoice & { daysDelayed: number; statutoryDueDate: string; isDisallowedCurrentYear: boolean }>;
} {
  let disallowedAmount = 0;
  let ineligibleInterest = 0;

  const overdueInvoices = invoices.map((inv) => {
    // Medium enterprises are NOT covered by Section 43B(h) (only Micro and Small)
    if (inv.supplierType === "medium") {
      return {
        ...inv,
        daysDelayed: 0,
        statutoryDueDate: "N/A (Medium enterprise excluded from 43B(h))",
        isDisallowedCurrentYear: false,
      };
    }

    const invDate = new Date(inv.invoiceDate);
    // Statutory allowable credit period: 15 days without agreement, capped at 45 days with agreement
    const maxDays = inv.hasWrittenAgreement ? Math.min(inv.agreedDays ?? 45, 45) : 15;
    const statutoryDueDateObj = new Date(invDate);
    statutoryDueDateObj.setUTCDate(statutoryDueDateObj.getUTCDate() + maxDays);
    const statutoryDueDate = statutoryDueDateObj.toISOString().slice(0, 10);

    const actualDateObj = inv.actualPaymentDate ? new Date(inv.actualPaymentDate) : null;
    const isPaid = !!actualDateObj;
    const paidAfterDueDate = isPaid && actualDateObj > statutoryDueDateObj;
    const unpaidByFyEnd = !isPaid || actualDateObj > new Date(fyEnd);

    // Section 43B(h) disallowance triggers if:
    // 1. Payment was NOT made within statutory due date (15/45 days)
    // 2. AND was outstanding / paid after FY end (31st March)
    // Note: Proviso to 43B (filing due date) explicitly does NOT apply to 43B(h)!
    // A bill unpaid at the year end but still inside its 15 or 45 days is not disallowed.
    const pastDue = isPaid ? paidAfterDueDate : statutoryDueDate < indiaToday();
    const isDisallowedCurrentYear = pastDue && unpaidByFyEnd;

    let daysDelayed = 0;
    if (!isPaid) {
      const today = new Date();
      daysDelayed = Math.max(0, Math.floor((today.getTime() - statutoryDueDateObj.getTime()) / 86400000));
    } else if (paidAfterDueDate) {
      daysDelayed = Math.max(0, Math.floor((actualDateObj.getTime() - statutoryDueDateObj.getTime()) / 86400000));
    }

    if (isDisallowedCurrentYear) {
      disallowedAmount += inv.invoiceAmount;
    }

    // Section 16 interest for this year: from the due date to payment, or to the year end if that came first.
    const until = [inv.actualPaymentDate?.slice(0, 10) ?? indiaToday(), fyEnd].sort()[0];
    ineligibleInterest += Math.round(msmedInterest(inv.invoiceAmount, statutoryDueDate, until));

    return {
      ...inv,
      daysDelayed,
      statutoryDueDate,
      isDisallowedCurrentYear,
    };
  });

  return { disallowedAmount, ineligibleInterest, overdueInvoices };
}

/**
 * Computes Cash Expenditure Disallowance under Section 40A(3) / Section 55(3)
 */
export function evaluateCashExpenditures(items: CashExpenditureItem[]): {
  disallowedAmount: number;
  breachedItems: CashExpenditureItem[];
} {
  let disallowedAmount = 0;
  const breachedItems: CashExpenditureItem[] = [];

  for (const item of items) {
    if (item.coveredByRule6DD) continue; // Exempted under Rule 6DD

    const limit = item.isGoodsCarriage ? 35_000 : 10_000;
    if (item.amount > limit) {
      disallowedAmount += item.amount; // 100% disallowed
      breachedItems.push(item);
    }
  }

  return { disallowedAmount, breachedItems };
}

/**
 * Computes TDS Defaults under Section 40(a)(ia) / Section 54(a)(ia) (30% disallowance)
 */
export function evaluateTdsDefaults(items: TdsDefaultItem[]): {
  disallowedAmount: number;
  breachedItems: Array<TdsDefaultItem & { disallowance: number; reason: string }>;
} {
  let disallowedAmount = 0;
  const breachedItems: Array<TdsDefaultItem & { disallowance: number; reason: string }> = [];

  for (const item of items) {
    // Case 1: Tax deductible but not deducted at all
    if (item.tdsDeducted < item.tdsDeductible) {
      const disallowance = Math.round(item.amount * 0.30);
      disallowedAmount += disallowance;
      breachedItems.push({
        ...item,
        disallowance,
        reason: "TDS not deducted on expenditure (30% disallowed u/s 40(a)(ia))",
      });
      continue;
    }

    // Case 2: Tax deducted during the FY, but not deposited on or before the due date u/s 139(1)
    if (item.tdsDeducted >= item.tdsDeductible) {
      const returnDueDate = new Date(item.returnDueDate);
      const depositDate = item.dateOfDepositWithGovt ? new Date(item.dateOfDepositWithGovt) : null;

      if (!depositDate || depositDate > returnDueDate) {
        const disallowance = Math.round(item.amount * 0.30);
        disallowedAmount += disallowance;
        breachedItems.push({
          ...item,
          disallowance,
          reason: "TDS deducted but not deposited on or before s.139(1) due date (30% disallowed)",
        });
      }
    }
  }

  return { disallowedAmount, breachedItems };
}

/**
 * Computes Statutory Liabilities Disallowance under Section 43B / Section 57
 */
export function evaluateStatutoryLiabilities(items: StatutoryLiabilityItem[]): {
  disallowedAmount: number;
  unpaidItems: StatutoryLiabilityItem[];
} {
  let disallowedAmount = 0;
  const unpaidItems: StatutoryLiabilityItem[] = [];

  for (const item of items) {
    // In Section 43B, deductions are allowed if paid on or before the due date u/s 139(1)
    const unpaid = item.unpaidAmount || (item.amountPayableAsOnMarch31 - item.paidBeforeDueDate139);
    if (unpaid > 0) {
      disallowedAmount += unpaid;
      unpaidItems.push(item);
    }
  }

  return { disallowedAmount, unpaidItems };
}

/**
 * Master Form 3CD Tax Audit Suite calculation
 */
export function calculateTaxAudit3Cd(input: TaxAuditInput): TaxAuditReportResult {
  const clauses: ClauseDisallowanceSummary[] = [];
  const auditQualifications: string[] = [];

  // 1. Audit Applicability Check
  // ₹10 crore when cash is 5% or less of receipts and of payments; otherwise ₹1 crore
  const turnoverLimit = input.mostlyDigital ? 100_000_000 : 10_000_000;
  const isAuditMandatory = input.grossTurnover > turnoverLimit;

  // 2. Clause 43B(h): MSME Overdue Payments
  const msmeEval = evaluateMsmeInvoices(input.msmeInvoices);
  if (msmeEval.disallowedAmount > 0) {
    clauses.push({
      clauseNumber: "Clause 22 / 26 / 43B(h)",
      clauseTitle: "Payments to Micro & Small Enterprises beyond MSMED Act limits",
      section1961: "Sec. 43B(h) r/w Sec. 15 MSMED Act",
      section2025: "Sec. 57(h)",
      disallowedAmount: msmeEval.disallowedAmount,
      statutoryNote:
        "Proviso to Section 43B does NOT apply. Payments made after 15/45 days and unpaid as on 31st March are strictly disallowed in the current assessment year.",
      auditObservation: `The assessee has failed to make payment of ₹${msmeEval.disallowedAmount.toLocaleString("en-IN")} to Micro/Small enterprise suppliers within the statutory limit of 15/45 days as mandated by Section 15 of the MSMED Act, 2006. The same is inadmissible and added back to business income under Section 43B(h).`,
    });
    auditQualifications.push(
      `Disallowance of ₹${msmeEval.disallowedAmount.toLocaleString("en-IN")} under Section 43B(h) for delayed MSME payments.`
    );
  }

  // Section 23 MSMED Act interest disallowance
  if (msmeEval.ineligibleInterest > 0) {
    clauses.push({
      clauseNumber: "Clause 22(iv)",
      clauseTitle: "Interest payable under MSMED Act (Section 16) disallowed u/s 23",
      section1961: "Sec. 23 MSMED Act r/w Sec. 37(1) & 40(a)(iib)",
      section2025: "Sec. 52(1) & 54",
      disallowedAmount: msmeEval.ineligibleInterest,
      statutoryNote:
        "Interest payable or paid under Section 16 of MSMED Act is expressly prohibited as deductible expenditure under Section 23 of the MSMED Act.",
      auditObservation: `Compound interest of ₹${msmeEval.ineligibleInterest.toLocaleString("en-IN")} payable u/s 16 of the MSMED Act is inadmissible under Section 23 of the MSMED Act.`,
    });
  }

  // 3. Clause 40A(3): Cash Payments exceeding ₹10,000 / ₹35,000
  const cashEval = evaluateCashExpenditures(input.cashExpenditures);
  if (cashEval.disallowedAmount > 0) {
    clauses.push({
      clauseNumber: "Clause 21(d)",
      clauseTitle: "Disallowance for Cash Expenditure exceeding statutory ceiling",
      section1961: "Sec. 40A(3) r/w Rule 6DD",
      section2025: "Sec. 55(3)",
      disallowedAmount: cashEval.disallowedAmount,
      statutoryNote:
        "100% of expenditure incurred in cash exceeding ₹10,000 per person per day (₹35,000 for transport operators) is disallowed.",
      auditObservation: `Payments aggregating to ₹${cashEval.disallowedAmount.toLocaleString("en-IN")} were made in cash in excess of the limits prescribed under Section 40A(3) without falling under any exceptions in Rule 6DD.`,
    });
    auditQualifications.push(
      `Disallowance of ₹${cashEval.disallowedAmount.toLocaleString("en-IN")} under Section 40A(3) for cash payments exceeding ₹10,000.`
    );
  }

  // 4. Clause 40(a)(ia): TDS Non-Deduction / Non-Payment
  const tdsEval = evaluateTdsDefaults(input.tdsDefaults);
  if (tdsEval.disallowedAmount > 0) {
    clauses.push({
      clauseNumber: "Clause 21(b) / 34(a)",
      clauseTitle: "30% Disallowance on payments to residents due to TDS defaults",
      section1961: "Sec. 40(a)(ia)",
      section2025: "Sec. 54(a)(ia)",
      disallowedAmount: tdsEval.disallowedAmount,
      statutoryNote:
        "30% of expenditure on which tax was not deducted or not deposited on or before the due date u/s 139(1) is disallowed.",
      auditObservation: `Tax was either not deducted or deducted but not remitted before the return filing due date u/s 139(1) on payments to residents. Accordingly, 30% thereof amounting to ₹${tdsEval.disallowedAmount.toLocaleString("en-IN")} is disallowed under Section 40(a)(ia).`,
    });
    auditQualifications.push(
      `Disallowance of ₹${tdsEval.disallowedAmount.toLocaleString("en-IN")} under Section 40(a)(ia) for TDS default.`
    );
  }

  // 5. Clause 26: Section 43B Unpaid Statutory Liabilities
  const statEval = evaluateStatutoryLiabilities(input.statutoryLiabilities);
  if (statEval.disallowedAmount > 0) {
    clauses.push({
      clauseNumber: "Clause 26",
      clauseTitle: "Statutory liabilities & employee dues unpaid before s.139(1) due date",
      section1961: "Sec. 43B",
      section2025: "Sec. 57",
      disallowedAmount: statEval.disallowedAmount,
      statutoryNote:
        "Statutory taxes (GST/PF/ESI) and employee bonus unpaid on or before Section 139(1) return filing due date are disallowed.",
      auditObservation: `Statutory dues of ₹${statEval.disallowedAmount.toLocaleString("en-IN")} remain unpaid on or before the due date specified under Section 139(1) of the Income-tax Act and are disallowed under Section 43B.`,
    });
    auditQualifications.push(
      `Disallowance of ₹${statEval.disallowedAmount.toLocaleString("en-IN")} under Section 43B for unpaid statutory dues.`
    );
  }

  // 6. General Inadmissible Expenses under Section 37(1) / Section 52(1)
  const generalInadmissible =
    (input.personalExpensesChargedToPl || 0) +
    (input.penaltiesAndFinesChargedToPl || 0) +
    (input.csrExpenditureChargedToPl || 0);

  if (generalInadmissible > 0) {
    clauses.push({
      clauseNumber: "Clause 21(a)",
      clauseTitle: "Inadmissible general expenses (Personal, Penalties & CSR)",
      section1961: "Sec. 37(1) Explanations 1, 2 & 3",
      section2025: "Sec. 52(1)",
      disallowedAmount: generalInadmissible,
      statutoryNote:
        "Personal expenses, fines/penalties for infringement of any law, and CSR expenses are non-deductible by law.",
      auditObservation: `Expenditure charged to Profit & Loss account includes ₹${(input.personalExpensesChargedToPl || 0).toLocaleString("en-IN")} of personal expenses, ₹${(input.penaltiesAndFinesChargedToPl || 0).toLocaleString("en-IN")} of penalties/fines, and ₹${(input.csrExpenditureChargedToPl || 0).toLocaleString("en-IN")} of CSR expenditure, which are inadmissible under Section 37(1).`,
    });
  }

  const totalDisallowances = clauses.reduce((acc, c) => acc + c.disallowedAmount, 0);
  const taxableIncomeFromBusiness = Math.max(0, input.netProfitPerProfitLoss + totalDisallowances);

  return {
    isAuditMandatory,
    turnoverLimit,
    netProfitBeforeAdjustments: input.netProfitPerProfitLoss,
    totalDisallowances,
    taxableIncomeFromBusiness,
    clauses,
    msmeClause43BhDisallowance: msmeEval.disallowedAmount,
    msmeDelayedInterestSection23: msmeEval.ineligibleInterest,
    cashDisallowance40A3: cashEval.disallowedAmount,
    tdsDisallowance40a_ia: tdsEval.disallowedAmount,
    statutoryDisallowance43B: statEval.disallowedAmount,
    inadmissibleGeneral37: generalInadmissible,
    auditQualifications,
  };
}
