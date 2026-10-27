"use client";

import { useState } from "react";
import { computeCorporateTax } from "@/lib/corporateTax";

export default function CorporateSimulatorClient() {
  const [taxableIncome, setTaxableIncome] = useState<number>(25_000_000); // 2.5 Cr
  const [turnoverUnder400Cr, setTurnoverUnder400Cr] = useState<boolean>(true);
  const [bookProfit, setBookProfit] = useState<number>(28_000_000); // 2.8 Cr
  const [additions, setAdditions] = useState<number>(2_000_000);
  const [deductions, setDeductions] = useState<number>(1_000_000);
  const [bfMatCredit, setBfMatCredit] = useState<number>(0);
  const [newMfg, setNewMfg] = useState<boolean>(false);

  const comp = computeCorporateTax({
    turnoverBaseYear: turnoverUnder400Cr ? 2_000_000_000 : 5_000_000_000,
    taxableIncome,
    bookProfitPnl: bookProfit,
    bookProfitAdjustments: { additions, deductions },
    isNewManufacturing: newMfg,
    broughtForwardMatCredit: bfMatCredit,
  });

  return (
    <div className="space-y-8">
      {/* Input controls */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold uppercase text-stone-500">
            Taxable Income (PGBP) ₹
          </label>
          <input
            type="number"
            value={taxableIncome}
            onChange={(e) => setTaxableIncome(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
          />
          <span className="text-[11px] text-stone-400">Taxable income under normal provisions</span>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-stone-500">
            Book Profit (P&amp;L) ₹
          </label>
          <input
            type="number"
            value={bookProfit}
            onChange={(e) => setBookProfit(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
          />
          <span className="text-[11px] text-stone-400">Net profit as per Companies Act 2013</span>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-stone-500">
            Base Year Turnover
          </label>
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={() => setTurnoverUnder400Cr(true)}
              className={`flex-1 rounded-lg border py-2 text-xs font-bold ${
                turnoverUnder400Cr ? "border-brand-600 bg-brand-50 text-brand-700" : "border-stone-200 text-stone-600"
              }`}
            >
              ≤ ₹400 Cr (25%)
            </button>
            <button
              type="button"
              onClick={() => setTurnoverUnder400Cr(false)}
              className={`flex-1 rounded-lg border py-2 text-xs font-bold ${
                !turnoverUnder400Cr ? "border-brand-600 bg-brand-50 text-brand-700" : "border-stone-200 text-stone-600"
              }`}
            >
              &gt; ₹400 Cr (30%)
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-stone-500">
            Book Profit Additions u/s 115JB ₹
          </label>
          <input
            type="number"
            value={additions}
            onChange={(e) => setAdditions(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
          />
          <span className="text-[11px] text-stone-400">Taxes, reserves, provisions to add back</span>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-stone-500">
            Book Profit Deductions u/s 115JB ₹
          </label>
          <input
            type="number"
            value={deductions}
            onChange={(e) => setDeductions(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
          />
          <span className="text-[11px] text-stone-400">Depreciation without revaluation, past loss</span>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-stone-500">
            Brought Forward MAT Credit ₹
          </label>
          <input
            type="number"
            value={bfMatCredit}
            onChange={(e) => setBfMatCredit(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm"
          />
          <span className="text-[11px] text-stone-400">Unexpired MAT credit u/s 115JAA</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer text-sm text-stone-700">
          <input
            type="checkbox"
            checked={newMfg}
            onChange={(e) => setNewMfg(e.target.checked)}
            className="rounded border-stone-300 text-brand-600"
          />
          <span>Eligible as New Manufacturing Company under Section 115BAB (15% rate)</span>
        </label>
      </div>

      {/* Recommended banner */}
      <div className="rounded-xl bg-linear-to-r from-brand-900 to-brand-700 p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
              Optimal Regime Selected
            </span>
            <h2 className="mt-1 text-2xl font-black">
              {comp.recommendedRegime === "115BAA"
                ? "Section 115BAA (22% Concessional Regime)"
                : comp.recommendedRegime === "115BAB"
                ? "Section 115BAB (15% Manufacturing Regime)"
                : "Normal Corporate Regime (with MAT)"}
            </h2>
            <p className="mt-1 text-xs text-brand-100">{comp.summary}</p>
          </div>
          {comp.netSavings > 0 && (
            <div className="rounded-lg bg-white/10 px-4 py-2 text-right">
              <div className="text-xs uppercase tracking-wide text-brand-200">Tax Saved</div>
              <div className="text-2xl font-extrabold text-emerald-300">
                ₹{comp.netSavings.toLocaleString("en-IN")}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Section 115BAA */}
        <div
          className={`flex flex-col rounded-2xl border p-6 ${
            comp.recommendedRegime === "115BAA"
              ? "border-2 border-brand-600 bg-white shadow-md"
              : "border-stone-200 bg-stone-50"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-stone-900">Section 115BAA</h3>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 border border-brand-200">
              Flat 22%
            </span>
          </div>
          <div className="mt-4 text-3xl font-extrabold text-stone-900">
            ₹{comp.regime115BAA.totalTax.toLocaleString("en-IN")}
          </div>
          <p className="mt-1 text-xs text-stone-500">Effective rate: {comp.regime115BAA.effectiveRatePct}%</p>

          <div className="mt-4 border-t border-stone-200 pt-3 text-xs space-y-1.5 text-stone-600">
            <div className="flex justify-between">
              <span>Base Tax (22%):</span>
              <span className="font-semibold">₹{comp.regime115BAA.baseTax.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span>Surcharge (10% flat):</span>
              <span className="font-semibold">₹{comp.regime115BAA.surcharge.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span>Health &amp; Edu Cess (4%):</span>
              <span className="font-semibold">₹{comp.regime115BAA.cess.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between font-bold text-stone-800 pt-1 border-t">
              <span>MAT Applicable:</span>
              <span className="text-emerald-600">NO (Exempt)</span>
            </div>
          </div>
        </div>

        {/* Normal Regime */}
        <div
          className={`flex flex-col rounded-2xl border p-6 ${
            comp.recommendedRegime === "normal"
              ? "border-2 border-brand-600 bg-white shadow-md"
              : "border-stone-200 bg-stone-50"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-stone-900">Normal Regime + MAT</h3>
            <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-700">
              {comp.normalRegime.baseRatePct}% Base
            </span>
          </div>
          <div className="mt-4 text-3xl font-extrabold text-stone-900">
            ₹{comp.normalRegime.netTaxLiability.toLocaleString("en-IN")}
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Effective rate: {comp.normalRegime.effectiveRatePct}% ·{" "}
            {comp.normalRegime.isMatBinding ? "MAT Binding" : "Normal Tax Binding"}
          </p>

          <div className="mt-4 border-t border-stone-200 pt-3 text-xs space-y-1.5 text-stone-600">
            <div className="flex justify-between">
              <span>Normal Tax Liability:</span>
              <span className="font-semibold">
                ₹{comp.normalRegime.normalTaxBeforeMat.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between">
              <span>MAT u/s 115JB (15%):</span>
              <span className="font-semibold">₹{comp.normalRegime.mat.totalMat.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between">
              <span>MAT Credit Generated:</span>
              <span className="font-semibold text-emerald-600">
                ₹{comp.normalRegime.matCreditGenerated.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between">
              <span>MAT Credit Utilized:</span>
              <span className="font-semibold text-brand-700">
                ₹{comp.normalRegime.matCreditUtilized.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between font-bold text-stone-800 pt-1 border-t">
              <span>Closing MAT Credit:</span>
              <span>₹{comp.normalRegime.closingMatCredit.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Section 115BAB */}
        {comp.regime115BAB ? (
          <div
            className={`flex flex-col rounded-2xl border p-6 ${
              comp.recommendedRegime === "115BAB"
                ? "border-2 border-brand-600 bg-white shadow-md"
                : "border-stone-200 bg-stone-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-stone-900">Section 115BAB</h3>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                New Mfg 15%
              </span>
            </div>
            <div className="mt-4 text-3xl font-extrabold text-stone-900">
              ₹{comp.regime115BAB.totalTax.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-stone-500">Effective rate: {comp.regime115BAB.effectiveRatePct}%</p>

            <div className="mt-4 border-t border-stone-200 pt-3 text-xs space-y-1.5 text-stone-600">
              <div className="flex justify-between">
                <span>Base Tax (15%):</span>
                <span className="font-semibold">₹{comp.regime115BAB.baseTax.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>Surcharge (10% flat):</span>
                <span className="font-semibold">₹{comp.regime115BAB.surcharge.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>Health &amp; Edu Cess (4%):</span>
                <span className="font-semibold">₹{comp.regime115BAB.cess.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between font-bold text-stone-800 pt-1 border-t">
                <span>MAT Applicable:</span>
                <span className="text-emerald-600">NO (Exempt)</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-center rounded-2xl border border-dashed border-stone-300 p-6 text-center text-stone-500">
            <span className="text-2xl">🏭</span>
            <h4 className="mt-2 font-semibold">New Manufacturing (115BAB)?</h4>
            <p className="mt-1 text-xs text-stone-400">
              Check the box above to simulate the ultra-low 15% manufacturing rate.
            </p>
          </div>
        )}
      </div>

      {/* Statutory audit notes */}
      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Statutory Compliance Observations
        </h4>
        <ul className="mt-3 space-y-1.5 text-xs text-stone-600">
          {comp.regime115BAA.notes.map((n, i) => (
            <li key={`baa_${i}`} className="flex gap-2">
              <span className="text-brand-600">•</span>
              <span>{n}</span>
            </li>
          ))}
          {comp.normalRegime.notes.map((n, i) => (
            <li key={`norm_${i}`} className="flex gap-2">
              <span className="text-stone-400">•</span>
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
