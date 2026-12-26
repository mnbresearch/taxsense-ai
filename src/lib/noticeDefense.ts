/**
 * Income Tax Notice Defense & Scrutiny Response Engine.
 * Covers statutory defense for:
 * - Section 143(1): Proposed Adjustments & Tax Demand Intimations
 * - Section 139(9): Defective Return Notices
 * - Section 148A(b): Show-Cause on Income Escaping Assessment
 * - Section 142(1): Inquiry & Call for Books of Accounts
 * - Section 245: Notice of Intent to Set Off Refund Against Old Demands
 * - Section 154: Rectification of Mistake Apparent from the Record
 */

export type NoticeSection = "143(1)" | "139(9)" | "148A" | "142(1)" | "245" | "154";

export type DiscrepancyReason =
  | "tds_26as_mismatch"
  | "ais_unreported_interest"
  | "deduction_80c_disallowed"
  | "deduction_80d_disallowed"
  | "hra_rule2a_adjustment"
  | "section87a_rebate_denial"
  | "sft_high_value_transaction"
  | "unpaid_self_assessment_tax"
  | "wrong_itr_form_used"
  | "time_barred_reassessment";

export interface NoticeDefenseInput {
  noticeSection: NoticeSection;
  din?: string; // Document Identification Number (mandatory for valid notices u/s CBDT Circular 19/2019)
  noticeDate?: string;
  pan: string;
  assesseeName: string;
  assessmentYear?: string; // e.g. "AY 2026-27"
  demandAmount?: number;
  discrepancyType: DiscrepancyReason;
  assessedDetails?: string;
  assesseeExplanation?: string;
}

export interface NoticeDefenseAnalysis {
  isValidDin: boolean;
  timeBarredRisk: boolean;
  statutoryJurisdictionValid: boolean;
  recommendedAction: "file_rectification_154" | "submit_defect_cure" | "contest_148a_reply" | "agree_and_pay" | "object_to_setoff";
  legalGrounds: string[];
  caseLawPrecedents: Array<{ citation: string; principle: string }>;
  draftPetitionText: string;
  portalSubmissionSteps: string[];
}

export function analyzeAndDraftNoticeDefense(input: NoticeDefenseInput): NoticeDefenseAnalysis {
  const pan = input.pan.toUpperCase().trim() || "XXXXX0000X";
  const name = input.assesseeName.trim() || "Taxpayer";
  const ay = input.assessmentYear || "AY 2026-27";
  const din = input.din?.trim() || "DIN-PENDING-VERIFICATION";
  const noticeDate = input.noticeDate || "2026-12-01";
  const demand = input.demandAmount || 0;

  // Shape only: whether a DIN is genuine is answered by the portal's "Authenticate Notice" page.
  // A mistake in quoting one no longer voids an assessment (s.292BA, Finance Act 2026, from 1 Oct 2019).
  const isValidDin = /^DIN\d{10,25}$/i.test(din) || din.length >= 12;

  const legalGrounds: string[] = [];
  const caseLawPrecedents: Array<{ citation: string; principle: string }> = [];
  let recommendedAction: NoticeDefenseAnalysis["recommendedAction"] = "file_rectification_154";
  let statutoryJurisdictionValid = true;

  // Evaluate based on notice section & discrepancy
  if (input.noticeSection === "143(1)") {
    recommendedAction = "file_rectification_154";
    statutoryJurisdictionValid = input.discrepancyType === "tds_26as_mismatch" || input.discrepancyType === "unpaid_self_assessment_tax";

    if (input.discrepancyType === "tds_26as_mismatch") {
      legalGrounds.push(
        "Section 143(1)(a)(iv) permits adjustment for TDS credit mismatches, provided the deductor has failed to report or credit is in dispute. Where tax was deducted by the payer, Rule 37BA and Section 205 dictate that tax cannot be demanded again from the assessee."
      );
      caseLawPrecedents.push({
        citation: "Yashpal Sahni v. Rekha Hajarnis (2007) 293 ITR 539 (Bombay HC)",
        principle: "Assessee cannot be denied credit or burdened with demand once tax has been deducted at source by the employer/payer, even if the deductor defaulted in remitting it to the government.",
      });
      caseLawPrecedents.push({
        citation: "Sumit Devendra Rajani v. ACIT (Gujarat HC)",
        principle: "Revenue cannot put the bar on the assessee if TDS certificate or Form 16 reflects tax deduction.",
      });
    } else if (input.discrepancyType === "deduction_80c_disallowed" || input.discrepancyType === "deduction_80d_disallowed" || input.discrepancyType === "hra_rule2a_adjustment") {
      statutoryJurisdictionValid = false;
      legalGrounds.push(
        "Ultra Vires 143(1)(a): CPC cannot disallow substantive Chapter VI-A deductions (80C, 80D, 10(13A)) under summary intimation without issuing a formal notice u/s 143(2) for limited scrutiny. Substantive deductions are not mere 'arithmetical errors'."
      );
      caseLawPrecedents.push({
        citation: "Khatau Junkar Ltd. v. K.S. Pathania (1992) 196 ITR 55 (Bom HC)",
        principle: "Scope of prima facie adjustments is limited to obvious, patent mistakes. Debatable deductions cannot be disallowed without regular assessment.",
      });
    } else if (input.discrepancyType === "section87a_rebate_denial") {
      const isLegacyAy = ay.includes("2024-25") || ay.includes("2025-26");
      const threshold = isLegacyAy ? "₹7,00,000" : "₹12,00,000";
      const maxRebate = isLegacyAy ? "₹25,000" : "₹60,000";
      legalGrounds.push(
        `Section 87A rebate (corresponding to Section 156 of the Income-tax Act, 2025 for TY 2026-27 onwards) applies to resident individuals having total normal-rate income up to ${threshold} under the New Tax Regime (Section 115BAC / Section 202) up to ${maxRebate}. Marginal relief is statutorily guaranteed where income marginally exceeds ${threshold} under the proviso.`
      );
    } else if (input.discrepancyType === "ais_unreported_interest" || input.discrepancyType === "sft_high_value_transaction") {
      legalGrounds.push(
        "Summary CPC adjustment u/s 143(1) (Sec. 270(1)-(2) under 2025 Act) requires strict documentary matching against Form 26AS and TIS/AIS reconciliation schedules. Where bank interest is already offered under 'Income from Other Sources' or belongs to a minor/joint holder reported under another PAN, duplicate addition violates Section 143(1) mandate."
      );
    }
  } else if (input.noticeSection === "139(9)") {
    recommendedAction = "submit_defect_cure";
    if (input.discrepancyType === "unpaid_self_assessment_tax") {
      legalGrounds.push(
        "Under Section 139(9) read with Explanation clause (aa), a return is defective if tax and interest payable under Section 140A has not been paid prior to filing. Pay the challan and quote the BSR code."
      );
    } else if (input.discrepancyType === "wrong_itr_form_used") {
      legalGrounds.push(
        "The return was filed in an improper form (e.g. ITR-1 used when capital gains or business income existed). The defect can be cured within 15 days by uploading the valid ITR XML/JSON."
      );
    } else {
      legalGrounds.push(
        "The alleged defect u/s 139(9) is curable within 15 days (or extended window) by submitting a reconciled balance sheet/schedule or updated JSON utility."
      );
    }
  } else if (input.noticeSection === "148A") {
    recommendedAction = "contest_148a_reply";
    legalGrounds.push(
      "Section 148A(b) (corresponding to Section 281 show-cause inquiry u/s Income-tax Act, 2025) mandates giving an opportunity of being heard before issuing reassessment notice (Sec. 148 / Sec. 280). The AO must supply specific, verifiable tangible material rather than borrowed satisfaction."
    );
    caseLawPrecedents.push({
      citation: "Union of India v. Ashish Agarwal (2022) 444 ITR 1 (SC)",
      principle: "Strict compliance with Section 148A procedure is mandatory; vague or uncorroborated allegations cannot form the basis of reopening.",
    });
  } else if (input.noticeSection === "142(1)") {
    recommendedAction = "contest_148a_reply";
    legalGrounds.push(
      "In compliance with notice u/s 142(1), complete books, bank statements, and source confirmations are submitted electronically. Under Faceless Assessment SOPs, adverse additions cannot be framed without an explicit show-cause notice enclosing draft variations."
    );
  } else if (input.noticeSection === "154") {
    recommendedAction = "file_rectification_154";
    legalGrounds.push(
      "Mistake apparent from record u/s 154: Computational mismatch, un-given TDS/self-assessment tax credit, or ignored Section 87A/156 marginal relief constitutes a patent error rectifiable within 4 years."
    );
  } else if (input.noticeSection === "245") {
    recommendedAction = "object_to_setoff";
    legalGrounds.push(
      "Under Section 245, prior intimation to the assessee is mandatory before adjusting a current year refund against an old demand. If the past demand is under appeal or already rectified, the adjustment must be stayed."
    );
  }

  const is2025ActPeriod = ay.toUpperCase().includes("TY 2026-27") || ay.toUpperCase().includes("2027-28");
  const actCitationNote = is2025ActPeriod
    ? "Governing Statute: Income-tax Act, 2025 (Tax Year 2026-27) — 143(1) ↔ Sec. 270(1)-(2), 148A ↔ Sec. 281, 148 ↔ Sec. 280."
    : "Governing Statute: Income-tax Act, 1961 (read with transitional savings clause Sec. 536 of Income-tax Act, 2025).";

  // Compose draft formal petition
  const groundsList = legalGrounds.map((g, i) => `${i + 1}. ${g}`).join("\n\n");
  const caseLawsList = caseLawPrecedents
    .map((c) => `• ${c.citation}:\n  "${c.principle}"`)
    .join("\n\n");

  const draftPetitionText = `BEFORE THE JURISDICTIONAL ASSESSING OFFICER / CENTRALIZED PROCESSING CENTRE (CPC), BENGALURU

IN THE MATTER OF:
Assessee Name: ${name}
PAN: ${pan}
Assessment / Tax Year: ${ay}
Notice / Intimation Ref (DIN): ${din}
Date of Notice: ${noticeDate}
${actCitationNote}
${demand > 0 ? `Proposed Adjustment / Demand: ₹${demand.toLocaleString("en-IN")}` : ""}

WRITTEN SUBMISSION / PETITION IN RESPONSE TO NOTICE UNDER SECTION ${input.noticeSection}

MOST RESPECTFULLY SHOWETH:

1. PRELIMINARY SUBMISSION ON RECORD:
The Assessee is in receipt of the captioned communication dated ${noticeDate}. The Assessee hereby places on record their bonafide and timely response within the statutory timeline.

2. FACTUAL MATRIX & GROUNDS OF OBJECTION:
${input.assesseeExplanation || "The proposed adjustment/defect communicated in the notice is contrary to facts and statutory provisions as substantiated below:"}

${groundsList}

3. AUTHORITIES PROPOSED:
[VERIFY EACH BEFORE FILING. Open the judgment, confirm the citation and that it says this, and delete any you have not read. Citing an unverified authority is the signatory's responsibility: 2026 INSC 668.]
${caseLawsList || "• [None proposed]"}

4. PRAYER FOR RELIEF:
In light of the factual records, and documentary evidence enclosed herewith:
(a) The proposed adjustment/demand under Section ${input.noticeSection} may kindly be dropped and the return processed as filed;
(b) Legitimate refund due to the Assessee, if any, along with statutory interest under Section 244A, may kindly be released;
(c) In the event any adverse view is contemplated, the Assessee prays for an opportunity of personal hearing through video conferencing in compliance with the Faceless Assessment Scheme.

Enclosures:
1. Reconciled Form 26AS / AIS Statement
2. Relevant Proof of Deductions / Challan Receipts
3. Computation of Total Income

Filed electronically under e-Proceedings on the Income Tax Portal.
Date: ${noticeDate}
${name} [Assessee]`;

  const portalSubmissionSteps = [
    "Log in to the Income Tax Portal at `incometax.gov.in` using your PAN and password.",
    "Navigate to the top menu: 'Pending Actions' → 'e-Proceedings'.",
    `Locate the proceeding for Assessment Year ${ay} under Section ${input.noticeSection}.`,
    "Click 'View Notices' → 'Submit Response'.",
    "Select 'Partial / Full Disagreement', paste this drafted legal submission into the response box, attach supporting PDF evidence, and e-verify via Aadhaar OTP.",
  ];

  return {
    isValidDin,
    timeBarredRisk: input.discrepancyType === "time_barred_reassessment",
    statutoryJurisdictionValid,
    recommendedAction,
    legalGrounds,
    caseLawPrecedents,
    draftPetitionText,
    portalSubmissionSteps,
  };
}
