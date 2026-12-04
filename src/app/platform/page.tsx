import type { Metadata } from "next";
import Link from "next/link";
import { CONNECTORS, featured } from "@/lib/connectors";
import { faqsByQuestion, PAGE_FAQS } from "@/lib/faq";
import { SiteNav, SiteFooter, FaqList, ConnectorTile } from "../_marketing/Chrome";
import Story, { type StoryStep } from "../_marketing/Story";

export const metadata: Metadata = {
  title: "The TaxSense platform — from your Form 16 to a filed return | TaxSense AI",
  description: "How TaxSense works end to end: a conversation, Form 16 and AIS import, both regimes with the working shown, savings in rupees, the Filing Kit and every deadline.",
  alternates: { canonical: "/platform" },
};

/*
 * Step 3's figures are the landing page's hero example (18 LPA, ₹35k rent in
 * Mumbai, ₹1.5L 80C, ₹25k 80D) and tests/connectors.test.ts recomputes them
 * with the engine. Everything else in a window is labelled, not computed.
 */
const STEPS: StoryStep[] = [
  {
    id: "talk", n: "01", title: "Tell it about your year, in plain words.",
    body: "“18 LPA, 35k rent in Mumbai, 1.5L in PPF” — in English or Hindi. It structures and annualises what you say and asks only what matters next.",
    screen: "The app", href: "/app",
    window: { title: "Your year so far", rows: [
      { k: "Gross salary", v: "₹18,00,000" },
      { k: "Rent paid · metro", v: "₹4,20,000" },
      { k: "80C · 80D", v: "₹1,50,000 · ₹25,000" },
    ], foot: "Next question: does your employer contribute to NPS?" },
  },
  {
    id: "import", n: "02", title: "Or paste your Form 16 and AIS.",
    body: "Salary, exemptions, deductions, TDS and the interest reported against your PAN are read into fields you review. Deterministic, and nothing is stored.",
    screen: "Form 16 & AIS Import", href: "/tools/import",
    window: { title: "Form 16 · Part B", rows: [
      { k: "Fields found", v: "Ready to review", tone: "ok" },
      { k: "Each with the line it came from", v: "Yes", tone: "ok" },
      { k: "Saved on our servers", v: "No" },
    ], foot: "You confirm every number before it is used" },
  },
  {
    id: "compute", n: "03", title: "Both regimes, with the working shown.",
    body: "A rule-based engine computes old and new regime side by side — slabs, 87A, surcharge, HRA under Rule 2A, capital gains, cess — and shows every line with the section behind it.",
    screen: "The app", href: "/app",
    window: { title: "Old vs new · FY 2025-26", rows: [
      { k: "Old regime", v: "₹1,92,660" },
      { k: "New regime", v: "₹1,50,800", tone: "ok" },
      { k: "New regime saves", v: "₹41,860", tone: "ok" },
    ], foot: "HRA exempt under the old regime: ₹3,30,000" },
  },
  {
    id: "save", n: "04", title: "See what each move would save, in rupees.",
    body: "A ranked optimiser prices NPS 80CCD(1B), 80C and 80D headroom, employer NPS and LTCG harvesting — and the Playbook shows the strategies with worked examples.",
    screen: "Optimiser · Playbook", href: "/playbook",
    window: { title: "Moves worth making", rows: [
      { k: "NPS 80CCD(1B)", v: "Priced in ₹" },
      { k: "80D headroom", v: "Priced in ₹" },
      { k: "LTCG harvesting", v: "Up to ₹1.25L exempt" },
    ], foot: "Ranked by what each one saves you" },
  },
  {
    id: "file", n: "05", title: "File it — yourself, with your CA, or with us.",
    body: "The Filing Kit picks your ITR form, builds your document checklist, flags scrutiny red flags and walks you through the portal. Download the filing sheet, the PDF and, for ITR-1, a draft JSON.",
    screen: "ITR Filing Kit", href: "/tools/filing",
    window: { title: "Filing Kit", rows: [
      { k: "Your form", v: "Picked for you", tone: "ok" },
      { k: "Red flags checked", v: "AIS, refund, landlord PAN…" },
      { k: "ITR-1 JSON", v: "Draft for the offline utility", tone: "warn" },
    ], foot: "A draft for review, not a certified upload" },
  },
  {
    id: "dates", n: "06", title: "Never miss a date.",
    body: "Every income-tax due date in one calendar file for Google, Apple or Outlook, email reminders a week and a day before, and an advance-tax planner that keeps 234B/C interest away.",
    screen: "Deadlines · Calendar", href: "/deadlines",
    window: { title: "Coming up", rows: [
      { k: "Advance tax instalment", v: "Reminder set", tone: "ok" },
      { k: "Calendar file", v: "Added once" },
      { k: "Unsubscribe", v: "One click" },
    ], foot: "Reminders 7 days and 1 day before" },
  },
];

const CONTROLS: { title: string; body: string; where: string; href: string }[] = [
  { title: "Your data, out or gone", body: "Download everything we hold as one file, or delete your account — with a 30-day grace period you can cancel.", where: "Your data", href: "/account" },
  { title: "The working, not a verdict", body: "Every line of the computation with its section, so you or your CA can check it to the rupee.", where: "The app", href: "/app" },
  { title: "26AS stays on your device", body: "The 26AS reconciliation runs in your browser; the statement is not sent to us.", where: "26AS TDS Reconciliation", href: "/tools/tds" },
  { title: "Imports store nothing", body: "Form 16 and AIS text is read into fields for you to review and is not saved.", where: "Form 16 & AIS Import", href: "/tools/import" },
  { title: "Sharing asks first", body: "A share link carries your figures but never your name, email or PAN, and you confirm before it goes.", where: "The app", href: "/app" },
  { title: "Keys that expire", body: "API keys with scopes, an expiry of 1 to 365 days, rotation with an overlap, and instant revoke.", where: "Developers & API", href: "/developers" },
  { title: "Webhooks you can verify", body: "Every delivery signed with HMAC-SHA256; payloads carry IDs and summaries, not your full inputs.", where: "Developers & API", href: "/developers" },
  { title: "Email you can stop", body: "Every reminder and update carries a one-click unsubscribe that works without signing in.", where: "Every email", href: "/deadlines" },
  { title: "In Hindi, too", body: "Switch the app to Hindi from the header; the computation stays exactly the same.", where: "The app", href: "/app" },
];

export default function PlatformPage() {
  return (
    <main className="overflow-x-clip">
      <SiteNav current="/platform" />
      <section className="bg-brand-700 text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <div className="text-xs font-bold uppercase tracking-widest text-brand-100">The platform</div>
          <h1 className="mt-3 max-w-4xl text-4xl font-bold leading-tight sm:text-6xl">From your Form 16 to a filed return, in one place.</h1>
          <p className="mt-5 max-w-2xl text-brand-100">
            AI understands your words; a rule-based engine does the tax. Here is how a year moves through TaxSense, and what stays under your
            control along the way.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="rounded-lg bg-white px-6 py-3 font-semibold text-brand-700 hover:bg-brand-50">Compute my tax free →</Link>
            <Link href="/pricing" className="rounded-lg border border-white/40 px-6 py-3 font-semibold text-white hover:border-white">See pricing</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="text-xs font-bold uppercase tracking-widest text-brand-600">How a year moves</div>
        <h2 className="mt-2 text-3xl font-bold text-stone-800">Six steps, nothing re-typed.</h2>
        <div className="mt-12"><Story steps={STEPS} /></div>
      </section>

      <section className="border-y border-stone-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-16 lg:grid-cols-5 lg:items-center">
          <div className="lg:col-span-2">
            <div className="text-xs font-bold uppercase tracking-widest text-brand-600">Connectors</div>
            <h2 className="mt-2 text-3xl font-bold text-stone-800">Works with what you already have.</h2>
            <p className="mt-3 text-stone-600">
              Your tax documents in; the portal, your CA, your calendar and your own software out — {CONNECTORS.length} connections, each tied
              to the code that performs it.
            </p>
            <Link href="/connectors" className="mt-4 inline-block font-semibold text-brand-700 hover:underline">See every connector →</Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-3">
            {featured().map((c) => (
              <Link key={c.id} href="/connectors" className="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 transition hover:border-brand-600">
                <ConnectorTile c={c} size={40} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-stone-800">{c.name}</div>
                  <div className="truncate text-xs text-stone-500">{c.what}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="text-xs font-bold uppercase tracking-widest text-brand-600">All under your control</div>
        <h2 className="mt-2 text-3xl font-bold text-stone-800">Your figures stay yours.</h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CONTROLS.map((c) => (
            <Link key={c.title} href={c.href} className="flex flex-col rounded-xl border border-stone-200 bg-white p-5 transition hover:border-brand-600">
              <h3 className="font-semibold text-stone-800">{c.title}</h3>
              <p className="mt-1.5 flex-1 text-sm text-stone-600">{c.body}</p>
              <div className="mt-4 text-[11px] font-bold uppercase tracking-wide text-stone-400">{c.where}</div>
            </Link>
          ))}
        </div>
      </section>

      <FaqList title="Fair questions" items={faqsByQuestion(PAGE_FAQS["/platform"])} />

      <section className="bg-brand-700">
        <div className="mx-auto max-w-3xl px-6 py-14 text-center">
          <h2 className="text-3xl font-bold text-white">Get your tax right — before the next deadline.</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/app" className="rounded-lg bg-white px-6 py-3 font-semibold text-brand-700 hover:bg-brand-50">Try it free →</Link>
            <Link href="/connectors" className="rounded-lg border border-white/40 px-6 py-3 font-semibold text-white hover:border-white">See connectors</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
