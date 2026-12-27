"use client";

import { useState } from "react";

export default function JoinButton({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join() {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/workspace/join", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok) { window.location.assign(`/pro/clients?firm=${encodeURIComponent(d.firmId)}`); return; }
      setError(d.error ?? "That did not go through. Try again.");
    } catch { setError("No connection. Try again."); }
    setBusy(false);
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={join} disabled={busy} className="rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? "Joining…" : "Join the team"}</button>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  );
}
