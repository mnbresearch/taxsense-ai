"use client";

import { useState } from "react";
import Link from "next/link";

export default function TaxAuditWidget() {
  const [netProfit] = useState(3_500_000);
  const [msmeDisallowance, setMsmeDisallowance] = useState(250_000);
  const [cashDisallowance, setCashDisallowance] = useState(35_000);
  const [tdsDisallowance] = useState(60_000);
  const [statutoryDisallowance] = useState(50_000);

  const totalDisallowance = msmeDisallowance + cashDisallowance + tdsDisallowance + statutoryDisallowance;
  const taxableProfit = netProfit + totalDisallowance;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 border border-brand-200">
            Sec. 44AB ↔ Sec. 58/59
          </span>
          <h4 className="mt-1 text-xs font-bold text-stone-800">Form 3CD Clause Disallowance Cockpit</h4>
        </div>
        <Link
          href="/tools/tax-audit-3cd"
          className="text-xs font-bold text-brand-600 hover:text-brand-800 hover:underline"
        >
          Open Full Suite →
        </Link>
      </div>

      {/* Disallowance Metrics */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Add-Backs</span>
          <div className="mt-1 text-lg font-black text-rose-900">
            + ₹{totalDisallowance.toLocaleString("en-IN")}
          </div>
          <span className="text-[10px] text-rose-600">4 Clauses Active</span>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Taxable Business Income</span>
          <div className="mt-1 text-lg font-black text-emerald-900">
            ₹{taxableProfit.toLocaleString("en-IN")}
          </div>
          <span className="text-[10px] text-emerald-600">P&amp;L + Disallowances</span>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/50 p-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-stone-700">Clause 43B(h) MSME Overdue:</span>
          <span className="font-mono font-bold text-rose-700">₹{msmeDisallowance.toLocaleString("en-IN")}</span>
        </div>
        <input
          type="range"
          min={0}
          max={1_000_000}
          step={25_000}
          value={msmeDisallowance}
          onChange={(e) => setMsmeDisallowance(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-brand-600"
        />

        <div className="flex items-center justify-between pt-1">
          <span className="font-semibold text-stone-700">Clause 40A(3) Cash Violations:</span>
          <span className="font-mono font-bold text-rose-700">₹{cashDisallowance.toLocaleString("en-IN")}</span>
        </div>
        <input
          type="range"
          min={0}
          max={200_000}
          step={5_000}
          value={cashDisallowance}
          onChange={(e) => setCashDisallowance(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-brand-600"
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-stone-500">
        <span>Dual-Act Citations: Sec. 43B(h) / 57(h)</span>
        <Link href="/tools/turnover-reconciliation" className="text-brand-700 font-semibold hover:underline">
          Turnover Recon →
        </Link>
      </div>
    </div>
  );
}
