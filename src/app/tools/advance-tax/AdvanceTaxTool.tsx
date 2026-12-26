"use client";

/** Batch 90 — standalone advance-tax scheduler. */
import { useMemo, useState } from "react";
import Link from "next/link";
import { advanceSchedule } from "@/lib/advtax";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const field = "mt-1 w-full rounded-md border border-stone-300 px-2.5 py-2 text-sm outline-hidden focus:border-brand-600";

export default function AdvanceTaxTool() {
  const [tax, setTax] = useState(120_000);
  const [presumptive, setPresumptive] = useState(false);
  const [paid, setPaid] = useState(0);
  const r = useMemo(() => advanceSchedule(tax, presumptive, { paid }), [tax, presumptive, paid]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/tools" className="text-xs font-semibold text-brand-700">← All tools</Link>
      <h1 className="mt-2 text-2xl font-bold text-stone-800">🗓️ Advance Tax Planner — {r.year.label}</h1>
      <p className="mt-1 text-sm text-stone-600">Miss a quarter and you pay 1% a month on the shortfall. Here is this year's calendar, and what to pay next.</p>

      <div className="mt-5 grid gap-3 rounded-xl border border-stone-200 bg-white p-5 sm:grid-cols-2">
        <label className="text-xs font-semibold text-stone-600">Expected tax for the year, AFTER TDS (₹)
          <input type="number" value={tax || ""} onChange={(e) => setTax(Number(e.target.value))} className={field} />
        </label>
        <label className="text-xs font-semibold text-stone-600">Advance tax already paid this year (₹)
          <input type="number" value={paid || ""} placeholder="0" onChange={(e) => setPaid(Number(e.target.value))} className={field} />
        </label>
        <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-stone-600">
          <input type="checkbox" checked={presumptive} onChange={(e) => setPresumptive(e.target.checked)} className="h-4 w-4 accent-brand-600" /> I file on presumptive income (44AD / 44ADA, now s.58)
        </label>
      </div>

      {r.payNow && (
        <div className="mt-4 rounded-xl border border-brand-600/30 bg-brand-50 p-4 text-sm text-stone-800">
          {r.payNow.amount > 0
            ? <>Pay <strong>{inr(r.payNow.amount)}</strong> by <strong>{r.payNow.by}</strong>.</>
            : <>You are ahead of the <strong>{r.payNow.by}</strong> instalment.</>}
          {r.payNow.missed > 0 && <> {inr(r.payNow.missed)} of this was due at the last instalment: paying it now stops further interest on it.</>}
        </div>
      )}
      {r.applicable ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-sm">
            <thead><tr className="bg-stone-50 text-left text-xs uppercase text-stone-500"><th className="px-4 py-2">Due date</th><th className="px-4 py-2">Cumulative</th><th className="px-4 py-2">Pay this instalment</th></tr></thead>
            <tbody className="divide-y divide-stone-100">
              {r.rows.map((row) => (
                <tr key={row.due} className={row.passed ? "text-stone-400" : ""}><td className="px-4 py-2.5 font-semibold text-brand-700">{row.due}{row.passed && <span className="ml-2 text-xs font-normal text-stone-500">date passed</span>}</td><td className="px-4 py-2.5 text-stone-600">{row.pct}% → {inr(row.cumulative)}</td><td className="px-4 py-2.5 font-bold text-stone-800">{inr(row.instalment)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-800">Advance tax not applicable.</div>
      )}
      <ul className="mt-3 space-y-1.5 text-xs text-stone-600">{r.notes.map((n) => <li key={n}>• {n}</li>)}</ul>

      <p className="mt-4 rounded-lg bg-stone-50 px-3 py-2.5 text-xs text-stone-500">
        Don't know your expected tax? The <Link href="/app" className="font-semibold text-brand-700 underline">workspace</Link> computes it — and the Planner tab already carries this schedule with 234B/234C amounts.
        Pay via e-Pay Tax → challan 280 → advance tax (100). Add the dates to your phone with the <Link href="/tools/calendar" className="font-semibold text-brand-700 underline">deadline calendar</Link>.
      </p>
    </main>
  );
}
