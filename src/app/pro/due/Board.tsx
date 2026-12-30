"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Pick from "../../_dates/Pick";
import { addDays, APPLIES, daysBetween, dues, inWords, longDate, PRESETS, todayIn, type Applies, type Due } from "@/lib/dueDates";

interface Client { id: string; label: string; applies: Applies[]; state: string | null; email: string; autoRemind: boolean }
interface Loaded { clients: Client[]; done: Set<string>; firm: string | null; name: string | null; canSave: boolean }
type Phase = "loading" | "ok" | "anonymous" | "locked" | "failed";
const btn = "inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-sm font-semibold transition disabled:opacity-50", first = `${btn} bg-brand-600 text-white hover:bg-brand-700`, second = `${btn} border border-stone-300 bg-white text-stone-800 hover:border-brand-600 hover:text-brand-700`;
const tab = (on: boolean) => `min-h-[44px] border-b-2 px-1 text-sm font-semibold ${on ? "border-brand-700 text-brand-700" : "border-transparent text-stone-600 hover:text-stone-900"}`;
const firmInUrl = () => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("firm"));

export default function Board() {
  const [phase, setPhase] = useState<Phase>("loading"), [err, setErr] = useState(""), [d, setD] = useState<Loaded | null>(null), [view, setView] = useState<"due" | "clients">("due"), [span, setSpan] = useState(30), [only, setOnly] = useState(""), [open, setOpen] = useState<string | null>(null), [edit, setEdit] = useState<Client | null>(null), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const [today] = useState(() => todayIn());
  const load = useCallback(async () => {
    try {
      const firm = firmInUrl(), r = await fetch(`/api/practice/dues${firm ? `?firm=${encodeURIComponent(firm)}` : ""}`), j = await r.json().catch(() => ({}));
      if (r.status === 401) return setPhase("anonymous"); if (r.status === 402) return setPhase("locked"); if (!r.ok) { setErr(j.error ?? "The board could not be loaded."); return setPhase("failed"); }
      const done = new Set<string>(j.done.map((x: { id: string; key: string }) => `${x.id}|${x.key}`)); setD({ clients: j.clients, done, firm: j.book.firm, name: j.book.name, canSave: j.book.canSave }); setPhase("ok"); if (j.clients.length && !j.clients.some((c: Client) => c.applies.length)) setView("clients");
    } catch { setErr("No connection. Check your internet and try again."); setPhase("failed"); }
  }, []);
  useEffect(() => { const t = setTimeout(() => void load(), 0); return () => clearTimeout(t); }, [load]);

  const rows = useMemo(() => {
    const m = new Map<string, { due: Due; clients: Client[] }>(); if (!d) return [];
    for (const c of d.clients) { if (only && c.id !== only) continue; for (const due of dues(c.applies, addDays(today, -30), addDays(today, span), { state: c.state })) { const k = `${due.key}|${due.date}`, at = m.get(k) ?? { due, clients: [] }; at.clients.push(c); m.set(k, at); } }
    return [...m.values()].sort((a, b) => a.due.date.localeCompare(b.due.date) || a.due.title.localeCompare(b.due.title));
  }, [d, only, span, today]);
  const left = (r: { due: Due; clients: Client[] }) => r.clients.filter((c) => !d!.done.has(`${c.id}|${r.due.key}`)).length;
  const late = d ? rows.filter((r) => r.due.date < today && left(r) > 0) : [], ahead = rows.filter((r) => r.due.date >= today), set = d?.clients.filter((c) => c.applies.length).length ?? 0, auto = d?.clients.filter((c) => c.autoRemind).length ?? 0;

  const send = async (method: "PUT" | "POST", body: object) => { const r = await fetch("/api/practice/dues", { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, firm: d?.firm ?? undefined }) }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "That was not saved. Try again."); };
  async function tick(list: Client[], key: string, on: boolean) {
    const before = d!.done, next = new Set(before); for (const c of list) { if (on) next.add(`${c.id}|${key}`); else next.delete(`${c.id}|${key}`); } setD({ ...d!, done: next }); setNote("");
    try { for (const c of list) await send("POST", { label: c.label, key, done: on }); } catch (e) { setNote((e as Error).message); await load(); }
  }
  async function save(c: Client) {
    setBusy(true); setNote(""); try { await send("PUT", { label: c.label, applies: c.applies, state: c.state, email: c.email, autoRemind: c.autoRemind }); setD({ ...d!, clients: d!.clients.map((x) => (x.id === c.id ? c : x)) }); setEdit(null); } catch (e) { setNote((e as Error).message); } setBusy(false);
  }
  async function fill(applies: Applies[]) {
    setBusy(true); setNote(""); const blank = d!.clients.filter((c) => !c.applies.length); try { for (const c of blank) await send("PUT", { ...c, applies }); } catch (e) { setNote((e as Error).message); } await load(); setBusy(false);
  }

  const shell = (x: React.ReactNode) => <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">{x}</div>;
  if (phase === "loading") return shell(<p role="status" className="text-sm text-stone-600">Loading your clients</p>);
  if (phase === "failed") return shell(<><p role="alert" className="text-sm text-stone-800">{err}</p><button type="button" className={`mt-4 ${second}`} onClick={() => { setPhase("loading"); void load(); }}>Try again</button></>);
  if (phase === "anonymous") return shell(<><h2 className="text-lg font-bold text-stone-900">Sign in to see your clients</h2><Link href="/login?next=/pro/due" className={`mt-4 ${first}`}>Sign in</Link></>);
  if (phase === "locked") return shell(<><h2 className="text-lg font-bold text-stone-900">The due-date board is in the Business plan</h2><p className="mx-auto mt-2 max-w-md text-sm text-stone-700">Every filing for every client on one page, who has done it and who has not, and an email to each client before the date, from your firm.</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Link href="/pricing" className={first}>See the plans</Link><Link href="/deadlines" className={second}>Use the free calendar</Link></div></>);
  if (!d!.clients.length) return shell(<><h2 className="text-lg font-bold text-stone-900">Add your clients first</h2><Link href="/pro/clients" className={`mt-4 ${first}`}>Open the Client Workbook</Link></>);

  const item = (r: (typeof rows)[number]) => { const n = left(r), days = daysBetween(today, r.due.date), k = `${r.due.key}|${r.due.date}`, shown = open === k; return (
    <li key={k} className="p-4 sm:px-5">
      <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : k)} className="flex w-full items-start gap-4 text-left">
        <span className="w-24 flex-none text-sm"><span className="block font-bold text-stone-900">{longDate(r.due.date).replace(/ \d{4}$/, "")}</span><span className={`text-xs ${days < 0 ? "font-semibold text-red-700" : days <= 7 ? "font-semibold text-amber-800" : "text-stone-600"}`}>{days < 0 ? `${-days} days ago` : inWords(days)}</span></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold text-stone-900">{r.due.title}</span><span className="block truncate text-sm text-stone-600">{r.clients.map((c) => c.label).join(", ")}</span></span>
        <span className={`flex-none rounded-full px-3 py-1 text-xs font-semibold ${n ? "bg-stone-100 text-stone-800" : "bg-emerald-50 text-emerald-900"}`}>{n ? `${r.clients.length - n} of ${r.clients.length} done` : "All done"}</span>
      </button>
      {shown && <div className="mt-3 sm:ml-28"><p className="text-sm text-stone-600">{r.due.detail} <span className="text-xs">{r.due.law}</span></p>
        <ul className="mt-2">{r.clients.map((c) => <li key={c.id}><label className="flex min-h-[40px] cursor-pointer items-center gap-3 text-sm text-stone-900"><input type="checkbox" disabled={!d!.canSave} checked={d!.done.has(`${c.id}|${r.due.key}`)} onChange={(e) => void tick([c], r.due.key, e.target.checked)} className="h-5 w-5 accent-brand-700" />{c.label}</label></li>)}</ul>
        {d!.canSave && n > 1 && <button type="button" className={`mt-2 ${second}`} onClick={() => void tick(r.clients.filter((c) => !d!.done.has(`${c.id}|${r.due.key}`)), r.due.key, true)}>Tick all {n}</button>}</div>}
    </li>); };

  return (
    <div>
      <div role="tablist" aria-label="View" className="flex gap-6 border-b border-stone-200"><button type="button" role="tab" aria-selected={view === "due"} className={tab(view === "due")} onClick={() => setView("due")}>What is due</button><button type="button" role="tab" aria-selected={view === "clients"} className={tab(view === "clients")} onClick={() => setView("clients")}>Clients ({set} of {d!.clients.length} set up)</button></div>
      {note && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{note}</p>}

      {view === "due" && <>
        <div className="mt-5 flex flex-wrap gap-3">
          <label className="text-sm font-semibold text-stone-800">Show<select value={span} onChange={(e) => setSpan(Number(e.target.value))} className="ml-2 h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal">{[7, 30, 90, 365].map((n) => <option key={n} value={n}>{n === 7 ? "the next week" : n === 365 ? "the next year" : `the next ${n} days`}</option>)}</select></label>
          <label className="min-w-0 text-sm font-semibold text-stone-800">For<select value={only} onChange={(e) => setOnly(e.target.value)} className="ml-2 h-11 max-w-[220px] rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal"><option value="">every client</option>{d!.clients.filter((c) => c.applies.length).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        </div>
        {late.length > 0 && <section className="mt-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-stone-900">Past its date and not ticked</h2>{d!.canSave && <button type="button" disabled={busy} className={second} onClick={async () => { if (!window.confirm("Tick everything before today as done, for the clients shown?")) return; setBusy(true); for (const r of late) await tick(r.clients.filter((c) => !d!.done.has(`${c.id}|${r.due.key}`)), r.due.key, true); await load(); setBusy(false); }}>{busy ? "Ticking" : "All of these are done"}</button>}</div><ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-red-200 bg-white">{late.map(item)}</ul></section>}
        <section className="mt-6"><h2 className="text-lg font-bold text-stone-900">Coming up</h2>{ahead.length ? <ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{ahead.map(item)}</ul> : <p className="mt-3 rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-700">{set ? "Nothing falls due in this time." : <>Say what applies to each client, and their dates appear here. <button type="button" onClick={() => setView("clients")} className="font-semibold text-brand-700 underline underline-offset-2">Set up clients</button></>}</p>}</section>
      </>}

      {view === "clients" && <>
        {d!.canSave && set < d!.clients.length && <div className="mt-5 rounded-2xl border border-stone-200 bg-white p-5"><p className="text-sm font-semibold text-stone-900">{d!.clients.length - set} {d!.clients.length - set === 1 ? "client has" : "clients have"} nothing chosen yet. Start them all as:</p><div className="mt-3 flex flex-wrap gap-2">{PRESETS.map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => void fill(p.applies)} className={second}>{p.name}</button>)}</div></div>}
        <p className="mt-5 text-sm text-stone-700">{auto ? `${auto} ${auto === 1 ? "client gets" : "clients get"} an email a week and a day before each date, in your firm's name. Replies come to you.` : "Switch on the email for a client and they hear from your firm a week and a day before each date. Replies come to you."} Every Monday you get the week ahead.</p>
        <ul className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">{d!.clients.map((c) => { const e = edit?.id === c.id ? edit : null; return (
          <li key={c.id} className="p-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="font-semibold text-stone-900">{c.label}</p><p className="text-sm text-stone-600">{c.applies.length ? c.applies.map((a) => APPLIES[a].name).join(", ") : "Nothing chosen yet"}{c.autoRemind ? `. Emails go to ${c.email}` : ""}</p></div>{d!.canSave && !e && <button type="button" className={second} onClick={() => { setEdit(c); setNote(""); }}>{c.applies.length ? "Change" : "Set up"}</button>}</div>
            {e && <form className="mt-4 rounded-xl bg-stone-50 p-4" onSubmit={(x) => { x.preventDefault(); void save(e); }}>
              <Pick compact applies={e.applies} state={e.state} onChange={(applies, state) => setEdit({ ...e, applies, state })} />
              <label className="mt-4 block max-w-md text-sm font-semibold text-stone-800">Client&apos;s email<input type="email" value={e.email} onChange={(x) => setEdit({ ...e, email: x.target.value, autoRemind: x.target.value ? e.autoRemind : false })} className="mt-1 h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal" /></label>
              <label className="mt-3 flex min-h-[40px] items-center gap-3 text-sm text-stone-900"><input type="checkbox" disabled={!e.email} checked={e.autoRemind} onChange={(x) => setEdit({ ...e, autoRemind: x.target.checked })} className="h-5 w-5 accent-brand-700" />Email them before each date. They have agreed to hear from us.</label>
              <div className="mt-4 flex gap-2"><button disabled={busy} className={first}>{busy ? "Saving" : "Save"}</button><button type="button" className={second} onClick={() => setEdit(null)}>Cancel</button></div>
            </form>}
          </li>); })}</ul>
      </>}
    </div>
  );
}
