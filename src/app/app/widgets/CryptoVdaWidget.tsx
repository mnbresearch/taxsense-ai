"use client";

import Link from "next/link";

export default function CryptoVdaWidget() {
  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-500/10 text-yellow-400 font-bold text-sm">
              🪙
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Crypto &amp; VDA Tax Shield</h3>
              <p className="text-[11px] text-stone-400">Section 115BBH &amp; Section 194S TDS</p>
            </div>
          </div>
          <span className="rounded-full bg-yellow-500/10 text-yellow-300 border border-yellow-500/30 px-2 py-0.5 text-[10px] font-bold">
            Flat 30% Tax
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
                Statutory Tax Rate
              </span>
              <span className="text-xl font-black text-white mt-0.5 block">30% + 4% Cess</span>
              <span className="text-[10px] text-stone-400 block mt-0.5">31.2% flat on gross gains</span>
            </div>

            <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
                Loss Set-off Rule
              </span>
              <span className="text-xl font-black text-red-400 mt-0.5 block">0% Set-Off</span>
              <span className="text-[10px] text-red-300/80 block mt-0.5">Strictly quarantined</span>
            </div>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Section 194S 1% TDS Reconciliation</span>
              <span className="text-[11px] text-stone-400 block mt-0.5">Match exchange deductions against Form 26AS Part E</span>
            </div>
            <span className="rounded-md bg-emerald-500/20 text-emerald-300 px-2 py-1 text-[10px] font-bold">
              Active Shield
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/crypto" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Open Full 115BBH Simulator →
        </Link>
        <Link
          href="/tools/crypto"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Generate Schedule VDA
        </Link>
      </div>
    </div>
  );
}
