"use client";

import { useState } from "react";
import Link from "next/link";

type Status = { kind: "idle" } | { kind: "busy"; what: string } | { kind: "ok"; text: string } | { kind: "err"; text: string } | { kind: "signin" };

async function readError(res: Response): Promise<string> {
  try {
    const j = await res.json();
    return typeof j?.error === "string" ? j.error : `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

export default function YourData() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const busy = status.kind === "busy";

  async function download() {
    setStatus({ kind: "busy", what: "export" });
    const res = await fetch("/api/account", { cache: "no-store" });
    if (res.status === 401) return setStatus({ kind: "signin" });
    if (!res.ok) return setStatus({ kind: "err", text: `Could not prepare the export: ${await readError(res)}` });
    const body = await res.json();
    const blob = new Blob([JSON.stringify(body.export ?? body, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `taxsense-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus({ kind: "ok", text: "Downloaded. The file holds your profiles, chat, PDF history, API keys (never the secrets) and activity." });
  }

  async function remove() {
    if (!window.confirm("Delete your TaxSense account?\n\nYour data is permanently deleted after 30 days. Signing in again before then cancels the deletion.")) return;
    setStatus({ kind: "busy", what: "delete" });
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.status === 401) return setStatus({ kind: "signin" });
    if (!res.ok) return setStatus({ kind: "err", text: `Could not queue the deletion: ${await readError(res)}` });
    const body = await res.json().catch(() => ({}));
    setStatus({ kind: "ok", text: body.note ?? "Deletion queued. It completes after 30 days; signing in again before then cancels it." });
  }

  async function cancel() {
    setStatus({ kind: "busy", what: "cancel" });
    const res = await fetch("/api/account", { method: "PATCH" });
    if (res.status === 401) return setStatus({ kind: "signin" });
    if (!res.ok) return setStatus({ kind: "err", text: `Could not cancel: ${await readError(res)}` });
    setStatus({ kind: "ok", text: "Any pending deletion is cancelled. Your account stays as it is." });
  }

  return (
    <div className="mt-8 space-y-4">
      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="font-semibold text-stone-800">Download everything</h2>
        <p className="mt-1 text-sm text-stone-600">One JSON file with your saved profiles, chat transcripts, PDF history, API keys and webhooks (without their secrets) and your activity.</p>
        <button onClick={download} disabled={busy} className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {status.kind === "busy" && status.what === "export" ? "Preparing…" : "Download my data"}
        </button>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="font-semibold text-stone-800">Delete my account</h2>
        <p className="mt-1 text-sm text-stone-600">Everything is permanently deleted after a 30-day grace period. Sign in again before then, or cancel here, and nothing is lost.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={remove} disabled={busy} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
            {status.kind === "busy" && status.what === "delete" ? "Queuing…" : "Delete my account"}
          </button>
          <button onClick={cancel} disabled={busy} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:border-brand-600 disabled:opacity-60">
            {status.kind === "busy" && status.what === "cancel" ? "Cancelling…" : "Cancel a pending deletion"}
          </button>
        </div>
      </section>

      {status.kind === "ok" && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{status.text}</p>}
      {status.kind === "err" && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{status.text}</p>}
      {status.kind === "signin" && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Sign in first — this page acts on your own account. <Link href="/signin?next=/account" className="font-semibold underline">Sign in</Link>
        </p>
      )}
    </div>
  );
}
