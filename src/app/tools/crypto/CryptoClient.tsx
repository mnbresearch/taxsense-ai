"use client";

import { useState } from "react";
import { computeVdaTax, type VdaTransaction, type VdaAssetType } from "@/lib/cryptoTax";

const PRESET_TRADES: VdaTransaction[] = [
  {
    id: "tx_1",
    assetName: "Bitcoin (BTC)",
    assetType: "crypto",
    saleDate: "2024-11-10",
    acquisitionDate: "2024-05-12",
    saleConsideration: 450_000,
    costOfAcquisition: 250_000,
    tdsDeducted194S: 4500,
  },
  {
    id: "tx_2",
    assetName: "Ethereum (ETH)",
    assetType: "crypto",
    saleDate: "2024-12-05",
    acquisitionDate: "2024-06-20",
    saleConsideration: 180_000,
    costOfAcquisition: 280_000, // Loss of ₹1,00,000
    tdsDeducted194S: 1800,
  },
  {
    id: "tx_3",
    assetName: "Solana (SOL)",
    assetType: "crypto",
    saleDate: "2025-01-18",
    acquisitionDate: "2024-08-15",
    saleConsideration: 320_000,
    costOfAcquisition: 170_000, // Gain of ₹1,50,000
    tdsDeducted194S: 3200,
  },
  {
    id: "tx_4",
    assetName: "Arbitrum Airdrop",
    assetType: "airdrop",
    saleDate: "2025-02-02",
    acquisitionDate: "2025-02-01",
    saleConsideration: 65_000,
    costOfAcquisition: 0,
    tdsDeducted194S: 650,
  },
];

export default function CryptoClient() {
  const [trades, setTrades] = useState<VdaTransaction[]>(PRESET_TRADES);
  const [isSpecifiedPerson, setIsSpecifiedPerson] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<"summary" | "trades" | "schedule_vda">("summary");

  // Form for adding custom trade
  const [newAsset, setNewAsset] = useState("Matic (POL)");
  const [newType, setNewType] = useState<VdaAssetType>("crypto");
  const [newSale, setNewSale] = useState(120_000);
  const [newCost, setNewCost] = useState(80_000);

  const report = computeVdaTax(trades, { isSpecifiedPerson });

  const handleAddTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const trade: VdaTransaction = {
      id: "tx_" + Date.now(),
      assetName: newAsset,
      assetType: newType,
      saleDate: "2025-03-01",
      acquisitionDate: "2024-10-01",
      saleConsideration: Number(newSale),
      costOfAcquisition: Number(newCost),
      tdsDeducted194S: Math.round(Number(newSale) * 0.01),
    };
    setTrades([...trades, trade]);
    setNewAsset("");
  };

  const handleRemoveTrade = (id: string) => {
    setTrades(trades.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-8">
      {/* Top Banner / Statutory Warning */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 text-amber-200">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-amber-300">Section 115BBH Statutory Rule in Force (AY 2026-27)</h3>
              <label className="flex items-center gap-1.5 text-xs text-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSpecifiedPerson}
                  onChange={(e) => setIsSpecifiedPerson(e.target.checked)}
                  className="rounded border-amber-400 bg-amber-900 text-amber-500"
                />
                <span>Specified Person (₹50k 194S threshold)</span>
              </label>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/80">
              Unlike stock trading, <strong>crypto and VDA losses CANNOT be set off against gains</strong> across different tokens or any other head of income. Losses cannot be carried forward. Tax is charged at a flat <strong>30% + 4% cess (31.2%)</strong> on every winning trade.
            </p>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Gross Proceeds</span>
          <div className="mt-2 text-2xl font-black text-stone-900">
            ₹{report.totalSaleProceeds.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-xs text-stone-500">{trades.length} recorded transfers</div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Taxable VDA Gains</span>
          <div className="mt-2 text-2xl font-black text-emerald-700">
            ₹{report.totalTaxableGains.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            {report.profitableTradesCount} profitable trades
          </div>
        </div>

        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Trapped Losses (Disallowed)</span>
          <div className="mt-2 text-2xl font-black text-red-700">
            ₹{report.totalDisallowedLosses.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-xs text-red-600">Zero relief u/s 115BBH(2)(b)</div>
        </div>

        <div className="rounded-2xl border-2 border-brand-600 bg-brand-900 p-5 text-white shadow-md">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Total Tax Liability (31.2%)</span>
          <div className="mt-2 text-3xl font-black text-white">
            ₹{report.totalTaxLiability.toLocaleString("en-IN")}
          </div>
          <div className="mt-1 text-xs text-emerald-200">
            ₹{report.totalTdsDeducted194S.toLocaleString("en-IN")} 194S TDS credited
          </div>
        </div>
      </div>

      {/* Additional Tax Due to No-Loss-Setoff comparison pill */}
      {report.penaltyVsNominalNetting > 0 && (
        <div className="rounded-2xl border border-purple-200 bg-purple-50 p-5 text-purple-900">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-purple-700">The 115BBH No-Setoff Impact</div>
              <div className="text-lg font-bold">
                Your nominal net profit is only ₹{report.netNominalPnl.toLocaleString("en-IN")}, but you are taxed on ₹{report.totalTaxableGains.toLocaleString("en-IN")}.
              </div>
            </div>
            <div className="rounded-xl bg-purple-200/80 px-4 py-2 text-right">
              <div className="text-xs text-purple-800">Additional Tax Forced:</div>
              <div className="text-xl font-black text-purple-950">+₹{report.penaltyVsNominalNetting.toLocaleString("en-IN")}</div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-stone-200">
        <button
          type="button"
          onClick={() => setActiveView("summary")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
            activeView === "summary" ? "border-brand-600 text-brand-700" : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          1 · Executive Tax Breakdown
        </button>
        <button
          type="button"
          onClick={() => setActiveView("trades")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
            activeView === "trades" ? "border-brand-600 text-brand-700" : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          2 · Trade Ledger &amp; Add Transaction
        </button>
        <button
          type="button"
          onClick={() => setActiveView("schedule_vda")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
            activeView === "schedule_vda" ? "border-brand-600 text-brand-700" : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          3 · Official Schedule VDA Preview (ITR-2/3)
        </button>
      </div>

      {activeView === "summary" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="text-base font-bold text-stone-900">Tax Calculation Summary</h3>
            <div className="mt-4 divide-y divide-stone-100 text-sm">
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Total VDA Sale Consideration:</span>
                <span className="font-semibold text-stone-900">₹{report.totalSaleProceeds.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Cost of Acquisition (Allowable u/s 115BBH(2)(a)):</span>
                <span className="font-semibold text-stone-900">₹{report.totalCostOfAcquisition.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Taxable Gains (Profitable transactions only):</span>
                <span className="font-semibold text-emerald-700">₹{report.totalTaxableGains.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Disallowed Losses (Trap u/s 115BBH(2)(b)):</span>
                <span className="font-semibold text-red-600">₹{report.totalDisallowedLosses.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Base Tax @ 30%:</span>
                <span className="font-semibold text-stone-900">₹{report.baseTax30Pct.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Health &amp; Education Cess @ 4%:</span>
                <span className="font-semibold text-stone-900">₹{report.cess4Pct.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5 bg-stone-50 px-2 rounded-lg font-bold">
                <span className="text-stone-800">Gross VDA Tax Liability:</span>
                <span className="text-stone-900">₹{report.totalTaxLiability.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="text-stone-600">Less: Section 194S TDS Deducted (1%):</span>
                <span className="font-semibold text-emerald-700">-₹{report.totalTdsDeducted194S.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between py-3 bg-brand-50/50 px-3 rounded-lg text-base font-extrabold text-brand-900">
                <span>Net Tax Payable / (Refund):</span>
                <span>₹{report.netTaxPayableOrRefund.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="text-base font-bold text-stone-900">Statutory Compliance Notes</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-stone-600">
              {report.complianceNotes.map((note, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-brand-600 font-bold">•</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeView === "trades" && (
        <div className="space-y-6">
          {/* Add Trade Form */}
          <form onSubmit={handleAddTrade} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wide">Add VDA Transaction</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600">Asset Name</label>
                <input
                  type="text"
                  value={newAsset}
                  onChange={(e) => setNewAsset(e.target.value)}
                  placeholder="e.g. BTC, ETH, NFT"
                  required
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Asset Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as VdaAssetType)}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
                >
                  <option value="crypto">Cryptocurrency</option>
                  <option value="nft">NFT</option>
                  <option value="airdrop">Airdrop (Cost = 0)</option>
                  <option value="staking">Staking Reward</option>
                  <option value="token">Utility Token</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Sale Consideration ₹</label>
                <input
                  type="number"
                  value={newSale}
                  onChange={(e) => setNewSale(Number(e.target.value))}
                  required
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Cost of Acquisition ₹</label>
                <input
                  type="number"
                  value={newCost}
                  onChange={(e) => setNewCost(Number(e.target.value))}
                  required
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 transition"
            >
              + Add to VDA Ledger
            </button>
          </form>

          {/* Ledger Table */}
          <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 font-bold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="p-3">Asset</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Sale ₹</th>
                  <th className="p-3 text-right">Cost ₹</th>
                  <th className="p-3 text-right">P&amp;L ₹</th>
                  <th className="p-3 text-right">115BBH Taxable ₹</th>
                  <th className="p-3 text-right">194S TDS ₹</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {trades.map((t) => {
                  const pnl = t.saleConsideration - t.costOfAcquisition;
                  const isGain = pnl > 0;
                  return (
                    <tr key={t.id} className="hover:bg-stone-50/50">
                      <td className="p-3 font-semibold text-stone-900">{t.assetName}</td>
                      <td className="p-3 uppercase text-stone-500 text-[10px]">{t.assetType}</td>
                      <td className="p-3 text-right font-mono">₹{t.saleConsideration.toLocaleString("en-IN")}</td>
                      <td className="p-3 text-right font-mono">₹{t.costOfAcquisition.toLocaleString("en-IN")}</td>
                      <td className={`p-3 text-right font-mono font-bold ${isGain ? "text-emerald-700" : "text-red-600"}`}>
                        {isGain ? "+" : ""}₹{pnl.toLocaleString("en-IN")}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-stone-900">
                        ₹{(isGain ? pnl : 0).toLocaleString("en-IN")}
                      </td>
                      <td className="p-3 text-right font-mono text-stone-600">
                        ₹{(t.tdsDeducted194S || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveTrade(t.id)}
                          className="text-stone-400 hover:text-red-600"
                          title="Remove"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeView === "schedule_vda" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-stone-900">ITR Schedule VDA — Table Format</h3>
                <p className="text-xs text-stone-500">Official format as mandated by the Directorate of Income Tax (Systems) for ITR-2 and ITR-3.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(report.scheduleVdaDraft, null, 2));
                  alert("Schedule VDA JSON copied to clipboard!");
                }}
                className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-200"
              >
                Copy JSON
              </button>
            </div>

            <div className="mt-4 overflow-x-auto rounded-xl border border-stone-200">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 text-[11px]">
                  <tr>
                    <th className="p-2.5">Sr No</th>
                    <th className="p-2.5">Date of Acq</th>
                    <th className="p-2.5">Date of Transfer</th>
                    <th className="p-2.5">Head of Income</th>
                    <th className="p-2.5 text-right">Cost ₹</th>
                    <th className="p-2.5 text-right">Consideration ₹</th>
                    <th className="p-2.5 text-right">Net Income ₹</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {report.scheduleVdaDraft.map((row) => (
                    <tr key={row.srNo}>
                      <td className="p-2.5">{row.srNo}</td>
                      <td className="p-2.5">{row.dateOfAcquisition}</td>
                      <td className="p-2.5">{row.dateOfTransfer}</td>
                      <td className="p-2.5">{row.headUnderWhichTaxable}</td>
                      <td className="p-2.5 text-right">₹{row.costOfAcquisition.toLocaleString("en-IN")}</td>
                      <td className="p-2.5 text-right">₹{row.considerationReceived.toLocaleString("en-IN")}</td>
                      <td className="p-2.5 text-right font-bold text-stone-900">₹{row.netIncome.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
