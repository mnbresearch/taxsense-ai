"use client";
import { useMemo, useState } from "react";
import FileDrop from "@/app/FileDrop";
import { download, workbook, XLSX } from "@/lib/files/office";
import { BUCKETS, computeGains, GAINS_EXAMPLE, gainsSheets, KINDS, readSales, yearName, type Bucket, type Col, type Kind, type Read, type Row } from "@/lib/gains";

const rs = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const field = "mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 bg-white px-3 font-normal text-stone-900", link = "min-h-[40px] font-semibold text-brand-700 underline";
type File1 = { name: string; rows: Row[]; skipped: { row: number; why: string }[] };
type Ask = { name: string; sheet: string[][]; read: Extract<Read, { ok: false }>; cols: Partial<Record<Col, number>> };
const NEEDED: [Col, string][] = [["name", "Name of the share or fund"], ["isin", "ISIN, if there"], ["buy", "Bought on"], ["sell", "Sold on"], ["qty", "Quantity"], ["cost", "Cost of the lot"], ["price", "Sale value of the lot"], ["fmv", "Price on 31 January 2018, if there"]];

/** A broker's list in, and the tax, the losses and the lots worth a second look come out. Read and worked out in this tab (lib/gains). */
export default function CapitalGains() {
  const [files, setFiles] = useState<File1[]>([]), [ask, setAsk] = useState<Ask | null>(null), [bad, setBad] = useState(""), [kinds, setKinds] = useState<Record<string, Kind>>({}), [year, setYear] = useState<number>(), [all, setAll] = useState(false);
  const [me, setMe] = useState({ other: "", regime: "new" as "new" | "old", senior: false, short: "", long: "" });
  const [today] = useState(() => new Date(Date.now() + 19_800_000).toISOString().slice(0, 10)), n = (v: string) => Math.max(0, Number(v.replace(/[^\d.]/g, "")) || 0);
  const g = useMemo(() => { const rows = files.flatMap((f) => f.rows).map((r) => (kinds[r.name] ? { ...r, kind: kinds[r.name]!, guessed: false } : r)); return rows.length ? computeGains(rows, { other: n(me.other), regime: me.regime, age: me.senior ? 65 : 40, brought: { short: n(me.short), long: n(me.long) } }, today, year) : null; }, [files, kinds, me, year, today]);
  const put = (f: File1) => { setFiles((o) => [...o.filter((x) => x.name !== f.name), f]); setBad(""); };
  const take = (sheets: string[][][], name: string) => {
    const got = sheets.map((s) => readSales(s)), ok = got.filter((x): x is Extract<Read, { ok: true }> => x.ok);
    if (ok.length) { setAsk(null); put({ name, rows: ok.flatMap((x) => x.rows), skipped: ok.flatMap((x) => x.skipped) }); return; }
    const i = got.map((x, k) => [x.ok ? 0 : x.heads.length, k] as const).sort((a, b) => b[0] - a[0])[0]?.[1] ?? -1, r = got[i];
    if (r && !r.ok && r.heads.length >= 4) { setAsk({ name, sheet: sheets[i]!, read: r, cols: r.found }); setBad(""); } else setBad(`${name}: no list of sales was found. It needs one line for each lot, with the dates of buying and selling and both values.`);
  };
  const named = () => { if (!ask) return; const r = readSales(ask.sheet, { at: ask.read.at, cols: ask.cols }); if (r.ok) { put({ name: ask.name, rows: r.rows, skipped: r.skipped }); setAsk(null); } else setBad(`${ask.name}: ${r.error}`); };
  const example = () => { const r = readSales(GAINS_EXAMPLE); if (r.ok) { setFiles([{ name: "Example", rows: r.rows, skipped: [] }]); setMe({ ...me, other: "1150000" }); setKinds({}); setYear(undefined); setAsk(null); setBad(""); } };
  const save = () => { if (g) download(`Capital gains ${yearName(g.year)}.xlsx`, workbook(gainsSheets(g).map((s, i) => ({ ...s, ...(i ? { freeze: 1 } : {}), rows: s.rows.map((r, k) => r.map((c) => (typeof c === "string" && ((i > 0 && k === 0) || (i === 0 && (k === 2 || r.length > 3 && c === r[0] && /^When/.test(c)))) ? { v: c, style: "head" as const } : i === 0 && k === 0 && typeof c === "string" ? { v: c, style: "title" as const } : c))) }))), XLSX); };
  const skipped = files.flatMap((f) => f.skipped.map((s) => ({ ...s, file: f.name }))), cap = g ? (Object.keys(BUCKETS) as Bucket[]).filter((b) => g.count[b] || g.left[b]) : [], waits = g?.open.filter((o) => o.saves > 0 && o.wait <= 366) ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <a href="/tools" className="text-sm text-brand-700 underline">← All tools</a>
      <h1 className="mt-3 text-3xl font-black tracking-tight text-stone-900 sm:text-4xl">Your broker lists the sales. This works out the tax.</h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-stone-600">Drop in the tax P&amp;L or capital gains report from each broker and fund house. Every sale gets its rule, losses go against gains in the order the Act gives, and you see what is due.</p>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div><FileDrop multiple label={files.length ? "Add another broker" : "Choose the broker's file"} hint="Excel or CSV, one line for each lot. Lots you still hold can be in it too." accept=".xlsx,.csv,.tsv" onRead={(f, x) => take(f.sheets ? f.sheets.map((s) => s.rows) : [f.lines.map((l) => l.text.split(/\t|,/))], x.name)} />
          <p className="mt-3 text-sm text-stone-600">Read on your own computer and not uploaded. <button type="button" onClick={example} className={link}>See it with an example</button>{files.length > 0 && <> or <button type="button" onClick={() => { setFiles([]); setKinds({}); setAsk(null); }} className={link}>start again</button></>}.</p></div>
        <div className="grid content-start gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold text-stone-800">Other taxable income<input inputMode="numeric" value={me.other} onChange={(e) => setMe({ ...me, other: e.target.value })} placeholder="1200000" className={field} /></label>
          <label className="text-sm font-semibold text-stone-800">Tax regime<select value={me.regime} onChange={(e) => setMe({ ...me, regime: e.target.value as "new" | "old" })} className={field}><option value="new">New</option><option value="old">Old</option></select></label>
          <label className="text-sm font-semibold text-stone-800">Short-term loss from earlier years<input inputMode="numeric" value={me.short} onChange={(e) => setMe({ ...me, short: e.target.value })} placeholder="0" className={field} /></label>
          <label className="text-sm font-semibold text-stone-800">Long-term loss from earlier years<input inputMode="numeric" value={me.long} onChange={(e) => setMe({ ...me, long: e.target.value })} placeholder="0" className={field} /></label>
          {me.regime === "old" && <label className="flex min-h-[44px] items-center gap-2 text-sm text-stone-800"><input type="checkbox" checked={me.senior} onChange={(e) => setMe({ ...me, senior: e.target.checked })} className="h-5 w-5" />Aged 60 or more</label>}
        </div>
      </section>
      {bad && <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{bad}</p>}
      {ask && (
        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"><h2 className="font-bold text-stone-900">Which column is which in {ask.name}?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{NEEDED.map(([k, label]) => <label key={k} className="text-sm font-semibold text-stone-800">{label}<select value={ask.cols[k] ?? ""} onChange={(e) => { const cols = { ...ask.cols }; if (e.target.value === "") delete cols[k]; else cols[k] = Number(e.target.value); setAsk({ ...ask, cols }); }} className={field}><option value="">Not in the file</option>{ask.read.heads.map((h, i) => (h ? <option key={i} value={i}>{h.slice(0, 50)}</option> : null))}</select></label>)}</div>
          <button type="button" onClick={named} disabled={ask.cols.name === undefined || ask.cols.buy === undefined || ask.cols.cost === undefined || ask.cols.price === undefined} className="mt-4 min-h-[44px] rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">Read it this way</button></section>
      )}

      {g && (
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10" aria-live="polite">
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3"><div>
              <h2 className="text-2xl font-black text-stone-900 sm:text-3xl">{g.sales.length === 0 ? "Nothing sold yet in these files" : g.tax > 0 ? `${rs(g.tax)} of tax on your gains` : "No tax on these gains"}</h2>
              <p className="mt-1 text-sm text-stone-600">{g.sales.length > 0 ? `${g.sales.length} ${g.sales.length === 1 ? "sale" : "sales"} in ${yearName(g.year)}, with cess. Your other income is taxed at ${rs(g.without)} before this.` : ""}{g.earlier ? ` ${g.earlier} ${g.earlier === 1 ? "sale is" : "sales are"} from before April 2025 and left out: other rates ran then.` : ""}</p></div>
              <div className="flex flex-wrap gap-2">{g.years.length > 1 && <select aria-label="Year" value={g.year} onChange={(e) => setYear(Number(e.target.value))} className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 text-sm">{g.years.map((y) => <option key={y} value={y}>{yearName(y)}</option>)}</select>}{g.sales.length > 0 && <button type="button" onClick={save} className="min-h-[44px] rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">Excel for the return</button>}</div></div>
            {cap.length > 0 && <div className="mt-5 overflow-x-auto rounded-2xl border border-stone-200 bg-white"><table className="w-full min-w-[34rem] text-sm"><thead className="text-left text-stone-600"><tr>{["Kind", "Net of the year", "After losses", "Rate"].map((h, i) => <th key={h} className={`px-4 py-3 font-semibold ${i === 1 || i === 2 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-stone-100">{cap.map((b) => <tr key={b}><td className="px-4 py-3 font-semibold text-stone-900">{BUCKETS[b][0]}<span className="block text-xs font-normal text-stone-500">{BUCKETS[b][g.year >= 2026 ? 2 : 3] === "slab" ? "with your other income" : BUCKETS[b][g.year >= 2026 ? 2 : 3]}</span></td><td className={`px-4 py-3 text-right tabular-nums ${g.net[b] < 0 ? "text-rose-700" : ""}`}>{rs(g.net[b])}</td><td className="px-4 py-3 text-right font-semibold tabular-nums">{rs(g.left[b])}</td><td className="px-4 py-3 text-stone-700">{BUCKETS[b][1]}</td></tr>)}</tbody></table></div>}
            {g.steps.length > 0 && <ul className="mt-3 text-sm text-stone-700">{g.steps.map((s, i) => <li key={i}>{s.what}: <strong className="tabular-nums">{rs(s.amount)}</strong></li>)}</ul>}
            {(g.intraday.n > 0 || g.fno.n > 0) && <p className="mt-3 text-sm text-stone-700">{[g.intraday.n ? `Intraday: ${rs(g.intraday.net)}, turnover ${rs(g.intraday.turnover)}` : "", g.fno.n ? `Futures and options: ${rs(g.fno.net)}, turnover ${rs(g.fno.turnover)}` : ""].filter(Boolean).join(". ")}. These are business income: they are not in the tax above, and the return is ITR-3.</p>}
          </section>

          {(g.looks.length > 0 || skipped.length > 0) && <section><h2 className="text-xl font-black text-stone-900">Check these</h2><ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{g.looks.map((l, i) => <li key={i} className="p-4 text-sm"><p className="font-semibold text-stone-900">{l.what}</p><p className="mt-0.5 text-stone-700">{l.todo}</p></li>)}{skipped.length > 0 && <li className="p-4 text-sm"><p className="font-semibold text-stone-900">{skipped.length} {skipped.length === 1 ? "line was" : "lines were"} left out.</p><p className="mt-0.5 text-stone-700">{skipped.slice(0, 5).map((s) => `Line ${s.row}, ${s.why}`).join(". ")}{skipped.length > 5 ? `. And ${skipped.length - 5} more` : ""}.</p></li>}</ul></section>}

          {(waits.length > 0 || g.harvest || g.losses.length > 0) && <section><h2 className="text-xl font-black text-stone-900">Before you sell what you hold</h2><p className="mt-1 text-sm text-stone-600">On the values in your file. What to do with a holding is your decision; this is only its tax.</p>
            <ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white text-sm">
              {waits.slice(0, 8).map((o) => <li key={`${o.row.name}${o.row.row}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 p-4"><span><strong className="text-stone-900">{o.row.name}</strong> is long-term from {day(o.from!)}, {o.wait} {o.wait === 1 ? "day" : "days"} from now.</span><span className="font-semibold tabular-nums text-brand-700">{rs(o.saves)} less tax</span></li>)}
              {g.harvest && <li className="p-4"><strong className="text-stone-900">{rs(g.harvest.gain)} of long-term gain fits in what is left of the ₹1,25,000.</strong> {g.harvest.lots.slice(0, 6).map((l) => l.name).join(", ")}. Sold by 31 March, it is free of tax; bought back, it carries the new cost.</li>}
              {g.losses.length > 0 && <li className="p-4"><strong className="text-stone-900">Holdings below their cost:</strong> {g.losses.slice(0, 6).map((l) => `${l.name} (${rs(l.gain)}, ${l.bucket === "st20" || l.bucket === "stSlab" ? "short-term, goes against any gain" : "long-term, goes only against long-term gains"})`).join("; ")}.</li>}
            </ul></section>}

          {g.sales.length > 0 && <section><button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={`text-sm ${link}`}>{all ? "Hide the sales" : `Every sale and its rule (${g.sales.length})`}</button>
            {all && <ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white text-sm">{g.sales.slice(0, 300).map((s, i) => <li key={i} className="grid gap-x-6 gap-y-2 p-4 sm:grid-cols-[1fr_15rem_7rem]"><div><p className="font-semibold text-stone-900">{s.name}</p><p className="text-stone-600">{day(s.buy)} to {day(s.sell!)}. {rs(s.allowed)} to {rs(s.price)}. {s.why}</p></div><select aria-label={`What ${s.name} is`} value={s.kind} onChange={(e) => setKinds({ ...kinds, [s.name]: e.target.value as Kind })} className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-2">{(Object.keys(KINDS) as Kind[]).map((k) => <option key={k} value={k}>{KINDS[k][0]}</option>)}</select><p className={`self-center text-right font-semibold tabular-nums ${s.gain < 0 ? "text-rose-700" : "text-stone-900"}`}>{rs(s.gain)}</p></li>)}</ul>}
            {all && g.sales.length > 300 && <p className="mt-2 text-sm text-stone-600">The first 300 are shown. All {g.sales.length} are in the Excel file.</p>}</section>}
        </div>
      )}
      <p className="mt-10 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">For a resident individual, sales from April 2025. Shares are taken as listed, with securities transaction tax paid when bought and sold. STT is not a cost; brokerage is, when the file shows it. Income-tax Act, 2025, sections 196, 197, 198, 90(7), 108 and 111; for 2025-26, sections 111A, 112, 112A, 55(2)(ac), 70 and 74 of the 1961 Act. Land and houses have <a href="/tools/property" className="underline">their own tool</a>, and crypto <a href="/tools/crypto" className="underline">another</a>.</p>
    </main>
  );
}
