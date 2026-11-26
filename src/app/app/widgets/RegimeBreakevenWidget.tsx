"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function RegimeBreakevenWidget() {
  const [grossSalary, setGrossSalary] = useState<number>(18_00_000);

  // Deterministic solver computing exact extra Old Regime deduction level needed for Old <= New
  const breakeven = useMemo(() => {
    const base = emptyProfile();
    base.salary = {
      grossSalary,
      basicPlusDA: Math.round(grossSalary * 0.5),
      hraReceived: 0,
      rentPaid: 0,
      isMetroCity: true,
      employerNpsContribution: 0,
      professionalTax: 2500,
    };
    const newTax = computeBoth(base).new.totalTaxLiability;
    if (newTax === 0) return 0;

    // Binary search HRA+80C+24(b) equivalent deduction threshold where Old Regime tax <= New Regime tax
    let lo = 0;
    let hi = grossSalary;
    for (let i = 0; i < 24; i++) {
      const mid = Math.round((lo + hi) / 2);
      const test = emptyProfile();
      test.salary = { ...base.salary };
      // Model general Old-Regime deduction equivalence using 80E (uncapped education loan deduction in Old Regime)
      test.deductions.section80E = mid;
      const oldTax = computeBoth(test).old.totalTaxLiability;
      if (oldTax <= newTax) hi = mid;
      else lo = mid + 1;
    }
    return hi;
  }, [grossSalary]);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
              🎯
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Live Regime Breakeven Solver</h3>
              <p className="text-[11px] text-stone-400">Exact deduction needed for Old to beat New</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold">
            115BAC / Sec. 202
          </span>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-stone-300 mb-1">
            <span>Slide Client Gross Salary</span>
            <strong className="font-mono text-emerald-400">{inr(grossSalary)}</strong>
          </div>
          <input
            type="range"
            min={800_000}
            max={5000_000}
            step={100_000}
            value={grossSalary}
            onChange={(e) => setGrossSalary(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <span className="text-[10px] font-semibold uppercase text-stone-500 block">Selected Salary</span>
              <span className="text-lg font-bold text-white mt-0.5 block">{inr(grossSalary)}</span>
              <span className="text-[10px] text-stone-400 block mt-0.5">Default ₹75k New Std Ded.</span>
            </div>
            <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <span className="text-[10px] font-semibold uppercase text-stone-500 block">Exact Breakeven</span>
              <span className="text-lg font-bold text-emerald-400 mt-0.5 block">
                {breakeven === 0 ? "₹0 (New Exempt)" : inr(breakeven)}
              </span>
              <span className="text-[10px] text-emerald-300/80 block mt-0.5">HRA + 80C + 80D + 24(b)</span>
            </div>
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed">
            {breakeven === 0
              ? "Up to ₹12.75L salaried gross, Section 87A/156 makes New Regime zero-tax automatically."
              : `Old Regime only beats New at ${inr(grossSalary)} if legitimate deductions exceed ${inr(breakeven)} (excl. standard deduction).`}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/slabs" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          87A Cliff Explorer →
        </Link>
        <Link
          href="/tools/breakeven"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Full Breakeven Matrix
        </Link>
      </div>
    </div>
  );
}
