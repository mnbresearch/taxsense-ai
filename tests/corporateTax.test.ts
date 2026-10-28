import { describe, it, expect } from "vitest";
import {
  computeCorporateTax,
  computeMat,
  computeSurchargeWithRelief,
  computeFirmAmt,
  computeCorporateAdvanceTax,
} from "../src/lib/corporateTax";

describe("Corporate Tax Intelligence Engine", () => {
  it("computes Section 115BAA with exact 25.168% effective rate", () => {
    const inc = 10_000_000; // 1 Cr
    const res = computeCorporateTax({
      turnoverBaseYear: 200_000_000,
      taxableIncome: inc,
      bookProfitPnl: inc,
    });
    // Base 22% = 2,200,000; Surcharge 10% = 220,000; Cess 4% = 96,800 -> Total = 2,516,800
    expect(res.regime115BAA.baseTax).toBe(2_200_000);
    expect(res.regime115BAA.surcharge).toBe(220_000);
    expect(res.regime115BAA.cess).toBe(96_800);
    expect(res.regime115BAA.totalTax).toBe(2_516_800);
    expect(res.regime115BAA.effectiveRatePct).toBe(25.168);
    expect(res.regime115BAA.matApplicable).toBe(false);
  });

  it("computes Section 115BAB with exact 17.16% effective rate when new manufacturing", () => {
    const inc = 10_000_000;
    const res = computeCorporateTax({
      turnoverBaseYear: 200_000_000,
      taxableIncome: inc,
      bookProfitPnl: inc,
      isNewManufacturing: true,
    });
    expect(res.regime115BAB).toBeDefined();
    // Base 15% = 1,500,000; Surcharge 10% = 150,000; Cess 4% = 66,000 -> Total = 1,716,000
    expect(res.regime115BAB!.baseTax).toBe(1_500_000);
    expect(res.regime115BAB!.surcharge).toBe(150_000);
    expect(res.regime115BAB!.cess).toBe(66_000);
    expect(res.regime115BAB!.totalTax).toBe(1_716_000);
    expect(res.regime115BAB!.effectiveRatePct).toBe(17.16);
    expect(res.recommendedRegime).toBe("115BAB");
  });

  it("computes Normal Corporate Tax (25% for turnover <= 400 Cr, 30% for > 400 Cr)", () => {
    // ₹100 Cr turnover (1,000,000,000) <= ₹400 Cr
    const midCo = computeCorporateTax({
      turnoverBaseYear: 1_000_000_000,
      taxableIncome: 5_000_000,
      bookProfitPnl: 4_000_000,
    });
    expect(midCo.normalRegime.baseRatePct).toBe(25);

    // Exact ₹400 Cr boundary (4,000,000,000)
    const exactBoundary = computeCorporateTax({
      turnoverBaseYear: 4_000_000_000,
      taxableIncome: 5_000_000,
      bookProfitPnl: 4_000_000,
    });
    expect(exactBoundary.normalRegime.baseRatePct).toBe(25);

    // ₹500 Cr turnover (> ₹400 Cr)
    const largeCo = computeCorporateTax({
      turnoverBaseYear: 5_000_000_000,
      taxableIncome: 5_000_000,
      bookProfitPnl: 4_000_000,
    });
    expect(largeCo.normalRegime.baseRatePct).toBe(30);
  });

  it("applies corporate surcharge marginal relief at ₹10 Cr boundary", () => {
    // ₹10.05 Cr: triggers 12% surcharge tier, marginal relief caps tax+surcharge to (Tax@10Cr + 7% + excess)
    const income = 100_500_000;
    const relief = computeSurchargeWithRelief(income, 0.25, "corporate");
    expect(relief.marginalRelief).toBeGreaterThan(0);
    // Tax at 10 Cr = 2.5 Cr; 7% surcharge = 17.5L; total = 2.675 Cr + excess 5L = 2.725 Cr
    expect(relief.baseTax + relief.surchargePayable).toBe(27_250_000);
  });

  it("computes standalone MAT calculation for domestic companies", () => {
    const mat = computeMat(10_000_000);
    expect(mat.matRatePct).toBe(15);
    expect(mat.baseMat).toBe(1_500_000);
    expect(mat.cess).toBeGreaterThan(0);
    expect(mat.totalMat).toBeGreaterThan(1_500_000);
  });

  it("applies corporate surcharge marginal relief when income marginally exceeds ₹1 Cr", () => {
    // Income just above ₹1 Cr: ₹10,100,000 (1.01 Cr)
    const income = 10_100_000;
    const relief = computeSurchargeWithRelief(income, 0.25, "corporate");
    // Without relief: Base = 2,525,000; Surcharge 7% = 176,750 -> Total before relief = 2,701,750
    // Tax at 1 Cr = 2,500,000 + excess 100,000 = 2,600,000
    // Marginal relief = 2,701,750 - 2,600,000 = 101,750
    expect(relief.marginalRelief).toBeGreaterThan(0);
    expect(relief.baseTax + relief.surchargePayable).toBeLessThanOrEqual(2_600_000);
  });

  it("computes Minimum Alternate Tax (MAT u/s 115JB) and generates MAT credit when binding", () => {
    // Normal taxable income low (e.g. deductions) but book profit high
    const res = computeCorporateTax({
      turnoverBaseYear: 100_000_000,
      taxableIncome: 2_000_000, // Normal tax = 20L * 25% * 1.04 = 5.2L
      bookProfitPnl: 10_000_000, // MAT = 1 Cr * 15% * 1.04 = 15.6L
      broughtForwardMatCredit: 0,
    });
    expect(res.normalRegime.isMatBinding).toBe(true);
    expect(res.normalRegime.matCreditGenerated).toBeGreaterThan(0);
    expect(res.normalRegime.grossTaxLiability).toBe(res.normalRegime.mat.totalMat);
  });

  it("utilizes brought forward MAT credit when normal tax exceeds MAT", () => {
    const res = computeCorporateTax({
      turnoverBaseYear: 100_000_000,
      taxableIncome: 10_000_000, // Normal tax = 1Cr * 25% * 1.04 = 26L
      bookProfitPnl: 5_000_000, // MAT = 50L * 15% * 1.04 = 7.8L
      broughtForwardMatCredit: 500_000, // 5L available
    });
    expect(res.normalRegime.isMatBinding).toBe(false);
    expect(res.normalRegime.matCreditUtilized).toBe(500_000);
    expect(res.normalRegime.closingMatCredit).toBe(0);
  });

  it("computes Firm & LLP Alternate Minimum Tax (AMT u/s 115JC at 18.5%)", () => {
    const firmAmt = computeFirmAmt(10_000_000, {
      deductionsUnderHeadingC: 5_000_000, // 80JJAA etc.
    });
    expect(firmAmt.normalTax.total).toBe(Math.round(10_000_000 * 0.30 * 1.04));
    expect(firmAmt.amt.adjustedTotalIncome).toBe(15_000_000);
    expect(firmAmt.amt.baseAmt).toBe(Math.round(15_000_000 * 0.185));
  });

  it("calculates corporate advance tax schedule with 234C interest on shortfall", () => {
    const adv = computeCorporateAdvanceTax(1_000_000, 200_000, [0, 0, 0, 0]); // Zero paid
    expect(adv.netEstimatedTax).toBe(800_000);
    expect(adv.instalments.length).toBe(4);
    expect(adv.instalments[0].cumulativePct).toBe(15);
    expect(adv.instalments[1].cumulativePct).toBe(45);
    expect(adv.instalments[2].cumulativePct).toBe(75);
    expect(adv.instalments[3].cumulativePct).toBe(100);
    expect(adv.totalInterest234C).toBeGreaterThan(0);
    expect(adv.is234BApplicable).toBe(true);
  });

  it("applies advance tax safe harbour (12% by June 15, 36% by Sept 15)", () => {
    const netTax = 1_000_000;
    // Paid 12% in Q1 (120k), 24% in Q2 (cum 360k), 39% in Q3 (cum 750k), 25% in Q4 (cum 1M)
    const adv = computeCorporateAdvanceTax(netTax, 0, [120_000, 240_000, 390_000, 250_000]);
    expect(adv.instalments[0].shortfall).toBe(0);
    expect(adv.instalments[1].shortfall).toBe(0);
    expect(adv.instalments[2].shortfall).toBe(0);
    expect(adv.instalments[3].shortfall).toBe(0);
    expect(adv.totalInterest234C).toBe(0);
    expect(adv.is234BApplicable).toBe(false);
  });

  it("exempts advance tax interest under Section 208 when liability is under ₹10,000", () => {
    const adv = computeCorporateAdvanceTax(8_000, 0, [0, 0, 0, 0]);
    expect(adv.totalInterest234C).toBe(0);
    expect(adv.is234BApplicable).toBe(false);
    expect(adv.instalments[0].shortfall).toBe(0);
  });
});
