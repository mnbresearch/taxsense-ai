"use client";

import Link from "next/link";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function RegimeBreakevenWidget() {
  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
              🎯
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Regime Breakeven Curve</h3>
              <p className="text-[11px] text-stone-400">At what deduction level does Old beat New?</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold">
            Sec. 115BAC
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <span className="text-[10px] font-semibold uppercase text-stone-500 block">Gross Income</span>
              <span className="text-lg font-bold text-white mt-1 block">₹15,00,000</span>
              <span className="text-[10px] text-stone-400 block mt-0.5">Benchmark</span>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <span className="text-[10px] font-semibold uppercase text-stone-500 block">Breakeven Deductions</span>
              <span className="text-lg font-bold text-emerald-400 mt-1 block">₹4,25,000</span>
              <span className="text-[10px] text-emerald-300/80 block mt-0.5">80C + 80D + HRA</span>
            </div>
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed">
            If your total deductions (80C + 80D + HRA + NPS) exceed <strong>₹4.25L</strong>, the Old Regime saves you money. Below that, the New Regime is statistically unbeatable.
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/slabs" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Slab cliff explorer →
        </Link>
        <Link
          href="/tools/breakeven"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Open Breakeven Matrix
        </Link>
      </div>
    </div>
  );
}
