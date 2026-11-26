import type { Metadata } from "next";
import Link from "next/link";
import Act2025Client from "./Act2025Client";

export const metadata: Metadata = {
  title: "Income-tax Act, 2025 Crosswalk & Finance Act 2026 Hub | TaxSense AI",
  description:
    "CA & Tax Consultant transition workspace mapping Income-tax Act, 1961 sections to Income-tax Act, 2025 (Tax Year 2026-27) + interactive Finance Act 2026 LRS 2% TCS & STT impact guide.",
};

export default function Act2025Page() {
  return (
    <main className="min-h-screen bg-stone-50 pb-20">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-bold text-brand-700">
          TaxSense <span className="font-normal text-stone-400">AI</span>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/tools" className="text-stone-600 hover:text-brand-700">
            ← All tools
          </Link>
          <Link
            href="/app"
            className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700"
          >
            Open workspace
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 pt-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700 border border-emerald-200">
            CA Transition Engine · Effective April 1, 2026
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-stone-900">
            Income-tax Act, 2025 Crosswalk &amp; Finance Act 2026 Hub
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-stone-600 leading-relaxed">
            Built for Chartered Accountants and Tax Consultants handling overlapping{" "}
            <strong>AY 2026-27 (1961 Act)</strong> revisions and <strong>Tax Year 2026-27 (2025 Act)</strong>{" "}
            advance tax &amp; notice advisory simultaneously.
          </p>

          <div className="mt-8 border-t border-stone-100 pt-8">
            <Act2025Client />
          </div>
        </div>
      </div>
    </main>
  );
}
