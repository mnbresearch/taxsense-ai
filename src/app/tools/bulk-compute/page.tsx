import type { Metadata } from "next";
import Link from "next/link";
import BulkComputeClient from "./BulkComputeClient";

export const metadata: Metadata = {
  title: "CA Firm Bulk Client Tax Audit & Batch Runner | TaxSense AI",
  description:
    "Compute Old vs New Regime liabilities, optimal ITR form, and aggregate firm tax savings across up to 500 clients simultaneously via CSV upload.",
};

export default function BulkComputePage() {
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
          <Link href="/pro/clients" className="text-stone-600 hover:text-brand-700">
            Client Workbook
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
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700 border border-indigo-200">
            CA Practice Batch Runner · Up to 500 Clients / Batch
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-stone-900">
            Bulk Client Tax Audit &amp; Regime Matrix
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-stone-600 leading-relaxed">
            Audit hundreds of salaried employees or firm clients in one pass. Runs 100% deterministically in-browser or via{" "}
            <Link href="/developers" className="font-semibold text-brand-700 underline">
              <code>POST /api/v1/batch-compute</code>
            </Link>.
          </p>

          <div className="mt-8 border-t border-stone-100 pt-8">
            <BulkComputeClient />
          </div>
        </div>
      </div>
    </main>
  );
}
