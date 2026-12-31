"use client";

import { useState } from "react";
import Link from "next/link";
import { trackEvent } from "./track";

type ScreenId = "copilot" | "notice" | "audit" | "mcp";
type CopilotPreset = "salaried" | "consultant" | "crypto";

const COPILOT_PRESETS: Record<
  CopilotPreset,
  {
    label: string;
    prompt: string;
    tag: string;
    oldLabel: string;
    oldAmt: string;
    newLabel: string;
    newAmt: string;
    saveAmt: string;
    note: string;
  }
> = {
  salaried: {
    label: "18 LPA · Mumbai Rent",
    prompt: "I earn 18 LPA (basic is half), pay 35k rent in Mumbai, put 1.5L in PPF and 25k in health insurance.",
    tag: "ITR-1 / 2 · Rule 2A",
    oldLabel: "Old Regime",
    oldAmt: "₹1,92,660",
    newLabel: "New Regime (Optimal)",
    newAmt: "₹1,50,800",
    saveAmt: "Saves ₹41,860",
    note: "HRA exemption ₹3,30,000 under Rule 2A, 80C at cap, 80D ₹25,000. New Regime (Sec. 115BAC / 2025 Act Sec. 202) wins.",
  },
  consultant: {
    label: "45L Consultant · 44ADA",
    prompt: "Independent tech consultant, 45L gross receipts (100% digital), paying ₹50k/mo rent without HRA.",
    tag: "ITR-4 · Sec. 44ADA / 58",
    oldLabel: "Regular Books",
    oldAmt: "₹11,23,200",
    newLabel: "44ADA + New (Optimal)",
    newAmt: "₹2,73,000",
    saveAmt: "Saves ₹8,50,200",
    note: "50% presumptive deduction (₹22.5L taxable) u/s 44ADA (Act 2025 Sec. 58). No 44AB tax audit triggered up to ₹75L digital.",
  },
  crypto: {
    label: "Crypto 115BBH + 194S",
    prompt: "Sold BTC for ₹9L (cost ₹5L) and ETH for ₹2.5L (cost ₹4L) on Indian FIU exchanges.",
    tag: "Schedule VDA · Sec. 115BBH",
    oldLabel: "BTC Gain (30%+4%)",
    oldAmt: "₹1,24,800",
    newLabel: "194S TDS Credit",
    newAmt: "₹11,500",
    saveAmt: "Loss ₹1.5L Quarantined",
    note: "Sec. 115BBH strictly disallows setting off ETH loss against BTC gain. Flat 31.2% applies on ₹4L gain minus ₹11,500 TDS u/s 194S.",
  },
};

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
    badge: "01 · TaxSense Copilot",
    label: "AI Tax Copilot",
    title: "Natural language in. Single-rupee statutory computation out.",
    subtitle:
      "Ingests Form 16, AIS, or plain English and computes Old vs New Regime (Act 1961 & 2025) side-by-side with full legal citations.",
    href: "/app",
    cta: "Open Live AI Workspace",
  },
  {
    id: "notice",
    badge: "02 · Scrutiny Defense",
    label: "Notice Defense Studio",
    title: "Pinpoint CPC 143(1) mismatches and draft High Court petitions.",
    subtitle:
      "Line-by-line Section 143(1) matcher, CBDT Circular 19/2019 DIN verification, and instant Section 154 / 148A / 245 legal replies.",
    href: "/tools/notices",
    cta: "Launch Notice Studio",
  },
  {
    id: "audit",
    badge: "03 · CA Practice Suite",
    label: "Form 3CD & GSTR Recon",
    title: "Automate Clause 43B(h) MSME audits and GSTR-1 vs ITR recon.",
    subtitle:
      "Computes 15/45-day MSME overdue disallowances, Clause 40A(3) cash ceilings, and the letter that explains a turnover difference.",
    href: "/tools/tax-audit-3cd",
    cta: "Open Form 3CD Suite",
  },
  {
    id: "mcp",
    badge: "04 · Developer & MCP",
    label: "MCP Server & APIs",
    title: "Equip AI agents and ERPs with 20 deterministic tax tools.",
    subtitle:
      "JSON-RPC 2.0 MCP endpoint (/api/v1/mcp), scoped SHA-256 tsk_ API keys, HMAC webhooks, and live 1961 to 2025 Act translation.",
    href: "/developers",
    cta: "Open Developer Console",
  },
];

export default function AiScreensShowcase() {
  const [active, setActive] = useState<ScreenId>("copilot");
  const [preset, setPreset] = useState<CopilotPreset>("salaried");
  const current = SCREENS.find((s) => s.id === active)!;
  const activePreset = COPILOT_PRESETS[preset];

  return (
    <div className="mx-auto max-w-6xl">
      {/* Studio Surface Selector */}
      <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {SCREENS.map((s) => {
          const isActive = s.id === active;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setActive(s.id);
                trackEvent("demo_interact", { component: `ai_screen_${s.id}` });
              }}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all duration-300 border ${
                isActive
                  ? "border-stone-900 bg-stone-900 text-white shadow-md"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Main Atmospheric Studio Frame */}
      <div className="relative mt-6 overflow-hidden rounded-[2rem] border border-stone-200/90 bg-white p-5 sm:p-8 lg:p-10 shadow-[0_20px_70px_-15px_rgba(20,20,19,0.08)]">
        {/* Soft Sarvam-style atmospheric mesh behind the stage */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#2B32B2]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-12 items-center">
          {/* Left Narrative */}
          <div className="lg:col-span-5 space-y-4 text-left">
            <span className="inline-block rounded-full border border-[#2B32B2]/20 bg-[#2B32B2]/5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2B32B2]">
              {current.badge}
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-stone-900 leading-[1.15] tracking-tight">
              {current.title}
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              {current.subtitle}
            </p>
            <div className="pt-2">
              <Link
                href={current.href}
                className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#2B32B2] transition shadow-sm"
              >
                {current.cta} -&gt;
              </Link>
            </div>
          </div>

          {/* Right Interactive AI Screen Canvas */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF9F6] shadow-xl">
              {/* Studio Window Header */}
              <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2B32B2]" />
                </div>
                <span className="text-[10px] font-mono text-stone-500">
                  taxsense.mnbresearch.com{current.href}
                </span>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  LIVE STUDIO
                </span>
              </div>

              {/* Screen 1: Interactive AI Tax Copilot */}
              {active === "copilot" && (
                <div className="p-4 sm:p-5 space-y-4 text-left">
                  {/* Clickable Interactive Prompts */}
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(COPILOT_PRESETS) as CopilotPreset[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setPreset(k);
                          trackEvent("demo_interact", { component: `copilot_preset_${k}` });
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                          preset === k
                            ? "bg-[#2B32B2] text-white"
                            : "bg-white border border-stone-200 text-stone-600 hover:border-stone-400"
                        }`}
                      >
                        {COPILOT_PRESETS[k].label}
                      </button>
                    ))}
                  </div>

                  <div className="ml-auto max-w-[92%] rounded-2xl rounded-br-sm bg-stone-900 px-4 py-2.5 text-xs sm:text-sm text-white shadow-xs">
                    {activePreset.prompt}
                  </div>

                  <div className="rounded-2xl rounded-bl-sm border border-stone-200 bg-white p-4 text-xs sm:text-sm text-stone-800 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#2B32B2]">
                        Deterministic Engine Output
                      </span>
                      <span className="font-mono text-[10px] text-stone-500">{activePreset.tag}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl border border-stone-200 bg-stone-50 p-2.5">
                        <div className="text-[10px] text-stone-500">{activePreset.oldLabel}</div>
                        <div className="mt-0.5 font-mono font-bold text-stone-900">{activePreset.oldAmt}</div>
                      </div>
                      <div className="rounded-xl border border-[#2B32B2]/30 bg-[#2B32B2]/5 p-2.5">
                        <div className="text-[10px] text-[#2B32B2] font-semibold">{activePreset.newLabel}</div>
                        <div className="mt-0.5 font-mono font-bold text-[#2B32B2]">{activePreset.newAmt}</div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5">
                        <div className="text-[10px] text-emerald-700 font-semibold">Outcome</div>
                        <div className="mt-0.5 font-mono font-bold text-emerald-800 text-[11px] sm:text-xs">{activePreset.saveAmt}</div>
                      </div>
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed">{activePreset.note}</p>
                  </div>
                </div>
              )}

              {/* Screen 2: Notice Defense */}
              {active === "notice" && (
                <div className="p-4 sm:p-5 space-y-3 text-left text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
                    <div>
                      <span className="font-bold text-amber-900">CPC Sec. 143(1) Intimation Detected</span>
                      <div className="text-[11px] text-amber-700 font-mono">DIN202611048291048 · Validated u/s Circular 19/2019</div>
                    </div>
                    <span className="rounded-full bg-rose-100 border border-rose-200 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                      Demand: ₹34,500
                    </span>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white overflow-hidden">
                    <div className="grid grid-cols-3 bg-stone-50 px-3 py-2 text-[10px] font-bold uppercase text-stone-500 border-b border-stone-200">
                      <span>Line Item</span>
                      <span className="text-right">Your ITR</span>
                      <span className="text-right">CPC Order</span>
                    </div>
                    <div className="divide-y divide-stone-100 px-3 py-1 font-mono text-[11px]">
                      <div className="grid grid-cols-3 py-2">
                        <span className="text-stone-800 font-sans font-medium">Rebate u/s 87A / 156</span>
                        <span className="text-right text-emerald-700 font-bold">₹25,000</span>
                        <span className="text-right text-rose-700 font-bold">₹0 (Denied)</span>
                      </div>
                      <div className="grid grid-cols-3 py-2">
                        <span className="text-stone-800 font-sans font-medium">TDS Credit (26AS)</span>
                        <span className="text-right text-emerald-700 font-bold">₹1,20,000</span>
                        <span className="text-right text-rose-700 font-bold">₹95,000</span>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
                    <strong>Generated Remedy:</strong> Sec. 154 Rectification Petition drafted citing Bombay HC &amp; ITAT precedents on 87A rebate admissibility.
                  </div>
                </div>
              )}

              {/* Screen 3: Form 3CD & GSTR Recon */}
              {active === "audit" && (
                <div className="p-4 sm:p-5 space-y-3 text-left text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                      <div className="text-[10px] font-bold uppercase text-rose-700">Clause 43B(h) MSME Add-Back</div>
                      <div className="mt-1 font-mono text-lg font-black text-rose-950">+ ₹2,80,000</div>
                      <div className="text-[10px] text-rose-700">Paid beyond 45d &amp; unpaid Mar 31</div>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">GSTR-1 vs ITR Recon</div>
                      <div className="mt-1 font-mono text-lg font-black text-emerald-950">₹0 Variance</div>
                      <div className="text-[10px] text-emerald-700">Branch transfers &amp; advances matched</div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200 bg-white p-3 font-mono text-[11px] text-stone-700 space-y-1">
                    <div className="text-[#2B32B2] font-bold">FORM 3CB / 3CD OBSERVATION GENERATED:</div>
                    <div>[Clause 22 / 43B(h)] Sec. 37(2)(g) Act 2025: ₹2,80,000 inadmissible for delayed payment to Micro Enterprise supplier beyond 45 days u/s 15 MSMED Act.</div>
                  </div>
                </div>
              )}

              {/* Screen 4: MCP & Act 2025 */}
              {active === "mcp" && (
                <div className="p-4 sm:p-5 space-y-3 text-left text-xs">
                  <div className="rounded-xl border border-stone-800 bg-stone-950 p-3 font-mono text-[11px] text-stone-300 overflow-x-auto">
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
                    <div className="rounded-lg border border-stone-200 bg-white p-2">
                      <div className="text-stone-500 text-[10px]">Sec. 87A</div>
                      <div className="text-[#2B32B2] font-bold">Sec. 156</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 bg-white p-2">
                      <div className="text-stone-500 text-[10px]">115BAC</div>
                      <div className="text-[#2B32B2] font-bold">Sec. 202</div>
                    </div>
                    <div className="rounded-lg border border-stone-200 bg-white p-2">
                      <div className="text-stone-500 text-[10px]">Sec. 148A</div>
                      <div className="text-[#2B32B2] font-bold">Sec. 281</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-2.5 text-center text-[11px] text-stone-500">
              Example. Names and figures are illustrative; not live taxpayer data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
