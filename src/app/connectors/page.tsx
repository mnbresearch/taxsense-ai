import type { Metadata } from "next";
import Link from "next/link";
import { CONNECTORS } from "@/lib/connectors";
import { PRO_TOOLS } from "@/lib/pro";
import { faqsByQuestion, PAGE_FAQS } from "@/lib/faq";
import { SiteNav, SiteFooter, FaqList } from "../_marketing/Chrome";
import ConnectorGrid from "../_marketing/ConnectorGrid";

export const metadata: Metadata = {
  title: "Connectors — Form 16, AIS, 26AS, ITR portal, calendar, API | TaxSense AI",
  description: "What TaxSense reads and hands on: Form 16, AIS and 26AS in; ITR-1 JSON, filing sheet and PDF out; calendar, reminders, WhatsApp share and a REST API.",
  alternates: { canonical: "/connectors" },
};

const TIER_LABEL = { free: "Free", pro: "Pro", business: "Business" } as const;

export default function ConnectorsPage() {
  // The tier printed on a tile is the live catalogue's, so it cannot drift from what is sold.
  const tiers = Object.fromEntries(PRO_TOOLS.map((t) => [t.id, { label: TIER_LABEL[t.tier], href: t.href }]));
  return (
    <main className="overflow-x-clip">
      <SiteNav current="/connectors" />
      <section className="bg-brand-700 text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <div className="text-xs font-bold uppercase tracking-widest text-brand-100">Connectors</div>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">From your Form 16 to the income-tax portal, nothing re-typed.</h1>
          <p className="mt-4 max-w-2xl text-brand-100">
            {CONNECTORS.length} ways TaxSense reads your documents and hands the result on — to the portal, your CA, your calendar or your own
            software. Each is tied to the code that performs it.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-12">
        <ConnectorGrid tiers={tiers} />
      </section>
      <FaqList title="About connectors" items={faqsByQuestion(PAGE_FAQS["/connectors"])} />
      <section className="border-t border-stone-200 bg-stone-50">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <h2 className="text-2xl font-bold text-stone-800">See how it fits together.</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/platform" className="rounded-lg bg-brand-600 px-6 py-3 font-semibold text-white hover:bg-brand-700">Tour the platform →</Link>
            <Link href="/developers" className="rounded-lg border border-stone-300 px-6 py-3 font-semibold text-stone-700 hover:border-brand-600">Developers &amp; API</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
