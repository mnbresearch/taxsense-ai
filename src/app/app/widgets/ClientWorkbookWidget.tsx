"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";

interface RosterClient {
  label: string;
  updated_at: string;
  recommended: "old" | "new" | null;
  tax: number | null;
  income: number | null;
}

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function ClientWorkbookWidget() {
  const [clients, setClients] = useState<RosterClient[]>([]);
  const [search, setSearch] = useState("");
  const [firm, setFirm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/profile/list")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.items)) setClients(d.items);
        if (d?.book?.firm) setFirm(d.book.firm);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => c.label.toLowerCase().includes(q));
  }, [clients, search]);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 font-bold text-sm">
              🗂️
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Practice Client Roster</h3>
              <p className="text-[11px] text-stone-400">Live multi-client workbook &amp; instant workspace switch</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter client..."
              className="rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1 text-xs text-white placeholder-stone-500 w-36 focus:border-indigo-500 focus:outline-hidden"
            />
            <Link
              href="/pro/clients"
              className="rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 text-[10px] font-bold hover:bg-indigo-500/20"
            >
              Manage Roster ({clients.length})
            </Link>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto max-h-60">
          {loading ? (
            <p className="text-xs text-stone-400 py-4">Loading practice roster…</p>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-stone-500 py-4">No matching client profiles found.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-800 text-stone-500 text-[10px] uppercase font-bold tracking-wider">
                  <th className="pb-2">Client / Entity</th>
                  <th className="pb-2">Regime</th>
                  <th className="pb-2 text-right">Income</th>
                  <th className="pb-2 text-right">Computed Tax</th>
                  <th className="pb-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/60">
                {filtered.map((c) => (
                  <tr key={c.label} className="hover:bg-stone-800/30">
                    <td className="py-2.5 pr-2 font-medium text-stone-200">{c.label}</td>
                    <td className="py-2.5 pr-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          c.recommended === "new"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {c.recommended ?? "Pending"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-2 text-right font-mono text-stone-400">
                      {c.income != null ? inr(c.income) : "—"}
                    </td>
                    <td className="py-2.5 pr-2 text-right font-mono font-bold text-stone-200">
                      {c.tax != null ? inr(c.tax) : "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      <Link
                        href={`/app?client=${encodeURIComponent(c.label)}${firm ? `&firm=${encodeURIComponent(firm)}` : ""}`}
                        className="rounded-md bg-brand-600/30 border border-brand-500/40 px-2 py-1 text-[11px] font-bold text-brand-300 hover:bg-brand-600/50 transition"
                      >
                        Open ↗
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <span className="text-[11px] text-stone-500">Each person in your team sees what their role allows.</span>
        <div className="flex items-center gap-2">
          <Link
            href="/tools/bulk-compute"
            className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-1.5 text-xs font-semibold text-stone-300 hover:text-white transition"
          >
            Batch CSV ⚡
          </Link>
          <Link
            href="/pro/clients"
            className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
          >
            Add Client + Team +
          </Link>
        </div>
      </div>
    </div>
  );
}
