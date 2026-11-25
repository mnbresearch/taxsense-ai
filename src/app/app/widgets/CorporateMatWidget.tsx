"use client";

import Link from "next/link";

export default function CorporateMatWidget() {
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
              <p className="text-[11px] text-stone-400">Section 115BAA (22%) vs MAT 15% Credit</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            AY 2026-27
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Section 115BAA
            </span>
            <span className="text-xl font-black text-white mt-0.5 block">25.17%</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">22% + 10% Surcharge + Cess</span>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              MAT Section 115JB
            </span>
            <span className="text-xl font-black text-amber-400 mt-0.5 block">15% + Surch.</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">15-year credit carry forward</span>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-stone-400 leading-relaxed">
          Switching to 115BAA forfeits accumulated MAT credits and chapter VI-A deductions. Run the multi-year breakeven simulator before exercising the irrevocable option in Form 10-IC.
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/enterprise-tds" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Enterprise TDS 194T Desk →
        </Link>
        <Link
          href="/tools/corporate-tax"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Open Corporate Simulator
        </Link>
      </div>
    </div>
  );
}
