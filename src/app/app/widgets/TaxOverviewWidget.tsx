"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { computeBoth, emptyProfile, type ComparisonResult, type TaxProfile } from "@/lib/tax-engine";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function TaxOverviewWidget({
  computation,
  profile,
  onOpenPlanner,
}: {
  computation?: ComparisonResult | null;
  profile?: Partial<TaxProfile> | null;
  onOpenPlanner?: () => void;
}) {
  const [sandboxSalary, setSandboxSalary] = useState<number>(18_00_000);
  const [sandboxDeductions, setSandboxDeductions] = useState<number>(2_00_000);
  const [sandboxRent, setSandboxRent] = useState<number>(3_60_000);
  const [actMode, setActMode] = useState<"TY26-27" | "AY26-27">("TY26-27");

  const hasWorkspaceComp = Boolean(computation && computation.old && computation.new);

  const liveComp: ComparisonResult = useMemo(() => {
    if (hasWorkspaceComp && computation) return computation;
    const p = emptyProfile();
    const basic = Math.round(sandboxSalary * 0.5);
    p.salary = {
      grossSalary: sandboxSalary,
      basicPlusDA: basic,
      hraReceived: Math.round(basic * 0.4),
      rentPaid: sandboxRent,
      isMetroCity: true,
      employerNpsContribution: 0,
      professionalTax: 2500,
    };
    p.deductions.section80C = Math.min(150_000, sandboxDeductions);
    p.deductions.section80D_selfFamily = Math.max(0, Math.min(50_000, sandboxDeductions - 150_000));
    return computeBoth(p);
  }, [hasWorkspaceComp, computation, sandboxSalary, sandboxDeductions, sandboxRent]);

  const rec = liveComp.recommended;
  const other = rec === "new" ? "old" : "new";
  const recTax = liveComp[rec].totalTaxLiability;
  const otherTax = liveComp[other].totalTaxLiability;
  const savings = liveComp.savings;
  const effRate = liveComp[rec].effectiveRatePct;

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
              🧮
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">
                Tax Liability &amp; Regime Call
                {hasWorkspaceComp && (
                  <span className="ml-2 text-[10px] font-semibold text-emerald-400">
                    ● Live Workspace{profile?.age ? ` (${profile.age}y)` : ""}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-stone-400">
                {actMode === "TY26-27"
                  ? "TY 2026-27 · Income-tax Act 2025 (Sec. 202 / 156)"
                  : "AY 2026-27 · Income-tax Act 1961 (Sec. 115BAC / 87A)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActMode(actMode === "TY26-27" ? "AY26-27" : "TY26-27")}
              className="rounded-lg border border-stone-700 bg-stone-950 px-2 py-0.5 text-[10px] font-bold text-sky-300 hover:border-sky-500/50"
              title="Toggle Statute Reference Display"
            >
              {actMode}
            </button>
            <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              {rec === "new" ? "New Wins" : "Old Wins"}
            </span>
          </div>
        </div>

        {/* Interactive Quick Controls when in Sandbox mode (no chat profile loaded yet) */}
        {!hasWorkspaceComp && (
          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-stone-800 bg-stone-950/70 p-2.5">
            <label className="text-[10px] text-stone-400 font-semibold">
              Gross Salary: <strong className="text-white">{(sandboxSalary / 100000).toFixed(1)}L</strong>
              <input
                type="range"
                min={600_000}
                max={6000_000}
                step={50_000}
                value={sandboxSalary}
                onChange={(e) => setSandboxSalary(Number(e.target.value))}
                className="w-full accent-emerald-500 mt-1"
              />
            </label>
            <label className="text-[10px] text-stone-400 font-semibold">
              80C+80D: <strong className="text-white">{(sandboxDeductions / 100000).toFixed(1)}L</strong>
              <input
                type="range"
                min={0}
                max={250_000}
                step={25_000}
                value={sandboxDeductions}
                onChange={(e) => setSandboxDeductions(Number(e.target.value))}
                className="w-full accent-emerald-500 mt-1"
              />
            </label>
            <label className="text-[10px] text-stone-400 font-semibold">
              Annual Rent: <strong className="text-white">{(sandboxRent / 100000).toFixed(1)}L</strong>
              <input
                type="range"
                min={0}
                max={900_000}
                step={60_000}
                value={sandboxRent}
                onChange={(e) => setSandboxRent(Number(e.target.value))}
                className="w-full accent-emerald-500 mt-1"
              />
            </label>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Optimal Tax ({rec.toUpperCase()})
            </span>
            <span className="text-2xl font-black text-white mt-1 block">{inr(recTax)}</span>
            <span className="text-[10px] text-emerald-400 font-medium mt-0.5 block">
              Effective Rate: {effRate.toFixed(1)}% · Taxable {inr(liveComp[rec].totalIncome)}
            </span>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Net Tax Savings
            </span>
            <span className="text-2xl font-black text-emerald-400 mt-1 block">{inr(savings)}</span>
            <span className="text-[10px] text-stone-400 font-medium mt-0.5 block">
              vs {other.toUpperCase()} Regime ({inr(otherTax)})
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/compare" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Full Benchmark &amp; Matrix →
        </Link>
        {onOpenPlanner && (
          <button
            onClick={onOpenPlanner}
            className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/20 transition"
          >
            Open What-If Levers ⚡
          </button>
        )}
      </div>
    </div>
  );
}
