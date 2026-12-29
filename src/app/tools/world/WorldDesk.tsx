"use client";

/** Five questions about tax in another country. Everything here runs in the browser: nothing typed on this page is sent anywhere. */
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  COUNTRY_TAX, NEXUS_AS_OF, NEXUS_RULES, NEXUS_SOURCES, PERSONAL_COUNTRIES, TAX_NUMBER_COUNTRIES, E_INVOICE_SOURCES,
  checkTaxNumber, countryTaxCard, findTaxCountry, nexusFor, personalTax, sellingInto, vatText, type StateSales,
} from "@/lib/world";

const field = "mt-1 w-full rounded-md border border-stone-300 bg-white px-2.5 py-2 text-sm outline-hidden focus:border-brand-600";
const card = "rounded-xl border border-stone-200 bg-white p-5";
const label = "block text-xs font-semibold text-stone-600";
const TABS = [["sell", "Selling abroad"], ["pay", "Take-home pay"], ["us", "US sales tax"], ["number", "Check a tax number"], ["country", "One country"]] as const;
type Tab = (typeof TABS)[number][0];
const Src = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-2">{children}</a>;
function Countries({ value, set, list = COUNTRY_TAX, id }: { value: string; set: (v: string) => void; list?: readonly { cc: string; name: string }[]; id?: string }) {
  return <select id={id} value={value} onChange={(e) => set(e.target.value)} className={field}>{list.map((c) => <option key={c.cc} value={c.cc}>{c.name}</option>)}</select>;
}

function Sell({ start }: { start: string }) {
  const [from, setFrom] = useState(start === "IN" ? "IN" : start), [to, setTo] = useState(start === "DE" ? "FR" : "DE"), [what, setWhat] = useState<"goods" | "services">("services"), [buyer, setBuyer] = useState<"business" | "consumer">("business"), [no, setNo] = useState("");
  const r = useMemo(() => sellingInto({ from, to, what, buyer, taxNumber: no.trim() || undefined }), [from, to, what, buyer, no]);
  return (
    <div className="grid gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
      <form className={`${card} space-y-3 self-start`} onSubmit={(e) => e.preventDefault()}>
        <label className={label}>You sell from<Countries value={from} set={setFrom} /></label>
        <label className={label}>Your customer is in<Countries value={to} set={setTo} /></label>
        <label className={label}>You sell<select value={what} onChange={(e) => setWhat(e.target.value as "goods")} className={field}><option value="services">Services or software</option><option value="goods">Goods</option></select></label>
        <label className={label}>To a<select value={buyer} onChange={(e) => setBuyer(e.target.value as "business")} className={field}><option value="business">Business</option><option value="consumer">Consumer</option></select></label>
        {buyer === "business" && TAX_NUMBER_COUNTRIES.some((t) => t.cc === to) ? <label className={label}>Their tax number, if you have it<input value={no} onChange={(e) => setNo(e.target.value)} className={field} placeholder={TAX_NUMBER_COUNTRIES.find((t) => t.cc === to)?.example} autoComplete="off" /></label> : null}
      </form>
      <div className={card} aria-live="polite">
        {"error" in r ? <p className="text-sm text-stone-700">{r.error}</p> : <>
          <h2 className="text-lg font-bold text-stone-900">{r.headline}</h2>
          <dl className="mt-3 divide-y divide-stone-200">{r.points.map((p) => <div key={p.title} className="py-3"><dt className="text-sm font-semibold text-stone-800">{p.title}</dt><dd className="mt-0.5 text-sm leading-relaxed text-stone-600">{p.say}{p.basis ? <span className="block text-xs text-stone-500">{p.basis}</span> : null}</dd></div>)}</dl>
          {r.invoiceNote ? <div className="mt-2 rounded-lg bg-stone-50 p-3"><p className="text-xs font-semibold text-stone-600">Write on the invoice</p><p className="mt-1 text-sm text-stone-800">{r.invoiceNote}</p></div> : null}
          <p className="mt-3 text-xs text-stone-500">Still to check: {r.check.join("; ")}.</p>
        </>}
      </div>
    </div>
  );
}

function Pay({ start }: { start: string }) {
  const known = PERSONAL_COUNTRIES.some((p) => p.cc === start);
  const [cc, setCc] = useState(known ? start : "GB"), [income, setIncome] = useState("60000"), [year, setYear] = useState(""), [opts, setOpts] = useState<Record<string, string>>({});
  const p = PERSONAL_COUNTRIES.find((x) => x.cc === cc)!, r = personalTax(cc, Number(income.replace(/[,\s]/g, "")), year, opts);
  const money = (n: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: p.currency, maximumFractionDigits: 0 }).format(n);
  return (
    <div className="grid gap-4 md:grid-cols-[17rem_minmax(0,1fr)]">
      <form className={`${card} space-y-3 self-start`} onSubmit={(e) => e.preventDefault()}>
        <label className={label}>Country<Countries value={cc} set={(v) => { setCc(v); setYear(""); setOpts({}); }} list={PERSONAL_COUNTRIES} /></label>
        <label className={label}>{p.takes}, a year ({p.currency})<input inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} className={field} /></label>
        {p.years.length > 1 ? <label className={label}>Tax year<select value={year || p.years[0]} onChange={(e) => setYear(e.target.value)} className={field}>{p.years.map((y) => <option key={y}>{y}</option>)}</select></label> : null}
        {p.options.map((o) => <label key={o.id} className={label}>{o.label}<select value={opts[o.id] ?? o.choices[0]!.value} onChange={(e) => setOpts((x) => ({ ...x, [o.id]: e.target.value }))} className={field}>{o.choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>)}
      </form>
      <div className={card} aria-live="polite">
        {"error" in r ? <p className="text-sm text-stone-700">{r.error}</p> : <>
          <h2 className="text-lg font-bold text-stone-900">You keep {money(r.keep)}</h2>
          <p className="mt-1 text-sm text-stone-600">{r.name}, {r.year}. {r.rate}% goes in tax and contributions, and {r.marginal}% of the next bit you earn.</p>
          <table className="mt-3 w-full text-sm"><tbody>{r.lines.map((l) => <tr key={l.label} className="border-t border-stone-200 align-top"><td className="py-2 pr-3 text-stone-700">{l.label}{l.how ? <span className="block text-xs text-stone-500">{l.how}</span> : null}</td><td className="py-2 text-right tabular-nums text-stone-900">{money(l.amount)}</td></tr>)}</tbody></table>
          <p className="mt-3 text-xs text-stone-600"><strong>Not counted:</strong> {r.leavesOut.join("; ")}.</p>
          <p className="mt-2 text-xs text-stone-500">Read from {r.sources.map((s, i) => <span key={s}>{i ? ", " : ""}<Src href={s}>{new URL(s).hostname.replace("www.", "")}</Src></span>)}</p>
        </>}
      </div>
    </div>
  );
}

function UsSalesTax() {
  const [rows, setRows] = useState<(StateSales & { k: number })[]>([{ k: 1, state: "CA", sales: 420000 }, { k: 2, state: "TX", sales: 90000 }, { k: 3, state: "NJ", sales: 30000, orders: 260 }]);
  const out = nexusFor(rows), put = (k: number, x: Partial<StateSales>) => setRows((r) => r.map((y) => (y.k === k ? { ...y, ...x } : y)));
  const states = [...NEXUS_RULES.map((r) => ({ code: r.code, name: r.name })), { code: "DE", name: "Delaware" }, { code: "MT", name: "Montana" }, { code: "NH", name: "New Hampshire" }, { code: "OR", name: "Oregon" }].sort((a, b) => a.name.localeCompare(b.name));
  const S = { register: ["Register", "bg-red-50 text-red-800"], close: ["Close", "bg-amber-50 text-amber-900"], no: ["Not yet", "bg-stone-100 text-stone-700"], none: ["No sales tax", "bg-stone-100 text-stone-700"] } as const;
  return (
    <div className="grid gap-4">
      <div className={card}>
        <p className="text-sm text-stone-600">Your sales into each state over the last year. These are examples: change them.</p>
        <div className="mt-3 space-y-2">{rows.map((r) => <div key={r.k} className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto_auto]">
          <label className={label}>State<select value={r.state} onChange={(e) => put(r.k, { state: e.target.value })} className={field}>{states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</select></label>
          <label className={label}>Sales ($)<input type="number" min={0} value={r.sales || ""} onChange={(e) => put(r.k, { sales: Number(e.target.value) })} className={field} /></label>
          <label className={label}>Orders<input type="number" min={0} value={r.orders ?? ""} onChange={(e) => put(r.k, { orders: e.target.value ? Number(e.target.value) : undefined })} className={field} /></label>
          <label className="flex items-center gap-1.5 pb-2.5 text-xs text-stone-600"><input type="checkbox" checked={!!r.presence} onChange={(e) => put(r.k, { presence: e.target.checked })} className="h-4 w-4 accent-brand-600" />Staff or stock there</label>
          <button type="button" onClick={() => setRows((x) => x.filter((y) => y.k !== r.k))} className="justify-self-start pb-2.5 text-xs font-semibold text-stone-500 underline">Remove</button>
        </div>)}</div>
        <button type="button" onClick={() => setRows((x) => [...x, { k: Math.max(0, ...x.map((y) => y.k)) + 1, state: "NY", sales: 0 }])} className="mt-3 rounded-full border border-stone-300 px-4 py-1.5 text-xs font-semibold text-stone-700 hover:border-stone-500">Add a state</button>
      </div>
      <ul className="grid gap-2" aria-live="polite">{out.map((a, i) => <li key={a.code + i} className={`${card} flex flex-wrap items-start gap-3 !p-4`}><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${S[a.status][1]}`}>{S[a.status][0]}</span><div className="min-w-0 flex-1 text-sm"><strong className="text-stone-900">{a.name}</strong><span className="block text-stone-600">{a.why}{a.rule?.note ? ` ${a.rule.note}` : ""}</span></div></li>)}</ul>
      <p className="text-xs text-stone-500">The lines are as of {new Date(NEXUS_AS_OF).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}: <Src href={NEXUS_SOURCES[0]}>Sales Tax Institute</Src>, <Src href={NEXUS_SOURCES[1]}>Avalara</Src>. Passing a line means you may have to collect; whether what you sell is taxed is a separate question.</p>
    </div>
  );
}

function TaxNumber({ start }: { start: string }) {
  const [n, setN] = useState(""), [cc, setCc] = useState(TAX_NUMBER_COUNTRIES.some((t) => t.cc === start) && start !== "IN" ? start : "");
  const r = n.trim() ? checkTaxNumber(n, cc || null) : null, name = (c: string) => findTaxCountry(c)?.name ?? c;
  const list = [...TAX_NUMBER_COUNTRIES].sort((a, b) => name(a.cc).localeCompare(name(b.cc)));
  return (
    <div className={card}>
      <div className="grid gap-3 sm:grid-cols-2"><label className={label}>Tax number<input value={n} onChange={(e) => setN(e.target.value)} className={field} placeholder="DE136695976" autoComplete="off" spellCheck={false} /></label>
        <label className={label}>Country<select value={cc} onChange={(e) => setCc(e.target.value)} className={field}><option value="">Work it out from the number</option>{list.map((t) => <option key={t.cc} value={t.cc}>{name(t.cc)}: {t.name}</option>)}</select></label></div>
      <div aria-live="polite">{n.trim() ? r ? <div className={`mt-4 rounded-lg p-4 text-sm ${r.ok ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"}`}><strong>{name(r.cc)} {r.name}: {r.ok ? "looks right" : "wrong"}</strong><span className="mt-1 block">{r.say}</span>{r.register ? <span className="mt-2 block"><Src href={r.register}>Official register</Src></span> : null}</div> : <p className="mt-4 text-sm text-stone-600">Choose the country: this number does not start with a country code we know.</p> : <p className="mt-4 text-sm text-stone-600">Catches a mistyped or invented number before it goes on an invoice, for {TAX_NUMBER_COUNTRIES.length} countries. The number stays in your browser.</p>}</div>
    </div>
  );
}

const STATUS = { now: "Required now", soon: "On the way", no: "Not required" } as const;
const Box = ({ t, children }: { t: string; children: React.ReactNode }) => <section className={card}><h3 className="text-xs font-semibold text-stone-500">{t}</h3><div className="mt-1.5 text-sm leading-relaxed text-stone-700">{children}</div></section>;
function One({ start }: { start: string }) {
  const [cc, setCc] = useState(start), c = countryTaxCard(cc)!;
  return (
    <div>
      <div className="max-w-xs"><label className={label}>Country<Countries value={cc} set={setCc} /></label></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2" aria-live="polite">
        <Box t="VAT or GST"><strong className="block text-2xl text-stone-900">{vatText(c)}</strong>{c.vat.note}</Box>
        <Box t="Company tax"><strong className="block text-2xl text-stone-900">{c.company.rate === null ? "None" : c.company.say === `${c.company.rate}` ? `${c.company.rate}%` : ""}</strong>{c.company.rate !== null && c.company.say !== `${c.company.rate}` ? <strong className="block text-base text-stone-900">{c.company.say}%</strong> : null}{c.company.note}{c.company.returnDue ? <span className="mt-1 block text-xs text-stone-500">Return: {c.company.returnDue}. Payment: {c.company.payBy || "see the source"}.</span> : null}</Box>
        <Box t="Held back from payments abroad">{c.withheld.nonResident === "none" || c.withheld.nonResident === "0 / 0 / 0" ? "None at the general rate." : c.withheld.nonResident === "see the source" ? "It depends on the payment. See the source below." : <><strong className="block text-base text-stone-900">{c.withheld.nonResident}</strong>Dividends / interest / royalties, in %. A treaty often lowers it.</>}</Box>
        <Box t="Highest personal rate"><strong className="block text-2xl text-stone-900">{c.personal.top === null ? (c.personal.note ? "" : "None") : `${c.personal.top}%`}</strong>{c.personal.note}</Box>
        <div className="sm:col-span-2"><Box t="Electronic invoices between businesses">{c.eInvoice ? <><strong className="text-stone-900">{STATUS[c.eInvoice.status]}.</strong> {c.eInvoice.who}{c.eInvoice.system ? ` System: ${c.eInvoice.system}.` : ""}{c.eInvoice.check ? <span className="block text-xs text-stone-500">{c.eInvoice.check}</span> : null} <Src href={E_INVOICE_SOURCES[0]}>Tracker</Src></> : "We do not hold the rule for this country."}</Box></div>
      </div>
      <p className="mt-3 text-xs text-stone-500">Headline rates from <Src href={c.source}>PwC Worldwide Tax Summaries</Src>{c.vat.reviewed ? `, reviewed there on ${new Date(c.vat.reviewed).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}` : ""}. Reduced rates, treaties and sector rules sit behind them.</p>
    </div>
  );
}

export default function WorldDesk({ tab, country }: { tab?: string; country?: string }) {
  const start = findTaxCountry(country)?.cc ?? "IN";
  const [t, setT] = useState<Tab>(TABS.some(([x]) => x === tab) ? (tab as Tab) : country ? "country" : "sell");
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/tools" className="text-xs font-semibold text-brand-700">All tools</Link>
      <h1 className="mt-2 text-2xl font-bold text-stone-800">Tax by country</h1>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-stone-600">Who charges the VAT when you sell abroad, what is left of a salary there, and which US states you must register in. Worked out by rule, with sources.</p>
      <div role="tablist" aria-label="What do you need?" className="mb-5 mt-5 flex flex-wrap gap-2">{TABS.map(([x, l]) => <button key={x} type="button" role="tab" id={`t-${x}`} aria-selected={t === x} aria-controls="t-panel" onClick={() => setT(x)} className={`rounded-full border px-4 py-2 text-sm font-semibold ${t === x ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"}`}>{l}</button>)}</div>
      <div role="tabpanel" id="t-panel" aria-labelledby={`t-${t}`}>{t === "sell" ? <Sell start={start} /> : t === "pay" ? <Pay start={start} /> : t === "us" ? <UsSalesTax /> : t === "number" ? <TaxNumber start={start} /> : <One start={start} />}</div>
      <p className="mt-6 rounded-lg bg-stone-50 px-3 py-2.5 text-xs leading-relaxed text-stone-500">General rules for one country at a time, not advice. Indian income tax, with both regimes, is in the <Link href="/app" className="font-semibold text-brand-700 underline">workspace</Link>.</p>
    </main>
  );
}
