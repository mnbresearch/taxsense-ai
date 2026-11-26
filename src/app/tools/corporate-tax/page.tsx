import type { Metadata } from "next";
import Link from "next/link";
import CorporateSimulatorClient from "./CorporateSimulatorClient";

export const metadata: Metadata = {
  title: "Corporate Tax & MAT Simulator — TaxSense AI | Section 115BAA vs MAT 115JB",
  description:
    "Enterprise tax simulator for Indian companies and LLPs: Section 115BAA (22%), 115BAB (15%) vs Normal Regime (25%/30%) + Minimum Alternate Tax (15% MAT u/s 115JB) with MAT credit carry-forward.",
};

export default function CorporateTaxPage() {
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700 border border-brand-200">
                Enterprise &amp; Corporate Suite · AY 2026-27 &amp; TY 2026-27
              </span>
              <h1 className="mt-3 text-3xl font-extrabold text-stone-900">
                Corporate Tax &amp; MAT Simulator
              </h1>
              <p className="mt-2 text-stone-600">
                Statutory comparison between <strong>Section 115BAA (flat 22%)</strong>,{" "}
                <strong>115BAB (15% new manufacturing)</strong>, and the{" "}
                <strong>Normal Corporate Regime</strong> with <strong>MAT u/s 115JB</strong> and MAT Credit (s.115JAA).
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-stone-100 pt-8">
            <CorporateSimulatorClient />
          </div>
        </div>
      </div>
    </main>
  );
}
