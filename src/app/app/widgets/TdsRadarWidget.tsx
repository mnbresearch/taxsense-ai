"use client";

import Link from "next/link";

export default function TdsRadarWidget() {
  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 font-bold text-sm">
              🧾
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">26AS &amp; AIS Credit Radar</h3>
              <p className="text-[11px] text-stone-400">Cross-match employer &amp; broker deductions</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            100% Client-Side
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
                TDS Credit Match Status
              </span>
              <span className="text-sm font-bold text-white mt-1 block">
                Ready for 26AS Reconciliation
              </span>
              <span className="text-[11px] text-stone-400 block mt-0.5">
                Paste statement to extract every section credit (192, 194A, 194J, 194S)
              </span>
            </div>
            <div className="text-right">
              <span className="text-2xl font-black text-emerald-400">0</span>
              <span className="text-[10px] text-stone-500 block">Mismatches</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-lg border border-stone-800 bg-stone-950 p-2 text-stone-300">
              <span className="text-emerald-400 font-bold">✓</span> No server storage
            </div>
            <div className="rounded-lg border border-stone-800 bg-stone-950 p-2 text-stone-300">
              <span className="text-emerald-400 font-bold">✓</span> De-duplicates TANs
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/tds-rates" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          View statutory TDS rates →
        </Link>
        <Link
          href="/tools/tds"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Reconcile 26AS Now
        </Link>
      </div>
    </div>
  );
}
