"use client";
import { useEffect, useMemo, useState } from "react";
import Consent from "../Consent";
import Pick from "./Pick";
import { addDays, cleanApplies, daysBetween, dues, inWords, longDate, type Applies, type Due } from "@/lib/dueDates";

const KEY = "taxsense-due-dates", MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const btn = "inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-semibold transition disabled:opacity-50";
const second = `${btn} border border-stone-300 bg-white text-stone-800 hover:border-brand-600 hover:text-brand-700`;

/** Every date that applies to one person or business, in their calendar and their inbox. `today` comes from the server, so both draw the same list. */
export default function DueDates({ today, start }: { today: string; start: Applies[] }) {
  const [applies, setApplies] = useState<Applies[]>(start), [state, setState] = useState<string | null>(null), [months, setMonths] = useState(6), [copied, setCopied] = useState(""), [msg, setMsg] = useState<Due | null>(null), [name, setName] = useState(""), [sum, setSum] = useState("");
  const [email, setEmail] = useState(""), [consent, setConsent] = useState(false), [mail, setMail] = useState<{ s: "idle" | "busy" | "done" | "error"; t: string }>({ s: "idle", t: "" });
  useEffect(() => { const t = setTimeout(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"), a = cleanApplies(v?.applies); if (a.length) { setApplies(a); setState(typeof v.state === "string" ? v.state : null); } } catch { /* a private window */ } }, 0); return () => clearTimeout(t); }, []);
  const pick = (a: Applies[], s: string | null) => { setApplies(a); setState(s); setMail((m) => (m.s === "done" ? { s: "idle", t: "" } : m)); try { localStorage.setItem(KEY, JSON.stringify({ applies: a, state: s })); } catch { /* a private window */ } };

  const list = useMemo(() => dues(applies, today, addDays(today, months * 30.5 | 0), { state }), [applies, today, months, state]), next = list[0];
  const groups = useMemo(() => { const g = new Map<string, Due[]>(); for (const d of list) g.set(d.date.slice(0, 7), [...(g.get(d.date.slice(0, 7)) ?? []), d]); return [...g]; }, [list]);
  const query = `for=${[...applies].sort().join(",")}${state && applies.includes("gst-quarterly") ? `&state=${state}` : ""}`, feed = `taxsense.mnbresearch.com/api/calendar?${query}`;
  const copy = async (id: string, t: string) => { try { await navigator.clipboard.writeText(t); setCopied(id); setTimeout(() => setCopied(""), 2500); } catch { setCopied(`${id}-no`); } };
  const text = msg ? `Dear ${name.trim() || "[name]"},\n\n${msg.title} is due on ${longDate(msg.date)}.${sum.trim() ? ` The amount we have worked out is ₹${sum.trim()}.` : ""}\n${msg.detail}\n\nPlease send us what is still open so that we can finish it in time.` : "";

  async function subscribe(e: React.FormEvent) {
    e.preventDefault(); setMail({ s: "busy", t: "" });
    try { const r = await fetch("/api/reminders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, consent, applies, state }) }), d = await r.json(); setMail({ s: r.ok ? "done" : "error", t: r.ok ? d.message : d.error ?? "That did not go through. Try again." }); }
    catch { setMail({ s: "error", t: "No connection. Try again." }); }
  }

  return (
    <div>
      <section aria-label="What applies" className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"><h2 className="mb-3 text-lg font-bold text-stone-900">Who is it for?</h2><Pick applies={applies} state={state} onChange={pick} /></section>

      {!applies.length && <p role="status" className="mt-6 rounded-xl border border-stone-200 bg-white p-5 text-sm text-stone-700">Choose what applies, and the dates appear here.</p>}
      {next && (
        <section aria-label="Next date" className="mt-6 rounded-2xl bg-brand-900 p-6 text-white">
          <p className="text-sm text-brand-100">Next, {inWords(daysBetween(today, next.date))}</p>
          <p className="mt-1 text-2xl font-bold">{next.title}</p><p className="mt-1 text-sm text-brand-100">{longDate(next.date)}. {next.detail}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(`webcal://${feed}`)}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-white text-brand-900 hover:bg-brand-50`}>Add to Google Calendar</a>
            <a href={`webcal://${feed}`} className={`${btn} border border-brand-100/60 text-white hover:bg-white/10`}>Apple or Outlook</a>
            <button type="button" onClick={() => copy("feed", `https://${feed}`)} className={`${btn} border border-brand-100/60 text-white hover:bg-white/10`}>{copied === "feed" ? "Copied" : "Copy the link"}</button>
            <a href={`/api/calendar?${query}&download=1`} className={`${btn} text-brand-100 underline underline-offset-4`}>Download once</a>
          </div>
          <p className="mt-3 text-sm text-brand-100">A calendar you subscribe to stays current: when a date is extended, the entry moves.</p>
          {copied === "feed-no" && <p role="alert" className="mt-2 break-all text-sm">Copy it from here: https://{feed}</p>}
        </section>)}

      {applies.length > 0 && (
        <section aria-label="Email reminders" className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-stone-900">Get an email before each date</h2><p className="mt-1 text-sm text-stone-600">One a week before and one the day before, for what you chose above. Several dates together come in one email.</p>
          {mail.s === "done" ? <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm font-medium text-emerald-900">{mail.t}</p> : (
            <form onSubmit={subscribe} className="mt-4 max-w-xl">
              <div className="flex flex-col gap-2 sm:flex-row"><label className="flex-1"><span className="sr-only">Your email</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" className="h-11 w-full rounded-lg border border-stone-300 px-4 text-sm" /></label><button disabled={mail.s === "busy"} className={`${btn} bg-brand-600 text-white hover:bg-brand-700`}>{mail.s === "busy" ? "Saving" : "Remind me"}</button></div>
              <div className="mt-3"><Consent consent={consent} setConsent={setConsent} purpose="email me before these dates" /></div>
              {mail.s === "error" && <p role="alert" className="mt-2 text-sm text-red-700">{mail.t}</p>}
            </form>)}
        </section>)}

      {groups.map(([m, items]) => (
        <section key={m} className="mt-8"><h2 className="text-lg font-bold text-stone-900">{MONTH[Number(m.slice(5)) - 1]} {m.slice(0, 4)}</h2>
          <ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {items.map((d) => { const left = daysBetween(today, d.date); return (
              <li key={d.key} className="p-4 sm:px-5">
                <div className="flex items-start gap-4">
                  <p className="w-14 flex-none text-center"><span className="block text-2xl font-bold tabular-nums text-brand-700">{Number(d.date.slice(8))}</span><span className={`block text-xs ${left <= 7 ? "font-semibold text-amber-800" : "text-stone-600"}`}>{left <= 1 ? inWords(left) : `${left} days`}</span></p>
                  <div className="min-w-0 flex-1"><h3 className="font-semibold text-stone-900">{d.title}</h3><p className="text-sm text-stone-600">{d.detail}</p><p className="mt-0.5 text-xs text-stone-600">{d.law}</p></div>
                  <button type="button" aria-expanded={msg?.key === d.key} onClick={() => setMsg(msg?.key === d.key ? null : d)} className="min-h-[40px] flex-none text-sm font-semibold text-brand-700 hover:underline">Tell a client</button>
                </div>
                {msg?.key === d.key && (
                  <div className="mt-4 rounded-xl bg-stone-50 p-4">
                    <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-stone-800">Client&apos;s name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal" /></label><label className="text-sm font-semibold text-stone-800">Amount, if you know it (₹)<input value={sum} inputMode="numeric" onChange={(e) => setSum(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal" /></label></div>
                    <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-stone-200 bg-white p-3 font-sans text-sm text-stone-800">{text}</pre>
                    <div className="mt-3 flex flex-wrap gap-2"><a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-brand-600 text-white hover:bg-brand-700`}>Open in WhatsApp</a><a href={`mailto:?subject=${encodeURIComponent(`${d.title}, due ${longDate(d.date)}`)}&body=${encodeURIComponent(text)}`} className={second}>Open in email</a><button type="button" onClick={() => copy(d.key, text)} className={second}>{copied === d.key ? "Copied" : "Copy"}</button></div>
                    <p className="mt-3 text-sm text-stone-600">Many clients? <a href="/pro/due" className="font-semibold text-brand-700 underline underline-offset-2">The due-date board</a> emails each of them by itself.</p>
                  </div>)}
              </li>); })}
          </ul>
        </section>))}
      {applies.length > 0 && months < 14 && <div className="mt-6 text-center"><button type="button" onClick={() => setMonths(14)} className={second}>Show the next 14 months</button></div>}
      <p className="mt-8 text-sm text-stone-600">These are the dates in the law, with extensions already announced. When a last date is a holiday, the income-tax side usually accepts the next working day; the GST portal does not wait. Check the portal in the last week.</p>
    </div>
  );
}
