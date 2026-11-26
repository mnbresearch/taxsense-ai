"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";

interface RosterRow {
  label: string;
  recommended: "old" | "new" | null;
  tax: number | null;
  income: number | null;
}

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function PracticeAnalyticsWidget() {
  const [rows, setRows] = useState<RosterRow[]>([]);

  useEffect(() => {
    fetch("/api/profile/list")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.items)) setRows(d.items);
      })
      .catch(() => {});
  }, []);

  const stats = useMemo(() => {
    const totalTax = rows.reduce((s, r) => s + (r.tax ?? 0), 0);
    const totalIncome = rows.reduce((s, r) => s + (r.income ?? 0), 0);
    const newCount = rows.filter((r) => r.recommended === "new").length;
    const oldCount = rows.filter((r) => r.recommended === "old").length;
    const newPct = rows.length ? Math.round((newCount / rows.length) * 100) : 0;
    const avgRate = totalIncome > 0 ? +((totalTax / totalIncome) * 100).toFixed(1) : 0;
    return { count: rows.length, totalTax, totalIncome, newCount, oldCount, newPct, avgRate };
  }, [rows]);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
              📊
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Practice Portfolio &amp; Batch Analytics</h3>
              <p className="text-[11px] text-stone-400">Live aggregation across active workbook entities</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            {stats.count} Active Files
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Aggregate Tax Managed
            </span>
            <span className="text-xl font-black text-white mt-0.5 block">{inr(stats.totalTax)}</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">
              On {inr(stats.totalIncome)} income ({stats.avgRate}% eff.)
            </span>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Regime Distribution
            </span>
            <span className="text-xl font-black text-emerald-400 mt-0.5 block">{stats.newPct}% New</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">
              {stats.newCount} New vs {stats.oldCount} Old Regime
            </span>
          </div>
        </div>

        {/* Visual split bar */}
        <div className="mt-3">
          <div className="h-2 w-full rounded-full bg-stone-800 overflow-hidden flex">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${stats.newPct}%` }} />
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${100 - stats.newPct}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/pro/clients" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Open Client Workbook →
        </Link>
        <Link
          href="/tools/bulk-compute"
          className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 transition"
        >
          Run 500-Client CSV Batch ⚡
        </Link>
      </div>
    </div>
  );
}
