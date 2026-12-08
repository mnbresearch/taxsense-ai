"use client";

import { useState } from "react";
import Link from "next/link";

type ScreenId = "copilot" | "notice" | "audit" | "mcp";

const SCREENS: {
  id: ScreenId;
  badge: string;
  label: string;
  title: string;
  subtitle: string;
  href: string;
  cta: string;
}[] = [
  {
    id: "copilot",
    badge: "01 · Tax Computation Screen",
    label: "AI Tax Copilot",
    title: "Natural language or Form 16 in. Single-rupee Dual-Regime output out.",
    subtitle:
      "Ingests Form 16, AIS, or conversational inputs and computes Old vs New Regime (Sec. 115BAC / 2025 Act Sec. 202) side-by-side with HRA Rule 2A and 87A marginal relief.",
    href: "/app",
    cta: "Open Live Workspace",
  },
  {
    id: "notice",
    badge: "02 · Scrutiny Defense Screen",
    label: "143(1) & Notice Defense",
    title: "Pinpoint CPC mismatches and generate High Court-cited petitions.",
    subtitle:
      "Line-by-line Section 143(1) intimation matcher, CBDT Circular 19/2019 DIN verification, and automated Section 154 / 148A / 245 legal replies.",
    href: "/tools/notices",
    cta: "Launch Notice Defense",
  },
  {
    id: "audit",
    badge: "03 · CA Practice Screen",
    label: "Form 3CD & GSTR Recon",
    title: "Automate Clause 43B(h) MSME audits and GSTR-1 vs ITR reconciliation.",
    subtitle:
      "Built for Chartered Accountants: 15/45-day MSME overdue disallowances, Clause 40A(3) cash ceilings, and instant s.143(1)(a)(vi) objection letters.",
    href: "/tools/tax-audit-3cd",
    cta: "Open Form 3CD Suite",
  },
  {
    id: "mcp",
    badge: "04 · API & MCP Screen",
    label: "MCP Server & REST APIs",
    title: "Connect AI agents, ERPs, and internal tools with scoped API keys.",
    subtitle:
      "Production JSON-RPC 2.0 MCP Server (/api/v1/mcp) with 12 deterministic tools, SHA-256 tsk_ API keys, signed HMAC webhooks, and Act 2025 crosswalk.",
    href: "/developers",
    cta: "Open Developer Console",
  },
];

export default function AiScreensShowcase() {
  const [active, setActive] = useState<ScreenId>("copilot");
  const current = SCREENS.find((s) => s.id === active)!;

  return (
    <div className="mx-auto max-w-6xl">
      {/* Flowy Horizontal Pill Tabs */}
      <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {SCREENS.map((s) => {
          const isActive = s.id === active;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActive(s.id)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-all duration-300 border ${
                isActive
                  ? "border-emerald-400 bg-emerald-500 text-stone-950 shadow-lg shadow-emerald-500/20"
                  : "border-white/10 bg-stone-900/70 text-stone-400 hover:border-white/25 hover:text-white"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Main Stage Frame */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12 items-center rounded-3xl border border-white/10 bg-gradient-to-br from-stone-900/90 via-stone-950 to-stone-900/90 p-5 sm:p-8 shadow-2xl">
        {/* Left Narrative Column */}
        <div className="lg:col-span-5 space-y-4 text-left">
          <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            {current.badge}
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
            {current.title}
          </h3>
          <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
            {current.subtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href={current.href}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-stone-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20"
            >
              {current.cta} -&gt;
            </Link>
          </div>
        </div>

        {/* Right Interactive AI Screen Window */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-stone-950 shadow-2xl">
            {/* Window Chrome */}
            <div className="flex items-center justify-between border-b border-white/10 bg-stone-900/90 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-stone-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-stone-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <span className="text-[10px] font-mono text-stone-400">
                taxsense.mnbresearch.com{current.href}
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                VERIFIED ENGINE
              </span>
            </div>

            {/* Screen 1: AI Tax Copilot */}
            {active === "copilot" && (
              <div className="p-4 sm:p-5 space-y-4 text-left">
                <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-emerald-700/90 px-4 py-2.5 text-xs sm:text-sm text-white">
                  I earn <strong>18 LPA</strong> (basic is half), pay <strong>35k rent in Mumbai</strong>, put 1.5L in PPF and 25k in health insurance.
                </div>
                <div className="max-w-[95%] rounded-2xl rounded-bl-sm border border-white/10 bg-stone-900 p-4 text-xs sm:text-sm text-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Deterministic Engine Working
                    </span>
                    <span className="font-mono text-[10px] text-stone-400">ITR-1 / 2 · Rule 2A</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-white/10 bg-black/40 p-2.5">
                      <div className="text-[10px] text-stone-400">Old Regime</div>
                      <div className="mt-0.5 font-mono font-bold text-stone-200">₹1,92,660</div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-2.5">
                      <div className="text-[10px] text-emerald-300">New (Optimal)</div>
                      <div className="mt-0.5 font-mono font-bold text-emerald-400">₹1,50,800</div>
                    </div>
                    <div className="rounded-xl border border-teal-500/30 bg-teal-950/30 p-2.5">
                      <div className="text-[10px] text-teal-300">Net Savings</div>
                      <div className="mt-0.5 font-mono font-bold text-teal-300">₹41,860</div>
                    </div>
                  </div>
                  <p className="text-xs text-stone-400">
                    HRA exemption ₹3,30,000 under Rule 2A, 80C at cap, 80D ₹25,000. New Regime (Sec. 115BAC / 2025 Act Sec. 202) saves ₹41,860.
                  </p>
                </div>
              </div>
            )}

            {/* Screen 2: Notice Defense */}
            {active === "notice" && (
              <div className="p-4 sm:p-5 space-y-3 text-left text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-950/20 px-3.5 py-2.5">
                  <div>
                    <span className="font-bold text-amber-300">CPC Sec. 143(1) Intimation Detected</span>
                    <div className="text-[11px] text-stone-400 font-mono">DIN202611048291048 · Validated u/s Circular 19/2019</div>
                  </div>
                  <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-rose-300">
                    Demand: ₹34,500
                  </span>
                </div>
                <div className="rounded-xl border border-white/10 bg-stone-900 overflow-hidden">
                  <div className="grid grid-cols-3 bg-black/50 px-3 py-2 text-[10px] font-bold uppercase text-stone-400">
                    <span>Line Item</span>
                    <span className="text-right">Your ITR</span>
                    <span className="text-right">CPC Order</span>
                  </div>
                  <div className="divide-y divide-white/5 px-3 py-1 font-mono text-[11px]">
                    <div className="grid grid-cols-3 py-2">
                      <span className="text-stone-300 font-sans">Rebate u/s 87A / 156</span>
                      <span className="text-right text-emerald-400">₹25,000</span>
                      <span className="text-right text-rose-400">₹0 (Denied)</span>
                    </div>
                    <div className="grid grid-cols-3 py-2">
                      <span className="text-stone-300 font-sans">TDS Credit (26AS)</span>
                      <span className="text-right text-emerald-400">₹1,20,000</span>
                      <span className="text-right text-rose-400">₹95,000</span>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 text-[11px] text-emerald-200">
                  <strong>Generated Remedy:</strong> Sec. 154 Rectification Petition drafted citing Bombay HC &amp; ITAT precedents on 87A rebate admissibility.
                </div>
              </div>
            )}

            {/* Screen 3: Form 3CD & GSTR Recon */}
            {active === "audit" && (
              <div className="p-4 sm:p-5 space-y-3 text-left text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
                    <div className="text-[10px] font-bold uppercase text-rose-300">Clause 43B(h) MSME Add-Back</div>
                    <div className="mt-1 font-mono text-lg font-black text-white">+ ₹2,80,000</div>
                    <div className="text-[10px] text-stone-400">Paid beyond 45d &amp; unpaid Mar 31</div>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
                    <div className="text-[10px] font-bold uppercase text-emerald-300">GSTR-1 vs ITR Recon</div>
                    <div className="mt-1 font-mono text-lg font-black text-white">₹0 Variance</div>
                    <div className="text-[10px] text-stone-400">Branch transfers &amp; advances matched</div>
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-stone-900 p-3 font-mono text-[11px] text-stone-300 space-y-1">
                  <div className="text-emerald-400 font-bold">FORM 3CB / 3CD OBSERVATION GENERATED:</div>
                  <div>[Clause 22 / 43B(h)] Sec. 57(h) Act 2025: ₹2,80,000 inadmissible for delayed payment to Micro Enterprise supplier beyond 45 days u/s 15 MSMED Act.</div>
                </div>
              </div>
            )}

            {/* Screen 4: MCP & Act 2025 */}
            {active === "mcp" && (
              <div className="p-4 sm:p-5 space-y-3 text-left text-xs">
                <div className="rounded-xl border border-white/10 bg-black/60 p-3 font-mono text-[11px] text-stone-300 overflow-x-auto">
                  <div className="text-emerald-400 mb-1">POST /api/v1/mcp (Bearer tsk_live_... · 12 Tools)</div>
                  <pre className="text-[10px] leading-relaxed text-stone-200">
{`{
  "method": "tools/call",
  "params": {
    "name": "lookup_act_2025_crosswalk",
    "arguments": { "query": "148A" }
  }
}`}
                  </pre>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                  <div className="rounded-lg border border-white/10 bg-stone-900 p-2">
                    <div className="text-stone-400 text-[10px]">Sec. 87A</div>
                    <div className="text-emerald-400 font-bold">Sec. 156</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-stone-900 p-2">
                    <div className="text-stone-400 text-[10px]">115BAC</div>
                    <div className="text-emerald-400 font-bold">Sec. 202</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-stone-900 p-2">
                    <div className="text-stone-400 text-[10px]">Sec. 148A</div>
                    <div className="text-emerald-400 font-bold">Sec. 281</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
