import { describe, it, expect } from "vitest";
import { computeVdaTax, type VdaTransaction } from "../src/lib/cryptoTax";

describe("Crypto & Virtual Digital Asset (VDA) Tax Engine (Section 115BBH & 194S)", () => {
  it("computes flat 30% tax + 4% cess (31.2% effective) on simple crypto gains", () => {
    const trades: VdaTransaction[] = [
      {
        id: "vda_1",
        assetName: "Bitcoin (BTC)",
        assetType: "crypto",
        saleDate: "2024-11-15",
        saleConsideration: 500_000,
        costOfAcquisition: 300_000, // Gain = 200,000
        tdsDeducted194S: 5000,
      },
    ];

    const report = computeVdaTax(trades);
    expect(report.totalTaxableGains).toBe(200_000);
    expect(report.taxRatePct).toBe(30);
    expect(report.baseTax30Pct).toBe(60_000); // 30% of 2L
    expect(report.cess4Pct).toBe(2400); // 4% of 60k
    expect(report.totalTaxLiability).toBe(62_400); // 31.2%
    expect(report.totalTdsDeducted194S).toBe(5000);
    expect(report.netTaxPayableOrRefund).toBe(57_400);
    expect(report.totalDisallowedLosses).toBe(0);
    expect(report.scheduleVdaDraft.length).toBe(1);
    expect(report.scheduleVdaDraft[0].netIncome).toBe(200_000);
  });

  it("strictly enforces Section 115BBH(2)(b) NO-SET-OFF of losses across different tokens", () => {
    // Trader made 3,00,000 on Solana, but lost 2,00,000 on Ethereum
    // Nominal profit is only 1,00,000. Under normal tax rules, tax would be on 1,00,000.
    // Under Section 115BBH, tax is strictly on the 3,00,000 gain; the 2,00,000 loss is completely trapped!
    const trades: VdaTransaction[] = [
      {
        id: "vda_sol",
        assetName: "Solana (SOL)",
        assetType: "crypto",
        saleDate: "2024-09-10",
        saleConsideration: 500_000,
        costOfAcquisition: 200_000, // Profit: +3,00,000
        tdsDeducted194S: 5000,
      },
      {
        id: "vda_eth",
        assetName: "Ethereum (ETH)",
        assetType: "crypto",
        saleDate: "2024-10-20",
        saleConsideration: 400_000,
        costOfAcquisition: 600_000, // Loss: -2,00,000
        tdsDeducted194S: 4000,
      },
    ];

    const report = computeVdaTax(trades);

    expect(report.netNominalPnl).toBe(100_000);
    expect(report.totalTaxableGains).toBe(300_000);
    expect(report.totalDisallowedLosses).toBe(200_000);
    // Tax is 30% of 3L = 90,000 + 4% cess = 93,600
    expect(report.totalTaxLiability).toBe(93_600);
    // If netting was allowed: 31.2% of 1L = 31,200. Penalty = 93,600 - 31,200 = 62,400!
    expect(report.penaltyVsNominalNetting).toBe(62_400);
    expect(report.complianceNotes.some((n) => n.includes("strictly prohibits setting off"))).toBe(true);
  });

  it("handles airdrops and staking income with zero cost of acquisition", () => {
    const trades: VdaTransaction[] = [
      {
        id: "vda_airdrop",
        assetName: "Uniswap Airdrop (UNI)",
        assetType: "airdrop",
        saleDate: "2024-12-01",
        saleConsideration: 75_000,
        costOfAcquisition: 0,
        tdsDeducted194S: 750,
      },
    ];

    const report = computeVdaTax(trades);
    expect(report.totalTaxableGains).toBe(75_000);
    expect(report.scheduleVdaDraft[0].headUnderWhichTaxable).toBe("Income from Other Sources");
    expect(report.totalTaxLiability).toBe(Math.round(75_000 * 0.312));
  });
});
