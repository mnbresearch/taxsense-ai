"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ACT_CROSSWALK,
  FINANCE_ACT_2026_MARKS,
  searchActCrosswalk,
} from "@/lib/act2025";

const CATEGORIES = [
  { id: "all", label: "All Provisions" },
  { id: "slabs_rebate", label: "Slabs & 87A/156" },
  { id: "deductions_exemptions", label: "Deductions & HRA" },
  { id: "capital_gains_vda", label: "Capital Gains & Crypto" },
  { id: "business_presumptive", label: "Presumptive (s.58)" },
  { id: "tds_tcs", label: "TDS Tables (392/393)" },
  { id: "notices_assessment", label: "Notices (270/280/281)" },
  { id: "interest_penalty", label: "234 Interest (424/425)" },
  { id: "corporate", label: "Corporate (Sec. 200)" },
];

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function Act2025Client() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [lrsAmount, setLrsAmount] = useState<number>(15_00_000);
  const [lrsPurpose, setLrsPurpose] = useState<"tour" | "education_nonloan" | "medical">("tour");

  const rows = useMemo(() => searchActCrosswalk(query, cat), [query, cat]);

  // LRS TCS Finance Act 2026 Cash-Flow Savings Calculator
  // Old rule: Tour above 7L = 20% (5% up to 7L); Education/Medical non-loan = 5% above 7L/10L threshold
  // Finance Act 2026: Rationalized to flat 2%
  const oldTcs = useMemo(() => {
    if (lrsPurpose === "tour") {
      const below7 = Math.min(lrsAmount, 700_000) * 0.05;
      const above7 = Math.max(0, lrsAmount - 700_000) * 0.20;
      return Math.round(below7 + above7);
    }
    return Math.round(Math.max(0, lrsAmount - 1_000_000) * 0.05);
  }, [lrsAmount, lrsPurpose]);

  const newTcs2026 = Math.round(lrsAmount * 0.02);
  const cashUnlocked = Math.max(0, oldTcs - newTcs2026);

  return (
    <div className="space-y-8">
      {/* Finance Act 2026 Key Marks Cards */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-extrabold text-stone-900">
            Finance Act, 2026 &amp; Income-tax Act, 2025 Key Statutory Marks
          </h2>
          <span className="rounded-md bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800">
            Sec. 536 Transition: AY 2026-27 still governed by 1961 Act
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FINANCE_ACT_2026_MARKS.map((m) => (
            <div key={m.id} className="rounded-xl border border-stone-200 bg-stone-50 p-4 flex flex-col justify-between">
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                  {m.statutoryTag}
                </span>
                <h3 className="mt-2 text-sm font-bold text-stone-900">{m.title}</h3>
                <p className="mt-1 text-xs font-bold text-brand-700">{m.effectiveMark}</p>
                <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{m.impact}</p>
              </div>
              <p className="mt-3 pt-2 border-t border-stone-200/80 text-[11px] font-medium text-stone-500">
                Audience: {m.whoBenefitsOrAffected}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Finance Act 2026 LRS Flat 2% TCS Cash-Flow Simulator */}
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Interactive Finance Act 2026 Simulator
            </span>
            <h2 className="text-lg font-extrabold text-stone-900 mt-0.5">
              LRS Overseas TCS Rationalisation Calculator (Flat 2% vs Prior 5%/20% Tiers)
            </h2>
          </div>
          <Link href="/tools/notices" className="text-xs font-bold text-brand-700 underline">
            Draft 2025 Act Notice Reply →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Remittance Purpose</label>
            <select
              value={lrsPurpose}
              onChange={(e) => setLrsPurpose(e.target.value as "tour" | "education_nonloan" | "medical")}
              className="w-full rounded-lg border border-stone-300 bg-white p-2.5 text-xs font-semibold text-stone-800"
            >
              <option value="tour">Overseas Tour Package</option>
              <option value="education_nonloan">Foreign Education (Self-funded)</option>
              <option value="medical">Overseas Medical Treatment</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Remittance Amount (₹)</label>
            <input
              type="number"
              min={0}
              step={50000}
              value={lrsAmount}
              onChange={(e) => setLrsAmount(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-stone-300 bg-white p-2.5 text-sm font-mono font-bold text-stone-900"
            />
          </div>
          <div className="rounded-xl border border-stone-200 bg-white p-3">
            <span className="text-[10px] font-bold uppercase text-stone-400 block">Prior 5%/20% TCS Upfront</span>
            <span className="text-lg font-black text-stone-600 line-through">{inr(oldTcs)}</span>
            <span className="block text-[10px] text-emerald-700 font-bold mt-0.5">
              2026 Flat 2% TCS: {inr(newTcs2026)}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-300 bg-emerald-600 p-3 text-white">
            <span className="text-[10px] font-bold uppercase text-emerald-100 block">Working Capital Freed</span>
            <span className="text-xl font-black">{inr(cashUnlocked)}</span>
            <span className="block text-[10px] text-emerald-100 mt-0.5">Blocked liquidity eliminated</span>
          </div>
        </div>
      </section>

      {/* Dual-Act Section Crosswalk Explorer */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900">
              Dual-Act Section Translator: 1961 Act ↔ Income-tax Act, 2025
            </h2>
            <p className="text-xs text-stone-500">
              Search any section number (e.g., <code>87A</code>, <code>115BAC</code>, <code>148A</code>, <code>44ADA</code>, <code>194J</code>) or keyword to translate into 2025 Act terminology.
            </p>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            Showing {rows.length} of {ACT_CROSSWALK.length} verified provisions
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search section e.g. '87A', '115BAC', '234C', '143(1)', '393', 'Crypto'..."
            className="flex-1 rounded-xl border border-stone-300 px-4 py-2.5 text-sm focus:border-brand-600 focus:outline-hidden"
          />
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  cat === c.id ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500">
              <tr>
                <th className="p-3.5">1961 Act Section</th>
                <th className="p-3.5 text-emerald-700">2025 Act Section</th>
                <th className="p-3.5">Subject / Provision</th>
                <th className="p-3.5">CA Practice &amp; Transition Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-700">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-stone-50/70 align-top">
                  <td className="p-3.5 font-mono font-bold text-stone-900 whitespace-nowrap">{r.section1961}</td>
                  <td className="p-3.5 font-mono font-bold text-emerald-700 bg-emerald-50/40 whitespace-nowrap">{r.section2025}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-stone-900">{r.topic}</div>
                    <p className="mt-1 text-stone-600 leading-relaxed">{r.plainSummary}</p>
                  </td>
                  <td className="p-3.5 text-stone-600 leading-relaxed">{r.caPracticeNote}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-stone-500">
                    No matching sections found for &ldquo;{query}&rdquo;. Clear filters to see all mapped provisions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
