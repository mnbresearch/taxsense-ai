import { describe, it, expect } from "vitest";
import { analyzeAndDraftNoticeDefense } from "../src/lib/noticeDefense";

describe("Income Tax Notice Defense & Scrutiny Engine", () => {
  it("generates Section 143(1) TDS mismatch defense with Bombay HC case law citations", () => {
    const analysis = analyzeAndDraftNoticeDefense({
      noticeSection: "143(1)",
      din: "DIN20241019283748291",
      pan: "ABCDE1234F",
      assesseeName: "Vikram Malhotra",
      assessmentYear: "AY 2026-27",
      demandAmount: 45_000,
      discrepancyType: "tds_26as_mismatch",
      assesseeExplanation: "Employer deducted TDS in Q4 but delayed depositing Challan 281.",
    });

    expect(analysis.isValidDin).toBe(true);
    expect(analysis.recommendedAction).toBe("file_rectification_154");
    expect(analysis.legalGrounds.some((g) => g.includes("Section 205"))).toBe(true);
    expect(analysis.caseLawPrecedents.some((c) => c.citation.includes("Yashpal Sahni"))).toBe(true);
    expect(analysis.draftPetitionText).toContain("Vikram Malhotra");
    expect(analysis.draftPetitionText).toContain("ABCDE1234F");
    expect(analysis.draftPetitionText).toContain("₹45,000");
    expect(analysis.draftPetitionText).toContain("Yashpal Sahni v. Rekha Hajarnis");
    expect(analysis.portalSubmissionSteps.length).toBeGreaterThanOrEqual(4);
  });

  it("flags ultra vires adjustment when CPC disallows Chapter VI-A deductions under 143(1)", () => {
    const analysis = analyzeAndDraftNoticeDefense({
      noticeSection: "143(1)",
      din: "DIN20241019283748291",
      pan: "XYZPA9999K",
      assesseeName: "Ananya Sen",
      demandAmount: 31_200,
      discrepancyType: "deduction_80c_disallowed",
    });

    expect(analysis.statutoryJurisdictionValid).toBe(false);
    expect(analysis.legalGrounds.some((g) => g.includes("Ultra Vires 143(1)(a)"))).toBe(true);
    expect(analysis.caseLawPrecedents.some((c) => c.citation.includes("Khatau Junkar"))).toBe(true);
  });

  it("guides on 139(9) defective return due to unpaid self-assessment tax", () => {
    const analysis = analyzeAndDraftNoticeDefense({
      noticeSection: "139(9)",
      pan: "KLMNO5555P",
      assesseeName: "Rajesh Gupta",
      discrepancyType: "unpaid_self_assessment_tax",
    });

    expect(analysis.recommendedAction).toBe("submit_defect_cure");
    expect(analysis.legalGrounds.some((g) => g.includes("140A"))).toBe(true);
  });
});
