"use client";

import { useState } from "react";
import Link from "next/link";
import type { NoticeAnalysis, NoticeIssue } from "@/lib/noticeRoom";
import { isGstNotice } from "@/lib/gstNotice";
import { lettersFor, writeLetter, type LetterId } from "@/lib/noticeLetters";
import { download, DOCX, letterDocx } from "@/lib/files/office";
import FileDrop from "@/app/FileDrop";

type Out = { analysis: NoticeAnalysis; issues: NoticeIssue[]; readBy: "model" | "rules"; reply: string | null; proofUrl: string | null };

const EXAMPLE = `INCOME TAX DEPARTMENT
Notice under section 148A of the Income-tax Act, 1961
DIN & Notice No: ITBA/AST/F/148A/2026-27/1078204411(1)
Dated: 14/12/2026
Assessment Year: 2021-22

Information is available with this office which suggests that income chargeable to tax for A.Y. 2021-22 has escaped assessment. The information is as under:
1. Cash deposits of Rs. 18,40,000 in a savings account during F.Y. 2020-21, not explained in the return.
2. Purchase of mutual fund units of Rs. 9,00,000, source not furnished.
You are requested to show cause on or before 04/01/2027 why a notice under section 148 should not be issued.`;

const GST_EXAMPLE = `CENTRAL GOODS AND SERVICES TAX
FORM GST DRC-01
Reference No: ZD0912260012345
Date of issue: 15/12/2026
GSTIN: 27AAPFU0939F1ZV
Show cause notice under section 73 of the CGST Act, 2017
Financial Year: 2022-23

1. Input tax credit of Rs. 4,20,000 availed in GSTR-3B is in excess of GSTR-2B and is ineligible.
2. Outward supply of Rs. 11,00,000 declared in GSTR-1 was not paid in GSTR-3B.
You are directed to file your reply by 14/01/2027.`;

const field = "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-hidden focus:border-brand-600";
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const MARK = {
  problem: { word: "Problem", cls: "text-red-800" },
  ask: { word: "Check", cls: "text-amber-800" },
  ok: { word: "In order", cls: "text-emerald-800" },
} as const;

export default function NoticeRoom() {
  const [text, setText] = useState("");
  const [f, setF] = useState({ receivedOn: "", returnFiledOn: "", name: "", pan: "", gstin: "", explanation: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [out, setOut] = useState<Out | null>(null);
  const [texts, setTexts] = useState<Partial<Record<LetterId, string>>>({}), [which, setWhich] = useState<LetterId>("reply");
  const [copied, setCopied] = useState("");
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function run() {
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/notice-room", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, ...f }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error ?? "The notice could not be read. Try again."); return; }
      setOut(j); setTexts({}); setWhich(lettersFor(j.analysis)[0]?.id ?? "reply");
      requestAnimationFrame(() => document.getElementById("reading")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
    } catch {
      setErr("The notice could not be sent. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function copy(what: string, value: string) {
    try { await navigator.clipboard.writeText(value); setCopied(what); setTimeout(() => setCopied(""), 2000); } catch { setCopied(""); setErr("Your browser blocked copying. Select the text and copy it."); }
  }

  const a = out?.analysis, gst = text.length > 40 && isGstNotice(text), letters = a ? lettersFor(a) : [];
  const letter = a && out ? texts[which] ?? writeLetter(which, a, out.issues, f) ?? "" : "", blanks = (letter.match(/\[[A-Z][^\]]*\]/g) ?? []).length;
  const order = { problem: 0, ask: 1, ok: 2 } as const;
  return (
    <main className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/tools" className="text-xs font-semibold text-brand-700">← All tools</Link>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-5xl">Bring the notice. Know where you stand.</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-600">
        Income tax or GST. The Notice Room reads which section it is under and whether that is the right one, when your reply is due, and what is wrong on the face of the notice. Then it
        writes the letter you need, as a Word file. It never invents a case citation.
      </p>

      <section className="mt-8">
        <FileDrop label="Choose the notice, or drop it here" hint="PDF, Word, a scan or a photo of it. Locked PDFs too. It is opened on your own computer." accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp" onRead={(x) => setText(x.lines.map((l) => l.text).join("\n").slice(0, 40_000))} />
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor="notice" className="text-sm font-semibold text-stone-800">Or paste its text</label>
          <span className="flex gap-4 text-xs font-semibold text-brand-700"><button type="button" onClick={() => setText(EXAMPLE)} className="min-h-[32px] underline">Income-tax example</button><button type="button" onClick={() => setText(GST_EXAMPLE)} className="min-h-[32px] underline">GST example</button></span>
        </div>
        <textarea id="notice" value={text} onChange={(e) => setText(e.target.value)} rows={11} className={`${field} font-mono text-[13px] leading-relaxed`} />
        <p className="mt-1 text-xs text-stone-500">
          Your notice is not stored. PAN, GSTIN, TAN, Aadhaar and long numbers are removed before an AI model reads it; names and addresses are not, so delete any you would rather not send.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-stone-800">Date you received it
            <input type="date" value={f.receivedOn} onChange={on("receivedOn")} className={field} />
          </label>
          {!gst && <label className="text-sm font-semibold text-stone-800">Date you filed that year&apos;s return
            <input type="date" value={f.returnFiledOn} onChange={on("returnFiledOn")} className={field} />
          </label>}
        </div>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold text-stone-800">Add your name, {gst ? "GSTIN" : "PAN"} and side of the story to the letter</summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="font-semibold text-stone-800">Name<input value={f.name} onChange={on("name")} className={field} /></label>
            {gst ? <label className="font-semibold text-stone-800">GSTIN<input value={f.gstin} onChange={on("gstin")} maxLength={15} className={`${field} uppercase`} /></label>
              : <label className="font-semibold text-stone-800">PAN<input value={f.pan} onChange={on("pan")} maxLength={10} className={`${field} uppercase`} /></label>}
            <label className="font-semibold text-stone-800 sm:col-span-2">What happened, in your words<textarea rows={3} value={f.explanation} onChange={on("explanation")} className={field} /></label>
          </div>
        </details>
        <button type="button" disabled={busy || text.trim().length < 60} onClick={run} className="mt-5 min-h-[48px] w-full rounded-full bg-stone-900 px-8 py-3 text-base font-bold text-white hover:bg-brand-700 disabled:opacity-50 sm:w-auto">
          {busy ? "Reading the notice…" : "Read this notice"}
        </button>
        {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
      </section>

      {a && out && (
        <div id="reading" className="mt-12 scroll-mt-6">
          <div className="rounded-2xl bg-stone-900 p-6 text-white sm:p-8">
            <p className="text-sm text-stone-300">{a.kind ? `${a.kind.name}, ${a.tax === "gst" ? `form ${a.kind.form}` : `section ${a.citedSection}`}${a.year ? ` · ${a.year.label}` : ""}` : "The section could not be read"}</p>
            {a.reply.dueOn && a.reply.daysLeft !== null ? (
              <>
                <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{a.reply.daysLeft >= 0 ? `${a.kind?.id === "DRC-07" ? "Appeal" : "Reply"} by ${day(a.reply.dueOn)}` : `The ${a.kind?.id === "DRC-07" ? "appeal" : "reply"} was due ${day(a.reply.dueOn)}`}</p>
                <p className="mt-1 text-lg text-stone-200">{a.reply.daysLeft >= 0 ? `${a.reply.daysLeft} ${a.reply.daysLeft === 1 ? "day" : "days"} left` : `${-a.reply.daysLeft} days ago`}</p>
              </>
            ) : <p className="mt-2 text-2xl font-bold">No reply date could be read. Find it on the {a.tax === "gst" ? "GST portal" : "e-Proceedings page"} first.</p>}
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-300">{a.reply.basis}</p>
          </div>

          <h2 className="mt-10 text-xl font-bold text-stone-900">What the notice shows on its face</h2>
          <ul className="mt-3 divide-y divide-stone-200 border-y border-stone-200">
            {[...a.checks].sort((x, y) => order[x.status] - order[y.status]).map((c) => (
              <li key={c.title} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <div><span className="block text-sm font-bold text-stone-900">{c.title}</span><span className={`text-sm font-semibold ${MARK[c.status].cls}`}>{MARK[c.status].word}</span></div>
                <div className="text-sm leading-relaxed text-stone-700">{c.detail}<span className="mt-1 block text-xs text-stone-500">{c.basis}</span></div>
              </li>
            ))}
          </ul>

          {(out.issues.length > 0 || a.extracts.length > 0) && (
            <>
              <h2 className="mt-10 text-xl font-bold text-stone-900">What you have to answer</h2>
              <p className="mt-1 text-sm text-stone-600">{out.readBy === "model" ? "Each point is shown with the notice's own words. Points without a word-for-word match were dropped." : "Lines of the notice that raise an amount or an allegation, in its own words."}</p>
              <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm text-stone-800">
                {out.issues.length > 0
                  ? out.issues.map((i) => <li key={i.quote}>{i.point}<q className="mt-1 block text-stone-500">{i.quote}</q></li>)
                  : a.extracts.map((x) => <li key={x}><q>{x}</q></li>)}
              </ol>
            </>
          )}
          {a.evidence.length > 0 && (
            <>
              <h2 className="mt-10 text-xl font-bold text-stone-900">Papers to collect</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-stone-800">{a.evidence.map((e) => <li key={e}>{e}</li>)}</ul>
            </>
          )}

          {letters.length > 0 && (
            <>
              <h2 className="mt-10 text-xl font-bold text-stone-900">The letter to send</h2>
              <div role="tablist" aria-label="Which letter" className="mt-3 flex flex-wrap gap-2">
                {letters.map((l) => <button key={l.id} type="button" role="tab" aria-selected={which === l.id} onClick={() => setWhich(l.id)} className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold ${which === l.id ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-800 hover:border-brand-600"}`}>{l.label}</button>)}
              </div>
              <p className="mt-3 text-sm text-stone-600">{letters.find((l) => l.id === which)?.when} {blanks > 0 ? `${blanks} ${blanks === 1 ? "place" : "places"} in [brackets] still to fill in, marked yellow in the Word file.` : ""} Have the person who signs read all of it. Adding case law? <a className="font-semibold text-brand-700 underline" href="https://nyaya.mnbresearch.com/citation-certificate">Check every citation on NyayaAI first</a>.</p>
              <textarea aria-label="Draft letter" value={letter} onChange={(e) => setTexts((t) => ({ ...t, [which]: e.target.value }))} rows={22} className={`${field} mt-3 font-mono text-[13px] leading-relaxed`} />
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" onClick={() => download(`${letters.find((l) => l.id === which)!.label.replace(/[^A-Za-z0-9 -]/g, "")} ${a.kind!.form ?? a.citedSection ?? ""}.docx`.replace(/[()]/g, ""), letterDocx(letter), DOCX)} className="min-h-[44px] rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Download as Word</button>
                <button type="button" onClick={() => copy("reply", letter)} className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:border-brand-600">{copied === "reply" ? "Copied" : "Copy"}</button>
                {out.proofUrl && <button type="button" onClick={() => copy("proof", out.proofUrl!)} className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800 hover:border-brand-600">{copied === "proof" ? "Link copied" : "Copy the signed reading"}</button>}
              </div>
              {out.proofUrl && <p className="mt-2 text-xs text-stone-500">The signed reading shows a client or partner what was read, and when. They can check it without an account.</p>}
            </>
          )}
          <p className="mt-10 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">This is a reading of the text you gave, not legal advice. A notice about reopening, scrutiny or a penalty deserves a professional.</p>
        </div>
      )}
    </main>
  );
}
