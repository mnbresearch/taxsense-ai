/**
 * Corporate & Enterprise Tax Intelligence Engine — FY 2025-26 (AY 2026-27).
 *
 * Statutory implementation of:
 *  - Section 115BAA (22% flat domestic corporate tax regime, no MAT)
 *  - Section 115BAB (15% new manufacturing corporate tax regime, no MAT)
 *  - Normal Corporate Tax (25% or 30% with tiered surcharge 7%/12% & marginal relief)
 *  - Minimum Alternate Tax (MAT u/s 115JB at 15% of Book Profit) + MAT Credit (s.115JAA)
 *  - Partnership Firm & LLP Tax (30% + 12% surcharge) & Alternate Minimum Tax (AMT u/s 115JC at 18.5%)
 *  - Enterprise Advance Tax schedule (15%, 45%, 75%, 100%) with 234B & 234C interest
 */

export interface CorporateProfile {
  companyName?: string;
  cin?: string;
  pan?: string;
  /** Gross turnover / revenue from operations in FY 2023-24 (for 25% vs 30% normal rate) */
  turnoverBaseYear: number;
  /** Current year taxable income under normal provisions of the Act (PGBP etc.) */
  taxableIncome: number;
  /** Net profit as per Profit & Loss account (Companies Act 2013) */
  bookProfitPnl: number;
  /** Statutory adjustments to Book Profit u/s 115JB */
  bookProfitAdjustments?: {
    /** Add-backs: Income tax paid/provision, transfers to reserves, provisions for diminution */
    additions?: number;
    /** Deductions: Lower of brought forward loss or unabsorbed depreciation as per books, exempt income */
    deductions?: number;
  };
  /** Whether the company qualifies as new manufacturing unit u/s 115BAB (commenced production by 31-03-2024) */
  isNewManufacturing?: boolean;
  /** Existing MAT credit brought forward from earlier assessment years (u/s 115JAA) */
  broughtForwardMatCredit?: number;
  /** Advance tax and TDS already paid for the current financial year */
  taxesPaid?: number;
}

export interface MarginalReliefComputation {
  baseTax: number;
  surchargeBeforeRelief: number;
  marginalRelief: number;
  surchargePayable: number;
  cess: number;
  totalTax: number;
}

export function computeSurchargeWithRelief(
  income: number,
  baseRate: number,
  tier: "corporate" | "firm"
): MarginalReliefComputation {
  const baseTax = Math.round(income * baseRate);
  let surchargeBeforeRelief = 0;
  let marginalRelief = 0;

  if (tier === "corporate") {
    // Domestic company surcharge:
    // Income <= 1 Cr -> 0%
    // 1 Cr < Income <= 10 Cr -> 7%
    // Income > 10 Cr -> 12%
    if (income > 100_000_000) {
      surchargeBeforeRelief = Math.round(baseTax * 0.12);
      // Marginal relief at ₹10 Cr:
      // Tax on 10 Cr = 10 Cr * baseRate + 7% surcharge on that
      const taxAt10Cr = 100_000_000 * baseRate;
      const surchargeAt10Cr = taxAt10Cr * 0.07;
      const maxTotalTaxAtThreshold = taxAt10Cr + surchargeAt10Cr + (income - 100_000_000);
      const totalTaxBeforeRelief = baseTax + surchargeBeforeRelief;
      if (totalTaxBeforeRelief > maxTotalTaxAtThreshold) {
        marginalRelief = Math.round(totalTaxBeforeRelief - maxTotalTaxAtThreshold);
      }
    } else if (income > 10_000_000) {
      surchargeBeforeRelief = Math.round(baseTax * 0.07);
      // Marginal relief at ₹1 Cr:
      // Tax on 1 Cr = 1 Cr * baseRate (0% surcharge)
      const taxAt1Cr = 10_000_000 * baseRate;
      const maxTotalTaxAtThreshold = taxAt1Cr + (income - 10_000_000);
      const totalTaxBeforeRelief = baseTax + surchargeBeforeRelief;
      if (totalTaxBeforeRelief > maxTotalTaxAtThreshold) {
        marginalRelief = Math.round(totalTaxBeforeRelief - maxTotalTaxAtThreshold);
      }
    }
  } else {
    // Partnership firm / LLP surcharge:
    // Income > 1 Cr -> 12%
    if (income > 10_000_000) {
      surchargeBeforeRelief = Math.round(baseTax * 0.12);
      const taxAt1Cr = 10_000_000 * baseRate;
      const maxTotalTaxAtThreshold = taxAt1Cr + (income - 10_000_000);
      const totalTaxBeforeRelief = baseTax + surchargeBeforeRelief;
      if (totalTaxBeforeRelief > maxTotalTaxAtThreshold) {
        marginalRelief = Math.round(totalTaxBeforeRelief - maxTotalTaxAtThreshold);
      }
    }
  }

  const surchargePayable = Math.max(0, surchargeBeforeRelief - marginalRelief);
  const cess = Math.round((baseTax + surchargePayable) * 0.04);
  const totalTax = baseTax + surchargePayable + cess;

  return {
    baseTax,
    surchargeBeforeRelief,
    marginalRelief,
    surchargePayable,
    cess,
    totalTax,
  };
}

export interface MatComputationResult {
  adjustedBookProfit: number;
  matRatePct: number;
  baseMat: number;
  surcharge: number;
  marginalRelief: number;
  cess: number;
  totalMat: number;
}

export function computeMat(bookProfitPnl: number, additions = 0, deductions = 0): MatComputationResult {
  const adjustedBookProfit = Math.max(0, bookProfitPnl + additions - deductions);
  // MAT base rate is 15% under s.115JB(1)
  const matRatePct = 15;
  const relief = computeSurchargeWithRelief(adjustedBookProfit, 0.15, "corporate");

  return {
    adjustedBookProfit,
    matRatePct,
    baseMat: relief.baseTax,
    surcharge: relief.surchargePayable,
    marginalRelief: relief.marginalRelief,
    cess: relief.cess,
    totalMat: relief.totalTax,
  };
}

export interface CorporateRegimeComparison {
  regime115BAA: {
    effectiveRatePct: number;
    baseTax: number;
    surcharge: number;
    cess: number;
    totalTax: number;
    matApplicable: false;
    notes: string[];
  };
  regime115BAB?: {
    effectiveRatePct: number;
    baseTax: number;
    surcharge: number;
    cess: number;
    totalTax: number;
    matApplicable: false;
    notes: string[];
  };
  normalRegime: {
    baseRatePct: number;
    normalTaxBeforeMat: number;
    mat: MatComputationResult;
    grossTaxLiability: number;
    matCreditGenerated: number;
    matCreditUtilized: number;
    closingMatCredit: number;
    netTaxLiability: number;
    effectiveRatePct: number;
    isMatBinding: boolean;
    notes: string[];
  };
  recommendedRegime: "115BAA" | "115BAB" | "normal";
  netSavings: number;
  summary: string;
}

export function computeCorporateTax(p: CorporateProfile): CorporateRegimeComparison {
  const inc = Math.max(0, p.taxableIncome);
  const adds = p.bookProfitAdjustments?.additions ?? 0;
  const deds = p.bookProfitAdjustments?.deductions ?? 0;
  const bfMat = Math.max(0, p.broughtForwardMatCredit ?? 0);

  // 1. Section 115BAA (Flat 22% + 10% surcharge + 4% cess = 25.168%)
  const bTax115BAA = Math.round(inc * 0.22);
  const sTax115BAA = Math.round(bTax115BAA * 0.10);
  const cess115BAA = Math.round((bTax115BAA + sTax115BAA) * 0.04);
  const total115BAA = bTax115BAA + sTax115BAA + cess115BAA;
  const eff115BAA = inc > 0 ? +((total115BAA / inc) * 100).toFixed(3) : 25.168;

  const notes115BAA = [
    "Section 115BAA: Flat 22% tax rate + mandatory 10% surcharge + 4% cess (effective 25.168%).",
    "Exempt from Minimum Alternate Tax (MAT u/s 115JB).",
    "Brought forward MAT credit cannot be set off under Section 115BAA.",
    "Company cannot claim deductions under chapter VI-A (other than 80M, 80JJAA) or accelerated depreciation.",
  ];

  // 2. Section 115BAB (if applicable: 15% + 10% surcharge + 4% cess = 17.16%)
  let res115BAB: CorporateRegimeComparison["regime115BAB"] | undefined;
  if (p.isNewManufacturing) {
    const bTaxBAB = Math.round(inc * 0.15);
    const sTaxBAB = Math.round(bTaxBAB * 0.10);
    const cessBAB = Math.round((bTaxBAB + sTaxBAB) * 0.04);
    const totalBAB = bTaxBAB + sTaxBAB + cessBAB;
    res115BAB = {
      effectiveRatePct: inc > 0 ? +((totalBAB / inc) * 100).toFixed(3) : 17.16,
      baseTax: bTaxBAB,
      surcharge: sTaxBAB,
      cess: cessBAB,
      totalTax: totalBAB,
      matApplicable: false,
      notes: [
        "Section 115BAB: Flat 15% tax rate + mandatory 10% surcharge + 4% cess (effective 17.16%).",
        "Applicable only to new manufacturing domestic companies incorporated on or after 01-Oct-2019.",
        "Exempt from Minimum Alternate Tax (MAT).",
      ],
    };
  }

  // 3. Normal Corporate Regime (25% or 30% + tiered surcharge + MAT)
  // Base rate 25% if turnover in base year <= ₹400 Crore (₹4,000,000,000), else 30%
  const baseNormalRate = p.turnoverBaseYear <= 4_000_000_000 ? 0.25 : 0.30;
  const normalRelief = computeSurchargeWithRelief(inc, baseNormalRate, "corporate");
  const normalTax = normalRelief.totalTax;

  const mat = computeMat(p.bookProfitPnl, adds, deds);
  const isMatBinding = mat.totalMat > normalTax;
  const grossTax = Math.max(normalTax, mat.totalMat);

  let matCreditGenerated = 0;
  let matCreditUtilized = 0;
  let closingMatCredit = bfMat;

  if (isMatBinding) {
    // When MAT > Normal Tax, the difference creates MAT credit u/s 115JAA
    matCreditGenerated = mat.totalMat - normalTax;
    closingMatCredit = bfMat + matCreditGenerated;
  } else {
    // When Normal Tax > MAT, existing MAT credit can be set off up to (Normal Tax - MAT)
    const maxUsable = normalTax - mat.totalMat;
    matCreditUtilized = Math.min(bfMat, maxUsable);
    closingMatCredit = bfMat - matCreditUtilized;
  }

  const netTaxNormal = grossTax - matCreditUtilized;
  const effNormal = inc > 0 ? +((netTaxNormal / inc) * 100).toFixed(3) : 0;

  const notesNormal = [
    `Normal Regime: Base rate ${(baseNormalRate * 100).toFixed(0)}% (turnover ${p.turnoverBaseYear <= 4_000_000_000 ? "≤ ₹400 Cr" : "> ₹400 Cr"}).`,
    isMatBinding
      ? `MAT is binding: Book profit MAT (₹${mat.totalMat.toLocaleString("en-IN")}) exceeds normal tax (₹${normalTax.toLocaleString("en-IN")}). Generated ₹${matCreditGenerated.toLocaleString("en-IN")} MAT credit carry-forward.`
      : matCreditUtilized > 0
      ? `Utilized ₹${matCreditUtilized.toLocaleString("en-IN")} brought-forward MAT credit against normal tax surplus.`
      : "Normal tax exceeds MAT; no MAT credit utilized.",
    `Closing MAT credit balance: ₹${closingMatCredit.toLocaleString("en-IN")}.`,
  ];

  // 4. Recommendation & Savings
  let recommended: "115BAA" | "115BAB" | "normal" = "115BAA";
  let minTax = total115BAA;

  if (res115BAB && res115BAB.totalTax < minTax) {
    recommended = "115BAB";
    minTax = res115BAB.totalTax;
  }

  if (netTaxNormal < minTax) {
    recommended = "normal";
    minTax = netTaxNormal;
  }

  const baseline = Math.max(total115BAA, netTaxNormal);
  const netSavings = Math.max(0, baseline - minTax);

  let summary = "";
  if (recommended === "115BAA") {
    summary = `Section 115BAA offers the lowest tax liability (₹${total115BAA.toLocaleString("en-IN")}), saving ₹${(netTaxNormal - total115BAA).toLocaleString("en-IN")} vs the Normal Regime with zero MAT compliance obligations.`;
  } else if (recommended === "115BAB") {
    summary = `Section 115BAB provides the optimal 17.16% manufacturing rate with total tax of ₹${res115BAB?.totalTax.toLocaleString("en-IN")}.`;
  } else {
    summary = `The Normal Regime is optimal here (₹${netTaxNormal.toLocaleString("en-IN")}) due to available deductions and MAT credit utilization.`;
  }

  return {
    regime115BAA: {
      effectiveRatePct: eff115BAA,
      baseTax: bTax115BAA,
      surcharge: sTax115BAA,
      cess: cess115BAA,
      totalTax: total115BAA,
      matApplicable: false,
      notes: notes115BAA,
    },
    regime115BAB: res115BAB,
    normalRegime: {
      baseRatePct: baseNormalRate * 100,
      normalTaxBeforeMat: normalTax,
      mat,
      grossTaxLiability: grossTax,
      matCreditGenerated,
      matCreditUtilized,
      closingMatCredit,
      netTaxLiability: netTaxNormal,
      effectiveRatePct: effNormal,
      isMatBinding,
      notes: notesNormal,
    },
    recommendedRegime: recommended,
    netSavings,
    summary,
  };
}

/* ------------------- Firm & LLP Alternate Minimum Tax ------------------- */

export interface FirmAmtResult {
  totalIncome: number;
  normalTax: {
    baseTax: number;
    surcharge: number;
    cess: number;
    total: number;
  };
  amt: {
    adjustedTotalIncome: number;
    baseAmt: number;
    surcharge: number;
    cess: number;
    total: number;
  };
  isAmtBinding: boolean;
  grossLiability: number;
  amtCreditGenerated: number;
  notes: string[];
}

export function computeFirmAmt(
  totalIncome: number,
  adjustments: { deductionsUnderHeadingC?: number; section35AD?: number; section10AA?: number } = {}
): FirmAmtResult {
  const inc = Math.max(0, totalIncome);
  const normalRelief = computeSurchargeWithRelief(inc, 0.30, "firm");

  // Adjusted Total Income u/s 115JC = Total Income + deductions under chapter VI-A heading C (80JJAA etc.) + 35AD + 10AA
  const headingC = adjustments.deductionsUnderHeadingC ?? 0;
  const s35AD = adjustments.section35AD ?? 0;
  const s10AA = adjustments.section10AA ?? 0;
  const ati = inc + headingC + s35AD + s10AA;

  // AMT rate is 18.5%
  const amtRelief = computeSurchargeWithRelief(ati, 0.185, "firm");

  const isAmtBinding = amtRelief.totalTax > normalRelief.totalTax;
  const grossLiability = Math.max(normalRelief.totalTax, amtRelief.totalTax);
  const amtCreditGenerated = isAmtBinding ? amtRelief.totalTax - normalRelief.totalTax : 0;

  const notes = [
    `Firm / LLP Normal Tax: 30% flat on total income ₹${inc.toLocaleString("en-IN")}${inc > 10_000_000 ? " + 12% surcharge" : ""} + 4% cess.`,
    `Adjusted Total Income (ATI) u/s 115JC: ₹${ati.toLocaleString("en-IN")}.`,
    isAmtBinding
      ? `AMT (18.5%) is binding: ₹${amtRelief.totalTax.toLocaleString("en-IN")} vs normal tax ₹${normalRelief.totalTax.toLocaleString("en-IN")}. Generated ₹${amtCreditGenerated.toLocaleString("en-IN")} AMT credit carry-forward u/s 115JD.`
      : "Normal tax exceeds AMT; normal tax is payable.",
  ];

  return {
    totalIncome: inc,
    normalTax: {
      baseTax: normalRelief.baseTax,
      surcharge: normalRelief.surchargePayable,
      cess: normalRelief.cess,
      total: normalRelief.totalTax,
    },
    amt: {
      adjustedTotalIncome: ati,
      baseAmt: amtRelief.baseTax,
      surcharge: amtRelief.surchargePayable,
      cess: amtRelief.cess,
      total: amtRelief.totalTax,
    },
    isAmtBinding,
    grossLiability,
    amtCreditGenerated,
    notes,
  };
}

/* ------------------- Corporate Advance Tax Schedule -------------------- */

export interface CorporateAdvanceTaxInstalment {
  dueDate: string;
  cumulativePct: number;
  cumulativeTarget: number;
  currentInstalmentTarget: number;
  paidAmount: number;
  shortfall: number;
  interest234C: number;
}

export function computeCorporateAdvanceTax(
  estimatedTaxLiability: number,
  tdsCredits: number,
  paidInstalments: [number, number, number, number] = [0, 0, 0, 0]
): {
  netEstimatedTax: number;
  instalments: CorporateAdvanceTaxInstalment[];
  totalInterest234C: number;
  is234BApplicable: boolean;
} {
  const netTax = Math.max(0, estimatedTaxLiability - tdsCredits);
  const schedule = [
    { dueDate: "15 June", pct: 0.15, months: 3 },
    { dueDate: "15 September", pct: 0.45, months: 3 },
    { dueDate: "15 December", pct: 0.75, months: 3 },
    { dueDate: "15 March", pct: 1.00, months: 1 },
  ];

  let cumulativePaid = 0;
  let totalInterest = 0;
  const instalments: CorporateAdvanceTaxInstalment[] = [];

  for (let i = 0; i < schedule.length; i++) {
    const s = schedule[i];
    const cumulativeTarget = Math.round(netTax * s.pct);
    const prevTarget = i > 0 ? Math.round(netTax * schedule[i - 1].pct) : 0;
    const currentInstalmentTarget = cumulativeTarget - prevTarget;
    const paid = paidInstalments[i] || 0;
    cumulativePaid += paid;

    let shortfall = Math.max(0, cumulativeTarget - cumulativePaid);
    // Under Section 208, advance tax is not payable if total liability is under ₹10,000
    if (netTax < 10_000) {
      shortfall = 0;
    } else {
      // Safe harbour: 12% by 15 June, 36% by 15 September
      if (i === 0 && cumulativePaid >= Math.round(netTax * 0.12)) shortfall = 0;
      if (i === 1 && cumulativePaid >= Math.round(netTax * 0.36)) shortfall = 0;
    }

    // Rule 119A rounding: round down to hundreds
    const roundedShortfall = Math.floor(shortfall / 100) * 100;
    const interest = Math.round(roundedShortfall * 0.01 * s.months);
    totalInterest += interest;

    instalments.push({
      dueDate: s.dueDate,
      cumulativePct: s.pct * 100,
      cumulativeTarget,
      currentInstalmentTarget,
      paidAmount: paid,
      shortfall,
      interest234C: interest,
    });
  }

  // 234B applies if total advance tax paid before 31 March is less than 90% of assessed tax (and liability >= ₹10,000 u/s 208)
  const is234BApplicable = netTax >= 10_000 && cumulativePaid < Math.round(netTax * 0.90);

  return {
    netEstimatedTax: netTax,
    instalments,
    totalInterest234C: totalInterest,
    is234BApplicable,
  };
}
