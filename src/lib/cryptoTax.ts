/**
 * Virtual Digital Assets (VDA) & Cryptocurrency Tax Engine.
 * Governing Law: Section 115BBH & Section 194S of the Income-tax Act, 1961 (inserted via Finance Act, 2022).
 *
 * Statutory Rules:
 * 1. Flat 30% tax on income from transfer of any virtual digital asset (VDA).
 * 2. 4% Health & Education Cess applies on the tax, yielding an effective base rate of 31.2%.
 * 3. Surcharge applies if total income exceeds statutory thresholds (10%, 15%, 25%).
 * 4. STRICT NO SET-OFF: Loss from transfer of one VDA cannot be set off against income from another VDA (s.115BBH(2)(b)).
 * 5. NO DEDUCTION ALLOWED: No expenditure (brokerage, internet, electricity, mining equipment, depreciation) allowed, EXCEPT cost of acquisition (s.115BBH(2)(a)).
 * 6. NO CARRY-FORWARD: Unabsorbed VDA losses cannot be carried forward to subsequent assessment years.
 * 7. Section 194S TDS: 1% tax deducted at source on transfer consideration exceeding threshold:
 *    - ₹50,000 for specified persons (individual/HUF without business or under 44AB threshold).
 *    - ₹10,000 for non-specified persons.
 */

export type VdaAssetType = "crypto" | "nft" | "token" | "airdrop" | "mining" | "staking";

export interface VdaTransaction {
  id: string;
  assetName: string; // e.g. "BTC", "ETH", "Bored Ape NFT"
  assetType: VdaAssetType;
  saleDate: string; // YYYY-MM-DD
  acquisitionDate?: string;
  saleConsideration: number; // Gross proceeds in INR
  costOfAcquisition: number; // Purchase price in INR (0 for airdrops)
  tdsDeducted194S?: number; // 1% TDS deducted by exchange/buyer
  notes?: string;
}

export interface VdaProcessedTrade {
  id: string;
  assetName: string;
  assetType: VdaAssetType;
  saleConsideration: number;
  costOfAcquisition: number;
  grossProfitOrLoss: number;
  isProfit: boolean;
  taxableGain: number; // Profits count towards tax; losses count as 0 for tax
  disallowedLoss: number; // Loss that cannot be set off against other gains
  baseTaxLiability: number; // 30% on taxableGain
  tdsCredit194S: number;
}

export interface VdaScheduleEntry {
  srNo: number;
  dateOfAcquisition: string;
  dateOfTransfer: string;
  headUnderWhichTaxable: "Capital Gains" | "Income from Other Sources";
  costOfAcquisition: number;
  considerationReceived: number;
  netIncome: number;
}

export interface VdaTaxReport {
  totalTrades: number;
  profitableTradesCount: number;
  lossMakingTradesCount: number;
  totalSaleProceeds: number;
  totalCostOfAcquisition: number;
  netNominalPnl: number; // Total gains minus total losses (what user thinks they made)
  totalTaxableGains: number; // Statutory tax base (sum of positive gains only!)
  totalDisallowedLosses: number; // Trapped losses that cannot offset gains
  taxRatePct: number; // Flat 30%
  baseTax30Pct: number;
  cess4Pct: number;
  effectiveTaxRatePct: number; // 31.2%
  totalTaxLiability: number;
  totalTdsDeducted194S: number;
  netTaxPayableOrRefund: number;
  penaltyVsNominalNetting: number; // Additional tax forced by s.115BBH no-loss-setoff rule!
  scheduleVdaDraft: VdaScheduleEntry[];
  complianceNotes: string[];
}

export function computeVdaTax(
  trades: VdaTransaction[],
  opts?: { isSpecifiedPerson?: boolean }
): VdaTaxReport {
  let totalSaleProceeds = 0;
  let totalCostOfAcquisition = 0;
  let totalTaxableGains = 0;
  let totalDisallowedLosses = 0;
  let totalTdsDeducted194S = 0;
  let profitableTradesCount = 0;
  let lossMakingTradesCount = 0;

  const scheduleVdaDraft: VdaScheduleEntry[] = [];
  const complianceNotes: string[] = [];

  trades.forEach((t, idx) => {
    const sale = Math.max(0, t.saleConsideration);
    const cost = Math.max(0, t.costOfAcquisition);
    const pnl = sale - cost;

    totalSaleProceeds += sale;
    totalCostOfAcquisition += cost;

    // Default 1% TDS u/s 194S if not specified
    const reportedTds = t.tdsDeducted194S !== undefined ? t.tdsDeducted194S : 0;
    totalTdsDeducted194S += reportedTds;

    let taxableGain = 0;
    let disallowedLoss = 0;

    if (pnl > 0) {
      taxableGain = pnl;
      totalTaxableGains += pnl;
      profitableTradesCount++;
    } else if (pnl < 0) {
      disallowedLoss = Math.abs(pnl);
      totalDisallowedLosses += disallowedLoss;
      lossMakingTradesCount++;
    }

    const baseTax = Math.round(taxableGain * 0.3);

    scheduleVdaDraft.push({
      srNo: idx + 1,
      dateOfAcquisition: t.acquisitionDate || "2024-04-01",
      dateOfTransfer: t.saleDate || "2025-03-31",
      headUnderWhichTaxable: t.assetType === "airdrop" || t.assetType === "staking" ? "Income from Other Sources" : "Capital Gains",
      costOfAcquisition: cost,
      considerationReceived: sale,
      netIncome: pnl,
    });

    return {
      id: t.id,
      assetName: t.assetName,
      assetType: t.assetType,
      saleConsideration: sale,
      costOfAcquisition: cost,
      grossProfitOrLoss: pnl,
      isProfit: pnl > 0,
      taxableGain,
      disallowedLoss,
      baseTaxLiability: baseTax,
      tdsCredit194S: reportedTds,
    };
  });

  const netNominalPnl = totalSaleProceeds - totalCostOfAcquisition;

  // Base 30% tax strictly on totalTaxableGains
  const baseTax30Pct = Math.round(totalTaxableGains * 0.3);
  const cess4Pct = Math.round(baseTax30Pct * 0.04);
  const totalTaxLiability = baseTax30Pct + cess4Pct;

  // Additional tax pain from s.115BBH no-setoff clause
  const taxIfLossesCouldOffset = Math.max(0, Math.round(Math.max(0, netNominalPnl) * 0.312));
  const penaltyVsNominalNetting = Math.max(0, totalTaxLiability - taxIfLossesCouldOffset);

  const netTaxPayableOrRefund = totalTaxLiability - totalTdsDeducted194S;

  // Generate statutory compliance notes
  if (totalDisallowedLosses > 0) {
    complianceNotes.push(
      `Section 115BBH(2)(b) strictly prohibits setting off ₹${totalDisallowedLosses.toLocaleString("en-IN")} of losses against your ₹${totalTaxableGains.toLocaleString("en-IN")} gains. You owe ₹${penaltyVsNominalNetting.toLocaleString("en-IN")} more tax than normal equity capital gains.`
    );
  }

  if (totalTdsDeducted194S > 0) {
    complianceNotes.push(
      `₹${totalTdsDeducted194S.toLocaleString("en-IN")} of 1% TDS deducted u/s 194S has been credited against your final tax liability. Reconcile this in Form 26AS/AIS Part E.`
    );
  }

  const threshold194S = opts?.isSpecifiedPerson ? 50_000 : 10_000;
  if (totalSaleProceeds > threshold194S) {
    complianceNotes.push(
      `Your total VDA consideration (₹${totalSaleProceeds.toLocaleString("en-IN")}) exceeds the Section 194S threshold (₹${threshold194S.toLocaleString("en-IN")}). The deductor is mandated to report under Form 26QE / TDS statement.`
    );
  }

  complianceNotes.push(
    "Virtual Digital Assets are reported exclusively under Schedule VDA in ITR-2 (for non-business investors) or ITR-3 (for business/traders)."
  );

  return {
    totalTrades: trades.length,
    profitableTradesCount,
    lossMakingTradesCount,
    totalSaleProceeds,
    totalCostOfAcquisition,
    netNominalPnl,
    totalTaxableGains,
    totalDisallowedLosses,
    taxRatePct: 30,
    baseTax30Pct,
    cess4Pct,
    effectiveTaxRatePct: 31.2,
    totalTaxLiability,
    totalTdsDeducted194S,
    netTaxPayableOrRefund,
    penaltyVsNominalNetting,
    scheduleVdaDraft,
    complianceNotes,
  };
}
