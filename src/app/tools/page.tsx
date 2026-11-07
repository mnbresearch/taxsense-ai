import type { Metadata } from "next";
import Link from "next/link";
import { PRO_TOOLS } from "@/lib/pro";

export const metadata: Metadata = {
  title: "Free Indian Income-Tax Calculators & Tools FY 2025-26 | TaxSense AI",
  description:
    "Every TaxSense AI tool in one place: HRA, 80GG, gratuity, LTCG harvesting, Crypto 115BBH shield, AI Notice Defense, slab explorer, tax-law quiz, s.234 interest, 26AS reconciliation, and more.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools" },
};

/**
 * Tools hub: Comprehensive canonical index of all tools for individuals, businesses, CAs, and students.
 */
export default function ToolsHub() {
  const free = PRO_TOOLS.filter((t) => t.tier === "free" && t.href.startsWith("/tools"));
  const paid = PRO_TOOLS.filter((t) => t.tier !== "free" && t.href.startsWith("/tools"));

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <header className="mb-10">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline">
          ← TaxSense AI Home
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-4xl">
          Statutory Tax Engines &amp; Calculators — FY 2025-26
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          Every tool is grounded in the Income-tax Act, 1961 (Finance Act 2025), verified by 280+ automated checks, section-cited, and deterministic to the single rupee.
        </p>
      </header>

      {/* Free Tools */}
      <div>
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-xs text-emerald-800 font-black">✓</span>
            Free Tools — Instant &amp; No Signup Required
          </h2>
          <span className="text-xs font-medium text-stone-500">{free.length} tools available</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {free.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-brand-600 hover:shadow-md"
            >
              <div>
                <span className="text-2xl">{t.icon}</span>
                <span className="mt-2 block text-sm font-bold text-stone-900 group-hover:text-brand-700 transition">
                  {t.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-stone-500">
                  {t.desc}
                </span>
              </div>
              <span className="mt-4 text-xs font-semibold text-brand-700 group-hover:translate-x-1 transition inline-flex items-center gap-1">
                Launch tool →
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Professional Tools */}
      <div className="mt-14">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-100 text-xs text-brand-800 font-black">★</span>
            Professional &amp; Enterprise Suite — Advanced Tools
          </h2>
          <span className="text-xs font-medium text-stone-500">{paid.length} practitioner tools</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {paid.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-stone-50/70 p-5 transition hover:border-amber-400 hover:bg-white hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-2xl">{t.icon}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${t.tier === "pro" ? "bg-brand-50 text-brand-700 border border-brand-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`}>
                    {t.tier === "pro" ? "Pro" : "Enterprise"}
                  </span>
                </div>
                <span className="mt-2 block text-sm font-bold text-stone-900 group-hover:text-brand-700 transition">
                  {t.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-stone-500">
                  {t.desc}
                </span>
              </div>
              <span className="mt-4 text-xs font-semibold text-brand-700 group-hover:translate-x-1 transition inline-flex items-center gap-1">
                Open practitioner tool →
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Footer link to Professional Suite */}
      <div className="mt-12 rounded-2xl border border-stone-200 bg-stone-100 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-stone-900">Are you a Chartered Accountant or Tax Lawyer?</h3>
          <p className="text-xs text-stone-600 mt-0.5">Explore the full practice suite with client workbooks, corporate MAT engines, and bulk batch payroll.</p>
        </div>
        <Link
          href="/professional"
          className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 transition shadow-xs"
        >
          View Professional Suite →
        </Link>
      </div>
    </main>
  );
}
