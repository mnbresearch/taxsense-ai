"use client";

/** Batch 86 — TDS rate finder + interest/fee calculators + calendar. */
import { useState } from "react";
import Link from "next/link";
import { TDS_CALENDAR, TDS_FORMS, TDS_SECTIONS, tdsInterest, tdsLateFee } from "@/lib/tdsRates";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const field = "mt-1 w-full rounded-md border border-stone-300 px-2.5 py-2 text-sm outline-hidden focus:border-brand-600";

export default function TdsSuite() {
  const [q, setQ] = useState("");
  const rows = TDS_SECTIONS.filter((s) => (s.section + s.section2025 + s.nature + s.note).toLowerCase().includes(q.toLowerCase()));

  const [tds, setTds] = useState(50_000);
  const [m1, setM1] = useState(0);
  const [m2, setM2] = useState(2);
  const [daysLate, setDaysLate] = useState(30);
  const interest = tdsInterest({ tds, monthsNotDeducted: m1, monthsNotDeposited: m2 });
  const fee = tdsLateFee({ tds, daysLate });

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/tools" className="text-xs font-semibold text-brand-700">← All tools</Link>
      <h1 className="mt-2 text-2xl font-bold text-stone-800">📑 TDS Desk — Tax Year 2026-27</h1>
      <p className="mt-1 text-sm text-stone-600">Payments from 1 April 2026 are deducted under the Income-tax Act, 2025: section 392 for salary, section 393 for the rest. Each row shows the old number and where it went, with the new forms and the deductor's calendar below.</p>

      <section className="mt-5 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-bold text-stone-800">Rate & threshold finder</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: rent, contractor, professional, 194J…" className={field} />
        <div className="mt-3 space-y-2">
          {rows.map((s) => (
            <div key={s.section} className="rounded-lg border border-stone-200 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-bold text-brand-700">{s.nature}</span>
                <span className="whitespace-nowrap text-sm font-semibold text-stone-800">{typeof s.ratePct === "number" ? s.ratePct + "%" : s.ratePct}</span>
              </div>
              <div className="mt-0.5 text-xs text-stone-600">Now <strong>s.{s.section2025}</strong> · was s.{s.section}</div>
              <div className="mt-0.5 text-xs text-stone-600">Threshold: <strong>{s.threshold}</strong></div>
              <div className="mt-0.5 text-[11px] text-stone-500">{s.note}</div>
            </div>
          ))}
          {rows.length === 0 && <p className="text-xs text-stone-400">No section matches — try "rent" or "194".</p>}
        </div>
      </section>

      <section className="mt-4 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-bold text-stone-800">Deducted late? Deposited late? — s.398 (old 201(1A)) and s.427 (old 234E)</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-stone-600">TDS amount (₹)
            <input type="number" value={tds || ""} onChange={(e) => setTds(Number(e.target.value))} className={field} />
          </label>
          <label className="text-xs font-semibold text-stone-600">Months deducted late
            <input type="number" value={m1 || ""} onChange={(e) => setM1(Number(e.target.value))} className={field} placeholder="0" />
          </label>
          <label className="text-xs font-semibold text-stone-600">Months deposited late
            <input type="number" value={m2 || ""} onChange={(e) => setM2(Number(e.target.value))} className={field} placeholder="0" />
          </label>
          <label className="text-xs font-semibold text-stone-600">Return filed late (days)
            <input type="number" value={daysLate || ""} onChange={(e) => setDaysLate(Number(e.target.value))} className={field} />
          </label>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-stone-50 p-3"><div className="text-xs text-stone-500">Interest @1% (late deduction)</div><div className="text-lg font-bold">{inr(interest.leg1)}</div></div>
          <div className="rounded-lg bg-stone-50 p-3"><div className="text-xs text-stone-500">Interest @1.5% (late deposit)</div><div className="text-lg font-bold">{inr(interest.leg2)}</div></div>
          <div className="rounded-lg bg-stone-50 p-3"><div className="text-xs text-stone-500">234E fee (capped at TDS)</div><div className="text-lg font-bold">{inr(fee.fee)}</div></div>
        </div>
        <ul className="mt-2 space-y-1 text-xs text-stone-600">{[...interest.notes, ...fee.notes].map((n) => <li key={n}>• {n}</li>)}</ul>
      </section>

      <section className="mt-4 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-bold text-stone-800">The deductor's calendar</h2>
        <table className="mt-2 w-full text-xs">
          <tbody className="divide-y divide-stone-100">
            {TDS_CALENDAR.map((d) => (
              <tr key={d.what}><td className="py-2 font-semibold text-brand-700">{d.due}</td><td className="py-2 text-stone-700">{d.what}</td><td className="py-2 text-stone-500">{d.note}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-4 rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="text-sm font-bold text-stone-800">Which form is it now?</h2>
        <table className="mt-2 w-full text-xs">
          <thead><tr className="text-left text-stone-500"><th className="py-1.5 font-semibold">Old form</th><th className="py-1.5 font-semibold">From Tax Year 2026-27</th><th className="py-1.5 font-semibold">For</th></tr></thead>
          <tbody className="divide-y divide-stone-100">
            {TDS_FORMS.map((f) => (
              <tr key={f.old}><td className="py-2 text-stone-600">{f.old}</td><td className="py-2 font-semibold text-brand-700">Form {f.now}</td><td className="py-2 text-stone-600">{f.what}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[11px] text-stone-500">Corrections for quarters up to March 2026 still go in the old forms. Confirm the serial number against the Act before quoting it in a statement.</p>
      </section>

      <p className="mt-4 rounded-lg bg-stone-50 px-3 py-2.5 text-xs text-stone-500">
        Reconciling what was actually deducted against the return? Use the <Link href="/tools/tds" className="font-semibold text-brand-700 underline">26AS Reconciliation tool</Link> (Pro).
      </p>
    </main>
  );
}
