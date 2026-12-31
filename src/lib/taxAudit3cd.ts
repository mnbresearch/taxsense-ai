/**
 * Form 3CD Tax Audit Engine & Clause Disallowance Analyzer (AY 2026-27 & TY 2026-27)
 * Implements deterministic statutory computations and audit observations for
 * Section 44AB of Income-tax Act, 1961 and section 63 of Income-tax Act, 2025.
 * Sections of the 2025 Act are read from incometaxindia.gov.in: 34 (old 37), 35 (old 40), 36 (old 40A), 37 (old 43B).
 */

import { indiaToday, msmedInterest } from "./bankRate";
import { partnerRemuneration } from "./audit44ab";

/** The last day to file the return where the accounts are audited and there is no transfer pricing. AY 2026-27: CBDT Circular 07/2026 moved 31 October to 21 November 2026. */
export const RETURN_DUE: Record<string, string> = { "2024-25": "2025-12-10", "2025-26": "2026-11-21", "2026-27": "2027-10-31" };
export const returnDue = (fy: string) => RETURN_DUE[fy] ?? `${Number(fy.slice(0, 4)) + 1}-10-31`;
export const yearEnd = (fy: string) => `${Number(fy.slice(0, 4)) + 1}-03-31`;
export const yearStart = (fy: string) => `${fy.slice(0, 4)}-04-01`;
export const yearOf = (iso: string) => { const y = Number(iso.slice(0, 4)) - (iso.slice(5, 7) < "04" ? 1 : 0); return `${y}-${String((y + 1) % 100).padStart(2, "0")}`; };
/** One payee on one day, however the name is typed. */
export const samePayee = (s: string) => s.toLowerCase().replace(/\b(m\/s|messrs|mr|mrs|ms|shri|smt|the|pvt|private|ltd|limited|llp|co)\b\.?/g, " ").replace(/[^a-z0-9\u0900-\u0dff]+/g, "");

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
  /** Buys and sells only. The MSME ministry registers traders for bank lending alone, so 43B(h) is not applied. */
  isTrader?: boolean;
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
  head: "GST" | "Provident_Fund" | "ESI" | "Gratuity" | "Bonus_Commission" | "Bank_Interest" | "Leave_Encashment";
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
  /** Staff's own share of PF and ESI, paid after the date in the fund's own law. Clause 20(b). */
  employeeFundLate?: number;
  /** Interest owed to small suppliers was charged to profit. Left out: yes, so it is added back. */
  msmeInterestBooked?: boolean;
  partners?: PartnerInput;
}

export interface PartnerInput {
  /** Profit after partners' interest and before their pay. */
  bookProfit: number;
  remuneration: number;
  /** Deed names the pay, or how to work it out. */
  deedAllows: boolean;
  interest: { id: string; name: string; capital: number; rate: number }[];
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
  /** Set out for the auditor, and not added to income. */
  notAdded: string[];
}

/**
 * Computes MSME delayed payment disallowance under Section 43B(h) / section 37(2)(g)
 * and mandatory compound interest under Section 16 of MSMED Act (disallowed u/s 23).
 */
export function evaluateMsmeInvoices<T extends MsmeInvoice>(
  invoices: T[],
  fyEnd: string = "2026-03-31",
  today: string = indiaToday()
): {
  disallowedAmount: number;
  ineligibleInterest: number;
  overdueInvoices: Array<T & { daysDelayed: number; statutoryDueDate: string; isDisallowedCurrentYear: boolean }>;
} {
  let disallowedAmount = 0;
  let ineligibleInterest = 0;

  const from = `${Number(fyEnd.slice(0, 4)) - 1}-04-01`;
  const overdueInvoices = invoices.map((inv) => {
    // Medium enterprises are NOT covered by Section 43B(h) (only Micro and Small), and neither are traders
    if (inv.supplierType === "medium" || inv.isTrader) {
      return {
        ...inv,
        daysDelayed: 0,
        statutoryDueDate: inv.isTrader ? "N/A (trader)" : "N/A (Medium enterprise excluded from 43B(h))",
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
    const pastDue = isPaid ? paidAfterDueDate : statutoryDueDate < today;
    // The expense belongs to the year of the bill, so a bill of another year is not added back in this one.
    const isDisallowedCurrentYear = pastDue && unpaidByFyEnd && inv.invoiceDate >= from && inv.invoiceDate <= fyEnd;

    let daysDelayed = 0;
    if (!isPaid) {
            daysDelayed = Math.max(0, Math.floor((Date.parse(today) - statutoryDueDateObj.getTime()) / 86400000));
    } else if (paidAfterDueDate) {
      daysDelayed = Math.max(0, Math.floor((actualDateObj.getTime() - statutoryDueDateObj.getTime()) / 86400000));
    }

    if (isDisallowedCurrentYear) {
      disallowedAmount += inv.invoiceAmount;
    }

    // Section 16 interest for this year: from the due date to payment, or to the year end if that came first.
    const until = [inv.actualPaymentDate?.slice(0, 10) ?? today, fyEnd].sort()[0];
    if (inv.invoiceDate <= fyEnd) ineligibleInterest += Math.round(msmedInterest(inv.invoiceAmount, statutoryDueDate < from ? from : statutoryDueDate, until));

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
 * Computes Cash Expenditure Disallowance under Section 40A(3) / section 36(4)
 */
export function evaluateCashExpenditures(items: CashExpenditureItem[]): {
  disallowedAmount: number;
  breachedItems: CashExpenditureItem[];
} {
  let disallowedAmount = 0;
  const breachedItems: CashExpenditureItem[] = [];
  // The limit is on all the cash paid to one person in one day, so a payment split in two is still over it.
  const days = new Map<string, CashExpenditureItem[]>();
  for (const item of items) {
    if (item.coveredByRule6DD) continue; // Exempted under Rule 6DD
    const key = `${samePayee(item.payeeName) || item.id}|${item.paymentDate}|${item.isGoodsCarriage}`;
    days.set(key, [...(days.get(key) ?? []), item]);
  }
  for (const paid of days.values()) {
    const sum = paid.reduce((t, x) => t + x.amount, 0);
    if (sum > (paid[0]!.isGoodsCarriage ? 35_000 : 10_000)) {
      disallowedAmount += sum; // 100% disallowed
      breachedItems.push(...paid);
    }
  }

  return { disallowedAmount, breachedItems };
}

/**
 * Computes TDS Defaults under Section 40(a)(ia) / section 35(b)(i) (30% disallowance)
 */
export function evaluateTdsDefaults(items: TdsDefaultItem[]): {
  disallowedAmount: number;
  breachedItems: Array<TdsDefaultItem & { disallowance: number; reason: string }>;
  /** Some tax was cut, but less than was due. Reported in clause 34(a) and not added back: the courts differ. */
  shortItems: TdsDefaultItem[];
} {
  let disallowedAmount = 0;
  const breachedItems: Array<TdsDefaultItem & { disallowance: number; reason: string }> = [], shortItems: TdsDefaultItem[] = [];

  for (const item of items) {
    // Case 1: Tax deductible but not deducted at all
    if (!(item.tdsDeductible > 0)) continue;
    if (!(item.tdsDeducted > 0)) {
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
    if (item.tdsDeducted < item.tdsDeductible) shortItems.push(item);
    {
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

  return { disallowedAmount, breachedItems, shortItems };
}

/** Clause 21(c). The ceiling on pay is for the firm as a whole; the one on interest is for each partner. */
export function evaluatePartners(p: PartnerInput): { disallowedAmount: number; payLimit: number; payOver: number; interestOver: number; says: string[] } {
  const payLimit = p.deedAllows ? partnerRemuneration(p.bookProfit).limit : 0, payOver = Math.max(0, Math.round(p.remuneration - payLimit)), inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  const over = p.interest.filter((x) => x.rate > 12), interestOver = Math.round(over.reduce((t, x) => t + (x.capital * (x.rate - 12)) / 100, 0)), says: string[] = [];
  if (payOver > 0) says.push(p.deedAllows ? `Partners' pay of ${inr(p.remuneration)} is over the ceiling of ${inr(payLimit)} on a book profit of ${inr(p.bookProfit)}, by ${inr(payOver)}.` : `Partners' pay of ${inr(p.remuneration)} is not allowed because the deed does not provide for it.`);
  if (interestOver > 0) says.push(`Interest over 12% a year was given to ${over.map((x) => x.name || "a partner").join(", ")}: ${inr(interestOver)} is not allowed.`);
  return { disallowedAmount: payOver + interestOver, payLimit, payOver, interestOver, says };
}

/**
 * Computes Statutory Liabilities Disallowance under Section 43B / section 37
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

  const notAdded: string[] = [];

  // 2. Clause 43B(h): MSME Overdue Payments
  const msmeEval = evaluateMsmeInvoices(input.msmeInvoices, yearEnd(input.financialYear));
  if (msmeEval.disallowedAmount > 0) {
    clauses.push({
      clauseNumber: "Clause 22 / 43B(h)",
      clauseTitle: "Payments to Micro & Small Enterprises beyond MSMED Act limits",
      section1961: "Sec. 43B(h) r/w Sec. 15 MSMED Act",
      section2025: "Sec. 37(2)(g)",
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
  if (msmeEval.ineligibleInterest > 0 && input.msmeInterestBooked === false) notAdded.push(`Interest of ₹${msmeEval.ineligibleInterest.toLocaleString("en-IN")} is owed to micro and small suppliers. Report it in clause 22. It was not booked as an expense, so there is nothing to add back.`);
  if (msmeEval.ineligibleInterest > 0 && input.msmeInterestBooked !== false) {
    clauses.push({
      clauseNumber: "Clause 22(i)",
      clauseTitle: "Interest payable under MSMED Act (Section 16) disallowed u/s 23",
      section1961: "Sec. 23 MSMED Act r/w Sec. 37(1)",
      section2025: "Sec. 34",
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
      section2025: "Sec. 36(4)",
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
      section2025: "Sec. 35(b)(i)",
      disallowedAmount: tdsEval.disallowedAmount,
      statutoryNote:
        "30% of expenditure on which tax was not deducted or not deposited on or before the due date u/s 139(1) is disallowed.",
      auditObservation: `Tax was either not deducted or deducted but not remitted before the return filing due date u/s 139(1) on payments to residents. Accordingly, 30% thereof amounting to ₹${tdsEval.disallowedAmount.toLocaleString("en-IN")} is disallowed under Section 40(a)(ia).`,
    });
    auditQualifications.push(
      `Disallowance of ₹${tdsEval.disallowedAmount.toLocaleString("en-IN")} under Section 40(a)(ia) for TDS default.`
    );
  }

  if (tdsEval.shortItems.length) notAdded.push(`TDS was cut short on ${tdsEval.shortItems.length} ${tdsEval.shortItems.length === 1 ? "payment" : "payments"}. Report it in clause 34(a). It is not added back here: the Calcutta High Court (S.K. Tekriwal) held that section 40(a)(ia) needs no tax cut at all, and the Kerala High Court has held otherwise.`);

  // Clause 20(b): the staff's own share of PF and ESI
  const fund = input.employeeFundLate ?? 0;
  if (fund > 0) {
    clauses.push({
      clauseNumber: "Clause 20(b)",
      clauseTitle: "Staff's share of PF and ESI paid after its due date",
      section1961: "Sec. 36(1)(va)",
      section2025: "Sec. 29(1)(e)",
      disallowedAmount: fund,
      statutoryNote: input.financialYear >= "2026-27"
        ? "From tax year 2026-27 the share is allowed if it reaches the fund by the due date of the return."
        : "Up to 31 March 2026 the date is the one in the PF or ESI law, the 15th of the next month. Paying before the return is filed does not save it (Checkmate Services, Supreme Court, 2022).",
      auditObservation: `Employees' contribution of ₹${fund.toLocaleString("en-IN")} to provident fund and ESI was credited after the due date and is inadmissible under section 36(1)(va).`,
    });
    auditQualifications.push(`Disallowance of ₹${fund.toLocaleString("en-IN")} under Section 36(1)(va) for employees' PF and ESI credited late.`);
  }

  // Clause 21(c): partners' pay and interest over the ceiling
  if (input.partners && /partnership|llp/.test(input.entityType)) {
    const p = evaluatePartners(input.partners);
    if (p.disallowedAmount > 0) {
      clauses.push({
        clauseNumber: "Clause 21(c)",
        clauseTitle: "Partners' pay and interest over the ceiling",
        section1961: "Sec. 40(b)",
        section2025: "Sec. 35(e)",
        disallowedAmount: p.disallowedAmount,
        statutoryNote: "Pay: the higher of ₹3,00,000 or 90% of the first ₹6,00,000 of book profit, and 60% of the rest. Interest: 12% a year, simple.",
        auditObservation: p.says.join(" "),
      });
      auditQualifications.push(`Disallowance of ₹${p.disallowedAmount.toLocaleString("en-IN")} under Section 40(b) for partners' pay and interest.`);
    }
  }

  // 5. Clause 26: Section 43B Unpaid Statutory Liabilities
  const statEval = evaluateStatutoryLiabilities(input.statutoryLiabilities);
  if (statEval.disallowedAmount > 0) {
    clauses.push({
      clauseNumber: "Clause 26",
      clauseTitle: "Statutory liabilities & employee dues unpaid before s.139(1) due date",
      section1961: "Sec. 43B",
      section2025: "Sec. 37",
      disallowedAmount: statEval.disallowedAmount,
      statutoryNote:
        "Statutory taxes (GST, employer's PF and ESI) and employee bonus unpaid on or before Section 139(1) return filing due date are disallowed.",
      auditObservation: `Statutory dues of ₹${statEval.disallowedAmount.toLocaleString("en-IN")} remain unpaid on or before the due date specified under Section 139(1) of the Income-tax Act and are disallowed under Section 43B.`,
    });
    auditQualifications.push(
      `Disallowance of ₹${statEval.disallowedAmount.toLocaleString("en-IN")} under Section 43B for unpaid statutory dues.`
    );
  }

  // 6. General Inadmissible Expenses under Section 37(1) / section 34
  const generalInadmissible =
    (input.personalExpensesChargedToPl || 0) +
    (input.penaltiesAndFinesChargedToPl || 0) +
    (input.csrExpenditureChargedToPl || 0);

  if (generalInadmissible > 0) {
    clauses.push({
      clauseNumber: "Clause 21(a)",
      clauseTitle: "Inadmissible general expenses (Personal, Penalties & CSR)",
      section1961: "Sec. 37(1) Explanations 1, 2 & 3",
      section2025: "Sec. 34",
      disallowedAmount: generalInadmissible,
      statutoryNote:
        "Personal expenses, fines/penalties for infringement of any law, and CSR expenses are non-deductible by law.",
      auditObservation: `Expenditure charged to Profit & Loss account includes ₹${(input.personalExpensesChargedToPl || 0).toLocaleString("en-IN")} of personal expenses, ₹${(input.penaltiesAndFinesChargedToPl || 0).toLocaleString("en-IN")} of penalties/fines, and ₹${(input.csrExpenditureChargedToPl || 0).toLocaleString("en-IN")} of CSR expenditure, which are inadmissible under Section 37(1).`,
    });
  }

  const totalDisallowances = clauses.reduce((acc, c) => acc + c.disallowedAmount, 0);
  const taxableIncomeFromBusiness = input.netProfitPerProfitLoss + totalDisallowances;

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
    notAdded,
  };
}
