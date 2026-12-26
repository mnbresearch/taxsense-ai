"use client";

import { useState } from "react";
import Link from "next/link";

type CompareTab = "all" | "ca_practice" | "taxpayers" | "ai_api";

interface CompareRow {
  category: Exclude<CompareTab, "all">;
  capability: string;
  taxsense: string;
  cleartax: string;
  legacyCaDesktop: string;
  govtPortal: string;
}

const MATRIX_ROWS: CompareRow[] = [
  {
    category: "ca_practice",
    capability: "Income-tax Act 1961 ↔ 2025 Crosswalk & FA 2026",
    taxsense: "✓ Built-in Dual-Act Translator & Sec. 536 notes",
    cleartax: "△ Static blog articles",
    legacyCaDesktop: "△ Delayed annual patches",
    govtPortal: "✗ Dual utilities split across acts",
  },
  {
    category: "ai_api",
    capability: "Model Context Protocol (MCP) Server for AI Agents",
    taxsense: "✓ Native /api/v1/mcp (12 deterministic CA tools)",
    cleartax: "✗ No MCP server",
    legacyCaDesktop: "✗ Closed desktop database",
    govtPortal: "✗ None",
  },
  {
    category: "ca_practice",
    capability: "Form 3CD Tax Audit Suite (Clause 43B(h) & 40A(3))",
    taxsense: "✓ Auto MSME 15/45d check, 40A(3) cash limits & ICAI notes",
    cleartax: "✗ Manual entry only",
    legacyCaDesktop: "△ Clunky desktop dongle software",
    govtPortal: "✗ Offline Java/JSON utility only",
  },
  {
    category: "ca_practice",
    capability: "GSTR vs ITR Turnover Reconciliation Engine",
    taxsense: "✓ Auto P&L vs GSTR-1/AIS delta & s.143(1)(a)(vi) objection",
    cleartax: "✗ Basic excel template",
    legacyCaDesktop: "✗ Separate modules with zero crosswalk",
    govtPortal: "✗ Generates mismatch notice",
  },
  {
    category: "ai_api",
    capability: "Scoped Developer REST API Keys & Webhooks",
    taxsense: "✓ SHA-256 tsk_ keys, HMAC webhooks & Batch CSV",
    cleartax: "△ Enterprise ₹2L+/yr sales contract",
    legacyCaDesktop: "✗ No cloud REST API",
    govtPortal: "✗ Restricted ERI only",
  },
  {
    category: "ca_practice",
    capability: "Multi-Client CA Workbook & Team Role Permissions",
    taxsense: "✓ Cloud RLS + Partner / Senior / Associate / Reviewer",
    cleartax: "△ Separate CA desktop licence",
    legacyCaDesktop: "△ Local LAN lock-in, no cloud team RBAC",
    govtPortal: "✗ Single-PAN session only",
  },
  {
    category: "ca_practice",
    capability: "AI Notice Defense (143(1), 148A, 245, 270, 281)",
    taxsense: "✓ DIN audit + SC/HC citations + petition builder",
    cleartax: "△ Paid human add-on (₹3,000+)",
    legacyCaDesktop: "✗ Templates only",
    govtPortal: "✗ Issues the demand",
  },
  {
    category: "ca_practice",
    capability: "Bulk Client Audit (500+ Rows Simultaneously)",
    taxsense: "✓ Sub-second 500-client CSV/JSON batch compute",
    cleartax: "△ Excel utility upload delays",
    legacyCaDesktop: "△ Manual sequential processing",
    govtPortal: "✗ 1 assessee at a time",
  },
  {
    category: "taxpayers",
    capability: "Personalized & Drag-and-Drop Widget Dashboard",
    taxsense: "✓ 6 Personas + Intent-Ranked Tools + Custom Grid",
    cleartax: "✗ Fixed one-size dashboard",
    legacyCaDesktop: "✗ Windows-95 style grids",
    govtPortal: "✗ Generic form menu",
  },
  {
    category: "taxpayers",
    capability: "Dual-Regime Optimizer & Breakeven Curve",
    taxsense: "✓ Real-time ₹ delta + CTC Designer + 80CCD(2) 14%",
    cleartax: "△ Basic regime comparison",
    legacyCaDesktop: "△ Manual computation view",
    govtPortal: "✗ Blind schedule entry",
  },
  {
    category: "taxpayers",
    capability: "Crypto & VDA (115BBH / Sec. 194 & 194S)",
    taxsense: "✓ Strict zero-loss-setoff quarantine + Schedule VDA",
    cleartax: "△ Paid crypto add-on",
    legacyCaDesktop: "△ Manual capital gains entry",
    govtPortal: "✗ Complex Schedule VDA wizard",
  },
  {
    category: "ca_practice",
    capability: "Corporate Tax (115BAA/Sec. 200 vs MAT 115JB)",
    taxsense: "✓ Multi-year MAT credit ledger + surcharge relief",
    cleartax: "△ Enterprise pricing wall",
    legacyCaDesktop: "✓ Supported (Desktop only)",
    govtPortal: "✗ Schema validation only",
  },
  {
    category: "taxpayers",
    capability: "Form 16 & 26AS Reconciliation",
    taxsense: "✓ 26AS matched in your browser; Form 16 read on our server and not stored",
    cleartax: "✗ Cloud credential upload required",
    legacyCaDesktop: "△ Downloaded locally after OTP",
    govtPortal: "△ TRACES portal separate",
  },
  {
    category: "ca_practice",
    capability: "All Statutory Forms (ITR-1 through ITR-7) & JSON",
    taxsense: "✓ Full ITR-1 to ITR-7 eligibility + draft schemas",
    cleartax: "△ ITR-1/2/4 retail; ITR-5/6/7 upsold",
    legacyCaDesktop: "✓ Full ITR coverage",
    govtPortal: "△ Offline Java/JSON utilities",
  },
  {
    category: "taxpayers",
    capability: "Transparent Pricing & B2B GST Tax Invoices",
    taxsense: "✓ ₹0 Free forever · Pro ₹399 · Firm ₹999 + B2B ITC",
    cleartax: "✗ Dynamic checkout upsells",
    legacyCaDesktop: "△ ₹15k–₹45k annual renewals + AMC",
    govtPortal: "✓ Free (Zero optimization help)",
  },
];

export default function CompareMatrixClient() {
  const [tab, setTab] = useState<CompareTab>("all");
  const [returnsPerSeason, setReturnsPerSeason] = useState<number>(150);

  const visibleRows = tab === "all" ? MATRIX_ROWS : MATRIX_ROWS.filter((r) => r.category === tab);

  // CA Firm ROI Estimate: conservative 35 mins saved per client return on regime checks, 26AS cleanup & notices
  const hoursSaved = Math.round((returnsPerSeason * 35) / 60);
  const workdaysSaved = +(hoursSaved / 8).toFixed(1);
  const extraCapacityRevenue = Math.round(returnsPerSeason * 0.25) * 2500;

  return (
    <div className="space-y-12">
      {/* Scoreboard Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { name: "TaxSense AI", score: "13 / 13", sub: "MCP + Dual-Act + CA Suite + Free Starter", win: true },
          { name: "ClearTax / Quicko", score: "5 / 13", sub: "No MCP Server · Hidden upsells · Generic UX", win: false },
          { name: "Legacy CA Desktop", score: "6 / 13", sub: "No AI Agent MCP · No Cloud RBAC · Local PC lock", win: false },
          { name: "Govt e-Filing Portal", score: "2 / 13", sub: "Zero tax saving advice · Separate TRACES/AIS", win: false },
        ].map((card) => (
          <div
            key={card.name}
            className={`rounded-2xl border p-5 ${
              card.win
                ? "border-emerald-500 bg-emerald-950/30 shadow-lg shadow-emerald-500/10"
                : "border-stone-800 bg-stone-900/70"
            }`}
          >
            <span className={`text-xs font-bold uppercase tracking-wider ${card.win ? "text-emerald-400" : "text-stone-400"}`}>
              {card.name}
            </span>
            <div className={`mt-1 text-3xl font-black ${card.win ? "text-white" : "text-stone-300"}`}>
              {card.score}
            </div>
            <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Interactive Category Tabs */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All 13 Benchmarks"],
                ["ca_practice", "For CAs & Tax Consultants"],
                ["ai_api", "MCP Server & Developer APIs"],
                ["taxpayers", "For Individuals, Traders & HNIs"],
              ] as [CompareTab, string][]
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition border ${
                  tab === k
                    ? "border-emerald-400 bg-emerald-500 text-stone-950"
                    : "border-stone-800 bg-stone-900 text-stone-300 hover:border-stone-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Link
            href="/tools"
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 underline"
          >
            Launch Interactive Customer-First Tools →
          </Link>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-stone-800 bg-stone-900/90 shadow-2xl">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-white/10 bg-black/40 text-xs font-bold uppercase tracking-wider text-stone-400">
              <tr>
                <th className="p-4 sm:p-5">Capability / Practice Moat</th>
                <th className="p-4 sm:p-5 text-emerald-400 bg-emerald-950/30">TaxSense AI (2026)</th>
                <th className="p-4 sm:p-5">ClearTax / Quicko</th>
                <th className="p-4 sm:p-5">Legacy CA Suites</th>
                <th className="p-4 sm:p-5">Govt Portal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-stone-300 text-xs sm:text-sm">
              {visibleRows.map((row) => (
                <tr key={row.capability} className="align-top hover:bg-white/[0.02]">
                  <td className="p-4 sm:p-5 font-semibold text-white">{row.capability}</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-300 bg-emerald-950/20">{row.taxsense}</td>
                  <td className="p-4 sm:p-5 text-stone-400">{row.cleartax}</td>
                  <td className="p-4 sm:p-5 text-stone-400">{row.legacyCaDesktop}</td>
                  <td className="p-4 sm:p-5 text-stone-500">{row.govtPortal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CA Firm Season ROI Estimator */}
      <section className="rounded-3xl border border-emerald-500/30 bg-stone-900/90 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              For Chartered Accountants &amp; Tax Firms
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-white">
              Calculate Your Practice Time &amp; Billing Gain
            </h2>
            <p className="mt-1 text-xs text-stone-400">
              Using Batch CSV Compute, MCP AI Agent automation, and instant Notice Defense petitions.
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-stone-400 block">Returns Handled / Season</span>
            <span className="text-2xl font-black text-emerald-400 font-mono">{returnsPerSeason} filings</span>
          </div>
        </div>

        <input
          type="range"
          min={25}
          max={1000}
          step={25}
          value={returnsPerSeason}
          onChange={(e) => setReturnsPerSeason(Number(e.target.value))}
          className="mt-5 w-full accent-emerald-500"
        />

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-800 bg-stone-950 p-4">
            <span className="text-[11px] font-bold uppercase text-stone-500 block">Practice Hours Saved</span>
            <span className="mt-1 text-2xl font-black text-white block">{hoursSaved} hrs</span>
            <span className="text-xs text-stone-400">≈ {workdaysSaved} full workdays reclaimed</span>
          </div>
          <div className="rounded-2xl border border-stone-800 bg-stone-950 p-4">
            <span className="text-[11px] font-bold uppercase text-stone-500 block">Extra Advisory Capacity</span>
            <span className="mt-1 text-2xl font-black text-emerald-400 block">
              +₹{extraCapacityRevenue.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-stone-400">Notice defense &amp; retainer upside</span>
          </div>
          <div className="rounded-2xl border border-stone-800 bg-stone-950 p-4 flex flex-col justify-between">
            <span className="text-xs text-stone-300">Ready to deploy across your firm with Role RBAC &amp; MCP?</span>
            <Link
              href="/pro/clients"
              className="mt-3 rounded-xl bg-emerald-500 py-2 text-center text-xs font-bold text-stone-950 hover:bg-emerald-400 transition"
            >
              Launch CA Client Workbook →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
