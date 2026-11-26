import type { Metadata } from "next";
import Link from "next/link";
import CompareMatrixClient from "./CompareMatrixClient";

export const metadata: Metadata = {
  title: "TaxSense AI vs ClearTax vs Quicko vs Legacy CA Suites — 2026 Comparison Matrix",
  description:
    "Interactive 13-benchmark comparison showing why TaxSense AI leads for CAs, tax consultants, corporate desks, and individual filers: MCP Server, Income-tax Act 2025 Crosswalk, Bulk Batch Compute & AI Notice Defense.",
};

export default function ComparePage() {
  return (
    <main className="bg-stone-950 text-stone-100 min-h-screen">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 border-b border-white/10">
        <Link href="/" className="text-lg font-black text-white">
          TaxSense <span className="text-emerald-400 font-light">AI</span>
        </Link>
        <div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-stone-300">
          <Link href="/tools" className="hover:text-emerald-400 transition">Smart Tools</Link>
          <Link href="/developers" className="hover:text-emerald-400 transition">MCP &amp; API</Link>
          <Link href="/pricing" className="hover:text-emerald-400 transition">Pricing</Link>
          <Link href="/app" className="rounded-xl bg-emerald-500 px-4 py-2 font-bold text-stone-950 hover:bg-emerald-400 transition">
            Launch Workspace
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <span className="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-400">
          2026 Market Benchmark · Finance Act 2026 &amp; Act 2025 Ready
        </span>
        <h1 className="mt-4 max-w-3xl text-3xl sm:text-5xl font-extrabold leading-tight text-white">
          Why TaxSense AI Outperforms Every Portal &amp; Legacy CA Tool
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base text-stone-400 leading-relaxed">
          From single-rupee deterministic computations and browser-only Form 26AS checks to the industry&apos;s first CA Model Context Protocol (MCP) server and Dual-Act (1961 ↔ 2025) translator.
        </p>

        <div className="mt-10">
          <CompareMatrixClient />
        </div>
      </section>

      <footer className="border-t border-white/10 bg-black">
        <div className="mx-auto max-w-6xl px-6 py-8 text-center text-xs text-stone-500">
          © {new Date().getFullYear()} ABROBOT TECHNOLOGIES PRIVATE LIMITED · MNB Research · TaxSense AI
        </div>
      </footer>
    </main>
  );
}
