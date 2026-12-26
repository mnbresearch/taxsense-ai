"use client";

import { useCallback, useEffect, useState } from "react";

type Line = { label: string; value: string; basis?: string; status?: "confirmed" | "not_confirmed" | "info" };
type Proof = { id: string; title: string; subject: string; issued_at: string; expires_at?: string | null; key_id: string; lines: Line[]; not_checked: string[]; documents: { name: string; sha256: string }[] };
type Answer = {
  verdict: { ok: boolean; reason?: string; expired?: boolean; withdrawn?: boolean; proof?: Proof };
  issuer: { name: string; origin: string } | null;
  recomputed: { matches: boolean; detail: string } | null;
};

const WHY: Record<string, string> = {
  unreadable: "This is not a proof we can read. Copy the whole link, including everything after the #.",
  unknown_issuer: "This proof does not name an MNB product, so there is no key to check it against.",
  no_key: "The issuer's key could not be fetched, or it does not publish the key this proof names. Try again in a minute. Until then, treat it as unchecked.",
  bad_signature: "The signature does not match. Something in this record was changed after it was issued, or it was never issued by the product it names. Do not rely on it.",
};
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default function VerifyClient() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [a, setA] = useState<Answer | null>(null);
  const [fileNote, setFileNote] = useState("");

  const check = useCallback(async (raw: string) => {
    if (!raw.trim()) return;
    setBusy(true); setErr(""); setA(null); setFileNote("");
    try {
      const inputs = /[#&]i=([A-Za-z0-9_-]+)/.exec(raw)?.[1];
      const r = await fetch("/api/proof/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ proof: raw.trim(), inputs }) });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "The check did not run. Try again.");
      else setA(j);
    } catch {
      setErr("The check did not run. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const h = window.location.hash;
    if (h.length > 20) void Promise.resolve().then(() => check(window.location.href));
  }, [check]);

  async function matchFile(f: File | undefined) {
    const docs = a?.verdict.proof?.documents ?? [];
    if (!f || !docs.length) return;
    const d = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
    const hex = [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
    const hit = docs.find((x) => x.sha256 === hex);
    setFileNote(hit ? `Yes. This is the exact file the proof covers: ${hit.name}.` : "No. This file is not one the proof covers, or it has been changed since.");
  }

  const p = a?.verdict.proof;
  // A genuine record can still report failures. Green is kept for one with none.
  const open = p?.lines.filter((l) => l.status === "not_confirmed").length ?? 0;
  const caution = a?.verdict.withdrawn || a?.verdict.expired || open > 0;
  return (
    <div className="mt-6">
      <label className="block text-sm font-semibold text-stone-800" htmlFor="proof">Proof link or record</label>
      <textarea id="proof" value={text} onChange={(e) => setText(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-stone-300 bg-white p-3 font-mono text-xs outline-hidden focus:border-brand-600" />
      <button type="button" disabled={busy || !text.trim()} onClick={() => check(text)} className="mt-2 min-h-[44px] rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
        {busy ? "Checking…" : "Check this proof"}
      </button>
      <div aria-live="polite">
        {err && <p className="mt-4 text-sm text-red-700">{err}</p>}
        {a && !a.verdict.ok && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">
            <strong className="block text-base">Not verified</strong>
            <span className="mt-1 block">{WHY[a.verdict.reason ?? "unreadable"]}</span>
          </div>
        )}
        {a?.verdict.ok && p && (
          <article className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <header className={`p-5 ${caution ? "bg-amber-50" : "bg-emerald-50"}`}>
              <p className={`text-sm font-bold ${caution ? "text-amber-900" : "text-emerald-900"}`}>
                {a.verdict.withdrawn ? "Withdrawn by its issuer. Ask for a new one" : a.verdict.expired ? "Genuine, but past its validity date" : open > 0 ? `Genuine record. It reports ${open} ${open === 1 ? "point" : "points"} not confirmed` : "Genuine and unchanged"}
              </p>
              <h2 className="mt-1 text-xl font-bold text-stone-900">{p.title}</h2>
              <p className="mt-1 text-sm text-stone-700">{p.subject}</p>
              <p className="mt-2 text-xs text-stone-600">
                Issued by {a.issuer?.name} on {when(p.issued_at)}{p.expires_at ? ` · valid until ${when(p.expires_at)}` : ""}
              </p>
            </header>
            {a.recomputed && (
              <p className={`border-b border-stone-200 px-5 py-3 text-sm ${a.recomputed.matches ? "text-emerald-900" : "text-amber-900"}`}>{a.recomputed.detail}</p>
            )}
            <dl className="divide-y divide-stone-100">
              {p.lines.map((l, i) => (
                <div key={i} className="grid gap-1 px-5 py-3 text-sm sm:grid-cols-[14rem_1fr]">
                  <dt className="font-semibold text-stone-800">{l.label}</dt>
                  <dd className="text-stone-700">
                    {l.status === "not_confirmed" && <span className="mr-2 font-semibold text-amber-800">Not confirmed.</span>}
                    {l.value}
                    {l.basis && <span className="mt-0.5 block text-xs text-stone-500">{l.basis}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-stone-200 bg-stone-50 p-5 text-sm text-stone-700">
              <h3 className="font-bold text-stone-900">What this proof does not say</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">{p.not_checked.map((n) => <li key={n}>{n}</li>)}</ul>
              {p.documents.length > 0 && (
                <div className="mt-4">
                  <label className="font-semibold text-stone-800" htmlFor="doc">Is a file I have the one it covers?</label>
                  <input id="doc" type="file" onChange={(e) => void matchFile(e.target.files?.[0])} className="mt-1 block w-full text-xs" />
                  <p className="mt-1 text-xs text-stone-500">The file stays on your device.</p>
                  {fileNote && <p className="mt-2 font-semibold">{fileNote}</p>}
                </div>
              )}
              <p className="mt-4 break-all font-mono text-[11px] text-stone-500">{p.id} · key {p.key_id}</p>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
