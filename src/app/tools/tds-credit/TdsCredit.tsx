"use client";
import { useMemo, useState } from "react";
import FileDrop from "@/app/FileDrop";
import { download, DOCX, letterDocx, XLSX } from "@/lib/files/office";
import { SAMPLE_26AS, SAMPLE_BOOKS, SAYS, blankReceivable, creditLetter, creditWorkbook, matchCredit, readReceivable, readShown, type BookRow, type Match, type Shown } from "@/lib/tdsCredit";

const rs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const button = "min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-brand-600";
type Side<T> = { name: string; rows: T[]; skipped?: number };

/** Two files in, and each customer who still owes a credit comes out with a letter. The matching runs in this tab (lib/tdsCredit). */
export default function TdsCredit() {
  const [books, setBooks] = useState<Side<BookRow> | null>(null), [shown, setShown] = useState<Side<Shown> | null>(null), [bad, setBad] = useState(""), [me, setMe] = useState({ name: "", pan: "" }), [all, setAll] = useState(false);
  const c = useMemo(() => (books && shown ? matchCredit(books.rows, shown.rows) : null), [books, shown]);
  const takeBooks = (sheets: string[][][], name: string) => { const got = sheets.map(readReceivable), ok = got.find((x) => x.ok); if (ok?.ok) { setBooks({ name, rows: ok.rows, skipped: ok.skipped }); setBad(""); } else setBad(`${name}: ${got[0] && !got[0].ok ? got[0].error : "there are no rows in it."}`); };
  const takeShown = (text: string, name: string) => { const r = readShown(text); if (r.ok) { setShown({ name: `${name} (${r.from})`, rows: r.rows }); setBad(""); } else setBad(`${name}: ${r.error}`); };
  const file = (m: Match) => `TDS letter ${m.party.replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 60)}.docx`, open = c?.matches.filter((m) => m.status !== "match") ?? [], same = c?.matches.filter((m) => m.status === "match") ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <a href="/tools" className="text-sm text-brand-700 underline">← All tools</a>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-stone-900 sm:text-4xl">Find the TDS you were never given credit for.</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-stone-600">A customer cuts TDS from your bill. If they report it late, or under the wrong PAN, you pay that tax again. Bring your list and Form 26AS. You get each gap, and a letter to the customer.</p>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div><h2 className="mb-2 font-bold text-stone-900">1. TDS in your books</h2><FileDrop compact label={books ? "Change the file" : "Choose your list"} hint="Excel or CSV: customer, bill, amount, TDS cut" accept=".xlsx,.csv,.tsv" onRead={(f, x) => takeBooks(f.sheets ? f.sheets.map((s) => s.rows) : [f.lines.map((l) => l.text.split(/\t|,/))], x.name)} />{books && <p className="mt-2 text-sm text-stone-600">{books.name}: {books.rows.length} rows{books.skipped ? `, ${books.skipped} left out for want of a name or TDS` : ""}.</p>}</div>
        <div><h2 className="mb-2 font-bold text-stone-900">2. Form 26AS or AIS</h2><FileDrop compact label={shown ? "Change the file" : "Choose the statement"} hint="PDF or text file from the e-filing site" accept=".pdf,.txt,.csv" onRead={(f, x) => takeShown(f.lines.map((l) => l.text).join("\n"), x.name)} />{shown && <p className="mt-2 text-sm text-stone-600">{shown.name}: {shown.rows.length} {shown.rows.length === 1 ? "deductor" : "deductors"}.</p>}</div>
      </section>
      <p className="mt-3 text-sm text-stone-600">Both files are read on your own computer and not uploaded. <button type="button" onClick={() => download("TDS receivable.xlsx", blankReceivable(), XLSX)} className="min-h-[40px] font-semibold text-brand-700 underline">Download a blank list</button> or <button type="button" onClick={() => { takeBooks([SAMPLE_BOOKS], "Example list"); takeShown(SAMPLE_26AS, "Example"); }} className="min-h-[40px] font-semibold text-brand-700 underline">see it with an example</button>.</p>
      {bad && <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{bad}</p>}

      {c && (
        <section className="mt-10" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-black text-stone-900">{c.lost > 5 ? `${rs(c.lost)} of credit is missing` : "Every rupee you booked is in the statement"}</h2><p className="mt-1 text-sm text-stone-600">{rs(c.books)} in your books, {rs(c.shown)} in the statement.{c.unbooked > 0 ? ` ${rs(c.unbooked)} of income in the statement has no TDS in your books.` : ""}</p></div>
            <button type="button" onClick={() => download("TDS credit.xlsx", creditWorkbook(c), XLSX)} className="min-h-[44px] rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">Download as Excel</button></div>
          {c.lost > 5 && <div className="mt-5 grid max-w-2xl gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-stone-800">Your name, for the letters<input value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} autoComplete="organization" className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 font-normal" /></label><label className="text-sm font-semibold text-stone-800">Your PAN<input value={me.pan} onChange={(e) => setMe({ ...me, pan: e.target.value.toUpperCase().slice(0, 10) })} autoComplete="off" className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3 font-normal" /></label></div>}
          {open.length > 0 && <ul className="mt-6 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{open.map((m) => (
            <li key={m.party + m.tan} className="p-4 sm:p-5"><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><p className="font-bold text-stone-900">{m.party}{m.tan && <span className="ml-2 text-sm font-normal text-stone-500">{m.tan}</span>}</p><p className={`font-bold tabular-nums ${m.gap > 5 ? "text-rose-700" : "text-stone-700"}`}>{rs(Math.abs(m.gap))}</p></div>
              <p className="mt-1 text-sm text-stone-700"><strong className="text-stone-900">{SAYS[m.status][0]}.</strong> {rs(m.books)} in your books, {rs(m.shown)} in the statement. {SAYS[m.status][1]}{m.guessed ? ` Matched by name to ${m.guessed}: check that it is the same customer.` : ""}</p><p className="mt-1 text-sm text-stone-900">{SAYS[m.status][2]}</p>
              {m.gap > 5 && <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={button} onClick={() => download(file(m), letterDocx(creditLetter(m, me)), DOCX)}>Letter in Word</button></div>}</li>))}</ul>}
          {same.length > 0 && <p className="mt-4 text-sm text-stone-600"><button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="min-h-[40px] font-semibold text-brand-700 underline">{same.length} {same.length === 1 ? "customer matches" : "customers match"}</button></p>}
          {all && <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white text-sm">{same.map((m) => <li key={m.party + m.tan} className="flex justify-between gap-4 px-4 py-2"><span>{m.party}{m.guessed ? ` (as ${m.guessed})` : ""}</span><span className="tabular-nums">{rs(m.shown)}</span></li>)}</ul>}
        </section>
      )}
      <p className="mt-10 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">Credit is counted on the TDS deposited, as Form 26AS prints it. Credit goes with the income: if you show the income in one year and the customer cuts the tax in the next, carry the credit to the year of the income (Rule 37BA). Customers are matched by TAN, then by name. A match by a close name is marked.</p>
    </main>
  );
}
