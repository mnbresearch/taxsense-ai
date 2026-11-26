/**
 * Income-tax Act, 2025 (effective April 1, 2026 / Tax Year 2026-27 onwards)
 * & Finance Act, 2026 Statutory Marks and Dual-Act Crosswalk.
 *
 * Per Section 536 of the Income-tax Act, 2025, proceedings and return revisions
 * pertaining to AY 2026-27 (FY 2025-26) and earlier continue under the Income-tax Act, 1961.
 */

export interface ActCrosswalkEntry {
  id: string;
  topic: string;
  category:
    | "slabs_rebate"
    | "deductions_exemptions"
    | "capital_gains_vda"
    | "business_presumptive"
    | "tds_tcs"
    | "notices_assessment"
    | "interest_penalty"
    | "corporate";
  section1961: string;
  section2025: string;
  plainSummary: string;
  caPracticeNote: string;
  unchangedRateOrRule: boolean;
}

export const ACT_CROSSWALK: ActCrosswalkEntry[] = [
  {
    id: "new_regime",
    topic: "Concessional New Tax Regime (Individuals & HUF)",
    category: "slabs_rebate",
    section1961: "Section 115BAC",
    section2025: "Section 202",
    plainSummary:
      "Default concessional slab structure: 0-4L (0%), 4-8L (5%), 8-12L (10%), 12-16L (15%), 16-20L (20%), 20-24L (25%), 24L+ (30%).",
    caPracticeNote:
      "Slabs preserved identically for Tax Year 2026-27 under Finance Act 2026. Business taxpayers still have restricted switch-back.",
    unchangedRateOrRule: true,
  },
  {
    id: "rebate_87a",
    topic: "Tax Rebate for Resident Individuals (₹12L / ₹12.75L Salaried)",
    category: "slabs_rebate",
    section1961: "Section 87A",
    section2025: "Section 156",
    plainSummary:
      "Rebate up to ₹60,000 for resident individuals with taxable income up to ₹12,00,000 under the New Regime (+₹75,000 standard deduction = ₹12.75L tax-free for salaried), with marginal relief.",
    caPracticeNote:
      "Special-rate capital gains (LTCG 112A / STCG 111A / VDA) remain excluded from 87A/156 rebate — monitor CPC 143(1)/270 adjustments carefully.",
    unchangedRateOrRule: true,
  },
  {
    id: "hra_exemption",
    topic: "House Rent Allowance (HRA) Exemption",
    category: "deductions_exemptions",
    section1961: "Section 10(13A) & Rule 2A",
    section2025: "Schedule II",
    plainSummary:
      "Most Section 10 exemptions have been consolidated cleanly into Schedule II of the Income-tax Act, 2025 (applicable under Old Regime).",
    caPracticeNote:
      "Least-of-three computation formula remains unchanged. Ensure landlord PAN reporting where annual rent exceeds ₹1,00,000.",
    unchangedRateOrRule: true,
  },
  {
    id: "deduction_80c",
    topic: "Specified Savings & Investments (PPF, ELSS, EPF, LIC)",
    category: "deductions_exemptions",
    section1961: "Section 80C",
    section2025: "Section 123",
    plainSummary:
      "Up to ₹1,50,000 deduction under Old Regime for eligible long-term savings, tuition fees, and housing principal repayment.",
    caPracticeNote:
      "Renumbered cleanly from 80C to 123. Cite both sections during transition audits for TY 2026-27 onwards.",
    unchangedRateOrRule: true,
  },
  {
    id: "deduction_80d",
    topic: "Medical Insurance & Preventive Health Check-up",
    category: "deductions_exemptions",
    section1961: "Section 80D",
    section2025: "Section 124",
    plainSummary:
      "₹25,000 for self/family (+₹25,000 parents; ₹50,000 per senior citizen) under Old Regime.",
    caPracticeNote:
      "Non-cash mode remains mandatory for insurance premiums (preventive check-up ₹5,000 allowance permitted in cash).",
    unchangedRateOrRule: true,
  },
  {
    id: "crypto_vda",
    topic: "Virtual Digital Assets (Crypto & NFTs) 30% Tax",
    category: "capital_gains_vda",
    section1961: "Section 115BBH",
    section2025: "Section 194",
    plainSummary:
      "Flat 30% tax + 4% cess (31.2%) on VDA transfer gains with strict prohibition against loss set-off across coins or heads.",
    caPracticeNote:
      "Consolidated into Section 194 special-income table under the 2025 Act. Loss quarantine and cost-only deduction rule stay strictly enforced.",
    unchangedRateOrRule: true,
  },
  {
    id: "ltcg_equity",
    topic: "Long-Term Capital Gains on Listed Equity / Equity MF",
    category: "capital_gains_vda",
    section1961: "Section 112A",
    section2025: "Section 198",
    plainSummary:
      "12.5% LTCG on listed STT-paid equity/MF above ₹1,25,000 annual exemption without indexation.",
    caPracticeNote:
      "Note Finance Act 2026 STT revision on derivatives (Futures 0.05%, Options 0.15%). ₹1.25L annual LTCG harvesting opportunity persists.",
    unchangedRateOrRule: true,
  },
  {
    id: "house_property_54",
    topic: "Residential Property Reinvestment Exemption",
    category: "capital_gains_vda",
    section1961: "Section 54",
    section2025: "Section 82",
    plainSummary:
      "LTCG exemption on residential house transfer when reinvested in qualifying residential property or CGAS before return due date.",
    caPracticeNote:
      "Renumbered to Section 82. Verify CGAS deposit timestamp strictly precedes the extended return filing date.",
    unchangedRateOrRule: true,
  },
  {
    id: "presumptive_business_prof",
    topic: "Unified Presumptive Taxation (Small Business & Professionals)",
    category: "business_presumptive",
    section1961: "Sections 44AD & 44ADA",
    section2025: "Section 58",
    plainSummary:
      "6%/8% deemed business profit (up to ₹3 Cr digital) and 50% professional deemed profit (up to ₹75L digital) unified into Section 58 tables.",
    caPracticeNote:
      "Major structural unification in the 2025 Act — old separate sections 44AD, 44ADA, and 44AE merge into unified Section 58 tables.",
    unchangedRateOrRule: true,
  },
  {
    id: "tds_salary",
    topic: "TDS on Salary Income",
    category: "tds_tcs",
    section1961: "Section 192",
    section2025: "Section 392",
    plainSummary:
      "Employer deduction of TDS on estimated salary income at average slab rate under the employee's opted tax regime.",
    caPracticeNote:
      "Standalone TDS on salary is preserved under Section 392, separate from general Section 393 vendor/non-salary tables.",
    unchangedRateOrRule: true,
  },
  {
    id: "tds_consolidated",
    topic: "TDS on Professional Fees, Crypto (VDA), Partners & Rent",
    category: "tds_tcs",
    section1961: "Sections 194J, 194S, 194T, 194I, 194C",
    section2025: "Section 393",
    plainSummary:
      "All scattered 193–194T non-salary TDS sections are unified into tabular rate schedules under Section 393 (e.g., 194J → 393(1) Sl. 6(iii), 194S → 393(1) Sl. 8(vi)).",
    caPracticeNote:
      "CAs should update invoice TDS legends & engagement letters for TY 2026-27 to cite Section 393 alongside historical 194-series labels.",
    unchangedRateOrRule: true,
  },
  {
    id: "corporate_115baa",
    topic: "Concessional 22% Domestic Corporate Tax Regime",
    category: "corporate",
    section1961: "Section 115BAA",
    section2025: "Section 200",
    plainSummary:
      "22% base rate (+10% surcharge + 4% cess = 25.168% effective) with exemption from MAT for domestic companies.",
    caPracticeNote:
      "Form 10-IC irrevocable choice continues u/s 200. Evaluate brought-forward MAT credit forfeiture before switching.",
    unchangedRateOrRule: true,
  },
  {
    id: "notice_143",
    topic: "Summary Intimation (143(1)) & Scrutiny Notice (143(2))",
    category: "notices_assessment",
    section1961: "Section 143(1) & 143(2)",
    section2025: "Section 270(1)–(2) & 270(8)",
    plainSummary:
      "CPC automated processing (270(1)-(2)) and regular scrutiny notices (270(8)). Pre-2026 AYs continue u/s 143 via Sec. 536 savings clause.",
    caPracticeNote:
      "ALWAYS verify DIN (CBDT Circular 19/2019) and whether the AY precedes 2026-27 before citing 143(1) vs 270(1) in written submissions.",
    unchangedRateOrRule: true,
  },
  {
    id: "notice_reassessment",
    topic: "Reassessment Notice & Show-Cause Inquiry",
    category: "notices_assessment",
    section1961: "Section 148 & 148A",
    section2025: "Section 280 & 281 (Assessment u/s 230)",
    plainSummary:
      "Reopening of income escaping assessment (Sec. 280) following mandatory show-cause opportunity (Sec. 281).",
    caPracticeNote:
      "Strict compliance with Ashish Agarwal (SC) natural-justice principles governs both old 148A and new 281 procedures.",
    unchangedRateOrRule: true,
  },
  {
    id: "interest_234b_c",
    topic: "Advance Tax Shortfall (234B) & Deferment (234C) Interest",
    category: "interest_penalty",
    section1961: "Section 234B & 234C",
    section2025: "Section 424 & 425",
    plainSummary:
      "1%/month simple interest for <90% advance tax (Sec. 424) and 1%/month quarterly deferment vs 15/45/75/100% schedule (Sec. 425).",
    caPracticeNote:
      "Rule 119A rounding down to ₹100 and 12%/36% Q1/Q2 safe harbour remain core computation defenses.",
    unchangedRateOrRule: true,
  },
];

export interface FinanceAct2026Highlight {
  id: string;
  title: string;
  effectiveMark: string;
  impact: string;
  whoBenefitsOrAffected: string;
  statutoryTag: string;
}

export const FINANCE_ACT_2026_MARKS: FinanceAct2026Highlight[] = [
  {
    id: "act-2025-rollout",
    title: "Income-tax Act, 2025 Live (TY 2026-27)",
    effectiveMark: "Effective 1 April 2026",
    impact:
      "Replaces the 1961 Act for Tax Year 2026-27 onwards. Eliminates 'Previous Year / Assessment Year' split in favor of unified 'Tax Year', while preserving Sec. 536 continuity for earlier AYs.",
    whoBenefitsOrAffected: "All CAs, tax consultants, corporates & taxpayers",
    statutoryTag: "Income-tax Act, 2025",
  },
  {
    id: "extended-revision",
    title: "Extended ITR Revision & Updated Window",
    effectiveMark: "Dec 31 → March 31 (with nominal fee)",
    impact:
      "Gives taxpayers and CA firms an extra 3-month revision window until March 31 to cure AIS mismatches or omissions without triggering scrutiny.",
    whoBenefitsOrAffected: "Taxpayers correcting AIS/26AS slips & CA practices",
    statutoryTag: "Finance Act 2026 · Procedural Relief",
  },
  {
    id: "lrs-tcs-cut",
    title: "Flat 2% TCS on Overseas Tours, Education & Medical",
    effectiveMark: "Reduced from 5%/20% tiers → Flat 2%",
    impact:
      "Simplifies Liberalised Remittance Scheme (LRS) TCS blocking capital for overseas travel packages, foreign university remittances, and medical care.",
    whoBenefitsOrAffected: "HNIs, families, students & NRI/cross-border desks",
    statutoryTag: "LRS / TCS Rationalisation",
  },
  {
    id: "stt-derivatives",
    title: "Derivative STT Rate Revision (Futures & Options)",
    effectiveMark: "Futures: 0.05% · Options: 0.15%",
    impact:
      "Higher Securities Transaction Tax increases direct trading friction for high-frequency F&O traders; claimable as business expense u/s 36(1)(xv) / corresponding 2025 Act deduction when trading as business.",
    whoBenefitsOrAffected: "F&O Traders, Speculative Businesses & Prop Desks",
    statutoryTag: "Capital Markets · STT Hike",
  },
  {
    id: "mact-exempt",
    title: "MACT Award Interest Full Tax Exemption",
    effectiveMark: "100% Exempt + Zero TDS",
    impact:
      "Interest awarded by Motor Accident Claims Tribunals (MACT) to individuals is completely tax-exempt with no TDS deduction required.",
    whoBenefitsOrAffected: "Individual recipients of MACT compensation",
    statutoryTag: "Humanitarian Exemption",
  },
  {
    id: "slabs-preserved",
    title: "₹12.75L Salaried / ₹12L New Regime Zero-Tax Mark Preserved",
    effectiveMark: "Sec. 202 (ex-115BAC) + Sec. 156 (ex-87A)",
    impact:
      "All 7 New Regime brackets (₹4L basic exemption up to 30% above ₹24L) and ₹75,000 standard deduction remain intact for TY 2026-27.",
    whoBenefitsOrAffected: "Resident Individuals & Salaried Professionals",
    statutoryTag: "TY 2026-27 Slabs",
  },
];

export function searchActCrosswalk(query: string, category?: string): ActCrosswalkEntry[] {
  const q = query.trim().toLowerCase();
  return ACT_CROSSWALK.filter((entry) => {
    const matchesCat = !category || category === "all" || entry.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      entry.topic.toLowerCase().includes(q) ||
      entry.section1961.toLowerCase().includes(q) ||
      entry.section2025.toLowerCase().includes(q) ||
      entry.plainSummary.toLowerCase().includes(q) ||
      entry.caPracticeNote.toLowerCase().includes(q)
    );
  });
}

export function getDualActCitation(sec1961: string): string {
  const clean = sec1961.toLowerCase().replace(/[^a-z0-9]/g, "");
  const match = ACT_CROSSWALK.find(
    (e) => e.section1961.toLowerCase().replace(/[^a-z0-9]/g, "").includes(clean)
  );
  return match ? `${match.section1961} (2025 Act: ${match.section2025})` : sec1961;
}
