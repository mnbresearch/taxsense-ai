import type { Metadata } from "next";
import Link from "next/link";
import CryptoClient from "./CryptoClient";

export const metadata: Metadata = {
  title: "Crypto & VDA (Section 115BBH) Tax Shield FY 2025-26 | TaxSense AI",
  description:
    "Compute flat 30% tax on Cryptocurrency, NFTs and Virtual Digital Assets u/s 115BBH, strictly enforce no-loss-setoff rules, reconcile 1% TDS u/s 194S, and generate draft Schedule VDA for ITR-2/3.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/crypto" },
};

export default function CryptoTaxPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
          <Link href="/tools" className="hover:text-brand-700">Tools</Link>
          <span>/</span>
          <span className="text-brand-700 font-bold">Crypto &amp; VDA Tax</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-4xl">
          Crypto &amp; VDA (115BBH) Tax Shield
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          The definitive statutory calculator for Virtual Digital Assets (Bitcoin, Ethereum, NFTs, Airdrops, Staking).
          Calculates flat 30% tax + 4% cess (31.2%), exposes the Section 115BBH(2)(b) no-loss-setoff penalty, reconciles 1% TDS u/s 194S, and compiles Schedule VDA.
        </p>
      </header>

      <CryptoClient />
    </main>
  );
}
