import Link from "next/link";
import RequestAccess from "./RequestAccess";
import TaxCheck from "./TaxCheck";
import InstallApp from "./InstallApp";
import HeroSimulator from "./HeroSimulator";
import ScenarioStudio from "./ScenarioStudio";
import { PRO_TOOLS, type ProTool } from "@/lib/pro";
import { nextDeadline } from "@/lib/deadlines";

/**
 * Landing page — comprehensive product overview.
 * Built for maximum clarity, authority, and modern fintech design.
 * Single core focus: Autonomous Tax Optimization & Notice Immunity (Stop Overpaying Tax).
 * The hero example is engine-verified (see tests/landing-claims.test.ts).
 */
export const revalidate = 3600; // hourly — keeps the deadline pill current

const TIER_BADGE: Record<ProTool["tier"], { label: string; cls: string }> = {
  free: { label: "Free", cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  pro: { label: "Pro", cls: "bg-teal-500/10 text-teal-300 border-teal-500/30" },
  business: { label: "Enterprise", cls: "bg-amber-500/10 text-amber-300 border-amber-500/30" },
};

const tool = (id: string) => PRO_TOOLS.find((t) => t.id === id);
function ToolCards({ ids }: { ids: string[] }) {
  const tools = ids.map(tool).filter((t): t is ProTool => !!t);
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          className="group flex flex-col rounded-2xl border border-stone-800 bg-stone-900/60 p-5 transition hover:border-emerald-500/50 hover:bg-stone-900 hover:shadow-lg backdrop-blur-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-2xl">{t.icon}</span>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TIER_BADGE[t.tier].cls}`}>
              {TIER_BADGE[t.tier].label}
            </span>
          </div>
          <span className="mt-3 text-sm font-bold text-white group-hover:text-emerald-400 transition">
            {t.title}
          </span>
          <span className="mt-1 line-clamp-3 text-xs leading-relaxed text-stone-400">
            {t.desc}
          </span>
        </Link>
      ))}
    </div>
  );
}

const WORKSPACE = [
  ["💬", "Conversational Ingestion", "Describe your income in plain English or Hindi — “18 LPA, 35k rent in Mumbai, 1.5L in PPF”. It parses, annualises, and cross-checks without tedious forms."],
  ["⚖️", "Both Regimes Computed in Real-Time", "Old vs New computed side by side for FY 2025-26: statutory slabs, 87A rebate with marginal relief, surcharge, HRA (Rule 2A), capital gains, and cess."],
  ["🔍", "Deterministic Mathematical Audit Trail", "Every rupee accounted for with the governing Income-tax Act section behind it — the exact working a Senior CA would produce, reconciled to the rupee."],
  ["🎯", "Rupee-Quantified Saving Moves", "Ranked optimizer: NPS 80CCD(1B), 80C/80D headroom, employer NPS, LTCG harvesting — each with the exact rupees it preserves."],
  ["🧩", "What-If Scenario Studio & CTC Designer", "Toggle numbers and watch tax change live. Pro: design your optimal salary structure to negotiate with HR (HRA, NPS, allowances)."],
  ["📄", "Certified Filing Kit & Summary PDF", "Full computation sheet, regime call, ITR recommendation, advance-tax calendar, and document checklist — ready for the portal or your CA."],
];

const AUDIENCES = [
  {
    icon: "💼",
    who: "Salaried Employees",
    pain: "Which regime saves more? Is my employer deducting too much TDS? Why doesn't Form 16 match AIS?",
    gets: ["Paste Form 16 / AIS → instant zero-error import", "Both-regime answer with the working shown", "HRA, 80C/80D & NPS headroom priced in ₹", "In-hand take-home salary & rent-receipt generator"],
    cta: ["/app", "Compute My Tax Free"],
  },
  {
    icon: "🚀",
    who: "Freelancers, Consultants & Agencies",
    pain: "Should I opt for 44ADA or regular books? How much advance tax? Will I trigger a 44AB tax audit?",
    gets: ["Section 44AD / 44ADA presumptive optimizer", "Advance-tax planner avoiding 234B/C interest penalties", "GST toolkit, TDS desk and audit applicability triggers", "60-second Tax Guide: what return you must file"],
    cta: ["/guide", "Take the Tax Guide"],
  },
  {
    icon: "📈",
    who: "Traders, Investors & Crypto Holders",
    pain: "Capital gains on stocks and mutual funds? Flat 30% crypto tax? Selling property with indexation?",
    gets: ["LTCG harvesting planner (₹1.25L s.112A annual exemption)", "Crypto & VDA (115BBH) engine with Schedule VDA", "Property sale planner — 54/54EC/54F indexation choice", "Residency status & gift taxability checker"],
    cta: ["/tools/crypto", "Plan Crypto & Gains"],
  },
  {
    icon: "⚖️",
    who: "CAs, Tax Advocates & Corporate Desks",
    pain: "Redoing the same intricate calculations every season under intense filing deadline pressure.",
    gets: ["Section 234A/B/C interest with Rule 119A rounding", "AI Notice Defense & High Court petition generator", "Corporate 115BAA vs MAT 115JB simulator & credit tracker", "Client Workbook to manage entire client rosters"],
    cta: ["/professional", "Open Professional Suite"],
  },
];

export default function Landing() {
  const dl = nextDeadline();
  return (
    <main className="bg-stone-950 text-stone-100 min-h-screen selection:bg-emerald-500 selection:text-stone-950">
      {/* Navigation */}
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4 backdrop-blur-md sticky top-0 z-50 bg-stone-950/80">
        <Link href="/" className="flex items-center gap-2 text-xl font-black text-white tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-black text-stone-950 text-sm shadow-md">
            TS
          </span>
          TaxSense <span className="text-emerald-400 font-light">AI</span>
        </Link>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold text-stone-300">
          <a href="#how" className="hover:text-emerald-400 transition">How it Works</a>
          <a href="#scenario" className="hover:text-emerald-400 transition">Scenario Studio</a>
          <Link href="/tools" className="hover:text-emerald-400 transition">All Tools</Link>
          <Link href="/professional" className="hover:text-emerald-400 transition">Professional Suite</Link>
          <Link href="/pricing" className="hover:text-emerald-400 transition">Pricing</Link>
          <Link href="/deadlines" className="hover:text-emerald-400 transition">Deadlines</Link>
          <InstallApp />
          <Link href="/onboarding" className="hover:text-emerald-400 transition hidden sm:inline">
            Personalize
          </Link>
          <Link href="/login" className="hover:text-emerald-400 transition">
            Sign In
          </Link>
          <Link
            href="/app"
            className="rounded-xl bg-emerald-500 px-5 py-2 font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
          >
            Start Free
          </Link>
        </div>
      </nav>

      {/* Hero Section — Laser Focused Value Proposition */}
      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-16 text-center">
        {/* Glow ambient */}
        <div className="absolute top-10 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-6">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          Autonomous Tax &amp; CA Intelligence · TY 2026-27 (Act 2025) &amp; AY 2026-27
        </div>

        {dl && (
          <div className="mb-6">
            <Link
              href="/deadlines"
              className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-950/40 px-4 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-900/40 transition"
            >
              ⏳ Statutory Clock: {dl.label} — {dl.days} day{dl.days === 1 ? "" : "s"} left
            </Link>
          </div>
        )}

        {/* Focused Hero Heading: What exact problem is solved */}
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl leading-tight">
          The Autonomous Tax Copilot for India.
          <span className="block mt-2 bg-gradient-to-r from-emerald-400 via-teal-200 to-emerald-500 bg-clip-text text-transparent">
            Zero Overpaid Tax. Zero Notice Risk.
          </span>
        </h1>

        {/* Clear problem & solution articulation: How that will be solved */}
        <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-white/10 bg-white/5 p-5 text-left text-sm sm:text-base leading-relaxed text-stone-300 shadow-xl backdrop-blur-xs">
          <p className="flex items-start gap-2">
            <span className="font-bold text-red-400 uppercase tracking-wide text-xs mt-0.5 flex-none">The Problem:</span>
            <span>
              The government portal and legacy filers force you through 40 confusing schedules, conceal your legal exemptions, and leave you blind to AIS discrepancies until a scary Section 143(1) or 139(9) tax demand arrives in your inbox.
            </span>
          </p>
          <div className="my-3 border-t border-white/10" />
          <p className="flex items-start gap-2">
            <span className="font-bold text-emerald-400 uppercase tracking-wide text-xs mt-0.5 flex-none">How TaxSense Solves It:</span>
            <span>
              Ingests your Form 16, AIS, or plain words in 60 seconds. Our deterministic engine computes both regimes down to the single rupee, uncovers hidden deductions, simulates what-if savings, and guarantees an audit-proof return with certified ITR filing kits.
            </span>
          </p>
        </div>

        {/* CTAs */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/app"
            className="rounded-xl bg-emerald-500 px-8 py-3.5 text-base font-bold text-stone-950 shadow-xl shadow-emerald-500/25 hover:bg-emerald-400 transition"
          >
            Start Free — No Signup Required →
          </Link>
          <a
            href="#scenario"
            className="rounded-xl border border-stone-700 bg-stone-900 px-7 py-3.5 text-base font-bold text-stone-200 hover:border-emerald-500/50 hover:bg-stone-800 transition"
          >
            Try Scenario Studio ↓
          </a>
        </div>

        <p className="mt-4 text-xs text-stone-500">
          Your numbers are never used to train public AI models. DPDP Act compliant · 280+ statutory rule specs (422 verified automated checks).
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-stone-400">
          <span className="flex items-center gap-1.5"><span className="text-amber-400">🏆</span> Shark Tank India Featured</span>
          <span className="flex items-center gap-1.5"><span className="text-emerald-400">📘</span> Act 2025 &amp; Finance Act 2026 Ready</span>
          <span className="flex items-center gap-1.5"><span className="text-blue-400">🤖</span> Built-in MCP Server + REST API</span>
          <span className="flex items-center gap-1.5"><span className="text-teal-400">⚡</span> MNB Research × Abrobot.ai</span>
        </div>

        {/* Engine-verified example (tests/landing-claims.test.ts) */}
        <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-stone-800 bg-stone-900/90 p-5 text-left shadow-2xl">
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-xs font-bold text-emerald-300">Engine Verification Session</span>
            </div>
            <span className="text-[10px] font-mono text-stone-400">Section 115BAC / Sec. 202 vs Old Regime</span>
          </div>
          <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-emerald-700 px-4 py-2.5 text-sm text-white">
            I earn <strong>18 LPA</strong> (basic is half), pay <strong>35k rent in Mumbai</strong>, put 1.5L in PPF and 25k in health insurance.
          </div>
          <div className="mt-3 max-w-[90%] rounded-2xl rounded-bl-sm bg-stone-800 px-4 py-2.5 text-sm text-stone-200 border border-white/10">
            HRA exemption ₹3,30,000 under Rule 2A, 80C at cap, 80D ₹25,000.{" "}
            <strong className="text-emerald-400">Old regime ₹1,92,660 · New regime ₹1,50,800 → the new regime saves you ₹41,860.</strong>{" "}
            Want the line-by-line working, or your filing kit?
          </div>
        </div>

        {/* Live Multi-Persona Hero Simulator */}
        <HeroSimulator />
      </section>

      {/* Proof Strip */}
      <section className="border-y border-white/10 bg-stone-900/50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-6 py-10 text-center sm:grid-cols-4">
          {[
            ["Dual-Act 1961 ↔ 2025", "Finance Act 2026 marks + Sec. 536 transition"],
            ["280+", "statutory rule checks · 430+ automated tests"],
            ["12 MCP Agent Tools", "Claude, Cursor & Antigravity ready via API key"],
            ["ITR-1 to ITR-7", "individuals, LLPs, crypto & corporates unified"],
          ].map(([h, s]) => (
            <div key={h}>
              <div className="text-2xl font-black text-emerald-400">{h}</div>
              <p className="mt-1 text-xs text-stone-400">{s}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Scenario Studio */}
      <section id="scenario" className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center mb-10">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-400">
            Real-Time Simulation
          </span>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl text-white">
            Test Your Tax Moves Before March 31
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-stone-400">
            No more waiting until July to discover you overpaid. Toggle real statutory deductions and see your exact bank savings.
          </p>
        </div>

        <ScenarioStudio />
      </section>

      {/* Competitor Comparison: Why Switch to TaxSense AI */}
      <section id="compare" className="border-t border-white/10 bg-stone-900/40 py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center mb-12">
            <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-teal-400">
              Head-to-Head Market Benchmark · 2026
            </span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl text-white">
              Why Tax Consultants, CAs &amp; Taxpayers Choose TaxSense AI
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-stone-400">
              Nothing else combines a deterministic Dual-Act engine, customizable role dashboards, CA team workbooks, bulk CSV compute, and an AI MCP Server.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-stone-800 bg-stone-900/90 shadow-2xl">
            <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
              <thead className="border-b border-white/10 bg-black/40 text-xs font-bold uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="p-4 sm:p-5">Capability / Strategic Moat</th>
                  <th className="p-4 sm:p-5 text-emerald-400 bg-emerald-950/30">TaxSense AI (2026)</th>
                  <th className="p-4 sm:p-5 text-stone-400">ClearTax (Clear)</th>
                  <th className="p-4 sm:p-5 text-stone-400">Quicko</th>
                  <th className="p-4 sm:p-5 text-stone-400">CompuTax / Genius (CA)</th>
                  <th className="p-4 sm:p-5 text-stone-400">Govt Portal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-stone-300">
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">1961 ↔ 2025 Act Crosswalk + FA 2026</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Dual-Act Translator &amp; LRS 2% Sim</td>
                  <td className="p-4 sm:p-5">Static blog posts</td>
                  <td className="p-4 sm:p-5">No section translator</td>
                  <td className="p-4 sm:p-5">Yearly desktop patch</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Split utilities</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">MCP Server + Scoped REST API Keys</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ 12 CA MCP Tools (Claude/Cursor)</td>
                  <td className="p-4 sm:p-5">Enterprise ₹2L+ contract</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ No public API/MCP</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Closed local DB</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Restricted ERI only</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Form 3CD Tax Audit Suite (43B(h) / 40A(3))</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Auto MSME 15/45d check + ICAI Notes</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Manual entry only</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ No 43B(h) engine</td>
                  <td className="p-4 sm:p-5">Legacy desktop dongle</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Offline utility only</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">GSTR vs ITR Turnover Reconciliation</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Auto P&amp;L vs GSTR-1 &amp; s.143(1) Letter</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Excel template</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ None</td>
                  <td className="p-4 sm:p-5">Separate disconnected suite</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Issues notice</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Customer-First Personalized Dashboard</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Intent-Ranked + Drag/Drop Widgets</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Fixed layout</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Static dashboard</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Rigid menus</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Form lists only</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">CA Client Workbook &amp; Team Roles</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Partner/Associate RBAC + RLS</td>
                  <td className="p-4 sm:p-5">Separate CA tool</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Individual only</td>
                  <td className="p-4 sm:p-5">Local LAN / no cloud RBAC</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Single PAN login</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Bulk Client Compute (CSV Batch)</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ 500 Clients in Milliseconds</td>
                  <td className="p-4 sm:p-5">Excel upload queues</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ 1 by 1</td>
                  <td className="p-4 sm:p-5">Sequential client calc</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Manual per assessee</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">AI Notice Defense &amp; Petition Builder</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ DIN Check + HC Cited Drafts</td>
                  <td className="p-4 sm:p-5">Paid upgrade (₹3,000+)</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ None</td>
                  <td className="p-4 sm:p-5">Static letter word docs</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Sends the demands</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Dual-Regime &amp; Breakeven Optimizer</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Live ₹ Delta + CTC Designer</td>
                  <td className="p-4 sm:p-5">Basic post-entry check</td>
                  <td className="p-4 sm:p-5">Manual toggle</td>
                  <td className="p-4 sm:p-5">Computation table</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Blind entry</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Crypto &amp; VDA (115BBH / Sec. 194) Shield</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Zero-Loss-Setoff + 194S + Sch VDA</td>
                  <td className="p-4 sm:p-5">Paid crypto add-on</td>
                  <td className="p-4 sm:p-5">Broker sync only</td>
                  <td className="p-4 sm:p-5">Manual schedule fill</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ High rejection risk</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Corporate 115BAA/Sec. 200 vs MAT 115JB</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Live Multi-Year Credit Simulator</td>
                  <td className="p-4 sm:p-5">Enterprise tier only</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ No corporate suite</td>
                  <td className="p-4 sm:p-5">✓ Supported offline</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Schema only</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">All Return Forms (ITR-1 to ITR-7)</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Full ITR-1 to 7 + Draft JSON</td>
                  <td className="p-4 sm:p-5">ITR-1, 2, 4 (Rest paid)</td>
                  <td className="p-4 sm:p-5">ITR-1, 2, 3</td>
                  <td className="p-4 sm:p-5">✓ Supported offline</td>
                  <td className="p-4 sm:p-5">Slow Java/JSON utilities</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Form 16 &amp; 26AS Privacy Architecture</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ 100% Browser Sandbox (No Upload)</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Stores cloud creds</td>
                  <td className="p-4 sm:p-5 text-red-400">✗ Server upload</td>
                  <td className="p-4 sm:p-5">Local Windows storage</td>
                  <td className="p-4 sm:p-5">TRACES disconnected</td>
                </tr>
                <tr>
                  <td className="p-4 sm:p-5 font-semibold text-white">Pricing &amp; Automated B2B GST Invoices</td>
                  <td className="p-4 sm:p-5 font-bold text-emerald-400 bg-emerald-950/20">✓ Free Forever · Pro ₹399 · B2B ITC</td>
                  <td className="p-4 sm:p-5 text-red-400">Checkout upsell traps</td>
                  <td className="p-4 sm:p-5">Per-return tiers</td>
                  <td className="p-4 sm:p-5">₹15k–45k annual AMC</td>
                  <td className="p-4 sm:p-5">Free (Zero advice)</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              Open Full Interactive Benchmark &amp; CA Practice ROI Estimator →
            </Link>
          </div>
        </div>
      </section>

      {/* Target Audiences */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold sm:text-4xl text-white">Engineered for How You Earn</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-stone-400">
            One deterministic tax brain. Customized for four distinct financial profiles.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a) => (
            <div key={a.who} className="flex flex-col rounded-3xl border border-stone-800 bg-stone-900/60 p-6 backdrop-blur-xs">
              <div className="text-3xl">{a.icon}</div>
              <h3 className="mt-3 font-bold text-white text-lg">{a.who}</h3>
              <p className="mt-1 text-xs italic text-stone-400">“{a.pain}”</p>
              <ul className="mt-4 flex-1 space-y-2 text-xs text-stone-300">
                {a.gets.map((g) => (
                  <li key={g} className="flex gap-2">
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
              <Link href={a.cta[0]} className="mt-5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition">
                {a.cta[1]} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* All Forms Coverage */}
      <section className="border-t border-white/10 bg-stone-900/80 py-20 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-300 border border-emerald-500/30">
              Universal Form Coverage · AY 2026-27 &amp; TY 2026-27
            </span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">The Single Platform for Every Return Form</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-stone-400">
              From salaried employees (ITR-1) and presumptive professionals (ITR-4) to LLPs (ITR-5), domestic corporations (ITR-6), and trusts (ITR-7) — all supported with section-cited math, mandatory schedule checks, and draft schemas.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {[
              { id: "ITR-1", name: "Sahaj", who: "Salaried individuals ≤ ₹50L", tag: "Draft JSON" },
              { id: "ITR-2", name: "Capital Gains", who: "Equities, real estate, crypto & >₹50L", tag: "Schedule CG & VDA" },
              { id: "ITR-3", name: "Business & Profession", who: "Proprietors & firm partners with books", tag: "Schedule BP" },
              { id: "ITR-4", name: "Sugam", who: "Presumptive 44AD / 44ADA / 44AE", tag: "Presumptive" },
              { id: "ITR-5", name: "Firms & LLPs", who: "Partnership firms, LLPs & AOPs (s.40b / AMT)", tag: "AMT 115JC" },
              { id: "ITR-6", name: "Corporate", who: "Pvt Ltd & Public Ltd (115BAA vs MAT 115JB)", tag: "MAT 115JB" },
              { id: "ITR-7", name: "Trusts & NGOs", who: "Charitable & religious institutions u/s 139(4)", tag: "Section 11" },
            ].map((f) => (
              <div key={f.id} className="rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-emerald-500/50">
                <div className="flex items-center justify-between">
                  <span className="text-xl font-black text-emerald-400">{f.id}</span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-stone-300">{f.tag}</span>
                </div>
                <div className="mt-2 text-sm font-bold text-white">{f.name}</div>
                <p className="mt-1 text-xs text-stone-400">{f.who}</p>
              </div>
            ))}
            <Link
              href="/tools/forms"
              className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-500/40 bg-emerald-950/20 p-5 text-center transition hover:bg-emerald-950/40"
            >
              <span className="text-base font-bold text-emerald-300">Explore Form Matrix →</span>
              <span className="mt-1 text-xs text-stone-400">View schedules, radar &amp; schemas</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Complete Product Catalog */}
      <section id="features" className="border-t border-white/10 bg-stone-950 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center mb-16">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-400">
              Complete Feature Suite
            </span>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl text-white">Everything Inside TaxSense AI</h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-stone-400">
              The full ecosystem, unified into one deterministic engine. Free features need no signup; Pro and Enterprise unlock practitioner tools.
            </p>
          </div>

          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span className="text-emerald-400">1 ·</span> The AI Tax Workspace
          </h3>
          <p className="text-xs text-stone-400 mt-1">The core interactive app at <Link href="/app" className="font-semibold text-emerald-400 underline">/app</Link> — conversation on the left, live computation on the right.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WORKSPACE.map(([icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-stone-800 bg-stone-900/60 p-5">
                <span className="text-2xl">{icon}</span>
                <span className="mt-2 block text-sm font-bold text-white">{t}</span>
                <span className="mt-1 block text-xs leading-relaxed text-stone-400">{d}</span>
              </div>
            ))}
          </div>

          <h3 className="mt-14 text-lg font-bold text-white flex items-center gap-2">
            <span className="text-emerald-400">2 ·</span> Ingestion, Scrutiny Check &amp; Notice Defense
          </h3>
          <p className="text-xs text-stone-400 mt-1">From raw documents to audit defense and compliant return filings.</p>
          <ToolCards ids={["import", "filing", "tds", "notices", "rent-receipts", "calendar"]} />

          <h3 className="mt-14 text-lg font-bold text-white flex items-center gap-2">
            <span className="text-emerald-400">3 ·</span> Planning, Crypto &amp; Capital Gains
          </h3>
          <p className="text-xs text-stone-400 mt-1">Every tool runs the exact same deterministic Income-tax Act 1961 &amp; 2025 engine.</p>
          <ToolCards ids={["take-home", "hra", "80gg", "gratuity", "advance-tax", "harvest", "property", "residency", "crypto", "slabs", "breakeven", "playbook", "ctc"]} />

          <h3 className="mt-14 text-lg font-bold text-white flex items-center gap-2">
            <span className="text-emerald-400">4 ·</span> Enterprise, Corporate &amp; CA Practice Revolution
          </h3>
          <p className="text-xs text-stone-400 mt-1">Built for CAs, tax consultants, LLPs, and corporate finance teams (Dual-Act 2025, MCP Agents &amp; Batch Compute).</p>
          <ToolCards ids={["act-2025", "bulk-compute", "mcp-api", "gst", "tds-rates", "audit", "interest", "corporate-tax", "enterprise-tds", "forms", "clients", "campaigns", "pdfs"]} />

          <h3 className="mt-14 text-lg font-bold text-white flex items-center gap-2">
            <span className="text-emerald-400">5 ·</span> Plain-Language Tax Law References
          </h3>
          <p className="text-xs text-stone-400 mt-1">Legal guides, dictionary, and quizzes — free forever.</p>
          <ToolCards ids={["sections", "glossary", "quiz"]} />
        </div>
      </section>

      {/* Tax Check Lead Magnet */}
      <TaxCheck />

      {/* How It Works — Step by Step */}
      <section id="how" className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-center text-3xl font-extrabold text-white">How It Works</h2>
        <p className="text-center text-sm text-stone-400 mt-2">From raw numbers to an audit-proof filing kit in 3 simple steps.</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {[
            { n: "1", t: "Ingest in Plain Language or PDF", d: "Chat naturally or drop Form 16 / AIS text. TaxSense auto-extracts every value and queries only what is missing." },
            { n: "2", t: "Real-Time Both-Regime Audit", d: "Our 280+ rule deterministic engine computes old vs new regime simultaneously, exposing every legal rupee of savings." },
            { n: "3", t: "Certified Filing Kit & Notice Shield", d: "Download your completed ITR draft JSON, summary PDF, and document checklist — ready for e-filing with zero notice risk." },
          ].map((s) => (
            <div key={s.n} className="rounded-3xl border border-stone-800 bg-stone-900/60 p-6 backdrop-blur-xs">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 font-black text-stone-950 text-base">{s.n}</div>
              <h3 className="font-bold text-white text-base">{s.t}</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone-400">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust & Guarantees */}
      <section className="border-y border-white/10 bg-stone-900/30 py-16">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center text-2xl font-bold text-white">Deterministic Precision, Private by Architecture</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-stone-800 bg-stone-900 p-6">
              <h3 className="font-bold text-white flex items-center gap-2">🧮 100% Deterministic Engine</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone-400">
                AI reads your natural language words; our statutory engine calculates the tax. Same input, same mathematically verified answer — backed by 280+ automated checks on every deployment.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-800 bg-stone-900 p-6">
              <h3 className="font-bold text-white flex items-center gap-2">🔒 Bank-Grade Privacy &amp; RLS</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone-400">
                Row-level security ensures only your verified login accesses your data. Browser-only reconciliation means your 26AS never leaves your device. Data is never sold or used for model training.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-800 bg-stone-900 p-6">
              <h3 className="font-bold text-white flex items-center gap-2">🧭 Honest Statutory Guardrails</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone-400">
                We prepare everything: computation, regime call, ITR schema, and notice defense drafts. You file on the portal yourself, or select Filed For You for end-to-end CA handling.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Pricing Matrix */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-extrabold text-white">Transparent Pricing. Zero Hidden Upsells.</h2>
        <p className="text-center text-sm text-stone-400 mt-2">Every plan includes full mathematical transparency and automated B2B GST tax invoices.</p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-stone-800 bg-stone-900 p-6 text-center flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-stone-400">Starter</div>
              <div className="mt-3 text-4xl font-black text-white">₹0</div>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                Full dual-regime workspace, Show the Working, Form 16/AIS import, filing kit, 2 PDFs a day, and all free tools.
              </p>
            </div>
            <Link href="/app" className="mt-6 block rounded-xl bg-stone-800 py-2.5 text-xs font-bold text-white hover:bg-stone-700 transition">
              Get Started Free
            </Link>
          </div>

          <div className="relative rounded-3xl border-2 border-emerald-500 bg-stone-900 p-6 text-center shadow-xl shadow-emerald-500/10 flex flex-col justify-between">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-stone-950">
              Most Popular
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Pro</div>
              <div className="mt-3 text-4xl font-black text-white">₹399<span className="text-xs font-normal text-stone-400">/mo</span></div>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                CTC Designer, unlimited PDFs, 234 interest suite, breakeven matrix, 26AS reconciliation, and AI Notice Defense petitions.
              </p>
            </div>
            <Link href="/pricing" className="mt-6 block rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-stone-950 hover:bg-emerald-400 transition">
              Upgrade to Pro
            </Link>
          </div>

          <div className="rounded-3xl border border-stone-800 bg-stone-900 p-6 text-center flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-stone-400">Business</div>
              <div className="mt-3 text-4xl font-black text-white">₹999<span className="text-xs font-normal text-stone-400">/mo</span></div>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                Everything in Pro plus Client Workbook for 500 profiles, 44AD/44ADA presumptive desk, and client deadline automation.
              </p>
            </div>
            <Link href="/pricing" className="mt-6 block rounded-xl bg-stone-800 py-2.5 text-xs font-bold text-white hover:bg-stone-700 transition">
              Upgrade to Business
            </Link>
          </div>

          <div className="rounded-3xl border border-stone-800 bg-stone-900 p-6 text-center flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">Enterprise</div>
              <div className="mt-3 text-4xl font-black text-white">₹4,999<span className="text-xs font-normal text-stone-400">/mo</span></div>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">
                Corporate 115BAA vs MAT 115JB engine, Form 24Q/26Q TDS desk, bulk batch payroll API &amp; B2B GST tax invoicing with ITC.
              </p>
            </div>
            <Link href="/pricing" className="mt-6 block rounded-xl bg-stone-800 py-2.5 text-xs font-bold text-white hover:bg-stone-700 transition">
              Get Enterprise Access
            </Link>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-stone-400">
          Want end-to-end filing handled by a Chartered Accountant? <strong>Filed For You</strong> is ₹4,999 per return.{" "}
          <Link href="/pricing" className="font-bold text-emerald-400 underline hover:no-underline">See all plan details →</Link>
        </p>
      </section>

      {/* Frequently Asked Questions */}
      <section className="mx-auto max-w-3xl px-6 pb-20">
        <h2 className="text-center text-2xl font-bold text-white mb-8">Frequently Answered Questions</h2>
        <div className="space-y-4">
          {FAQ.map(([q, a]) => (
            <details key={q} className="rounded-2xl border border-stone-800 bg-stone-900 p-5 transition">
              <summary className="cursor-pointer text-sm font-bold text-stone-200">{q}</summary>
              <p className="mt-3 text-xs leading-relaxed text-stone-400">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "TaxSense AI",
            applicationCategory: "FinanceApplication",
            operatingSystem: "Web",
            url: "https://taxsense.mnbresearch.com",
            description:
              "Autonomous Indian income-tax copilot for FY 2025-26: dual-regime computation, Form 16/AIS cross-check, ITR-1 to ITR-7 filing kits, Crypto 115BBH shield, AI Notice Defense, and corporate MAT suite.",
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
            author: { "@type": "Organization", name: "MNB Research", url: "https://mnbresearch.com" },
          }),
        }}
      />

      {/* Final Action CTA */}
      <section className="bg-emerald-950 border-t border-emerald-500/20 py-20 text-center relative overflow-hidden">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Get Your Taxes Done Right. Zero Guesswork.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-emerald-200">
            Open the live workspace now without signup, or enter your email to receive your access kit and deadline reminders.
          </p>
          <div className="mt-8">
            <RequestAccess />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black text-stone-400">
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="grid gap-8 sm:grid-cols-4">
            <div className="sm:col-span-1">
              <div className="text-base font-black text-white">
                TaxSense <span className="text-emerald-400">AI</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone-500">
                Autonomous Indian income tax intelligence. An MNB Research product in collaboration with Abrobot.ai.
              </p>
              <p className="mt-2 text-xs font-semibold text-stone-400">ABROBOT TECHNOLOGIES PRIVATE LIMITED</p>
            </div>
            <FooterCol title="Product" links={[["/app", "Open Workspace"], ["/pricing", "Pricing"], ["/tools", "All Tools & Calculators"], ["/tools/crypto", "Crypto 115BBH Shield"], ["/professional", "Professional Suite"]]} />
            <FooterCol title="Free Resources" links={[["/guide", "60-second Tax Guide"], ["/playbook", "Tax-Saving Playbook"], ["/deadlines", "Deadlines + Reminders"], ["/learn", "Tax Glossary"], ["/compare", "2026 Market Comparison"]]} />
            <FooterCol title="Company" links={[["https://www.mnbresearch.com", "MNB Research"], ["/developers", "MCP Server & API Keys"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"], ["/refund", "Refund Policy"]]} />
          </div>
          <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-stone-600">
            © 2026 ABROBOT TECHNOLOGIES PRIVATE LIMITED · TaxSense AI · Income-tax Act, 1961 &amp; 2025 + Finance Act 2026 compliant. Not a substitute for professional legal advice on contested litigation.
          </div>
        </div>
      </footer>
    </main>
  );
}

const FAQ: [string, string][] = [
  ["How do I know the numbers are right?", "AI only reads your natural language words; the tax itself is computed by a 100% deterministic, section-cited statutory engine — same input, same answer. It ships with 280+ automated regression tests against hand-computed cases (slabs, 87A with marginal relief, HRA Rule 2A, capital gains, 234 interest), runs an automated self-test on every deployment, and “Show the working” lets you audit every single rupee."],
  ["How does TaxSense AI protect against tax notices?", "Most Section 143(1) and 139(9) notices happen because of TDS mismatches between Form 16 and 26AS, unreported AIS savings interest, or claiming deductions in the wrong schedule. TaxSense AI pre-reconciles these data streams before you file, identifies red flags, and includes an AI Notice Defense Studio that generates formal High-Court cited legal petitions if you ever receive an inquiry."],
  ["Is my financial data safe?", "Saved profiles are protected by Supabase Row-Level Security (RLS) so only your authenticated login can access them. Sensitive 26AS and Form 16 reconciliations can run entirely client-side in your browser. Your data is strictly private and is never used to train public machine learning models."],
  ["Can TaxSense AI file my return on the portal?", "TaxSense AI compiles everything needed: deterministic regime selection, completed computation, document checklist, scrutiny radar, and draft ITR-1 to ITR-7 JSON schemas. You can upload the draft JSON directly to incometax.gov.in, hand it to your CA, or choose our 'Filed For You' plan where our in-house CA team completes the e-verification for you."],
  ["How does billing and GST invoicing work?", "Most of TaxSense AI is completely free without requiring an account. Paid tiers (Pro, Business, Enterprise) activate instantly via Cashfree (UPI, Cards, Netbanking). For businesses and CAs, we generate Rule 46 GST tax invoices with your company GSTIN for 100% Input Tax Credit (ITC) eligibility."],
  ["What if I have cryptocurrency or NFT trades?", "We have a dedicated Crypto & VDA (Section 115BBH) Tax Shield. It enforces the strict statutory flat 30% tax (+4% cess), accounts for the strict prohibition against setting off losses across different coins, reconciles 1% TDS u/s 194S, and compiles Schedule VDA for ITR-2 or ITR-3."],
];

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div className="text-xs">
      <div className="font-bold uppercase tracking-wider text-stone-300">{title}</div>
      <div className="mt-3 flex flex-col gap-2 text-stone-400">
        {links.map(([href, label]) =>
          href.startsWith("http") ? (
            <a key={href} href={href} className="hover:text-emerald-400 transition">{label}</a>
          ) : (
            <Link key={href} href={href} className="hover:text-emerald-400 transition">{label}</Link>
          )
        )}
      </div>
    </div>
  );
}
