"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { computeCorporateTax } from "@/lib/corporateTax";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function CorporateMatWidget() {
  const [taxableProfit, setTaxableProfit] = useState<number>(1_50_00_000);
  const [bookProfit, setBookProfit] = useState<number>(2_00_00_000);

  const cmp = useMemo(
    () =>
      computeCorporateTax({
        turnoverBaseYear: 500_000_000,
        taxableIncome: taxableProfit,
        bookProfitPnl: bookProfit,
      }),
    [taxableProfit, bookProfit]
  );

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
              🏢
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Corporate Tax &amp; MAT 115JB</h3>
              <p className="text-[11px] text-stone-400">Sec. 115BAA (2025 Act Sec. 200) vs MAT 15%</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            {cmp.recommendedRegime.toUpperCase()} Optimal
          </span>
        </div>

        {/* Inline Profit Inputs */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="text-[10px] font-semibold text-stone-400">
            Taxable Profit ₹
            <input
              type="number"
              min={0}
              step={500000}
              value={taxableProfit}
              onChange={(e) => setTaxableProfit(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 text-xs font-mono text-white"
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-400">
            P&amp;L Book Profit ₹
            <input
              type="number"
              min={0}
              step={500000}
              value={bookProfit}
              onChange={(e) => setBookProfit(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 text-xs font-mono text-amber-300"
            />
          </label>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              115BAA / Sec. 200
            </span>
            <span className="text-lg font-black text-white mt-0.5 block">
              {inr(cmp.regime115BAA.totalTax)}
            </span>
            <span className="text-[10px] text-emerald-400 block mt-0.5">
              {cmp.regime115BAA.effectiveRatePct}% · No MAT
            </span>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Normal + 115JB MAT
            </span>
            <span className="text-lg font-black text-amber-400 mt-0.5 block">
              {inr(cmp.normalRegime.netTaxLiability)}
            </span>
            <span className="text-[10px] text-stone-400 block mt-0.5">
              {cmp.normalRegime.isMatBinding ? `MAT Binding (Credit +${inr(cmp.normalRegime.matCreditGenerated)})` : "Normal Binding"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <span className="text-[11px] font-bold text-emerald-400">Saves {inr(cmp.netSavings)}</span>
        <Link
          href="/tools/corporate-tax"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Multi-Year MAT Ledger →
        </Link>
      </div>
    </div>
  );
}
