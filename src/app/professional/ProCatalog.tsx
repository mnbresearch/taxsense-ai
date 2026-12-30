"use client";

/**
 * Institutional CA & Practice Suite (/professional)
 * Organises all statutory tools into clear practice workflows:
 * 1. Audit & Reconciliation Desk
 * 2. Notice & Litigation Defense
 * 3. Firm Scale, Batch & MCP APIs
 * 4. Corporate, Capital Gains & Advisory
 */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PRO_TOOLS, SEGMENT_META, toolUnlocked, type Segment, type ProTool } from "@/lib/pro";
import { useEntitlements } from "../app/Account";
import { completeOnboarding, getLocalPreferences } from "@/lib/personalization/storage";
import { PERSONA_PROFILES } from "@/lib/personalization/presets";

const TIER_BADGE = {
  free: { text: "Free", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  pro: { text: "Pro ₹1,499/mo", cls: "bg-[#2B32B2]/10 text-[#2B32B2] border border-[#2B32B2]/20" },
  business: { text: "Business ₹4,999/mo", cls: "bg-amber-50 text-amber-800 border border-amber-200" },
} as const;

const PRACTICE_PILLARS: { id: string; code: string; title: string; subtitle: string; toolIds: string[] }[] = [
  {
    id: "audit_recon",
    code: "01",
    title: "Audit & Reconciliation Desk",
    subtitle: "Form 3CD Clause 43B(h) MSME overdue disallowances, 40A(3) cash ceilings, GSTR-1 vs ITR turnover deltas, and 26AS credit matching.",
    toolIds: ["tax-audit-3cd", "turnover-recon", "audit", "tds", "tds-rates", "gst"],
  },
  {
    id: "notice_litigation",
    code: "02",
    title: "Notice & Litigation Defense",
    subtitle: "Line-by-line CPC 143(1) mismatch diagnosis, DIN verification, High Court-cited petitions, Rule 119A interest, and Act 1961 to 2025 translation.",
    toolIds: ["notices", "interest", "act-2025", "breakeven", "sections"],
  },
  {
    id: "firm_scale",
    code: "03",
    title: "Firm Scale, Batch & Agent APIs",
    subtitle: "Multi-client firm workbooks, 500-row CSV batch computation, reminders to clients before each date, and 12-tool MCP Server integration.",
    toolIds: ["clients", "bulk-compute", "mcp-api", "calendar", "campaigns", "pdfs"],
  },
  {
    id: "corporate_advisory",
    code: "04",
    title: "Corporate, Capital Gains & Advisory",
    subtitle: "Section 115BAA vs MAT 115JB credit simulation, Form 24Q/26Q/194T TDS desk, Crypto 115BBH shield, ITR-1 to 7 schemas, and CTC restructuring.",
    toolIds: ["corporate-tax", "enterprise-tds", "forms", "crypto", "property", "residency", "harvest", "ctc"],
  },
];

export default function ProCatalog() {
  const ent = useEntitlements();
  const router = useRouter();
  const [view, setView] = useState<"pillars" | Segment>("pillars");
  const [locked, setLocked] = useState<string | null>(null);

  function open(id: string) {
    const t = PRO_TOOLS.find((x) => x.id === id);
    if (!t) return;
    if (toolUnlocked(t, ent?.features)) router.push(t.href);
    else setLocked(id);
  }

  function launchCaWorkspace() {
    const meta = PERSONA_PROFILES.ca_practitioner;
    const prefs = getLocalPreferences();
    completeOnboarding(prefs, {
      persona: "ca_practitioner",
      primaryResponsibilities: [meta.tagline],
      primaryObjectives: meta.defaultObjectives,
      selectedCategories: ["practice_compliance", "core_engine", "ai_notice_defense", "corporate_mat"],
      selectedFeatures: meta.recommendedModules,
      featurePriorities: {},
      completedAt: new Date().toISOString(),
    });
    router.push("/app");
  }

  const lockedTool = PRO_TOOLS.find((x) => x.id === locked);

  function renderCard(t: ProTool) {
    const unlocked = toolUnlocked(t, ent?.features);
    const badge = TIER_BADGE[t.tier];
    return (
      <button
        key={t.id}
        type="button"
        onClick={() => open(t.id)}
        className={
          "group flex flex-col justify-between rounded-2xl border p-5 text-left transition " +
          (unlocked
            ? "border-stone-200 bg-white hover:border-[#2B32B2]/50 hover:shadow-md"
            : "border-stone-200 bg-stone-50/80 hover:border-amber-400")
        }
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-stone-400">
              {t.segment}
            </span>
            <span className={"rounded-full px-2.5 py-0.5 text-[10px] font-bold " + badge.cls}>
              {unlocked && t.tier !== "free" ? "Unlocked" : badge.text}
            </span>
          </div>
          <h3 className="mt-2.5 text-sm font-bold text-stone-900 group-hover:text-[#2B32B2] transition">
            {!unlocked && "Locked · "}
            {t.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">{t.desc}</p>
        </div>
        <span className="mt-3 text-[11px] font-bold text-[#2B32B2]">
          {unlocked ? "Open module ->" : "View plan access ->"}
        </span>
      </button>
    );
  }

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-stone-900">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-8">
          <div>
            <Link href="/" className="text-sm font-extrabold text-stone-900">
              TaxSense <span className="font-serif italic font-normal text-[#2B32B2]">AI</span>
            </Link>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
              Chartered Accountant &amp; Practice Suite
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-600 leading-relaxed">
              Every module runs on our deterministic Income-tax Act 1961 &amp; 2025 (AY 2026-27 / TY 2026-27) engine — Form 3CD Clause 43B(h), GSTR-1 reconciliation, Rule 119A interest, and 12-tool MCP automation.
            </p>
            {ent?.active && (
              <p className="mt-2 text-xs font-semibold text-emerald-700">
                Active Plan: {ent.features.label} — all entitled modules open directly.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={launchCaWorkspace}
              className="rounded-full bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-[#2B32B2] transition shadow-xs"
            >
              Launch CA Practice Workspace -&gt;
            </button>
            <Link
              href="/developers"
              className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-bold text-stone-800 hover:border-stone-500 transition"
            >
              MCP &amp; API Keys
            </Link>
          </div>
        </header>

        {/* Organised Workflow / Segment Switcher */}
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setView("pillars")}
            className={
              "rounded-full px-4 py-2 text-xs font-bold transition border " +
              (view === "pillars"
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-200 bg-white text-stone-600 hover:border-stone-400")
            }
          >
            By CA Practice Workflow
          </button>
          {(Object.keys(SEGMENT_META) as Segment[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setView(k)}
              className={
                "rounded-full px-4 py-2 text-xs font-bold transition border " +
                (view === k
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-400")
              }
            >
              {SEGMENT_META[k].title}
            </button>
          ))}
        </div>

        {view === "pillars" ? (
          <div className="space-y-12">
            {PRACTICE_PILLARS.map((pillar) => {
              const tools = pillar.toolIds
                .map((id) => PRO_TOOLS.find((t) => t.id === id))
                .filter((t): t is ProTool => !!t);
              return (
                <section key={pillar.id} className="space-y-4">
                  <div className="border-l-2 border-[#2B32B2] pl-4">
                    <span className="font-mono text-xs font-bold text-[#2B32B2]">WORKFLOW {pillar.code}</span>
                    <h2 className="text-xl font-extrabold text-stone-900">{pillar.title}</h2>
                    <p className="mt-1 text-xs sm:text-sm text-stone-600 max-w-3xl">{pillar.subtitle}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {tools.map(renderCard)}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div>
            <p className="mb-4 text-sm italic text-stone-500">{SEGMENT_META[view].tagline}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {PRO_TOOLS.filter((t) => t.segment === view).map(renderCard)}
            </div>
          </div>
        )}

        <section className="mt-12 rounded-3xl border border-stone-200 bg-white p-6 text-sm shadow-xs">
          <h2 className="font-bold text-stone-900">Transparent Practice Licensing</h2>
          <p className="mt-1 text-stone-600">
            Core calculators, Form 3CD, GSTR Turnover Recon, Act 2025 Crosswalk, and Bulk CSV Compute are free to inspect. Practitioner suites unlock with <strong>Pro (₹1,499/mo)</strong> and multi-client workbooks with <strong>Business (₹4,999/mo)</strong> on the{" "}
            <Link href="/pricing" className="font-semibold text-[#2B32B2] underline">
              pricing page
            </Link>{" "}
            with Rule 46 B2B GST invoices for 100% ITC.
          </p>
        </section>

        {lockedTool && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" onClick={() => setLocked(null)}>
            <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2B32B2]">
                {lockedTool.tier === "pro" ? "Pro Practitioner" : "Business CA Firm"}
              </span>
              <h3 className="mt-1 text-base font-bold text-stone-900">{lockedTool.title}</h3>
              <p className="mt-1.5 text-sm text-stone-600">{lockedTool.desc}</p>
              <Link href="/pricing" className="mt-5 block rounded-full bg-stone-900 py-2.5 text-center text-sm font-bold text-white hover:bg-[#2B32B2] transition">
                {lockedTool.tier === "pro" ? "Get Pro — ₹1,499/mo" : "Get Business — ₹4,999/mo"}
              </Link>
              <button type="button" onClick={() => setLocked(null)} className="mt-2 w-full py-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800">
                Keep exploring
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
