import Link from "next/link";
import RequestAccess from "./RequestAccess";
import InstallApp from "./InstallApp";
import { ProductFilm } from "./ProductFilm";
import AiScreensShowcase from "./AiScreensShowcase";
import InteractiveSimulatorTabs from "./InteractiveSimulatorTabs";
import FlowySectionNav from "./FlowySectionNav";
import { PRO_TOOLS, type ProTool } from "@/lib/pro";
import { nextDeadline } from "@/lib/deadlines";
import TeamTable from "./TeamTable";
import { TEAMS } from "@/lib/teams";
import { TAX_COUNTS, sellingInto } from "@/lib/world";

/**
 * Landing page — Sovereign AI Brand Identity inspired by Sarvam.ai.
 * Warm alabaster canvas (#FAF9F6), editorial serif + geometric sans typography,
 * interactive AI studio screens, dark obsidian API/benchmark bands, left-side flowy
 * section navigation, zero emojis, and prominent MNB Research integration.
 * The hero example is engine-verified (see tests/landing-claims.test.ts).
 */
export const revalidate = 3600;

const TIER_BADGE: Record<ProTool["tier"], { label: string; cls: string }> = {
  free: { label: "Free", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  pro: { label: "Pro", cls: "bg-[#2B32B2]/10 text-[#2B32B2] border-[#2B32B2]/20" },
  business: { label: "Enterprise", cls: "bg-amber-50 text-amber-800 border-amber-200" },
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
          className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-[#2B32B2]/40 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
                {t.segment}
              </span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${TIER_BADGE[t.tier].cls}`}>
                {TIER_BADGE[t.tier].label}
              </span>
            </div>
            <span className="mt-2 block text-sm font-bold text-stone-900 group-hover:text-[#2B32B2] transition">
              {t.title}
            </span>
            <span className="mt-1 line-clamp-2 block text-xs text-stone-600">
              {t.desc}
            </span>
          </div>
          <span className="mt-3 text-[11px] font-semibold text-[#2B32B2]">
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
    title: "17-Tool Model Context Protocol",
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
    tag: "Dual-Act 1961 ↔ 2025",
    title: "Zero Statutory Blindspots",
    desc: "Translates sections seamlessly between the 1961 Act and Income-tax Act, 2025 with Finance Act 2026 marks.",
    href: "/tools/act-2025",
  },
  {
    code: "02",
    tag: "Notice Room",
    title: "143(1) Matcher & Notice Agent",
    desc: "Detects erroneous 87A rebate denials, reads any notice for its Act, its clock and its gaps, and drafts the reply.",
    href: "/tools/notice-room",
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
    tag: "Veritas Proof",
    title: "Cryptographic Statutory Trail",
    desc: "Every API and MCP computation emits a SHA-256 deterministic digest and exact section citations across 490+ automated tests.",
    href: "/developers",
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
  ["1961 ↔ 2025 Act Crosswalk", "Dual-Act Translator + FA 2026", "Static blogs", "None", "Delayed patches", "Split utilities"],
  ["AI Agent MCP Server", "19 Native MCP Tools (/api/v1/mcp)", "None", "None", "Offline DB", "None"],
  ["REST APIs & Webhooks", "Scoped tsk_ Keys + HMAC Webhooks", "Enterprise ₹2L+ only", "None", "No cloud API", "ERI restricted"],
  ["Form 3CD Clause 43B(h)", "Auto MSME 15/45d + ICAI Notes", "Manual only", "None", "Legacy dongle", "Offline JSON"],
  ["GSTR vs ITR Reconciliation", "Auto Delta + s.143(1) Letter", "Excel sheet", "None", "Disconnected", "Issues notice"],
  ["Notice Defense & Petitions", "Income tax and GST, letters in Word", "Paid ₹3,000+", "None", "Word templates", "Sends demands"],
  ["Zero-Leak Browser Privacy", "100% Client-Side Sandbox", "Cloud creds", "Server upload", "Windows local", "Direct portal"],
  ["CA Bulk Compute & RBAC", "500 Rows/run + Cloud RBAC", "Separate tool", "Individual only", "Local LAN", "Single PAN"],
];

export default function Landing() {
  const dl = nextDeadline();
  const sale = sellingInto({ from: "IN", to: "DE", what: "services", buyer: "business", taxNumber: "DE136695976" });

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-stone-900 selection:bg-[#2B32B2] selection:text-white">
      {/* Top Minimal Editorial Header */}
      <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-[#FAF9F6]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-stone-900">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="rounded-lg bg-stone-900 p-1">
                <rect x="4" y="16" width="4" height="8" rx="1" fill="#94A3B8" />
                <rect x="12" y="10" width="4" height="14" rx="1" fill="#FFFFFF" />
                <rect x="20" y="4" width="4" height="20" rx="1" fill="#10B981" />
              </svg>
              <span>
                TaxSense <span className="font-serif italic font-normal text-[#2B32B2]">AI</span>
              </span>
            </Link>
            <a
              href="https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 hover:border-[#2B32B2] hover:text-[#2B32B2] transition"
            >
              A product of MNB Research
            </a>
          </div>

          <div className="flex items-center gap-2 sm:gap-5 text-xs sm:text-sm font-semibold text-stone-600">
            <Link href="/tools" className="hidden md:inline hover:text-stone-900 transition">
              Tools
            </Link>
            <Link href="/professional" className="hidden md:inline hover:text-stone-900 transition">
              CA Suite
            </Link>
            <Link href="/developers" className="hidden sm:inline hover:text-stone-900 transition">
              APIs &amp; MCP
            </Link>
            <InstallApp compact />
            <Link href="/login" className="hover:text-stone-900 transition px-2 py-1">
              Sign In
            </Link>
            <Link
              href="/app"
              className="rounded-full bg-stone-900 px-4 py-1.5 text-xs sm:text-sm font-bold text-white hover:bg-[#2B32B2] transition shadow-xs"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      {/* Flowy Left-Side Rail (Desktop) + Sticky Pill Bar (Mobile) */}
      <FlowySectionNav />

      {/* 1. SOVEREIGN HERO SECTION */}
      <section id="overview" className="relative overflow-hidden px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-24 text-center">
        {/* Sarvam-style atmospheric warm saffron + indigo light mesh */}
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-[420px] w-[780px] rounded-full bg-gradient-to-tr from-[#2B32B2]/12 via-amber-400/15 to-emerald-400/10 blur-3xl" />

        <div className="mx-auto max-w-5xl relative">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-7">
            <a
              href="https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#2B32B2]/20 bg-white/80 px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2B32B2] shadow-xs hover:border-[#2B32B2]/50 transition"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#2B32B2] animate-pulse" />
              Built by MNB Research · Dual-Act 1961 &amp; 2025
            </a>
            {dl && (
              <Link
                href="/tools/calendar"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-3.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition"
              >
                Next Due Date: {dl.label} ({dl.days}d left)
              </Link>
            )}
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-stone-900 sm:text-6xl lg:text-[4.15rem] leading-[1.08]">
            Tax, Form 3CD audits, and notices.{" "}
            <span className="font-serif italic font-normal text-[#2B32B2] block sm:inline">
              Computed to the rupee, with every section cited.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm sm:text-lg text-stone-600 leading-relaxed">
            For Chartered Accountants, finance teams, and Indian taxpayers, with tax by country for work that crosses a border. Compare Old vs New Regime, audit Clause 43B(h), reconcile GSTR-1, and connect agents via 19 MCP tools — backed by 490+ automated tests.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-full bg-stone-900 px-8 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-stone-900/15 hover:bg-[#2B32B2] transition"
            >
              Compute my tax free -&gt;
            </Link>
            <Link
              href="/developers"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-full border border-stone-300 bg-white px-7 py-3.5 text-sm sm:text-base font-semibold text-stone-800 hover:border-stone-500 transition"
            >
              Explore APIs &amp; MCP
            </Link>
          </div>

          {/* 1-Click Express Onboarding Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-stone-500">
            <span className="font-semibold text-stone-700">Quick start by role:</span>
            <Link href="/onboarding" className="rounded-full border border-stone-200 bg-white px-3 py-1 font-medium text-stone-700 hover:border-[#2B32B2] hover:text-[#2B32B2] transition">
              1-Click Role Setup
            </Link>
            <Link href="/professional" className="rounded-full border border-stone-200 bg-white px-3 py-1 font-medium text-stone-700 hover:border-[#2B32B2] hover:text-[#2B32B2] transition">
              CA Practice Suite
            </Link>
            <Link href="/tools/tax-audit-3cd" className="rounded-full border border-stone-200 bg-white px-3 py-1 font-medium text-stone-700 hover:border-[#2B32B2] hover:text-[#2B32B2] transition">
              Form 3CD Audit
            </Link>
            <Link href="/developers" className="rounded-full border border-stone-200 bg-white px-3 py-1 font-medium text-stone-700 hover:border-[#2B32B2] hover:text-[#2B32B2] transition">
              MCP &amp; API Keys
            </Link>
          </div>

          {/* Engine-verified quick benchmark strip */}
          <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-stone-200/90 bg-white/80 px-4 py-3 text-xs text-stone-600 shadow-xs backdrop-blur-xs">
            <span className="font-bold text-[#2B32B2]">Verified Benchmark:</span>{" "}
            18 LPA · ₹35k Mumbai rent (HRA ₹3,30,000) · ₹1.5L 80C · ₹25k 80D -&gt;{" "}
            <span>Old ₹1,92,660</span> vs{" "}
            <strong className="text-emerald-700">New ₹1,50,800 (Saves ₹41,860)</strong>
          </div>

          {/* 4-Metric Sovereign Proof Strip */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 text-left sm:text-center">
            {[
              ["Act 1961 ↔ 2025", "Dual-Act + FA 2026"],
              ["19 MCP Tools", "REST APIs & Webhooks"],
              ["280+ Rules", "490+ automated tests"],
              ["ITR-1 to ITR-7", "Form 3CD & GSTR Recon"],
            ].map(([title, sub]) => (
              <div key={title} className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
                <div className="text-base sm:text-xl font-extrabold text-stone-900">{title}</div>
                <div className="mt-0.5 text-[11px] font-medium text-stone-500">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHO IT IS FOR: pick a team, see each job, what happens and what you get */}
      <section id="teams" className="scroll-mt-20 border-t border-stone-200/80 bg-[#FAF9F6] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <h2 className="max-w-3xl text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
            Say who you are.{" "}
            <span className="font-serif font-normal italic text-[#2B32B2]">See what it does for you.</span>
          </h2>
          <div className="mt-8"><TeamTable teams={TEAMS} /></div>
        </div>
      </section>

      {/* 2. INTERACTIVE AI STUDIO SCREENS */}
      <ProductFilm />

      <section id="screens" className="border-t border-stone-200/80 bg-[#F3F1EC] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="mx-auto max-w-3xl text-center mb-10">
            <span className="rounded-full border border-[#2B32B2]/20 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#2B32B2]">
              Interactive AI Studio
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-5xl tracking-tight">
              Four Production Surfaces.{" "}
              <span className="font-serif italic font-normal text-[#2B32B2]">Built to Act.</span>
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-stone-600">
              Switch between live AI screens or test preset taxpayer profiles directly inside the Copilot studio.
            </p>
          </div>

          <AiScreensShowcase />
        </div>
      </section>

      {/* NOTICE ROOM — the reading of one notice, and the proof that follows it */}
      <section id="notice-room" className="border-t border-stone-200/80 bg-[#FAF9F6] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr] xl:pl-16">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
              A notice arrived.{" "}
              <span className="font-serif font-normal italic text-[#2B32B2]">Start with what it got wrong.</span>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-stone-600">
              Income tax or GST, as a PDF, a Word file or pasted text. It tells you which section and which Act apply, the day your reply is due, whether the time limit had already run out,
              and what to collect. Then it writes the reply, a request for time, a correction, a stay or an appeal in Word, leaving your facts for you and every authority for you to verify.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/tools/notice-room" className="inline-flex min-h-[44px] items-center rounded-full bg-stone-900 px-7 py-3 text-sm font-bold text-white transition hover:bg-[#2B32B2]">Read my notice</Link>
              <Link href="/verify" className="inline-flex min-h-[44px] items-center rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 transition hover:border-stone-500">Check a proof</Link>
            </div>
          </div>
          <figure className="rounded-2xl border border-stone-200 bg-white shadow-lg">
            <div className="border-b border-stone-200 p-5 font-mono text-[13px] leading-relaxed text-stone-600">
              Notice under section <mark className="rounded-sm bg-[#2B32B2]/10 px-1 text-[#2B32B2]">148A</mark> of the Income-tax Act, 1961, dated <mark className="rounded-sm bg-[#2B32B2]/10 px-1 text-[#2B32B2]">14/12/2026</mark>, for <mark className="rounded-sm bg-[#2B32B2]/10 px-1 text-[#2B32B2]">A.Y. 2021-22</mark>. Show cause on or before <mark className="rounded-sm bg-[#2B32B2]/10 px-1 text-[#2B32B2]">04/01/2027</mark>.
            </div>
            <dl className="divide-y divide-stone-100 text-sm">
              {[
                ["Reply due", "4 January 2027, as the notice states"],
                ["Governing Act", "1961 Act. Correctly cited for this year"],
                ["Time limit", "Past the ordinary three years, which ended 31 March 2025. It needs material showing ₹50 lakh or more"],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-3 px-5 py-3.5"><dt className="font-semibold text-stone-900">{k}</dt><dd className="text-stone-600">{v}</dd></div>
              ))}
            </dl>
            <figcaption className="border-t border-stone-200 px-5 py-3 text-xs text-stone-500">An example notice, read by the same rules you will use.</figcaption>
          </figure>
        </div>
      </section>

      <section id="world" className="border-t border-stone-200/80 bg-white px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr] xl:pl-16">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
              Your customer is abroad.{" "}
              <span className="font-serif font-normal italic text-[#2B32B2]">Who charges the tax?</span>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-stone-600">
              Name the two countries and get the answer, the words for the invoice, and a check on the customer&apos;s tax number. See what is left of a salary in {TAX_COUNTS.personal} countries, which US states you must register in, and the VAT, company tax and filing dates of {TAX_COUNTS.countries}.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/tools/world" className="inline-flex min-h-[44px] items-center rounded-full bg-stone-900 px-7 py-3 text-sm font-bold text-white transition hover:bg-[#2B32B2]">Check a sale abroad</Link>
              <Link href="/tools/world?tab=pay" className="inline-flex min-h-[44px] items-center rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-stone-800 transition hover:border-stone-500">Work out take-home pay</Link>
            </div>
          </div>
          {"error" in sale ? null : (
            <figure className="rounded-2xl border border-stone-200 bg-[#FAF9F6] shadow-lg">
              <p className="border-b border-stone-200 p-5 text-sm text-stone-600">A studio in Pune bills a company in Germany for design work.</p>
              <p className="px-5 pt-4 text-lg font-bold leading-snug text-stone-900">{sale.headline}</p>
              <dl className="divide-y divide-stone-200/80 px-5 text-sm">
                {sale.points.slice(0, 2).map((p) => <div key={p.title} className="py-3.5"><dt className="font-semibold text-stone-900">{p.title}</dt><dd className="mt-0.5 text-stone-600">{p.say}</dd></div>)}
              </dl>
              <figcaption className="border-t border-stone-200 px-5 py-3 text-xs text-stone-500">Worked out on this page by the same rules you will use.</figcaption>
            </figure>
          )}
        </div>
      </section>

      {/* 3. DARK OBSIDIAN BAND — INTEGRATIONS, API KEYS & MCP CONNECTORS */}
      <section id="integrations" className="bg-[#111110] text-stone-100 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                Integratable Infrastructure
              </span>
              <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-5xl tracking-tight">
                API Keys, MCP Connectors{" "}
                <span className="font-serif italic font-normal text-emerald-400">&amp; ERP Sync</span>
              </h2>
              <p className="mt-2 max-w-2xl text-xs sm:text-sm text-stone-400">
                Plug TaxSense AI directly into Claude, Cursor, Tally, Zoho Books, HRMS payrolls, and internal finance pipelines.
              </p>
            </div>
            <Link
              href="/developers"
              className="self-start md:self-auto rounded-full bg-white px-5 py-2.5 text-xs font-bold text-stone-950 hover:bg-emerald-400 transition"
            >
              Open Developer &amp; MCP Console -&gt;
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:overflow-visible">
            {INTEGRATIONS.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="min-w-[270px] snap-center flex flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-emerald-400/50 hover:bg-white/[0.07]"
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

      {/* 4. LIVE CALCULATION SANDBOX */}
      <section id="simulator" className="border-t border-stone-200/80 bg-[#FAF9F6] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="mx-auto max-w-3xl text-center mb-8">
            <span className="rounded-full border border-stone-300 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-stone-700">
              Live Calculation Sandbox
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-4xl tracking-tight">
              Test Your Exact Numbers Now
            </h2>
          </div>

          <InteractiveSimulatorTabs />
        </div>
      </section>

      {/* 5. CORE ARCHITECTURE & EXPANDABLE 36+ TOOL DIRECTORY */}
      <section id="capabilities" className="border-t border-stone-200/80 bg-[#F3F1EC] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl xl:pl-16">
          <div className="text-center mb-10">
            <span className="rounded-full border border-[#2B32B2]/20 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#2B32B2]">
              Core Engineering Factors
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-4xl tracking-tight">
              Why TaxSense AI Outperforms Legacy Tools
            </h2>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 md:grid md:grid-cols-3 md:overflow-visible">
            {KEY_FACTORS.map((c) => (
              <Link
                key={c.title}
                href={c.href}
                className="min-w-[270px] snap-center flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-6 transition hover:border-[#2B32B2]/40 hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-black text-[#2B32B2]">{c.code}</span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-stone-600 border border-stone-200">
                      {c.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-stone-900">{c.title}</h3>
                  <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">{c.desc}</p>
                </div>
                <span className="mt-4 text-xs font-bold text-[#2B32B2]">Inspect module -&gt;</span>
              </Link>
            ))}
          </div>

          {/* Expandable Drawer for All 36+ Statutory Tools */}
          <details className="mt-10 rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs">
            <summary className="cursor-pointer list-none flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-stone-900">
              <span className="flex items-center gap-2">
                <span className="rounded-lg bg-[#2B32B2]/10 px-2.5 py-1 text-xs font-mono text-[#2B32B2]">36+ MODULES</span>
                Expand Complete Statutory Tools Directory (ITR-1 to 7, Crypto, TDS, Audit, GST)
              </span>
              <span className="text-xs font-bold text-[#2B32B2]">View All</span>
            </summary>
            <div className="mt-6 space-y-8 border-t border-stone-200 pt-6">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B32B2]">Ingestion &amp; Notice Defense</h4>
                <ToolCards ids={["return-check", "notice-room", "import", "filing", "tds", "notices", "rent-receipts", "calendar"]} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B32B2]">Planning, Crypto &amp; Capital Gains</h4>
                <ToolCards ids={["take-home", "hra", "80gg", "gratuity", "advance-tax", "harvest", "property", "residency", "crypto", "slabs", "breakeven", "playbook", "ctc"]} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B32B2]">CA Practice, Form 3CD &amp; Enterprise</h4>
                <ToolCards ids={["act-2025", "tax-audit-3cd", "turnover-recon", "bulk-compute", "mcp-api", "gst", "tds-rates", "audit", "interest", "corporate-tax", "enterprise-tds", "forms", "clients", "campaigns", "pdfs"]} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B32B2]">Tax Law References</h4>
                <ToolCards ids={["sections", "glossary", "quiz"]} />
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* 6. DARK OBSIDIAN BAND — COMPETITOR COMPARISON MATRIX */}
      <section id="compare" className="bg-[#111110] text-stone-100 px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              2026 Capability Comparison
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-5xl tracking-tight">
              Side-by-Side{" "}
              <span className="font-serif italic font-normal text-emerald-400">Capability Matrix</span>
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-400">
              Factual feature comparison versus ClearTax, Quicko, CompuTax/Genius, and the Government Portal.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-white/10 bg-stone-950/90 shadow-2xl">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-white/10 bg-black/60 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="sticky left-0 z-10 bg-stone-950 p-4">Capability</th>
                  <th className="bg-emerald-950/40 p-4 text-emerald-400 border-x border-emerald-500/30">
                    TaxSense AI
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
                    <td className="sticky left-0 z-10 bg-stone-950 p-3.5 font-semibold text-white">{cap}</td>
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
      <section id="mnb" className="border-t border-stone-200/80 bg-[#FAF9F6] px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-[2rem] border border-stone-200 bg-white p-6 sm:p-10 shadow-lg">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2B32B2]/10 blur-3xl" />
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <span className="inline-block rounded-full bg-[#2B32B2]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2B32B2]">
                  A Product of MNB Research
                </span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold text-stone-900">
                  Engineered by MNB Research x Abrobot.ai
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
                  Part of the MNB Research AI product suite across voice (OMNI), law (NyayaAI), tax (TaxSense), audit (AuditFlow), and operations (Cortex). Protected by Supabase Row-Level Security, browser sandboxing, and 490+ automated tests.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 flex-none">
                <a
                  href="https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-stone-900 px-6 py-3 text-center text-xs sm:text-sm font-bold text-white hover:bg-[#2B32B2] transition"
                >
                  Visit MNB Research
                </a>
                <Link
                  href="/about"
                  className="min-h-[44px] inline-flex items-center justify-center rounded-full border border-stone-300 bg-white px-6 py-3 text-center text-xs sm:text-sm font-bold text-stone-800 hover:border-stone-500 transition"
                >
                  About MNB &amp; TaxSense
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. ENTERPRISE-GRADE PRICING */}
      <section id="pricing" className="border-t border-stone-200/80 bg-[#F3F1EC] px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-10">
            <span className="rounded-full border border-[#2B32B2]/20 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#2B32B2]">
              Enterprise &amp; Practice Licensing
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-4xl tracking-tight">
              Priced for Serious Practices &amp; Finance Teams
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-stone-600">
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
                items: ["Corporate 115BAA vs MAT 115JB", "17-Tool MCP Server + REST APIs", "Signed HMAC Webhooks & 24Q/26Q", "Dedicated SLA & B2B GST ITC"],
                cta: "Get Enterprise",
                href: "/pricing",
                featured: false,
              },
            ].map((p) => (
              <div
                key={p.tier}
                className={`min-w-[260px] snap-center flex flex-col justify-between rounded-3xl p-6 text-left ${
                  p.featured
                    ? "border-2 border-[#2B32B2] bg-stone-900 text-white shadow-xl"
                    : "border border-stone-200 bg-white text-stone-900 shadow-xs"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold uppercase tracking-wider ${p.featured ? "text-emerald-400" : "text-stone-500"}`}>
                      {p.tier}
                    </span>
                    {p.featured && (
                      <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-black uppercase text-stone-950">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-black">{p.price}</span>
                    <span className={`text-xs ${p.featured ? "text-stone-400" : "text-stone-500"}`}>{p.period}</span>
                  </div>
                  <div className={`mt-1 text-[11px] font-semibold ${p.featured ? "text-emerald-400" : "text-[#2B32B2]"}`}>
                    {p.factor}
                  </div>
                  <ul className={`mt-5 space-y-2 text-xs border-t pt-4 ${p.featured ? "border-white/10 text-stone-300" : "border-stone-100 text-stone-600"}`}>
                    {p.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className={`mt-1.5 h-1.5 w-1.5 rounded-full flex-none ${p.featured ? "bg-emerald-400" : "bg-[#2B32B2]"}`} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={p.href}
                  className={`mt-6 block rounded-full py-2.5 text-center text-xs font-bold transition ${
                    p.featured
                      ? "bg-emerald-500 text-stone-950 hover:bg-emerald-400"
                      : "bg-stone-900 text-white hover:bg-[#2B32B2]"
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>

          <div id="newsletter" className="mt-14 mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 text-center text-stone-900 shadow-lg">
            <span className="inline-block rounded-full bg-[#2B32B2]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#2B32B2]">
              Newsletter &amp; Statutory Alerts
            </span>
            <h3 className="mt-3 text-xl sm:text-2xl font-extrabold text-stone-900">
              Subscribe for Weekly Tax Alerts, Act 2025 Updates &amp; Access
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-stone-600">
              Get D-7 and D-1 advance tax &amp; ITR deadline reminders, Finance Act 2026 circulars, and early workspace access.
            </p>
            <div className="mt-6">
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
              "Compute Old vs New tax, audit Form 3CD Clause 43B(h), reconcile GSTR-1, and draft 143(1) replies. Dual-Act 1961 & 2025 engine by MNB Research.",
            offers: [
              { "@type": "Offer", name: "Starter Sandbox", price: "0", priceCurrency: "INR" },
              { "@type": "Offer", name: "Pro Practitioner", price: "1499", priceCurrency: "INR" },
              { "@type": "Offer", name: "Business CA Firm", price: "4999", priceCurrency: "INR" },
              { "@type": "Offer", name: "Enterprise & API", price: "19999", priceCurrency: "INR" },
            ],
            author: {
              "@type": "Organization",
              name: "MNB Research",
              url: "https://www.mnbresearch.com",
              parentOrganization: { "@type": "Organization", name: "MNB Research", url: "https://www.mnbresearch.com" },
            },
          }),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "TaxSense AI",
            url: "https://taxsense.mnbresearch.com",
            publisher: { "@type": "Organization", name: "MNB Research", url: "https://www.mnbresearch.com" },
          }),
        }}
      />

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#111110] text-stone-400 pb-24 md:pb-0">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-4">
            <div>
              <div className="text-base font-black text-white">
                TaxSense <span className="font-serif italic font-normal text-emerald-400">AI</span>
              </div>
              <p className="mt-2 text-xs text-stone-500 leading-relaxed">
                A product of{" "}
                <a
                  href="https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 underline"
                >
                  MNB Research
                </a>{" "}
                x Abrobot.ai.
              </p>
              <p className="mt-2 text-[11px] font-semibold text-stone-400">ABROBOT TECHNOLOGIES PRIVATE LIMITED</p>
            </div>
            <FooterCol title="Platform" links={[["/app", "Open Workspace"], ["/platform", "Platform"], ["/connectors", "Connectors"], ["/tools", "All Tools"], ["/tools/tax-audit-3cd", "Form 3CD Suite"], ["/tools/turnover-reconciliation", "Turnover Recon"], ["/professional", "CA Suite"]]} />
            <FooterCol title="Integrations & Docs" links={[["/developers", "MCP Server & APIs"], ["/compare", "2026 Comparison"], ["/tools/act-2025", "Act 2025 Crosswalk"], ["/guide", "60-sec Tax Guide"], ["/pricing", "Pricing"]]} />
            <FooterCol title="MNB Research" links={[["/about", "About MNB & TaxSense"], ["https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement", "MNB Research Home"], ["https://cortex.mnbresearch.com/partners", "Partner programme: earn up to 10% recurring"], ["/account", "Your Data"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"], ["/refund", "Refund Policy"]]} />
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
