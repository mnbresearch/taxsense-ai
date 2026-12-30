"use client";
import { useMemo, useState } from "react";
import FileDrop from "@/app/FileDrop";
import { download, XLSX } from "@/lib/files/office";
import { ASK, CATS, checkReturn, readReturnJson, readStatement, returnCheckWorkbook, type Cat, type Figures, type Item, type Row } from "@/lib/returnCheck";

const SAMPLE_AIS = `Annual Information Statement (AIS)
1 TDS-192 Salary received (Section 192) NORTHWIND SOFTWARE PRIVATE LIMITED (BLRN12345B) 12 18,00,000
2 TDS-194A Interest other than Interest on securities received (Section 194A) CITY BANK LIMITED (MUMC03189E) 4 61,000
3 SFT-016(SB) Interest income (SFT-016) - Interest from savings bank CITY BANK LTD (AAACC2702H.AB123) 1 8,450
4 SFT-016(TD) Interest income (SFT-016) - Interest from deposits CITY BANK LTD (AAACC2702H.AB123) 1 74,000
5 SFT-015 Dividend income (SFT-015) EASTERN INDUSTRIES LTD (AAACE5055K.AR001) 1 9,000
6 SFT-017(LES) Sale of listed equity share (Depository) (SFT-017) DEPOSITORY SERVICES LTD (AAACD6233A.BB001) 14 6,25,000`;
const SAMPLE_26 = `Form 26AS Annual Tax Statement
1 NORTHWIND SOFTWARE PRIVATE LIMITED BLRN12345B 18,00,000.00 1,44,000.00 1,44,000.00
1 192 31-Mar-2026 F 20-May-2026 - 1,50,000.00 12,000.00 12,000.00
2 CITY BANK LIMITED MUMC03189E 61,000.00 6,100.00 6,100.00
1 194A 31-Mar-2026 F 20-May-2026 - 61,000.00 6,100.00 6,100.00`;

const rs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const mark: Record<Row["status"], { t: string; c: string }> = { short: { t: "Look at this", c: "bg-amber-100 text-amber-900" }, over: { t: "More than reported", c: "bg-stone-100 text-stone-700" }, match: { t: "Agrees", c: "bg-emerald-50 text-emerald-800" }, waiting: { t: "Not compared yet", c: "bg-stone-100 text-stone-700" } };
const box = "mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 text-right text-sm tabular-nums text-stone-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

export default function ReturnCheck() {
  const [items, setItems] = useState<Item[]>([]), [read, setRead] = useState<string[]>([]), [note, setNote] = useState(""), [paste, setPaste] = useState(""), [text, setText] = useState<Record<string, string>>({}), [form, setForm] = useState("");
  const figures = useMemo(() => Object.fromEntries(Object.entries(text).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, Number(v.replace(/[^\d.]/g, "")) || 0])) as Figures, [text]);
  const c = useMemo(() => checkReturn(items, figures), [items, figures]);
  const asked = ASK.filter((k) => c.rows.some((r) => r.cat === k)), blank = asked.filter((k) => !(text[k] ?? "").trim());

  function add(t: string, name: string) {
    const j = readReturnJson(t);
    if (j) { setText((o) => ({ ...o, ...Object.fromEntries(Object.entries(j.figures).map(([k, v]) => [k, String(v)])) })); setForm(j.form); setNote(`Took the figures from your ${j.form} file. Check them below, and fill in what is empty.`); return; }
    const s = readStatement(t);
    if (!s.items.length) { setNote(`${name}: no income or tax lines were found. ${s.kind ? `It looks like ${s.kind}, but its rows could not be read. Try pasting the text instead.` : "It does not look like an AIS, Form 26AS or Form 16."}`); return; }
    setItems((o) => [...o.filter((x) => x.from !== s.kind || s.kind === "Form 16"), ...s.items]); setRead((o) => [...o.filter((x) => !x.startsWith(s.kind!) || s.kind === "Form 16"), `${s.kind}: ${s.items.length} lines`]); setNote("");
  }
  const sample = () => { const x = [...readStatement(SAMPLE_AIS).items, ...readStatement(SAMPLE_26).items]; setItems(x); setRead(["AIS: 6 lines", "Form 26AS: 4 lines"]); setText({ salary: "1800000", savings: "8450", deposits: "0", dividend: "9000", securities: "625000", tds: "144000" }); setForm(""); setNote("This is an example. Use Start again to bring your own."); };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <a href="/tools" className="text-sm text-brand-700 underline">← All tools</a>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-stone-900 sm:text-4xl">Check a return before it goes in.</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-stone-600">Banks, employers and brokers have already told the department what they paid. Bring the same statements here and see where your return says less, what that leads to, and any TDS you have not claimed.</p>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="text-lg font-bold text-stone-900">1. What was reported</h2>
          <div className="mt-3"><FileDrop label="Choose AIS, Form 26AS and Form 16" hint="PDF, scan or photo, Word or CSV. Locked PDFs too. They are read on your own computer and not uploaded." multiple onRead={(f, file) => add(f.sheets ? f.sheets.map((s) => s.rows.map((r) => r.join(" ")).join("\n")).join("\n") : f.lines.map((l) => l.text).join("\n"), file.name)} /></div>
          <details className="mt-3 rounded-xl border border-stone-200 bg-white p-4 text-sm"><summary className="cursor-pointer font-semibold text-stone-800">Paste the text instead</summary>
            <textarea aria-label="Statement text" value={paste} onChange={(e) => setPaste(e.target.value)} rows={6} className="mt-3 w-full rounded-lg border border-stone-300 p-3 font-mono text-xs" />
            <button type="button" disabled={paste.trim().length < 20} onClick={() => { add(paste, "The text"); setPaste(""); }} className="mt-2 min-h-[44px] rounded-lg bg-stone-900 px-5 text-sm font-semibold text-white disabled:opacity-50">Read it</button>
          </details>
          {read.length > 0 && <ul className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-emerald-900">{read.map((r, i) => <li key={i} className="rounded-full bg-emerald-50 px-3 py-1.5">{r}</li>)}</ul>}
        </div>
        <div>
          <h2 className="text-lg font-bold text-stone-900">2. What your return says</h2>
          <div className="mt-3"><FileDrop label="Choose the return file (JSON)" hint="The file the income-tax utility or your software saves. Or type the figures below." accept=".json" onRead={(f, file) => add(f.lines.map((l) => l.text).join("\n"), file.name)} /></div>
          <p className="mt-3 text-sm text-stone-600">Nothing to hand? <button type="button" onClick={sample} className="min-h-[32px] font-semibold text-brand-700 underline">See it with an example</button>{items.length > 0 && <> or <button type="button" onClick={() => { setItems([]); setRead([]); setText({}); setNote(""); setForm(""); }} className="min-h-[32px] font-semibold text-brand-700 underline">start again</button></>}.</p>
        </div>
      </section>
      {note && <p role="status" className="mt-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-800">{note}</p>}

      {items.length > 0 && (
        <section className="mt-10" aria-live="polite">
          <div className="grid gap-3 sm:grid-cols-3">
            {[["Income reported and not in the return", c.shortIncome, "bg-amber-50 border-amber-200"], ["TDS or TCS you have not claimed", c.creditUnclaimed, "bg-emerald-50 border-emerald-200"], ["Credit claimed and not on the statement", c.creditAtRisk, "bg-stone-50 border-stone-200"]].map(([l, v, k]) => (
              <div key={String(l)} className={`rounded-2xl border p-4 ${k}`}><p className="text-sm font-semibold text-stone-700">{l}</p><p className="mt-1 text-2xl font-black tabular-nums text-stone-900">{rs(Number(v))}</p></div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-stone-900">Kind by kind{form ? `, against ${form}` : ""}</h2>
            <div className="flex flex-wrap gap-2">
              {blank.length > 0 && <button type="button" onClick={() => setText((o) => ({ ...o, ...Object.fromEntries(blank.map((k) => [k, "0"])) }))} className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-brand-600">The empty ones are not in my return</button>}
              <button type="button" onClick={() => download("Return check.xlsx", returnCheckWorkbook(c), XLSX)} className="min-h-[44px] rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">Download as Excel</button>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {c.rows.map((r) => (
              <li key={r.cat} className="p-4 sm:p-5">
                <div className="grid items-end gap-x-6 gap-y-3 sm:grid-cols-[1fr_9rem_10rem_8.5rem]">
                  <p className="font-bold text-stone-900">{r.label}<span className={`ml-2 inline-block rounded-full px-2.5 py-0.5 align-middle text-xs font-bold ${r.status === "over" && CATS[r.cat].credit ? "bg-amber-100 text-amber-900" : mark[r.status].c}`}>{r.status === "over" && CATS[r.cat].credit ? "Look at this" : r.status === "short" && CATS[r.cat].credit ? "Claim this" : mark[r.status].t}</span></p>
                  <p className="text-sm text-stone-600 sm:text-right">Reported<span className="ml-2 font-bold tabular-nums text-stone-900 sm:ml-0 sm:block sm:text-base">{rs(r.reported)}</span></p>
                  <label className="text-sm text-stone-600 sm:text-right">In your return<input inputMode="numeric" value={text[r.cat] ?? ""} placeholder="Amount" onChange={(e) => setText((o) => ({ ...o, [r.cat]: e.target.value }))} className={box} /></label>
                  <p className="text-sm text-stone-600 sm:text-right">Difference<span className="ml-2 font-bold tabular-nums text-stone-900 sm:ml-0 sm:block sm:text-base">{r.status === "waiting" ? "–" : rs(Math.abs(r.difference))}</span></p>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-stone-700">{r.says}</p>
                {r.status !== "match" && r.status !== "waiting" && <p className="mt-1 text-sm leading-relaxed text-stone-600">{r.fix} <span className="font-semibold text-stone-800">{r.where}.</span></p>}
                {r.items.length > 0 && <details className="mt-2 text-sm"><summary className="cursor-pointer font-semibold text-brand-700">{r.items.length === 1 ? "The line it came from" : `The ${r.items.length} lines it came from`}</summary>
                  <ul className="mt-2 space-y-2">{r.items.map((x, i) => <li key={i} className={`border-l-2 pl-3 ${x.duplicate ? "border-stone-200 text-stone-500" : "border-emerald-300 text-stone-800"}`}><span className="font-semibold">{x.from}, {x.code}: {rs(x.amount)}</span>{x.duplicate && " (the same money, reported twice, so not counted)"}<br /><span className="break-words font-mono text-xs">{x.line}</span>{x.check && <span className="block text-amber-900">{x.check} Look at the entries on the portal.</span>}</li>)}</ul>
                </details>}
              </li>
            ))}
          </ul>
          {c.explain.length > 0 && <details className="mt-4 rounded-2xl border border-stone-200 bg-white p-4 text-sm"><summary className="cursor-pointer font-semibold text-stone-800">{c.explain.length} {c.explain.length === 1 ? "line" : "lines"} reported that {c.explain.length === 1 ? "is" : "are"} not income</summary><p className="mt-2 text-stone-600">{CATS.explain.fix}</p><ul className="mt-2 space-y-1.5">{c.explain.map((x, i) => <li key={i} className="break-words font-mono text-xs text-stone-700">{x.line}</li>)}</ul></details>}
          <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50 p-5 text-sm leading-relaxed text-stone-700">
            <h3 className="font-bold text-stone-900">If the statement is wrong, not your return</h3>
            <p className="mt-1">Do not add income that is not yours. On the AIS page choose the line, then Feedback: not fully correct, belongs to another PAN or year, duplicate, or denied. The reporter is asked to confirm. Keep the bank letter or the certificate that shows the right figure.</p>
          </div>
          <p className="mt-6 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">Only what is on the statements can be compared, and the statements are updated during the year, so download them again just before filing. The rule for counting once follows the department&apos;s AIS Handbook. Check the lines behind any total before you rely on it.</p>
        </section>
      )}
    </main>
  );
}
