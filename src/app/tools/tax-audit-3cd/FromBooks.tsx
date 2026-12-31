"use client";
import { useState } from "react";
import FileDrop from "@/app/FileDrop";
import { download, DOCX, letterDocx, XLSX } from "@/lib/files/office";
import { KIND, blankLists, payWorkbook, readBook, sampleBooks, udyamLetter, type Audit, type Book, type Clause } from "@/lib/booksTo3cd";

const rs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const quiet = "min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-brand-600";
export type Loaded = { id: string; from: string; book: Book };
const size = (b: Book) => (b.kind === "tds" ? b.table.entries.length : b.rows.length);

/** The books, dropped in together. Each sheet is known by its headings. */
export function BooksDrop({ loaded, onAdd, onRemove }: { loaded: Loaded[]; onAdd: (l: Loaded[]) => void; onRemove: (id: string) => void }) {
  const [bad, setBad] = useState<string[]>([]);
  const take = (sheets: { name: string; rows: string[][] }[], file: string) => {
    const got: Loaded[] = [], errors: string[] = [];
    for (const s of sheets) { if (s.rows.filter((r) => r.some(Boolean)).length < 2) continue; const r = readBook(s.rows, `${file} ${s.name}`); if (r.ok) got.push({ id: `${file}|${s.name}`, from: sheets.length > 1 ? `${file}, ${s.name}` : file, book: r.book }); else errors.push(`${sheets.length > 1 ? `${file}, ${s.name}` : file}: ${r.error}`); }
    if (got.length) onAdd(got); setBad((b) => [...b, ...(errors.length ? errors : got.length ? [] : [`${file}: there are no rows in it.`])]);
  };
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <h2 className="text-lg font-bold text-stone-900">Fill it from your books</h2>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone-600">Drop in the cash or day book, supplier bills, PF, ESI and GST dues, and the TDS list. Any of them, in any order, from Tally or Excel. The clauses fill themselves, with the row each figure came from.</p>
      <div className="mt-4"><FileDrop multiple compact label="Choose the files" hint="Excel or CSV. They are read on your own computer and not uploaded." accept=".xlsx,.csv,.tsv" onRead={(f, file) => { setBad((b) => b.filter((x) => !x.startsWith(file.name))); take(f.sheets ?? [{ name: "", rows: f.lines.map((l) => l.text.split(/\t|,/)) }], file.name); }} /></div>
      {loaded.length > 0 && <ul className="mt-4 divide-y divide-stone-100 rounded-xl border border-stone-200">{loaded.map((l) => <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"><span><strong className="text-stone-900">{KIND[l.book.kind]}</strong> <span className="text-stone-600">{l.from}, {size(l.book)} rows</span></span><button type="button" onClick={() => onRemove(l.id)} aria-label={`Remove ${l.from}`} className="min-h-[40px] px-2 font-semibold text-stone-600 hover:text-rose-700">Remove</button></li>)}</ul>}
      {bad.map((b) => <p key={b} role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{b}</p>)}
      <p className="mt-3 text-sm text-stone-600"><button type="button" onClick={() => download("Tax audit lists.xlsx", blankLists(), XLSX)} className="min-h-[40px] font-semibold text-brand-700 underline">Download blank lists</button> or <button type="button" onClick={() => onAdd(sampleBooks().map((book) => ({ id: `Example ${book.kind}`, from: "Example", book })))} className="min-h-[40px] font-semibold text-brand-700 underline">see it with example books</button>.</p>
    </section>
  );
}

const LABEL = { add: ["Added back", "text-rose-700"], look: ["To look at", "text-amber-800"], report: ["To report", "text-stone-700"], clear: ["Clear", "text-emerald-700"] } as const;
/** Everything found, clause by clause, with its rows. */
export function Found({ audit, added, onAddBack }: { audit: Audit; added: ReadonlySet<string>; onAddBack: (id: string) => void }) {
  const groups = (["add", "look", "report", "clear"] as const).map((t) => [t, audit.clauses.filter((c) => c.tone === t)] as const).filter(([, c]) => c.length);
  return (
    <div className="space-y-8">
      {audit.notes.length > 0 && <ul className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{audit.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      {groups.map(([tone, cs]) => (
        <section key={tone}>
          <h2 className="text-lg font-bold text-stone-900">{LABEL[tone][0]}</h2>
          <div className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{cs.map((c) => <One key={c.id} c={c} added={added.has(c.id)} onAddBack={/^w-(?:Fines|Donations|Personal)/.test(c.id) ? () => onAddBack(c.id) : undefined} />)}</div>
        </section>
      ))}
      <p className="text-xs leading-relaxed text-stone-500">Kinds of spending are found by the words on a row, so read them before you rely on them. Not covered: transfer pricing, stock, ratios, payments to relatives, and anything the books do not name.</p>
    </div>
  );
}
function One({ c, added, onAddBack }: { c: Clause; added: boolean; onAddBack?: () => void }) {
  const [all, setAll] = useState(false), rows = all ? c.rows : c.rows.slice(0, 10), num = (h: string) => !/^(?:Rows?|Payments|Entries|Payments that day)$/.test(h);
  return (
    <details className="group p-4 sm:p-5" open={c.tone === "add"}>
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-6 gap-y-1 [&::-webkit-details-marker]:hidden"><span className="min-w-0 font-bold text-stone-900"><span className="mr-2 inline-block min-w-[3.2rem] text-sm font-semibold text-stone-500">{c.clause}</span>{c.title}</span><span className={`font-bold tabular-nums ${LABEL[c.tone][1]}`}>{c.tone === "clear" ? "Clear" : rs(c.amount)}</span></summary>
      <div className="mt-2 text-sm leading-relaxed text-stone-700"><p>{c.says}{c.law && <span className="text-stone-500"> {c.law}.</span>}</p>{c.fix && <p className="mt-1 text-stone-900">{c.fix}</p>}</div>
      {rows.length > 0 && <div className="mt-3 overflow-x-auto rounded-xl border border-stone-200"><table className="w-full text-left text-sm"><thead className="bg-stone-50 text-stone-600"><tr>{c.cols.map((h, i) => <th key={h} className={`whitespace-nowrap px-3 py-2 font-semibold ${typeof c.rows[0]![i] === "number" && num(h) ? "text-right" : ""}`}>{h}</th>)}</tr></thead><tbody className="divide-y divide-stone-100">{rows.map((r, i) => <tr key={i} className="align-top">{r.map((v, k) => <td key={k} className={`px-3 py-2 ${typeof v === "number" && num(c.cols[k]!) ? "whitespace-nowrap text-right tabular-nums" : k < 2 ? "min-w-[7rem]" : ""}`}>{typeof v === "number" && num(c.cols[k]!) ? rs(v) : v}</td>)}</tr>)}</tbody></table></div>}
      <div className="mt-3 flex flex-wrap gap-2 empty:hidden">{c.rows.length > 10 && <button type="button" onClick={() => setAll(!all)} className={quiet}>{all ? "Show fewer" : `Show all ${c.rows.length}`}</button>}{onAddBack && <button type="button" aria-pressed={added} onClick={onAddBack} className={quiet}>{added ? "Added back. Undo" : `Add ${rs(c.amount)} back`}</button>}</div>
    </details>
  );
}

/** What to pay micro and small suppliers, soonest first, and the letter that asks the rest what they are. */
export function PayBy({ audit, company }: { audit: Audit; company: string }) {
  if (!audit.pay.length && !audit.askStatus.length) return null;
  return (
    <div className="mt-6 space-y-6">
      {audit.pay.length > 0 && <section><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-stone-900">{audit.yearOpen ? "Pay these to keep the deduction" : "Still to be paid"}</h3><p className="mt-1 text-sm text-stone-600">{audit.yearOpen ? `A bill whose last day is before ${day(`${audit.fy.slice(0, 2)}${audit.fy.slice(5)}-03-31`)} keeps its deduction if it is paid by then. A later one has to be paid by its own last day.` : "The deduction comes in the year you pay."}</p></div><button type="button" className={quiet} onClick={() => download("Pay these suppliers.xlsx", payWorkbook(audit), XLSX)}>Download as Excel</button></div>
        <div className="mt-3 overflow-x-auto rounded-xl border border-stone-200"><table className="w-full min-w-[40rem] text-left text-sm"><thead className="bg-stone-50 text-stone-600"><tr>{["Supplier", "Bill date", "Last day", "Pay by", "Amount", "Interest so far"].map((h, i) => <th key={h} className={`px-3 py-2 font-semibold ${i > 3 ? "text-right" : ""}`}>{h}</th>)}</tr></thead><tbody className="divide-y divide-stone-100">{audit.pay.slice(0, 40).map((p) => <tr key={`${p.row}${p.supplier}${p.amount}`}><td className="px-3 py-2 font-semibold text-stone-900">{p.supplier}</td><td className="px-3 py-2">{day(p.bill)}</td><td className={`px-3 py-2 ${p.late ? "font-semibold text-rose-700" : ""}`}>{day(p.limit)}{p.late ? ", passed" : ""}</td><td className="px-3 py-2">{audit.yearOpen ? day(p.by) : "Now"}</td><td className="px-3 py-2 text-right tabular-nums">{rs(p.amount)}</td><td className="px-3 py-2 text-right tabular-nums">{p.interest ? rs(p.interest) : ""}</td></tr>)}</tbody></table></div>
        {audit.pay.length > 40 && <p className="mt-2 text-sm text-stone-600">{audit.pay.length - 40} more in the Excel file.</p>}</section>}
      {audit.askStatus.length > 0 && <section><h3 className="font-bold text-stone-900">Ask these suppliers whether they are micro or small</h3><ul className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200">{audit.askStatus.slice(0, 20).map((a) => <li key={a.supplier} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"><span className="font-semibold text-stone-900">{a.supplier} <span className="font-normal text-stone-600">{rs(a.owed)} owed</span></span><button type="button" className="min-h-[40px] font-semibold text-brand-700 underline" onClick={() => download(`Udyam request ${a.supplier.replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 60)}.docx`, letterDocx(udyamLetter(company, a.supplier)), DOCX)}>Letter in Word</button></li>)}</ul>{audit.askStatus.length > 20 && <p className="mt-2 text-sm text-stone-600">{audit.askStatus.length - 20} more in the Excel file.</p>}</section>}
    </div>
  );
}
