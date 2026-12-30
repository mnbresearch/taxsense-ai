import type { Metadata } from "next";
import Link from "next/link";
import PlanRequest from "./PlanRequest";

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing — TaxSense AI | Free tax copilot, Pro plans & expert filing",
  description:
    "Start free with India's conversational income-tax copilot. Upgrade to Pro for unlimited PDFs and the CTC Designer, Business for 44AD/44ADA tools, or let our experts file for you.",
};

const check = (
  <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 flex-none fill-brand-600"><path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"/></svg>
);

function Feat({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 space-y-2.5 text-sm text-stone-600">
      {items.map((f) => (
        <li key={f} className="flex gap-2">{check}<span>{f}</span></li>
      ))}
    </ul>
  );
}

const FAQ: [string, string][] = [
  ["Why pay when the Starter plan is free?", "Starter computes your tax honestly and always will. Paid plans exist for people optimising all year: unlimited PDFs, the CTC Designer, saved profiles, business tooling, and — on Concierge — a human expert managing everything. One found deduction typically pays for a year of Pro."],
  ["How do I pay?", "Pay online in seconds — UPI, cards or netbanking via secure Cashfree checkout, and your plan activates automatically. Prefer a human? Use 'Request a call' and we set you up personally with a GST invoice."],
  ["Can I cancel anytime?", "Yes. Monthly plans stop at the end of the paid month, no questions. Annual plans are refunded pro-rata in the first 30 days."],
  ["Is my financial data safe?", "Your numbers are isolated per-user with database row-level security, encrypted in transit, and never used to train any model. You can export or delete everything, any time."],
  ["Do you replace my CA?", "No — we do the tedious 90% (intake, regime math, optimisation, document prep) and pair you with a professional when it matters. Filed For You and Concierge include one."],
];

export default function Pricing() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  const productLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "TaxSense AI",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    url: "https://taxsense.mnbresearch.com",
    offers: [
      { "@type": "Offer", name: "Starter", price: "0", priceCurrency: "INR" },
      { "@type": "Offer", name: "Pro", price: "1499", priceCurrency: "INR", description: "per month" },
      { "@type": "Offer", name: "Business", price: "4999", priceCurrency: "INR", description: "per month" },
      { "@type": "Offer", name: "Filed For You", price: "7999", priceCurrency: "INR", description: "per return" },
      { "@type": "Offer", name: "Concierge", price: "9999", priceCurrency: "INR", description: "per month" },
      { "@type": "Offer", name: "Enterprise", price: "19999", priceCurrency: "INR", description: "per month" },
    ],
  };
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }} />
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-bold text-brand-700">TaxSense <span className="font-normal text-stone-400">AI</span></Link>
        <div className="flex items-center gap-6 text-sm">
          <Link href="/guide" className="text-stone-600 hover:text-brand-700">Tax Guide</Link>
          <Link href="/app" className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">Open the app</Link>
        </div>
      </nav>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Pricing</p>
          <h1 className="mx-auto mt-3 max-w-2xl text-4xl font-bold leading-tight">Start free. Upgrade when it saves you more than it costs.</h1>
          <p className="mx-auto mt-4 max-w-xl text-stone-600">
            A single missed deduction costs more than a year of Pro. Launch offer: comment{" "}
            <strong>&quot;Tax Bachao&quot;</strong> on our LinkedIn post and get one month of Pro free.
          </p>
        </div>

        <p className="mt-4 text-center text-xs font-semibold uppercase tracking-wide text-stone-400">
          🏆 Shark Tank India featured &nbsp;·&nbsp; 📋 DPIIT-recognised startup &nbsp;·&nbsp; MNB Research × Abrobot.ai
        </p>

        <div className="mt-12 grid gap-6 lg:grid-cols-4">
          {/* Free */}
          <div className="flex flex-col rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-bold">Starter</h2>
            <p className="mt-1 text-sm text-stone-500">Try the copilot. No signup needed.</p>
            <div className="mt-4 text-4xl font-bold">₹0<span className="text-base font-medium text-stone-400"> / forever</span></div>
            <Feat items={[
              "Conversational AI intake (English + Hinglish) on a 200-test engine",
              "Old vs new regime computed live, section-cited",
              "ITR Filing Kit: your form, documents & scrutiny radar",
              "GST, TDS, audit, property-sale & NRI-status desks",
              "Rent receipts, in-hand salary & 15+ free tools",
              "2 filing-summary PDFs per day",
            ]} />
            <div className="mt-auto pt-6">
              <Link href="/app" className="block w-full rounded-lg border border-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-brand-700 hover:bg-brand-50">
                Start free →
              </Link>
            </div>
          </div>

          {/* Pro */}
          <div className="relative flex flex-col rounded-2xl border-2 border-brand-600 bg-white p-6 shadow-lg">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-0.5 text-xs font-bold text-white">Most popular</span>
            <h2 className="text-lg font-bold">Pro</h2>
            <p className="mt-1 text-sm text-stone-500">For salaried executives &amp; active traders.</p>
            <div className="mt-4 text-4xl font-bold">₹1,499<span className="text-base font-medium text-stone-400"> / month</span></div>
            <p className="mt-1 text-xs text-stone-500">or ₹14,999/year — 2 months free</p>
            <Feat items={[
              "Everything in Starter",
              "Practitioner tools: 234A/B/C interest, regime breakeven, 26AS reconciliation, notice draft replies",
              "Unlimited filing-summary PDFs",
              "₹-quantified deduction insights, ranked by savings",
              "CTC Designer — the salary structure to ask HR for",
              "What-if planner, 3 saved scenarios & share links",
              "Email-me-my-results snapshots",
              "Saved profiles across devices (secure account)",
            ]} />
            <div className="mt-auto pt-6"><PlanRequest plan="Pro (₹1,499/mo or ₹14,999/yr)" /></div>
          </div>

          {/* Business */}
          <div className="flex flex-col rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-bold">Business</h2>
            <p className="mt-1 text-sm text-stone-500">CA practices, consultants &amp; advisory firms.</p>
            <div className="mt-4 text-4xl font-bold">₹4,999<span className="text-base font-medium text-stone-400"> / month</span></div>
            <p className="mt-1 text-xs text-stone-500">or ₹49,999/year — 2 months free</p>
            <Feat items={[
              "Everything in Pro",
              "Client Workbook — your whole client book, one table, one click into each client's workspace",
              "Form 3CD Clause 43B(h) MSME & 40A(3) audit suite",
              "GSTR vs ITR Turnover Recon & s.143(1) objection letters",
              "44AD / 44ADA presumptive guidance end to end",
              "Advance-tax calendar with 234B/234C amounts per client",
              "s.40(b) partner remuneration + entity comparisons",
              "Due-date board: every filing for every client, with emails to them a week and a day before",
            ]} />
            <div className="mt-auto pt-6"><PlanRequest plan="Business (₹4,999/mo or ₹49,999/yr)" /></div>
          </div>

          {/* Filed For You */}
          <div className="flex flex-col rounded-2xl border border-stone-200 bg-brand-900 p-6 text-white">
            <h2 className="text-lg font-bold">Filed For You</h2>
            <p className="mt-1 text-sm text-brand-100">We prepare and file your return with you.</p>
            <div className="mt-4 text-4xl font-bold">₹7,999<span className="text-base font-medium text-brand-100"> / return</span></div>
            <p className="mt-1 text-xs text-brand-100">Pro subscribers pay ₹5,999</p>
            <ul className="mt-5 space-y-2.5 text-sm text-brand-100">
              {[
                "Everything in Business, for the full year",
                "A tax expert reviews your TaxSense computation",
                "Regime choice validated before filing",
                "Your ITR prepared & filed with you on a call",
                "Post-filing support: 143(1) intimations & notices",
                "Priority WhatsApp support",
              ].map((f) => (
                <li key={f} className="flex gap-2">
                  <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 flex-none fill-emerald-300"><path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"/></svg>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-6"><PlanRequest plan="Filed For You (₹7,999/return)" cta="Request expert filing" /></div>
          </div>
        </div>

        {/* Concierge & Enterprise anchor tiers */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Concierge */}
          <div className="overflow-hidden rounded-2xl bg-linear-to-r from-brand-900 via-brand-800 to-brand-900 p-8 text-white">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">Concierge</h2>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200">Limited seats</span>
            </div>
            <p className="mt-2 text-sm text-brand-100">
              A dedicated tax expert on WhatsApp, all year. Quarterly planning reviews, advance-tax managed for you,
              up to <strong className="text-white">4 family PANs</strong>, every return filed, and any notice handled end-to-end.
            </p>
            <div className="mt-6 flex items-baseline gap-2">
              <div className="text-3xl font-bold">₹9,999<span className="text-sm font-medium text-brand-100"> / month</span></div>
              <span className="text-xs text-brand-200">or ₹99,999/yr</span>
            </div>
            <div className="mt-5 w-full"><PlanRequest plan="Concierge (₹9,999/mo or ₹99,999/yr)" cta="Request a seat" /></div>
          </div>

          {/* Enterprise */}
          <div className="overflow-hidden rounded-2xl border-2 border-brand-500 bg-stone-900 p-8 text-white shadow-xl">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-white">Enterprise &amp; API</h2>
              <span className="rounded-full bg-brand-500/30 px-2.5 py-0.5 text-xs font-bold text-brand-300 border border-brand-400/40">For Corporates &amp; FinTechs</span>
            </div>
            <p className="mt-2 text-sm text-stone-300">
              Corporate 115BAA vs MAT 115JB simulator, Form 24Q/26Q/27Q TDS desk, Section 194T engine, 12-tool MCP Server + Scoped REST APIs, signed webhooks, bulk batch compute &amp; B2B GST tax invoices with ITC.
            </p>
            <div className="mt-6 flex items-baseline gap-2">
              <div className="text-3xl font-bold text-white">₹19,999<span className="text-sm font-medium text-stone-400"> / month</span></div>
              <span className="text-xs text-stone-400">or ₹1,99,999/yr (2 months free)</span>
            </div>
            <div className="mt-5 w-full"><PlanRequest plan="Enterprise (₹19,999/mo or ₹1,99,999/yr)" cta="Get Enterprise Access" /></div>
          </div>
        </div>

        {/* FAQ */}
        <div className="mx-auto mt-14 max-w-3xl">
          <h2 className="text-center text-2xl font-bold">Fair questions</h2>
          <div className="mt-6 space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-xl border border-stone-200 bg-white p-5 open:border-brand-600">
                <summary className="cursor-pointer list-none font-semibold group-open:text-brand-700">{q}</summary>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{a}</p>
              </details>
            ))}
          </div>
        </div>

        <p className="mt-10 text-center">
          <a
            href="https://wa.me/919711488480?text=Hi%20MNB%20Research!%20I%20have%20a%20question%20about%20TaxSense%20AI%20plans."
            target="_blank" rel="noopener"
            className="inline-block rounded-full border border-green-500 px-5 py-2.5 text-sm font-semibold text-green-700 hover:bg-green-50"
          >
            💬 Questions? WhatsApp us — we reply fast
          </a>
        </p>
        <p className="mt-6 text-center text-xs text-stone-400">
          Pay online for instant activation, or request a call and we set you up personally.
          Prices include GST. See our <a href="/refund" className="underline">Refund &amp; Cancellation Policy</a>. TaxSense AI + your CA, not instead of your CA. An MNB Research product, in collaboration with Abrobot.ai — by ABROBOT TECHNOLOGIES PRIVATE LIMITED.
        </p>
      </section>
    </main>
  );
}
