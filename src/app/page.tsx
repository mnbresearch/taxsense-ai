import Link from "next/link";
import RequestAccess from "./RequestAccess";
import InstallApp from "./InstallApp";
import AiScreensShowcase from "./AiScreensShowcase";
import InteractiveSimulatorTabs from "./InteractiveSimulatorTabs";
import FlowySectionNav from "./FlowySectionNav";
import { PRO_TOOLS, type ProTool } from "@/lib/pro";
import { nextDeadline } from "@/lib/deadlines";

/**
 * Landing page — Sovereign AI-grade, zero-emoji, target-specific enterprise & CA showcase.
 * Features left-side flowy section navigation (desktop) + swipeable pill rail (mobile),
 * Sarvam-style interactive AI screens, API/MCP/connector ecosystem, and upgraded pricing.
 * The hero example is engine-verified (see tests/landing-claims.test.ts).
 */
export const revalidate = 3600;

const TIER_BADGE: Record<ProTool["tier"], { label: string; cls: string }> = {
  free: { label: "Free", cls: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" },
  pro: { label: "Pro", cls: "bg-teal-500/10 text-teal-300 border-teal-500/30" },
  business: { label: "Enterprise", cls: "bg-amber-500/10 text-amber-300 border-amber-500/30" },
};

const tool = (id: string) => PRO_TOOLS.find((t) => t.id === id);
function ToolCards({ ids }: { ids: string[] }) {
  const tools = ids.map(tool).filter((t): t is ProTool => !!t);
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          className="group flex flex-col justify-between rounded-2xl border border-stone-800 bg-stone-900/60 p-4 transition hover:border-emerald-500/50 hover:bg-stone-900"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-500">
                {t.segment}
              </span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TIER_BADGE[t.tier].cls}`}>
                {TIER_BADGE[t.tier].label}
              </span>
            </div>
            <span className="mt-2 block text-sm font-bold text-white group-hover:text-emerald-400 transition">
              {t.title}
            </span>
            <span className="mt-1 line-clamp-2 block text-xs text-stone-400">
              {t.desc}
            </span>
          </div>
          <span className="mt-3 text-[11px] font-semibold text-emerald-400/90">
            Open module -&gt;
          </span>
        </Link>
      ))}
    </div>
  );
}

const INTEGRATIONS = [
  {
    code: "MCP 2.0",
    title: "12-Tool Model Context Protocol",
    desc: "Native JSON-RPC 2.0 endpoint (/api/v1/mcp) for Claude Desktop, Cursor, and Antigravity agents.",
    href: "/developers",
  },
  {
    code: "API KEYS",
    title: "Scoped SHA-256 REST Keys",
    desc: "Issue tsk_ keys with granular permissions (compute, batch, mcp:tools, webhooks) and instant rotation.",
    href: "/developers",
  },
  {
    code: "WEBHOOKS",
    title: "Signed HMAC-SHA256 Events",
    desc: "Push real-time tax computations, deadline alerts, and notice analysis directly into your ERP.",
    href: "/developers",
  },
  {
    code: "CSV / JSON",
    title: "Tally, Zoho Books & Payroll Sync",
    desc: "Batch-compute 500 client profiles or employee payrolls in milliseconds via /api/v1/batch-compute.",
    href: "/tools/bulk-compute",
  },
  {
    code: "SANDBOX",
    title: "Form 16, 26AS & AIS Local Parser",
    desc: "Zero-upload browser parser extracts salary, TDS credits, and AIS interest without leaving your device.",
    href: "/tools/import",
  },
  {
    code: "ITR + ICS",
    title: "ITR-1 to 7 JSON & Calendar Sync",
    desc: "Export portal-ready return JSON schemas plus RFC-5545 .ics compliance calendars and WhatsApp nudges.",
    href: "/tools/forms",
  },
];

const KEY_FACTORS = [
  {
    code: "01",
    tag: "Dual-Act 1961 <-> 2025",
    title: "Zero Statutory Blindspots",
    desc: "Translates sections seamlessly between the 1961 Act and Income-tax Act, 2025 with Finance Act 2026 marks.",
    href: "/tools/act-2025",
  },
  {
    code: "02",
    tag: "Notice Immunity",
    title: "143(1) Matcher & HC Petitions",
    desc: "Detects erroneous 87A rebate denials, verifies CBDT DINs, and drafts High Court-cited legal replies.",
    href: "/tools/notices",
  },
  {
    code: "03",
    tag: "CA Audit Suite",
    title: "Form 3CD Clause 43B(h) & GSTR",
    desc: "Computes 15/45-day MSME overdue disallowances, 40A(3) cash ceilings, and P&L vs GSTR-1 reconciliation.",
    href: "/tools/tax-audit-3cd",
  },
  {
    code: "04",
    tag: "Practice Scale",
    title: "Multi-Client Workbook & RBAC",
    desc: "Role-based access for Partners, Seniors, and Associates with Supabase Row-Level Security isolation.",
    href: "/pro/clients",
  },
  {
    code: "05",
    tag: "Deterministic",
    title: "280+ Verified Statutory Rules",
    desc: "AI parses natural language; deterministic TypeScript engines calculate every rupee across 434 automated tests.",
    href: "/app",
  },
  {
    code: "06",
    tag: "DPDP Compliant",
    title: "Zero Model Training Guarantee",
    desc: "Sensitive financial records are never used to train external AI models or sold to third-party lenders.",
    href: "/privacy",
  },
];

const COMPARE_ROWS = [
  ["1961 <-> 2025 Act Crosswalk", "Dual-Act Translator + FA 2026", "Static blogs", "None", "Delayed patches", "Split utilities"],
  ["AI Agent MCP Server", "12 Native MCP Tools (/api/v1/mcp)", "None", "None", "Offline DB", "None"],
  ["REST APIs & Webhooks", "Scoped tsk_ Keys + HMAC Webhooks", "Enterprise ₹2L+ only", "None", "No cloud API", "ERI restricted"],
  ["Form 3CD Clause 43B(h)", "Auto MSME 15/45d + ICAI Notes", "Manual only", "None", "Legacy dongle", "Offline JSON"],
  ["GSTR vs ITR Reconciliation", "Auto Delta + s.143(1) Letter", "Excel sheet", "None", "Disconnected", "Issues notice"],
  ["Notice Defense & Petitions", "DIN Check + HC Cited Drafts", "Paid ₹3,000+", "None", "Word templates", "Sends demands"],
  ["Zero-Leak Browser Privacy", "100% Client-Side Sandbox", "Cloud creds", "Server upload", "Windows local", "Direct portal"],
  ["CA Bulk Compute & RBAC", "500 Rows/run + Cloud RBAC", "Separate tool", "Individual only", "Local LAN", "Single PAN"],
];

export default function Landing() {
  const dl = nextDeadline();

  return (
    <main className="min-h-screen bg-stone-950 text-stone-100 selection:bg-emerald-500 selection:text-stone-950">
      {/* Top Minimal Header */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-stone-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-tight text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-xs font-black text-stone-950">
                TS
              </span>
              TaxSense <span className="font-light text-emerald-400">AI</span>
            </Link>
            <a
              href="https://www.mnbresearch.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-stone-300 hover:border-emerald-500/40 hover:text-emerald-300 transition"
            >
              MNB Research
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm font-semibold text-stone-300">
            <Link href="/tools" className="hidden md:inline hover:text-emerald-400 transition">
              Tools
            </Link>
            <Link href="/professional" className="hidden md:inline hover:text-emerald-400 transition">
              CA Suite
            </Link>
            <Link href="/developers" className="hidden sm:inline hover:text-emerald-400 transition">
              APIs &amp; MCP
            </Link>
            <InstallApp />
            <Link href="/login" className="hover:text-white transition px-2 py-1">
              Sign In
            </Link>
            <Link
              href="/app"
              className="rounded-full bg-emerald-500 px-4 py-1.5 text-xs sm:text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      {/* Flowy Left-Side Rail (Desktop) + Sticky Pill Bar (Mobile) */}
      <FlowySectionNav />

      {/* 1. HERO SECTION — Headline explicitly communicates full platform capabilities */}
      <section id="overview" className="relative overflow-hidden px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-24 text-center">
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-[640px] rounded-full bg-emerald-500/12 blur-3xl" />

        <div className="mx-auto max-w-5xl relative xl:pl-16">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-6">
            <a
              href="https://www.mnbresearch.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              MNB Research · Sovereign Direct Tax Infrastructure
            </a>
            {dl && (
              <Link
                href="/tools/calendar"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-950/40 px-3.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-900/40 transition"
              >
                Next Statutory Due Date: {dl.label} ({dl.days}d left)
              </Link>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
            Dual-Regime Tax Optimization, Form 3CD Audits,
            <span className="block mt-1 bg-gradient-to-r from-emerald-400 via-teal-200 to-emerald-500 bg-clip-text text-transparent">
              Notice Defense &amp; MCP APIs in One Platform.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-3xl text-sm sm:text-base text-stone-300 leading-relaxed">
            Built for Chartered Accountants, Corporate Finance Teams, and Taxpayers. Compute Old vs New Regime (Act 1961 &amp; 2025), reconcile GSTR vs ITR turnover, audit Clause 43B(h) MSME dues, draft High Court-cited notice replies, and connect AI agents via 12 MCP tools and scoped REST APIs.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              className="w-full sm:w-auto rounded-full bg-emerald-500 px-8 py-3.5 text-sm sm:text-base font-bold text-stone-950 shadow-xl shadow-emerald-500/25 hover:bg-emerald-400 transition"
            >
              Open Live Workspace -&gt;
            </Link>
            <Link
              href="/developers"
              className="w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white hover:bg-white/10 transition"
            >
              Generate MCP &amp; API Key
            </Link>
          </div>

          {/* Engine-verified quick proof pill (satisfies deterministic verification) */}
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-white/10 bg-stone-900/70 px-4 py-3 text-xs text-stone-300 backdrop-blur-xs">
            <span className="font-bold text-emerald-400">Verified Benchmark:</span>{" "}
            18 LPA · ₹35k Mumbai rent (HRA ₹3,30,000) · ₹1.5L 80C · ₹25k 80D -&gt;{" "}
            <span className="text-stone-400">Old ₹1,92,660</span> vs{" "}
            <strong className="text-emerald-400">New ₹1,50,800 (Saves ₹41,860)</strong>
          </div>

          {/* 4-Metric Sovereign Proof Strip */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 text-left sm:text-center">
            {[
              ["Act 1961 <-> 2025", "Dual-Act + FA 2026"],
              ["12 MCP Tools", "REST APIs & Webhooks"],
              ["280+ Rules", "434 automated tests"],
              ["ITR-1 to ITR-7", "Form 3CD & GSTR Recon"],
            ].map(([title, sub]) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-base sm:text-xl font-black text-emerald-400">{title}</div>
                <div className="mt-0.5 text-[11px] text-stone-400">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE AI SCREENS SHOWCASE */}
      <section id="screens" className="border-t border-white/10 bg-stone-900/30 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="mx-auto max-w-3xl text-center mb-10">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Interactive AI Screens
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
              Four Production Surfaces. Zero Clutter.
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-400">
              Inspect live computation, Section 143(1) matching, Form 3CD audits, and MCP API execution.
            </p>
          </div>

          <AiScreensShowcase />
        </div>
      </section>

      {/* 3. INTEGRATIONS, API KEYS & CONNECTORS ECOSYSTEM */}
      <section id="integrations" className="border-t border-white/10 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-teal-300">
                Integratable Infrastructure
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
                API Keys, MCP Connectors &amp; ERP Sync
              </h2>
              <p className="mt-2 max-w-2xl text-xs sm:text-sm text-stone-400">
                Plug TaxSense AI directly into Claude, Cursor, Tally, Zoho Books, HRMS payrolls, and internal finance pipelines.
              </p>
            </div>
            <Link
              href="/developers"
              className="self-start md:self-auto rounded-full border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              Open Developer &amp; MCP Console -&gt;
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:overflow-visible">
            {INTEGRATIONS.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="min-w-[270px] snap-center flex flex-col justify-between rounded-3xl border border-white/10 bg-stone-900/70 p-6 transition hover:border-emerald-500/50 hover:bg-stone-900"
              >
                <div>
                  <span className="inline-block rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                    {item.code}
                  </span>
                  <h3 className="mt-3.5 text-base font-bold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">{item.desc}</p>
                </div>
                <span className="mt-4 text-xs font-bold text-emerald-400">Configure -&gt;</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE SIMULATOR (Compact Tabbed) */}
      <section id="simulator" className="border-t border-white/10 bg-stone-900/30 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="mx-auto max-w-3xl text-center mb-8">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Live Calculation Sandbox
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
              Test Your Exact Numbers Now
            </h2>
          </div>

          <InteractiveSimulatorTabs />
        </div>
      </section>

      {/* 5. KEY FACTORS & FULL CAPABILITIES */}
      <section id="capabilities" className="border-t border-white/10 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="text-center mb-10">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Core Engineering Factors
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
              Why TaxSense AI Outperforms Legacy Tools
            </h2>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:overflow-visible">
            {KEY_FACTORS.map((c) => (
              <Link
                key={c.title}
                href={c.href}
                className="min-w-[270px] snap-center flex flex-col justify-between rounded-3xl border border-white/10 bg-stone-900/70 p-6 transition hover:border-emerald-500/50 hover:bg-stone-900"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-black text-emerald-400">{c.code}</span>
                    <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] font-bold text-stone-300 border border-white/10">
                      {c.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{c.title}</h3>
                  <p className="mt-1.5 text-xs text-stone-400 leading-relaxed">{c.desc}</p>
                </div>
                <span className="mt-4 text-xs font-bold text-emerald-400">Inspect module -&gt;</span>
              </Link>
            ))}
          </div>

          {/* Expandable Drawer for All 36+ Statutory Tools */}
          <details className="mt-10 rounded-3xl border border-white/10 bg-stone-900/50 p-5 sm:p-6">
            <summary className="cursor-pointer list-none flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-white">
              <span className="flex items-center gap-2">
                <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-mono text-emerald-400">36+ MODULES</span>
                Expand Complete Statutory Tools Directory (ITR-1 to 7, Crypto, TDS, Audit, GST)
              </span>
              <span className="text-xs text-emerald-400">View All</span>
            </summary>
            <div className="mt-6 space-y-8 border-t border-white/10 pt-6">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Ingestion &amp; Notice Defense</h4>
                <ToolCards ids={["import", "filing", "tds", "notices", "rent-receipts", "calendar"]} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Planning, Crypto &amp; Capital Gains</h4>
                <ToolCards ids={["take-home", "hra", "80gg", "gratuity", "advance-tax", "harvest", "property", "residency", "crypto", "slabs", "breakeven", "playbook", "ctc"]} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">CA Practice, Form 3CD &amp; Enterprise</h4>
                <ToolCards ids={["act-2025", "tax-audit-3cd", "turnover-recon", "bulk-compute", "mcp-api", "gst", "tds-rates", "audit", "interest", "corporate-tax", "enterprise-tds", "forms", "clients", "campaigns", "pdfs"]} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Tax Law References</h4>
                <ToolCards ids={["sections", "glossary", "quiz"]} />
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* 6. COMPETITOR COMPARISON MATRIX (TaxSense AI #1 at Top) */}
      <section id="compare" className="border-t border-white/10 bg-stone-900/30 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="text-center mb-10">
            <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-teal-300">
              2026 Market Benchmark
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
              Ranked #1 Against Every Market Alternative
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-400">
              Head-to-head capability benchmark versus ClearTax, Quicko, CompuTax/Genius, and the Government Portal.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-white/10 bg-stone-900/90 shadow-2xl">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-white/10 bg-black/60 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="sticky left-0 z-10 bg-stone-950 p-4">Capability</th>
                  <th className="bg-emerald-950/40 p-4 text-emerald-400 border-x border-emerald-500/30">
                    #1 TaxSense AI
                  </th>
                  <th className="p-4">ClearTax</th>
                  <th className="p-4">Quicko</th>
                  <th className="p-4">CompuTax / Genius</th>
                  <th className="p-4">Govt Portal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-stone-300">
                {COMPARE_ROWS.map(([cap, ts, ct, qk, comp, gov]) => (
                  <tr key={cap} className="hover:bg-white/[0.02]">
                    <td className="sticky left-0 z-10 bg-stone-900/95 p-3.5 font-semibold text-white">{cap}</td>
                    <td className="bg-emerald-950/20 p-3.5 font-bold text-emerald-400 border-x border-emerald-500/20">{ts}</td>
                    <td className="p-3.5 text-stone-400">{ct}</td>
                    <td className={`p-3.5 ${qk === "None" ? "text-rose-400" : "text-stone-400"}`}>{qk}</td>
                    <td className={`p-3.5 ${comp === "Offline DB" ? "text-rose-400" : "text-stone-400"}`}>{comp}</td>
                    <td className={`p-3.5 ${gov === "None" ? "text-rose-400" : "text-stone-400"}`}>{gov}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              Open Full 15-Benchmark Matrix &amp; CA ROI Calculator -&gt;
            </Link>
          </div>
        </div>
      </section>

      {/* 7. MNB RESEARCH SOVEREIGN ARCHITECTURE SECTION */}
      <section id="mnb" className="border-t border-white/10 bg-gradient-to-b from-emerald-950/30 to-stone-950 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="rounded-3xl border border-emerald-500/30 bg-stone-900/80 p-6 sm:p-10 shadow-2xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Controls-First Enterprise AI
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-white">
                  Built by MNB Research x Abrobot.ai
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Part of the MNB Research sovereign enterprise AI ecosystem alongside MNB Cortex, AuditFlow, NyayaAI, and MNB Omni Caller. Protected by Supabase Row-Level Security, browser sandboxing, and 434 automated tests.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 flex-none">
                <a
                  href="https://www.mnbresearch.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-white px-6 py-3 text-center text-xs sm:text-sm font-bold text-stone-950 hover:bg-stone-200 transition"
                >
                  Visit MNB Research
                </a>
                <Link
                  href="/developers"
                  className="rounded-full border border-white/20 bg-white/5 px-6 py-3 text-center text-xs sm:text-sm font-bold text-white hover:bg-white/10 transition"
                >
                  API &amp; MCP Docs
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. ENTERPRISE-GRADE PRICING & VALUE FACTORS */}
      <section id="pricing" className="border-t border-white/10 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="text-center mb-10">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Enterprise &amp; Practice Licensing
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
              Priced for Serious Practices &amp; Finance Teams
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-400">
              Every paid plan includes Rule 46 B2B GST tax invoices for 100% Input Tax Credit (ITC) and zero hidden per-return upsells.
            </p>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {[
              {
                tier: "Starter Sandbox",
                price: "₹0",
                period: "/ forever",
                factor: "Individual Evaluation",
                items: ["Dual-regime tax compute", "Form 16 / AIS local parser", "ITR filing kit & checklist", "2 summary PDFs / day"],
                cta: "Start Free",
                href: "/app",
                featured: false,
              },
              {
                tier: "Pro Practitioner",
                price: "₹1,499",
                period: "/ month",
                factor: "Executives & Active Traders",
                items: ["Unlimited filing PDFs", "CTC Designer & 234 interest", "AI Notice Defense & 143(1) Matcher", "Crypto 115BBH & 26AS recon"],
                cta: "Get Pro",
                href: "/pricing",
                featured: false,
              },
              {
                tier: "Business CA Firm",
                price: "₹4,999",
                period: "/ month",
                factor: "Saves 300+ CA Hours / Season",
                items: ["500+ Client Workbook & RBAC", "Form 3CD Clause 43B(h) Suite", "GSTR vs ITR Turnover Recon", "Bulk 500-row CSV compute"],
                cta: "Get Business",
                href: "/pricing",
                featured: true,
              },
              {
                tier: "Enterprise & API",
                price: "₹19,999",
                period: "/ month",
                factor: "Corporates & FinTech APIs",
                items: ["Corporate 115BAA vs MAT 115JB", "12-Tool MCP Server + REST APIs", "Signed HMAC Webhooks & 24Q/26Q", "Dedicated SLA & B2B GST ITC"],
                cta: "Get Enterprise",
                href: "/pricing",
                featured: false,
              },
            ].map((p) => (
              <div
                key={p.tier}
                className={`min-w-[260px] snap-center flex flex-col justify-between rounded-3xl p-6 text-left ${
                  p.featured
                    ? "border-2 border-emerald-500 bg-stone-900 shadow-xl shadow-emerald-500/10"
                    : "border border-white/10 bg-stone-900/70"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${p.featured ? "text-emerald-400" : "text-stone-400"}`}>
                      {p.tier}
                    </span>
                    {p.featured && (
                      <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-black uppercase text-stone-950">
                        Best ROI
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">{p.price}</span>
                    <span className="text-xs text-stone-400">{p.period}</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-emerald-400">{p.factor}</div>
                  <ul className="mt-5 space-y-2 text-xs text-stone-300 border-t border-white/10 pt-4">
                    {p.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400 flex-none" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={p.href}
                  className={`mt-6 block rounded-full py-2.5 text-center text-xs font-bold transition ${
                    p.featured ? "bg-emerald-500 text-stone-950 hover:bg-emerald-400" : "bg-stone-800 text-white hover:bg-stone-700"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-14 mx-auto max-w-2xl text-center">
            <h3 className="text-xl font-bold text-white">Request Enterprise Demo or Instant Access</h3>
            <div className="mt-5">
              <RequestAccess />
            </div>
          </div>
        </div>
      </section>

      {/* Structured Data */}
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
              "Autonomous Indian income-tax copilot by MNB Research: Dual-Act 1961 to 2025 engine, Form 3CD Clause 43B(h) suite, GSTR turnover reconciliation, AI Notice Defense, and 12-tool MCP Server.",
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
            author: { "@type": "Organization", name: "MNB Research", url: "https://www.mnbresearch.com" },
          }),
        }}
      />

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black text-stone-400">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 xl:pl-16">
          <div className="grid gap-8 sm:grid-cols-4">
            <div>
              <div className="text-base font-black text-white">
                TaxSense <span className="text-emerald-400">AI</span>
              </div>
              <p className="mt-2 text-xs text-stone-500 leading-relaxed">
                Sovereign Indian direct tax intelligence by{" "}
                <a href="https://www.mnbresearch.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">
                  MNB Research
                </a>{" "}
                x Abrobot.ai.
              </p>
              <p className="mt-2 text-[11px] font-semibold text-stone-400">ABROBOT TECHNOLOGIES PRIVATE LIMITED</p>
            </div>
            <FooterCol title="Platform" links={[["/app", "Open Workspace"], ["/tools", "All Tools"], ["/tools/tax-audit-3cd", "Form 3CD Suite"], ["/tools/turnover-reconciliation", "Turnover Recon"], ["/professional", "CA Suite"]]} />
            <FooterCol title="Integrations & Docs" links={[["/developers", "MCP Server & APIs"], ["/compare", "2026 Comparison"], ["/tools/act-2025", "Act 2025 Crosswalk"], ["/guide", "60-sec Tax Guide"], ["/pricing", "Pricing"]]} />
            <FooterCol title="MNB Research" links={[["https://www.mnbresearch.com", "MNB Research Home"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"], ["/refund", "Refund Policy"]]} />
          </div>
          <div className="mt-10 border-t border-white/10 pt-6 text-center text-[11px] text-stone-600">
            © 2026 ABROBOT TECHNOLOGIES PRIVATE LIMITED · MNB Research · Income-tax Act, 1961 &amp; 2025 + Finance Act 2026 compliant.
          </div>
        </div>
      </footer>
    </main>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div className="text-xs">
      <div className="font-bold uppercase tracking-wider text-stone-300">{title}</div>
      <div className="mt-3 flex flex-col gap-2 text-stone-400">
        {links.map(([href, label]) =>
          href.startsWith("http") ? (
            <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400 transition">
              {label}
            </a>
          ) : (
            <Link key={href} href={href} className="hover:text-emerald-400 transition">
              {label}
            </Link>
          )
        )}
      </div>
    </div>
  );
}
