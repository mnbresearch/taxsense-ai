"use client";

import { useState } from "react";

/** Seals the computation on screen into a link a bank, employer or CA can check, and repeat. */
export default function SealComputation({ profile }: { profile: unknown }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [state, setState] = useState<{ busy?: boolean; url?: string; err?: string; copied?: boolean }>({});

  async function seal() {
    setState({ busy: true });
    try {
      const r = await fetch("/api/proof/compute", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ profile, subject }) });
      const j = await r.json();
      setState(r.ok ? { url: j.url } : { err: j.error ?? "It could not be sealed. Try again." });
    } catch {
      setState({ err: "It could not be sealed. Check your connection and try again." });
    }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 transition hover:border-brand-600">Get a link anyone can check</button>;
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3 text-xs text-stone-700">
      {state.url ? (
        <>
          <p className="font-semibold text-stone-900">Sealed. Whoever opens it sees both regimes and can run the numbers again.</p>
          <input readOnly value={state.url} aria-label="Proof link" onFocus={(e) => e.target.select()} className="mt-2 w-full rounded-md border border-stone-300 px-2 py-1.5 font-mono text-[11px]" />
          <button type="button" className="mt-2 rounded-lg bg-brand-600 px-3 py-2 font-bold text-white" onClick={async () => { try { await navigator.clipboard.writeText(state.url!); setState((s) => ({ ...s, copied: true })); } catch { /* the field is selectable */ } }}>{state.copied ? "Copied" : "Copy the link"}</button>
          <p className="mt-2 text-stone-500">The link contains your income details. Send it only to people who should see them.</p>
        </>
      ) : (
        <>
          <label className="font-semibold text-stone-800">Name to show on it
            <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} className="mt-1 w-full rounded-md border border-stone-300 px-2 py-1.5 font-normal" />
          </label>
          <button type="button" disabled={state.busy} onClick={seal} className="mt-2 rounded-lg bg-brand-600 px-3 py-2 font-bold text-white disabled:opacity-50">{state.busy ? "Sealing…" : "Seal this computation"}</button>
          {state.err && <p role="alert" className="mt-2 text-red-700">{state.err}</p>}
        </>
      )}
    </div>
  );
}
