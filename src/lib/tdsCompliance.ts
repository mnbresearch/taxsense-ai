/**
 * Enterprise TDS Compliance & Health Desk — FY 2025-26 (AY 2026-27).
 *
 * Statutory validation & computation for:
 *  - Form 24Q (Salary TDS) & Form 26Q (Domestic Non-Salary TDS)
 *  - Form 27Q (Foreign Remittances) & Form 27EQ (TCS)
 *  - Section 194T (new 10% TDS on firm partner payments)
 *  - Section 194H rate cut (2% post Finance Act 2024)
 *  - Section 194Q purchase of goods (0.1% above ₹50L)
 *  - Section 234E late filing fee (₹200/day capped at total TDS)
 *  - Section 201(1A) interest (1% deduction delay, 1.5% deposit delay)
 *  - Section 206AA: 20% without a PAN (206AB, for non-filers, ended on 31 March 2025)
 *  - Limits as raised by the Finance Act, 2025
 */

export type TdsFormKind = "24Q" | "26Q" | "27Q" | "27EQ";
export type Quarter = "Q1" | "Q2" | "Q3" | "Q4";

export interface TdsSectionRule {
  section: string;
  description: string;
  standardRatePct: number;
  thresholdAnnual: number;
  /** The limit is for each month, not the year. */
  per?: "month";
  singleBillThreshold?: number;
  form: TdsFormKind;
  statutoryNotes: string;
}

export const TDS_STATUTORY_REGISTRY: Record<string, TdsSectionRule> = {
  "194C_IND": {
    section: "194C",
    description: "Payments to Contractors & Sub-contractors (Individual / HUF)",
    standardRatePct: 1,
    thresholdAnnual: 100_000,
    singleBillThreshold: 30_000,
    form: "26Q",
    statutoryNotes: "1% for individual/HUF. Single contract > ₹30,000 or aggregate FY > ₹1,00,000 triggers deduction.",
  },
  "194C_CORP": {
    section: "194C",
    description: "Payments to Contractors (Companies, Firms, LLPs)",
    standardRatePct: 2,
    thresholdAnnual: 100_000,
    singleBillThreshold: 30_000,
    form: "26Q",
    statutoryNotes: "2% for corporate and other entities.",
  },
  "194J_PROF": {
    section: "194J(1)(a)",
    description: "Fees for Professional Services",
    standardRatePct: 10,
    thresholdAnnual: 50_000,
    form: "26Q",
    statutoryNotes: "10% on professional services (legal, medical, engineering, accountancy, interior), over ₹50,000 a year (₹30,000 until March 2025).",
  },
  "194J_TECH": {
    section: "194J(1)(b)",
    description: "Fees for Technical Services (FTS) & Call Centre",
    standardRatePct: 2,
    thresholdAnnual: 50_000,
    form: "26Q",
    statutoryNotes: "2% on technical services, royalty (other than cinematographic films) and call centres.",
  },
  "194I_RENT_LAND": {
    section: "194I(b)",
    description: "Rent for Land, Building & Furniture",
    standardRatePct: 10,
    thresholdAnnual: 50_000,
    per: "month",
    form: "26Q",
    statutoryNotes: "10% when the rent for a month exceeds ₹50,000 (it was ₹2,40,000 a year until March 2025).",
  },
  "194I_RENT_PLANT": {
    section: "194I(a)",
    description: "Rent for Plant, Machinery & Equipment",
    standardRatePct: 2,
    thresholdAnnual: 50_000,
    per: "month",
    form: "26Q",
    statutoryNotes: "2% on plant, machinery or equipment hire.",
  },
  "194H": {
    section: "194H",
    description: "Commission or Brokerage",
    standardRatePct: 2, // reduced from 5% to 2%
    thresholdAnnual: 20_000,
    form: "26Q",
    statutoryNotes: "Rate reduced to 2% by Finance (No. 2) Act 2024. Limit ₹20,000 a year (₹15,000 until March 2025).",
  },
  "194Q": {
    section: "194Q",
    description: "Purchase of Goods by Enterprise (Turnover > ₹10 Cr)",
    standardRatePct: 0.1,
    thresholdAnnual: 5_000_000,
    form: "26Q",
    statutoryNotes: "0.1% on purchase value exceeding ₹50 Lakhs from a resident seller in a financial year.",
  },
  "194R": {
    section: "194R",
    description: "Benefit or Perquisite arising from Business or Profession",
    standardRatePct: 10,
    thresholdAnnual: 20_000,
    form: "26Q",
    statutoryNotes: "10% on value or aggregate value of benefits/perquisites exceeding ₹20,000.",
  },
  "194T": {
    section: "194T",
    description: "Payments by Firm to Partners (Salary, Bonus, Remuneration, Interest)",
    standardRatePct: 10,
    thresholdAnnual: 20_000,
    form: "26Q",
    statutoryNotes: "Mandatory 10% TDS from FY 2025-26 on amounts exceeding ₹20,000 paid or credited to partners.",
  },
  "194A": {
    section: "194A",
    description: "Interest other than Interest on Securities",
    standardRatePct: 10,
    thresholdAnnual: 10_000,
    form: "26Q",
    statutoryNotes: "10%. Limit ₹10,000 a year where a business pays, ₹50,000 where a bank or post office pays (₹1,00,000 for senior citizens).",
  },
  "195": {
    section: "195",
    description: "Payment to Non-Resident / Foreign Company",
    standardRatePct: 20, // baseline or DTAA rate
    thresholdAnnual: 0,
    form: "27Q",
    statutoryNotes: "Withholding on all sums chargeable to tax paid to non-residents. Requires TRC / Form 10F for DTAA relief.",
  },
};

export const QUARTER_DEADLINES: Record<Quarter, { dueDate: string; quarterLabel: string }> = {
  Q1: { dueDate: "31 July", quarterLabel: "April 1 – June 30" },
  Q2: { dueDate: "31 October", quarterLabel: "July 1 – September 30" },
  Q3: { dueDate: "31 January", quarterLabel: "October 1 – December 31" },
  Q4: { dueDate: "31 May", quarterLabel: "January 1 – March 31 (AY start)" },
};

export interface TdsTransaction {
  id: string;
  payeeName: string;
  payeePan?: string;
  sectionCode: keyof typeof TDS_STATUTORY_REGISTRY;
  amountPaid: number;
  tdsDeducted: number;
  hasLowerDeductionCert?: boolean;
  lowerRatePct?: number;
  panVerified?: boolean;
}

export interface TdsValidationIssue {
  transactionId: string;
  payee: string;
  section: string;
  severity: "error" | "warning";
  code: "UNDER_DEDUCTION" | "MISSING_PAN" | "THRESHOLD_BREACH" | "INCORRECT_RATE";
  message: string;
  statutoryRecourse: string;
}

export function validateTdsTransaction(tx: TdsTransaction): TdsValidationIssue[] {
  const issues: TdsValidationIssue[] = [];
  const rule = TDS_STATUTORY_REGISTRY[tx.sectionCode];
  if (!rule) return issues;

  const pan = (tx.payeePan ?? "").trim().toUpperCase();
  const isPanValid = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan);

  // 1. Missing or invalid PAN -> Section 206AA demands 20%
  if (!isPanValid) {
    const requiredRate = 20;
    const requiredTds = Math.round(tx.amountPaid * (requiredRate / 100));
    if (tx.tdsDeducted < requiredTds) {
      issues.push({
        transactionId: tx.id,
        payee: tx.payeeName,
        section: rule.section,
        severity: "error",
        code: "MISSING_PAN",
        message: `Invalid or missing PAN '${pan}'. Section 206AA requires 20% deduction (₹${requiredTds.toLocaleString("en-IN")}), but only ₹${tx.tdsDeducted.toLocaleString("en-IN")} was deducted.`,
        statutoryRecourse: "Collect valid PAN or deduct at 20% u/s 206AA immediately to avoid demand notice u/s 201.",
      });
    }
  }

  // 2. Threshold check & rate verification
  let applicableRate = rule.standardRatePct;
  if (tx.hasLowerDeductionCert && tx.lowerRatePct !== undefined) {
    applicableRate = tx.lowerRatePct;
  }

  let taxableBase = tx.amountPaid;
  if (tx.sectionCode === "194Q") {
    // 194Q applies only on excess above ₹50L
    taxableBase = Math.max(0, tx.amountPaid - 5_000_000);
  }

  const expectedTds = Math.round(taxableBase * (applicableRate / 100));
  if (tx.tdsDeducted < expectedTds && isPanValid) {
    issues.push({
      transactionId: tx.id,
      payee: tx.payeeName,
      section: rule.section,
      severity: "error",
      code: "UNDER_DEDUCTION",
      message: `Under-deduction under Section ${rule.section}: Expected ₹${expectedTds.toLocaleString("en-IN")} at ${applicableRate}%, but deducted ₹${tx.tdsDeducted.toLocaleString("en-IN")}. Shortfall: ₹${(expectedTds - tx.tdsDeducted).toLocaleString("en-IN")}.`,
      statutoryRecourse: `Recover shortfall from next invoice or deposit along with 1% interest u/s 201(1A).`,
    });
  }

  return issues;
}

export interface TdsReturnLateFeeResult {
  quarter: Quarter;
  statutoryDueDate: string;
  actualFilingDate: string;
  daysDelayed: number;
  totalTdsInReturn: number;
  feePerDay: number;
  lateFee234E: number;
  potentialPenalty271H: boolean;
  interest201_1A: number;
  summary: string;
}

export function computeTdsLateFiling(opts: {
  quarter: Quarter;
  filingYear: number;
  actualFilingDate: Date;
  totalTdsAmount: number;
  delayedDepositAmount?: number;
  delayMonthsDeposit?: number;
}): TdsReturnLateFeeResult {
  const qMeta = QUARTER_DEADLINES[opts.quarter];
  const year = opts.filingYear;

  let dueYear = year;
  let dueMonth = 6; // July
  let dueDay = 31;

  if (opts.quarter === "Q2") {
    dueMonth = 9; // Oct
    dueDay = 31;
  } else if (opts.quarter === "Q3") {
    dueYear = year + 1;
    dueMonth = 0; // Jan
    dueDay = 31;
  } else if (opts.quarter === "Q4") {
    dueYear = year + 1;
    dueMonth = 4; // May
    dueDay = 31;
  }

  const statutoryDue = new Date(Date.UTC(dueYear, dueMonth, dueDay, 23, 59, 59));
  const actual = opts.actualFilingDate;
  const diffMs = actual.getTime() - statutoryDue.getTime();
  const daysDelayed = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

  // Section 234E: ₹200 per day, capped at total TDS amount in return
  const computedFee = daysDelayed * 200;
  const lateFee234E = Math.min(computedFee, Math.max(0, opts.totalTdsAmount));

  // Section 271H penalty applies if return is delayed by > 1 year
  const potentialPenalty271H = daysDelayed > 365;

  // Interest u/s 201(1A): 1.5% per month for delay in deposit
  const delayedDeposit = opts.delayedDepositAmount ?? 0;
  const months = opts.delayMonthsDeposit ?? 0;
  const interest201_1A = Math.round(delayedDeposit * 0.015 * months);

  const summary =
    daysDelayed === 0
      ? `Filed on time! Zero Section 234E late fee.`
      : `Delay of ${daysDelayed} days beyond ${qMeta.dueDate}. Section 234E fee: ₹${lateFee234E.toLocaleString("en-IN")}${computedFee > opts.totalTdsAmount ? " (capped at total TDS amount)" : ""}.${potentialPenalty271H ? " Warning: Delay > 1 year attracts Section 271H penalty (₹10,000 to ₹1,00,000)." : ""}`;

  return {
    quarter: opts.quarter,
    statutoryDueDate: `${qMeta.dueDate} ${dueYear}`,
    actualFilingDate: actual.toISOString().slice(0, 10),
    daysDelayed,
    totalTdsInReturn: opts.totalTdsAmount,
    feePerDay: 200,
    lateFee234E,
    potentialPenalty271H,
    interest201_1A,
    summary,
  };
}
