/**
 * ITR Form Engine (AY 2026-27).
 *
 * Full spectrum coverage for all entities and forms notified by CBDT:
 *  - ITR-1 (Sahaj): Resident individuals; total income ≤ ₹50L; salary, 1 house property,
 *    other sources, LTCG 112A up to ₹1.25L exempt limit.
 *  - ITR-2: Individuals / HUFs with Capital Gains (stocks, real estate, VDA/crypto),
 *    multiple house properties, foreign assets/income, or income > ₹50L (no PGBP).
 *  - ITR-3: Individuals / HUFs with business or professional income (books of account,
 *    partner in a firm, or presumptive failing Sugam rules).
 *  - ITR-4 (Sugam): Resident individuals, HUFs, and firms (other than LLPs) with
 *    presumptive business/profession income u/s 44AD/44ADA/44AE (turnover up to ₹2Cr/₹3Cr, receipts up to ₹50L/₹75L)
 *    and total income ≤ ₹50L.
 *  - ITR-5: Partnership Firms, LLPs, AOPs, BOIs, Artificial Juridical Persons, Business Trusts.
 *  - ITR-6: Domestic & Foreign Companies (other than companies claiming exemption u/s 11).
 *  - ITR-7: Trusts, political parties, research associations, universities & colleges u/s 139(4A)-(4D).
 */
import type { TaxProfile } from "./types";
import { CG_RATES } from "./constants";

export type EntityType =
  | "individual"
  | "huf"
  | "firm"
  | "llp"
  | "company_domestic"
  | "company_foreign"
  | "trust_ngo"
  | "aop_boi";

export type ItrFormType = "ITR-1" | "ITR-2" | "ITR-3" | "ITR-4" | "ITR-5" | "ITR-6" | "ITR-7";

export interface ItrFormMeta {
  id: ItrFormType;
  name: string;
  title: string;
  eligibleEntities: EntityType[];
  turnoverLimit?: string;
  mandatorySchedules: string[];
  scrutinyRadar: string[];
  governingSections: string[];
  supportsDraftJson: boolean;
}

export const ALL_ITR_FORMS: Record<ItrFormType, ItrFormMeta> = {
  "ITR-1": {
    id: "ITR-1",
    name: "Sahaj",
    title: "For Resident Individuals with Salary, One House Property & Other Sources up to ₹50 Lakh",
    eligibleEntities: ["individual"],
    turnoverLimit: "Total income ≤ ₹50,00,000",
    mandatorySchedules: ["Schedule S (Salary)", "Schedule HP (1 Property)", "Schedule OS (Other Sources)"],
    scrutinyRadar: [
      "Total income exceeding ₹50L invalidates ITR-1",
      "Any brought forward loss or carry forward loss not allowed",
      "Foreign assets or foreign beneficial ownership triggers defect notice u/s 139(9)",
      "LTCG u/s 112A above ₹1.25L exemption not allowed",
    ],
    governingSections: ["Section 139(1)", "Section 115BAC", "Rule 12"],
    supportsDraftJson: true,
  },
  "ITR-2": {
    id: "ITR-2",
    name: "For Individuals & HUFs without Business Income",
    title: "Capital Gains, Multiple Properties, Foreign Assets & High Earners (>₹50L)",
    eligibleEntities: ["individual", "huf"],
    turnoverLimit: "No upper income limit",
    mandatorySchedules: ["Schedule CG (Capital Gains)", "Schedule HP", "Schedule OS", "Schedule FA (Foreign Assets)", "Schedule AL (Assets & Liabilities if income > ₹50L)"],
    scrutinyRadar: [
      "AIS/TIS mismatch in stock/mutual fund transaction values",
      "Schedule FA non-disclosure triggers Black Money Act penalties (₹10 Lakh)",
      "Unlisted shares holding or unlisted directorship disclosure failure",
      "Section 54/54F exemption reinvestment period timeline verification",
    ],
    governingSections: ["Section 45-55", "Section 54/54EC/54F", "Section 111A/112/112A"],
    supportsDraftJson: true,
  },
  "ITR-3": {
    id: "ITR-3",
    name: "For Individuals & HUFs with Business or Profession",
    title: "Proprietorships, Professionals with Books of Account & Firm Partners",
    eligibleEntities: ["individual", "huf"],
    turnoverLimit: "No upper limit; Section 44AB audit thresholds apply",
    mandatorySchedules: ["Schedule BP (Business & Profession)", "Schedule CG", "Schedule Balance Sheet", "Schedule P&L", "Schedule 80JJAA"],
    scrutinyRadar: [
      "Net profit ratio variance against historical declarations",
      "43B(h) MSME 45-day payment rule disallowance check",
      "40A(2)(b) excessive payments to specified relatives",
      "Cash transactions above ₹10,000 disallowance u/s 40A(3)",
    ],
    governingSections: ["Section 28-44DB", "Section 44AB", "Section 43B(h)"],
    supportsDraftJson: true,
  },
  "ITR-4": {
    id: "ITR-4",
    name: "Sugam",
    title: "Presumptive Taxation for Small Businesses & Professionals (44AD / 44ADA / 44AE)",
    eligibleEntities: ["individual", "huf", "firm"],
    turnoverLimit: "44AD: ≤ ₹2 Cr (₹3 Cr if cash ≤ 5%); 44ADA: ≤ ₹50L (₹75L if cash ≤ 5%)",
    mandatorySchedules: ["Schedule BP (Presumptive)", "Financial particulars (Debtors, Creditors, Stock, Cash)"],
    scrutinyRadar: [
      "Gross receipts mismatch between GST returns (GSTR-1/3B) and 26AS/AIS",
      "Declaring profit below statutory floor (6%/8% for 44AD, 50% for 44ADA) without audit",
      "Opting out within 5 years triggers 5-year lock-in u/s 44AD(4)",
    ],
    governingSections: ["Section 44AD", "Section 44ADA", "Section 44AE"],
    supportsDraftJson: true,
  },
  "ITR-5": {
    id: "ITR-5",
    name: "For Firms, LLPs, AOPs & BOIs",
    title: "Partnership Firms, Limited Liability Partnerships & Specified Entities",
    eligibleEntities: ["firm", "llp", "aop_boi"],
    turnoverLimit: "No upper limit; Section 44AB audit thresholds apply",
    mandatorySchedules: ["Schedule Part A-BS (Balance Sheet)", "Schedule Part A-P&L", "Schedule BP", "Schedule AMT (115JC)", "Schedule AMTC (115JD)", "Partner Details & Profit Sharing Ratio"],
    scrutinyRadar: [
      "Partner remuneration exceeding Section 40(b) limits",
      "Partner interest on capital exceeding 12% p.a. simple interest",
      "Section 194T TDS deduction on partner payments (FY 2025-26 onwards)",
      "Alternate Minimum Tax (AMT) adjustment u/s 115JC",
    ],
    governingSections: ["Section 40(b)", "Section 115JC", "Section 184-189"],
    supportsDraftJson: true,
  },
  "ITR-6": {
    id: "ITR-6",
    name: "For Companies (Domestic & Foreign)",
    title: "Private Limited, Public Limited & Corporate Enterprises",
    eligibleEntities: ["company_domestic", "company_foreign"],
    turnoverLimit: "No upper limit; statutory audit mandatory under Companies Act 2013",
    mandatorySchedules: ["Schedule 115BAA / 115BAB", "Schedule MAT (115JB)", "Schedule MATC (115JAA)", "Schedule Balance Sheet & P&L (Ind AS / AS)", "Schedule Corporate Social Responsibility (CSR)", "Schedule Related Party Transactions"],
    scrutinyRadar: [
      "Section 115BAA election validity & surrender of Chapter VI-A incentives",
      "Section 115JB Book Profit adjustments verification against audited financial statements",
      "TDS reconciliation with Form 26AS & AIS/TIS",
      "Transfer pricing documentation u/s 92E / Form 3CEB for international transactions",
    ],
    governingSections: ["Section 115BAA", "Section 115BAB", "Section 115JB", "Section 115JAA"],
    supportsDraftJson: true,
  },
  "ITR-7": {
    id: "ITR-7",
    name: "For Trusts, Political Parties & Specified Institutions",
    title: "Charitable / Religious Trusts & Institutions u/s 139(4A), (4B), (4C), (4D)",
    eligibleEntities: ["trust_ngo"],
    turnoverLimit: "Subject to 85% application rule u/s 11",
    mandatorySchedules: ["Schedule Part B-TI", "Schedule J (Trust investments)", "Schedule ER / EC (Application of funds)", "Schedule 10(23C)"],
    scrutinyRadar: [
      "Form 10B / 10BB audit report filing before prescribed deadline",
      "Application of income falling below 85% without Form 9A/Form 10 accumulation",
      "Commercial receipts exceeding 20% proviso to Section 2(15)",
    ],
    governingSections: ["Section 11-13", "Section 139(4A)-(4D)", "Section 12AB"],
    supportsDraftJson: false,
  },
};

export interface ItrRecommendation {
  form: ItrFormType;
  formName: string;
  reasons: string[];
  cautions: string[];
  mandatorySchedules?: string[];
  meta?: ItrFormMeta;
}

export function recommendItrForm(
  profile: TaxProfile,
  totalIncome: number,
  entityType: EntityType = "individual"
): ItrRecommendation {
  const reasons: string[] = [];
  const cautions: string[] = [];

  // 1. Corporate entities
  if (entityType === "company_domestic" || entityType === "company_foreign") {
    reasons.push(
      entityType === "company_domestic"
        ? "Domestic corporations (Pvt Ltd, Public Ltd, OPC) must file ITR-6."
        : "Foreign companies with Indian taxable operations or PE must file ITR-6."
    );
    reasons.push("Requires Schedule MAT (115JB) or Schedule 115BAA/115BAB regime declaration.");
    cautions.push("Mandatory statutory audit under Companies Act 2013 and digital signature filing.");
    const meta = ALL_ITR_FORMS["ITR-6"];
    return { form: "ITR-6", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
  }

  // 2. Trusts and NGOs
  if (entityType === "trust_ngo") {
    reasons.push("Entities claiming exemption under Sections 11, 12, 13, or 10(23C) must file ITR-7.");
    cautions.push("Ensure Form 10B/10BB audit report is uploaded at least one month prior to ITR due date.");
    const meta = ALL_ITR_FORMS["ITR-7"];
    return { form: "ITR-7", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
  }

  // 3. Firms and LLPs
  if (entityType === "llp") {
    reasons.push("Limited Liability Partnerships (LLPs) must file ITR-5.");
    reasons.push("LLPs cannot opt for presumptive taxation under Section 44AD.");
    cautions.push("Subject to Alternate Minimum Tax (AMT u/s 115JC at 18.5%). Partner remuneration governed by s.40(b).");
    const meta = ALL_ITR_FORMS["ITR-5"];
    return { form: "ITR-5", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
  }

  if (entityType === "firm" || entityType === "aop_boi") {
    const hasPresumptiveOnly = profile.business?.presumptive && totalIncome <= 5_000_000;
    if (hasPresumptiveOnly && entityType === "firm") {
      reasons.push("Partnership firm with presumptive business income (44AD) within ₹50L can file ITR-4 (Sugam).");
      const meta = ALL_ITR_FORMS["ITR-4"];
      return { form: "ITR-4", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
    }
    reasons.push("Partnership firms (non-presumptive or with total income > ₹50L) must file ITR-5.");
    cautions.push("Verify Section 194T TDS deductions on partner remuneration/interest.");
    const meta = ALL_ITR_FORMS["ITR-5"];
    return { form: "ITR-5", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
  }

  // 4. Individuals & HUFs
  const cg = profile.capitalGains;
  const hasBusiness = !!profile.business?.netIncome;
  const presumptive = !!profile.business?.presumptive;
  const hpCount = profile.houseProperties.length;
  const over50L = totalIncome > 5_000_000;
  const nonResident = profile.residentialStatus !== "resident";

  const cgBeyondItr1 =
    !!cg &&
    (cg.stcg111A > 0 ||
      cg.stcgOther > 0 ||
      cg.ltcgOther > 0 ||
      cg.ltcg112A > CG_RATES.ltcg112A_exemption);
  const cgWithinItr1 = !!cg && !cgBeyondItr1 && cg.ltcg112A > 0;

  if (hasBusiness) {
    if (presumptive && !over50L && hpCount <= 1 && !cgBeyondItr1 && !nonResident) {
      reasons.push("Presumptive business/professional income (44AD/44ADA) fits ITR-4 (Sugam).");
      if (cgWithinItr1) reasons.push("Equity LTCG within the ₹1.25L exemption is permitted in ITR-4 from AY 2025-26.");
      const meta = ALL_ITR_FORMS["ITR-4"];
      return { form: "ITR-4", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
    }
    reasons.push(
      presumptive
        ? "Presumptive income, but another condition (income > ₹50L / capital gains / properties / residency) pushes you beyond Sugam."
        : "Business/professional income outside the presumptive scheme requires ITR-3."
    );
    cautions.push("ITR-3 needs books-of-account details; consider a CA review.");
    const meta = ALL_ITR_FORMS["ITR-3"];
    return { form: "ITR-3", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
  }

  if (nonResident || over50L || hpCount > 1 || cgBeyondItr1) {
    if (nonResident) reasons.push("Non-resident status is not allowed in ITR-1.");
    if (over50L) reasons.push("Total income above ₹50 lakh exceeds the ITR-1 limit.");
    if (hpCount > 1) reasons.push("More than one house property requires ITR-2.");
    if (cgBeyondItr1)
      reasons.push("Capital gains beyond the ITR-1 allowance (STCG, or LTCG above ₹1.25L) require ITR-2 (Schedule CG).");
    const meta = ALL_ITR_FORMS["ITR-2"];
    return { form: "ITR-2", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
  }

  reasons.push("Salary / one house property / other sources within ₹50L fits ITR-1 (Sahaj).");
  if (cgWithinItr1)
    reasons.push("Your equity LTCG is within the ₹1.25L exemption — reportable in ITR-1 itself from AY 2025-26.");
  const meta = ALL_ITR_FORMS["ITR-1"];
  return { form: "ITR-1", formName: meta.name, reasons, cautions, mandatorySchedules: meta.mandatorySchedules, meta };
}
