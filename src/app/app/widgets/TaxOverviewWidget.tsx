"use client";

import Link from "next/link";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function TaxOverviewWidget({
  computation,
  profile,
  onOpenPlanner,
}: {
  computation?: any;
  profile?: any;
  onOpenPlanner?: () => void;
}) {
  const comp = computation ?? {
    recommended: "new",
    taxSavings: 37500,
    regimes: {
      new: { totalTax: 125000, effectiveRate: 8.3, grossIncome: 1500000, netTaxableIncome: 1425000 },
      old: { totalTax: 162500, effectiveRate: 10.8, grossIncome: 1500000, netTaxableIncome: 1250000 },
    },
  };

  const rec = comp.recommended ?? "new";
  const other = rec === "new" ? "old" : "new";
  const recTax = comp.regimes?.[rec]?.totalTax ?? 0;
  const otherTax = comp.regimes?.[other]?.totalTax ?? 0;
  const savings = Math.max(0, otherTax - recTax);
  const effRate = comp.regimes?.[rec]?.effectiveRate ?? 0;

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
              🧮
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Tax Liability &amp; Regime Call</h3>
              <p className="text-[11px] text-stone-400">Statutory comparison · AY 2026-27</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            {rec === "new" ? "New Regime Recommended" : "Old Regime Recommended"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Total Tax (Recommended)
            </span>
            <span className="text-2xl font-black text-white mt-1 block">
              {inr(recTax)}
            </span>
            <span className="text-[10px] text-emerald-400 font-medium mt-0.5 block">
              Effective Rate: {effRate.toFixed(1)}%
            </span>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Net Tax Savings
            </span>
            <span className="text-2xl font-black text-emerald-400 mt-1 block">
              {inr(savings)}
            </span>
            <span className="text-[10px] text-stone-400 font-medium mt-0.5 block">
              vs {other === "new" ? "New" : "Old"} Regime ({inr(otherTax)})
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/compare" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Detailed comparison matrix →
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
