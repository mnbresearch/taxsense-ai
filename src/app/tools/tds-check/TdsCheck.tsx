"use client";
import { useMemo, useState } from "react";
import FileDrop from "@/app/FileDrop";
import { todayIn } from "@/lib/dueDates";
import { download, XLSX } from "@/lib/files/office";
import { SAMPLE, blankList, checkTds, readRows, tdsWorkbook, type Finding, type Table } from "@/lib/tdsCheck";

const rs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const button = "min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-brand-600";
const best = (sheets: string[][][]): Table => { const all = sheets.map(readRows); return all.find((x) => x.ok) ?? all[0] ?? { ok: false, error: "There are no rows in that file." }; };

/** A payment list checked party by party through the year. The reading and the arithmetic run in this tab (lib/tdsCheck). */
export default function TdsCheck() {
  const [t, setT] = useState<Extract<Table, { ok: true }> | null>(null), [name, setName] = useState(""), [note, setNote] = useState(""), [paste, setPaste] = useState(""), [all, setAll] = useState(false);
  const c = useMemo(() => (t ? checkTds(t, todayIn()) : null), [t]);
  const take = (x: Table, n: string) => { if (x.ok) { setT(x); setName(n); setNote(""); } else { setT(null); setNote(`${n}: ${x.error}`); } };
  const fix = c?.findings.filter((x) => x.tone === "problem") ?? [], look = c?.findings.filter((x) => x.tone === "look") ?? [];
  const List = (xs: Finding[]) => <ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{xs.map((x) => (
    <li key={x.kind + x.title + x.rows[0]} className="p-4 sm:p-5"><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><p className="font-bold text-stone-900">{x.title}</p>{x.interest > 0 && <p className="text-sm tabular-nums text-stone-700">Interest {rs(x.interest)}</p>}</div>
      <p className="mt-1.5 text-sm leading-relaxed text-stone-700">{x.detail}</p><p className="mt-1 text-sm leading-relaxed text-stone-900">{x.fix}</p>{x.rows.length > 0 && <p className="mt-1.5 text-xs text-stone-500">{x.rows.length === 1 ? "Row" : "Rows"} {[...x.rows].sort((a, b) => a - b).slice(0, 15).join(", ")}{x.rows.length > 15 ? ` and ${x.rows.length - 15} more` : ""} in your list</p>}</li>))}</ul>;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <a href="/tools" className="text-sm text-brand-700 underline">← All tools</a>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-stone-900 sm:text-4xl">Check your TDS before the statement goes in.</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-stone-600">Bring the list of payments from April. Each party is followed through the year, so a limit crossed in October shows the tax missed in May. You also get the new payment codes that the statement now asks for.</p>

      <section className="mt-8 max-w-3xl">
        <FileDrop label="Choose your payment list" hint="Excel or CSV from your books, one row a payment. It is read on your own computer and not uploaded." accept=".xlsx,.csv,.tsv" onRead={(f, file) => take(f.sheets ? best(f.sheets.map((s) => s.rows)) : readRows(f.lines.map((l) => l.text.split(/\t|,/))), file.name)} />
        <details className="mt-3 rounded-xl border border-stone-200 bg-white p-4 text-sm"><summary className="cursor-pointer font-semibold text-stone-800">Paste from Excel instead</summary>
          <textarea aria-label="Rows, with the headings" value={paste} onChange={(e) => setPaste(e.target.value)} rows={6} className="mt-3 w-full rounded-lg border border-stone-300 p-3 font-mono text-xs" />
          <button type="button" disabled={paste.trim().length < 20} onClick={() => take(readRows(paste.split(/\r?\n/).map((l) => l.split("\t"))), "The rows")} className="mt-2 min-h-[44px] rounded-lg bg-stone-900 px-5 text-sm font-semibold text-white disabled:opacity-50">Check them</button></details>
        <p className="mt-3 text-sm text-stone-600">Columns: party, PAN, section or code, date, amount before GST, TDS cut, date deposited. <button type="button" onClick={() => download("TDS list.xlsx", blankList(), XLSX)} className="min-h-[32px] font-semibold text-brand-700 underline">Download a blank list</button> or <button type="button" onClick={() => take(readRows(SAMPLE), "Example")} className="min-h-[32px] font-semibold text-brand-700 underline">see it with an example</button>.</p>
      </section>
      {note && <p role="alert" className="mt-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-800">{note}</p>}

      {c && (
        <section className="mt-10" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-black text-stone-900">{c.totals.short > 0 ? `${rs(c.totals.short)} of TDS is short` : fix.length ? `${fix.length} ${fix.length === 1 ? "thing" : "things"} to put right` : "Nothing to put right"}</h2>
            <p className="mt-1 text-sm text-stone-600">{name}: {c.entries.length} payments of {rs(c.totals.paid)}, {rs(c.totals.cut)} cut{c.totals.interest > 0 ? `, ${rs(c.totals.interest)} interest to today` : ""}.{c.statement ? ` The statement for ${c.statement.quarter} is due by ${day(c.statement.due)}.` : ""}</p></div>
            <button type="button" onClick={() => download("TDS check.xlsx", tdsWorkbook(c), XLSX)} className="min-h-[44px] rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">Download as Excel</button></div>
          {c.notes.map((n) => <p key={n} className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{n}</p>)}
          {fix.length > 0 && <><h3 className="mt-8 text-lg font-bold text-stone-900">Put right first</h3>{List(fix)}</>}
          {look.length > 0 && <><h3 className="mt-8 text-lg font-bold text-stone-900">Worth a look</h3>{List(look)}</>}
          <h3 className="mt-8 text-lg font-bold text-stone-900">Party by party</h3>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-stone-200 bg-white"><table className="w-full min-w-[46rem] text-left text-sm"><thead className="text-stone-600"><tr className="border-b border-stone-200">{["Party", "Kind of payment", "Code", "Paid", "Taxable", "Rate", "Due", "Cut"].map((h, i) => <th key={h} className={`px-4 py-3 font-semibold ${i > 2 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
            <tbody>{(all ? c.lines : c.lines.slice(0, 25)).map((l) => <tr key={l.party + l.rule.id + l.pan} className="border-b border-stone-100 align-top last:border-0"><td className="px-4 py-2.5 font-semibold text-stone-900">{l.party}<span className="block text-xs font-normal text-stone-500">{l.pan || "PAN missing"}</span></td><td className="px-4 py-2.5">{l.rule.name}</td><td className="px-4 py-2.5 tabular-nums">{l.code}</td><td className="px-4 py-2.5 text-right tabular-nums">{rs(l.paid)}</td><td className="px-4 py-2.5 text-right tabular-nums">{rs(l.liable)}</td><td className="px-4 py-2.5 text-right tabular-nums">{l.rate}%</td><td className="px-4 py-2.5 text-right tabular-nums">{rs(l.due)}</td><td className={`px-4 py-2.5 text-right tabular-nums ${l.due - l.cut > 5 ? "font-bold text-amber-800" : ""}`}>{rs(l.cut)}</td></tr>)}</tbody></table></div>
          {c.lines.length > 25 && <button type="button" onClick={() => setAll(!all)} className={`mt-3 ${button}`}>{all ? "Show fewer" : `Show all ${c.lines.length}`}</button>}
        </section>
      )}
      <p className="mt-10 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">Rates and limits for residents, tax year 2026-27. Not covered: salary, property, payments abroad, dividends, crypto, and tax collected at source. A transporter with ten vehicles or fewer who gives a declaration and a PAN has no TDS. Cut tax on the amount before GST where GST is shown separately. Sources: <a className="underline" href="https://www.incometaxindia.gov.in/w/section-398-5" target="_blank" rel="noopener noreferrer">section 398</a> for interest, the <a className="underline" href="https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/%20tds%20compliance-faq" target="_blank" rel="noopener noreferrer">department&apos;s TDS questions</a>, and <a className="underline" href="https://taxguru.in/Income-tax/Income-tax-act-2025-tds-rates-thresholds-compliance-ty-2026-27.html" target="_blank" rel="noopener noreferrer">a published table of codes</a>. Check a code against the department&apos;s utility before you file.</p>
    </main>
  );
}
