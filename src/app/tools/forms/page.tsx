import type { Metadata } from "next";
import Link from "next/link";
import FormsNavigatorClient from "./FormsNavigatorClient";

export const metadata: Metadata = {
  title: "All ITR Forms (ITR-1 through ITR-7) Navigator — TaxSense AI",
  description:
    "The complete spectrum of Indian Income Tax Return forms for AY 2026-27 (FY 2025-26): ITR-1 (Sahaj), ITR-2, ITR-3, ITR-4 (Sugam), ITR-5 (LLP/Firm), ITR-6 (Corporate), and ITR-7 (Trusts).",
};

export default function FormsPage() {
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

      <div className="mx-auto max-w-6xl px-6 pt-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
          <div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700 border border-brand-200">
              Statutory Form Architecture · AY 2026-27 &amp; TY 2026-27
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-stone-900">
              All ITR Forms Navigator (ITR-1 to ITR-7)
            </h1>
            <p className="mt-2 text-stone-600">
              From salaried individuals and presumptive freelancers to LLPs, trusts, and multinational corporations — explore the exact return form, mandatory schedules, scrutiny red flags, and draft JSON layouts for every Indian tax entity.
            </p>
          </div>

          <div className="mt-8 border-t border-stone-100 pt-8">
            <FormsNavigatorClient />
          </div>
        </div>
      </div>
    </main>
  );
}
