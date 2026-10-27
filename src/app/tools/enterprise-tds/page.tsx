import type { Metadata } from "next";
import Link from "next/link";
import EnterpriseTdsClient from "./EnterpriseTdsClient";

export const metadata: Metadata = {
  title: "Enterprise TDS & Compliance Desk — TaxSense AI | 194T, 194Q, 234E Late Fee",
  description:
    "Corporate & enterprise TDS return compliance checker for FY 2025-26: Form 24Q/26Q/27Q thresholds, Section 194T partner remuneration, 194H 2% rate, 234E late filing fees, and 201(1A) interest.",
};

export default function EnterpriseTdsPage() {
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

      <div className="mx-auto max-w-5xl px-6 pt-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
          <div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700 border border-brand-200">
              Enterprise Practice Suite · FY 2025-26
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-stone-900">
              Enterprise TDS &amp; 194T Compliance Desk
            </h1>
            <p className="mt-2 text-stone-600">
              Instant statutory health check for Form 24Q, 26Q &amp; 27Q payments: Section 194T (new 10% partner TDS), 194H (2% rate cut), Section 234E late filing fees, and 206AA non-PAN penalty rates.
            </p>
          </div>

          <div className="mt-8 border-t border-stone-100 pt-8">
            <EnterpriseTdsClient />
          </div>
        </div>
      </div>
    </main>
  );
}
