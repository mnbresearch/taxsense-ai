import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About TaxSense AI & MNB Research — Controls-First Direct Tax AI",
  description:
    "How MNB Research built TaxSense AI with deterministic statutory math, browser-sandbox privacy, and 490+ automated checks.",
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] text-stone-900">
      <header className="border-b border-stone-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-stone-900">
            TaxSense <span className="font-serif italic font-normal text-[#2B32B2]">AI</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/tools" className="text-stone-600 hover:text-stone-900">Tools</Link>
            <Link href="/app" className="rounded-full bg-stone-900 px-4 py-1.5 text-white hover:bg-[#2B32B2] transition">
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-6 py-16 space-y-8">
        <div>
          <span className="inline-block rounded-full border border-[#2B32B2]/20 bg-[#2B32B2]/5 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#2B32B2]">
            A Product of MNB Research
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">
            Controls-First Direct Tax Engineering.
          </h1>
          <p className="mt-4 text-base text-stone-600 leading-relaxed">
            TaxSense AI is engineered by{" "}
            <a
              href="https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#2B32B2] underline"
            >
              MNB Research
            </a>{" "}
            in collaboration with Abrobot Technologies Private Limited. We build deterministic, audit-grade AI software where every rupee and statutory citation is verifiable.
          </p>
        </div>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-stone-900">About MNB Research</h2>
          <p className="text-sm text-stone-600 leading-relaxed">
            MNB Research builds controls-first AI products across voice (OMNI), law (NyayaAI), tax (TaxSense AI), audit (AuditFlow), operations (MNB Cortex), education (AbroBot), and space (OrbitIQ), with claims checked against primary sources by its Veritas Engine.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <a
              href="https://www.mnbresearch.com?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-[#2B32B2] transition"
            >
              Visit MNB Research
            </a>
            <a
              href="https://www.mnbresearch.com/newsroom?utm_source=taxsense&utm_medium=referral&utm_campaign=mnb_endorsement"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-bold text-stone-800 hover:border-stone-500 transition"
            >
              MNB Newsroom
            </a>
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-bold text-stone-900">Deterministic Verification Standard</h2>
          <ul className="space-y-2 text-sm text-stone-600 list-disc pl-5">
            <li>490+ automated tests across 53 test files covering 280+ statutory rule checks.</li>
            <li>Dual-Act support across Income-tax Act, 1961 (AY 2026-27) and Income-tax Act, 2025 + Finance Act, 2026 (TY 2026-27).</li>
            <li>Client-side browser sandboxing for Form 16, 26AS, and AIS ingestion with Supabase Row-Level Security (RLS) for saved profiles.</li>
          </ul>
        </section>
      </article>
    </main>
  );
}
