"use client";

/**
 * Enterprise Client Workbook & Multi-User CA Practice Suite
 * Provides centralized client roster management, bulk status audits,
 * team workspace collaboration, and round-trip workspace synchronization.
 */
import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import AddClientModal from "./AddClientModal";
import TeamWorkspaceModal from "./TeamWorkspaceModal";
import { ROLE_LABEL, type WorkspaceRole } from "@/lib/workspace/types";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

interface ClientRow {
  label: string;
  updated_at: string;
  recommended: "old" | "new" | null;
  tax: number | null;
  income: number | null;
}

interface OpenBook { firm: string | null; name: string | null; role: WorkspaceRole; canSave: boolean; canDelete: boolean; canManage: boolean; assignedOnly: boolean }
interface FirmChoice { id: string; name: string; yours: boolean }

/** The firm in the address bar; null opens your own book, or your only firm's. */
const firmInUrl = () => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("firm"));

export default function Workbook() {
  const [book, setBook] = useState<OpenBook | null>(null);
  const [firms, setFirms] = useState<FirmChoice[]>([]);
  const [items, setItems] = useState<ClientRow[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "locked" | "anonymous" | "failed">("loading");
  const [search, setSearch] = useState("");
  const [regimeFilter, setRegimeFilter] = useState<"all" | "new" | "old">("all");
  const [msg, setMsg] = useState("");

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);

  const read = useCallback(async (firm: string | null, alive: () => boolean = () => true) => {
    try {
      const res = await fetch(`/api/profile/list${firm ? `?firm=${encodeURIComponent(firm)}` : ""}`);
      if (!alive()) return;
      if (res.status === 401) return setStatus("anonymous");
      if (res.status === 402) return setStatus("locked");
      const d = await res.json().catch(() => ({}));
      if (!alive()) return;
      if (!res.ok) { setMsg(d.error ?? "Your clients could not be loaded. Reload the page."); return setStatus("failed"); }
      setItems(d.items ?? []);
      setBook(d.book ?? null);
      setFirms(d.firms ?? []);
      setStatus("ok");
    } catch {
      if (alive()) { setMsg("No connection. Check your internet and reload the page."); setStatus("failed"); }
    }
  }, []);
  const load = useCallback(() => read(book?.firm ?? firmInUrl()), [read, book]);

  useEffect(() => {
    let on = true;
    const t = setTimeout(() => void read(firmInUrl(), () => on), 0);
    return () => { on = false; clearTimeout(t); };
  }, [read]);

  function openBook(firm: string) {
    window.history.replaceState(null, "", firm ? `?firm=${encodeURIComponent(firm)}` : window.location.pathname);
    setStatus("loading"); setMsg("");
    void read(firm || null);
  }
  const inFirm = book?.firm ? `&firm=${encodeURIComponent(book.firm)}` : "";

  async function removeClient(label: string) {
    if (!window.confirm(`Permanently remove client "${label}" from your practice workbook? This deletes their saved profile and cannot be undone.`)) return;
    const res = await fetch(`/api/profile?label=${encodeURIComponent(label)}${inFirm}`, { method: "DELETE" });
    if (res.ok) await load();
    else setMsg((await res.json().catch(() => ({})))?.error ?? "Delete failed");
  }

  // Export roster to CSV
  function handleExportCsv() {
    if (!items || items.length === 0) return;
    const headers = ["Client / Entity Name", "Recommended Regime", "Gross Income (INR)", "Computed Tax (INR)", "Last Updated"];
    const rows = items.map((c) => [
      `"${c.label.replace(/"/g, '""')}"`,
      c.recommended ? c.recommended.toUpperCase() : "PENDING",
      c.income ?? 0,
      c.tax ?? 0,
      `"${new Date(c.updated_at).toLocaleDateString("en-IN")}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `TaxSense_Client_Roster_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Filtered clients list
  const filteredClients = useMemo(() => {
    if (!items) return [];
    return items.filter((c) => {
      const matchesSearch = !search.trim() || c.label.toLowerCase().includes(search.toLowerCase());
      const matchesRegime = regimeFilter === "all" || c.recommended === regimeFilter;
      return matchesSearch && matchesRegime;
    });
  }, [items, search, regimeFilter]);

  // Statistics
  const totalTax = useMemo(() => items?.reduce((acc, c) => acc + (c.tax ?? 0), 0) ?? 0, [items]);
  const newRegimeCount = useMemo(() => items?.filter((c) => c.recommended === "new").length ?? 0, [items]);
  const oldRegimeCount = useMemo(() => items?.filter((c) => c.recommended === "old").length ?? 0, [items]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 text-stone-900">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <Link href="/professional" className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
            ← Professional &amp; Practice Suite
          </Link>
          <div className="flex items-center gap-2.5 mt-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              Client Workbook &amp; Practice Roster
            </h1>
            <span className="rounded-full bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              AY 2026-27 Practice Book
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-stone-600 max-w-2xl leading-relaxed">
            Multi-client tax management for chartered accountants and tax lawyers. Open any client in the workspace, compute both regimes live, and return with synced positions.
          </p>
        </div>

        {/* Global Practice Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {firms.some((f) => !f.yours) && (
            <label className="text-xs font-semibold text-stone-600">
              <span className="sr-only">Client book</span>
              <select value={book?.firm ?? ""} onChange={(e) => openBook(e.target.value)} className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs font-bold text-stone-800">
                {(firms.some((f) => f.yours) || !book?.firm) && <option value="">My own clients</option>}
                {firms.filter((f) => !f.yours).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </label>
          )}
          {status === "ok" && <Link href={`/pro/due${book?.firm ? `?firm=${encodeURIComponent(book.firm)}` : ""}`} className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-700 shadow-xs hover:border-brand-600 hover:text-brand-700 transition">Due dates</Link>}
          {(!book || book.canManage) && status === "ok" && <button
            onClick={() => setTeamModalOpen(true)}
            className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-700 shadow-xs hover:border-brand-600 hover:text-brand-700 transition flex items-center gap-1.5"
          >
            <span>👥</span> Team Workspace
          </button>}
          {status === "ok" && book?.canSave !== false && <button
            onClick={() => setAddModalOpen(true)}
            className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-brand-700 transition flex items-center gap-1.5"
          >
            <span>+</span> Add Client Profile
          </button>}
        </div>
      </header>

      {status === "loading" && (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-stone-400">
          <span className="text-2xl block mb-2">⚡</span>
          Loading your client book…
        </div>
      )}

      {status === "failed" && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {msg}{" "}
          <button type="button" onClick={() => openBook("")} className="font-bold underline underline-offset-2">Open my own clients</button>
        </div>
      )}

      {status === "anonymous" && (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-600 shadow-xs">
          <h2 className="text-base font-bold text-stone-900 mb-1">Sign In to Access Practice Workbook</h2>
          <p className="text-xs text-stone-500 max-w-md mx-auto mb-4">
            Please sign in with your practice account to load and manage client records.
          </p>
          <Link
            href="/login?next=/pro/clients"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-700 inline-block"
          >
            Sign In with Practice Email →
          </Link>
        </div>
      )}

      {status === "locked" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-8 text-center max-w-xl mx-auto shadow-xs">
          <div className="text-3xl">🔒</div>
          <h2 className="mt-2 text-base font-bold text-stone-900">Client Workbook is a Business Feature</h2>
          <p className="mt-1 text-xs text-stone-600 leading-relaxed">
            Unlimited client profiles, per-client regime calls and liabilities, and the full workspace round trip —
            built for practitioners running a book, not a single return.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href="/pricing"
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-700 shadow-xs"
            >
              Get Business Plan — ₹999/mo →
            </Link>
          </div>
        </div>
      )}

      {status === "ok" && (
        <div className="space-y-6">
          {book?.firm && (
            <p className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-700">
              You are in <strong>{book.name}</strong> as {ROLE_LABEL[book.role].name}: {ROLE_LABEL[book.role].can}.{book.assignedOnly ? " You see the clients assigned to you." : ""}
            </p>
          )}
          {/* Practice Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                Total Clients
              </span>
              <span className="text-2xl font-black text-stone-900 mt-1 block">
                {items?.length ?? 0}
              </span>
              <span className="text-[11px] text-stone-400 mt-0.5 block">Managed in Practice</span>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                Total Tax Managed
              </span>
              <span className="text-2xl font-black text-emerald-700 mt-1 block">
                {inr(totalTax)}
              </span>
              <span className="text-[11px] text-stone-400 mt-0.5 block">Across all clients</span>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                New Regime Calls
              </span>
              <span className="text-2xl font-black text-brand-700 mt-1 block">
                {newRegimeCount}
              </span>
              <span className="text-[11px] text-stone-400 mt-0.5 block">Sec. 115BAC Preferred</span>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                Old Regime Calls
              </span>
              <span className="text-2xl font-black text-stone-700 mt-1 block">
                {oldRegimeCount}
              </span>
              <span className="text-[11px] text-stone-400 mt-0.5 block">Deduction-heavy files</span>
            </div>
          </div>

          {/* Search, Filter & Quick Actions Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-xs">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clients by name, label, or entity..."
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2 pl-9 text-xs text-stone-900 placeholder-stone-400 focus:border-brand-600 focus:outline-hidden"
              />
              <span className="absolute left-3 top-2.5 text-stone-400 text-xs">🔍</span>
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-2.5 text-xs text-stone-400 hover:text-stone-600"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Pills & Export */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <div className="flex rounded-lg bg-stone-100 p-0.5 text-xs font-medium">
                <button
                  onClick={() => setRegimeFilter("all")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    regimeFilter === "all" ? "bg-white text-stone-900 font-bold shadow-xs" : "text-stone-600"
                  }`}
                >
                  All ({items?.length ?? 0})
                </button>
                <button
                  onClick={() => setRegimeFilter("new")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    regimeFilter === "new" ? "bg-white text-stone-900 font-bold shadow-xs" : "text-stone-600"
                  }`}
                >
                  New ({newRegimeCount})
                </button>
                <button
                  onClick={() => setRegimeFilter("old")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    regimeFilter === "old" ? "bg-white text-stone-900 font-bold shadow-xs" : "text-stone-600"
                  }`}
                >
                  Old ({oldRegimeCount})
                </button>
              </div>

              <button
                onClick={handleExportCsv}
                disabled={!items || items.length === 0}
                className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-brand-600 transition flex items-center gap-1 disabled:opacity-50"
                title="Export entire client roster to CSV"
              >
                <span>📥</span> Export CSV
              </button>
            </div>
          </div>

          {msg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-center justify-between">
              <span>{msg}</span>
              <button onClick={() => setMsg("")} className="font-bold text-stone-400 hover:text-stone-600">✕</button>
            </div>
          )}

          {/* Client Table */}
          {filteredClients.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center text-xs text-stone-500 shadow-xs">
              <span className="text-3xl block mb-2">🗂️</span>
              <h3 className="text-sm font-bold text-stone-800">No client profiles found</h3>
              <p className="mt-1 text-stone-400">
                {search ? "No clients match your search query." : book?.canSave === false || book?.assignedOnly ? "No client has been given to you yet. Ask a partner." : "Add your first client profile to get started."}
              </p>
              {book?.canSave !== false && <button
                onClick={() => setAddModalOpen(true)}
                className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
              >
                + Add Client Profile
              </button>}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-stone-50/80 border-b border-stone-200 text-stone-500 text-[10px] uppercase font-bold tracking-wider">
                    <th className="px-5 py-3">Client / Entity</th>
                    <th className="py-3">Optimal Regime</th>
                    <th className="py-3 text-right">Gross Income</th>
                    <th className="py-3 text-right">Computed Tax</th>
                    <th className="py-3 text-right">Last Verified</th>
                    <th className="px-5 py-3 text-right">Workspace Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredClients.map((c) => (
                    <tr key={c.label} className="hover:bg-stone-50/60 transition">
                      <td className="px-5 py-3.5 font-bold text-stone-900">
                        <div className="flex items-center gap-2">
                          <span>👤</span>
                          <span className="truncate max-w-xs">{c.label}</span>
                        </div>
                      </td>

                      <td className="py-3.5">
                        {c.recommended ? (
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              c.recommended === "new"
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                : "bg-stone-100 text-stone-700 border border-stone-200"
                            }`}
                          >
                            {c.recommended === "new" ? "New Regime" : "Old Regime"}
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 text-right font-mono text-stone-600">
                        {c.income != null ? inr(c.income) : "—"}
                      </td>

                      <td className="py-3.5 text-right font-mono font-bold text-stone-900">
                        {c.tax != null ? inr(c.tax) : "—"}
                      </td>

                      <td className="py-3.5 text-right text-stone-400 font-mono text-[11px]">
                        {new Date(c.updated_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <Link
                          href={`/app?client=${encodeURIComponent(c.label)}${inFirm}`}
                          className="rounded-lg bg-brand-50 border border-brand-200 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100 transition inline-flex items-center gap-1"
                        >
                          Open in Workspace ↗
                        </Link>
                        {book?.canDelete !== false && <button
                          onClick={() => removeClient(c.label)}
                          title="Permanently remove client"
                          className="ml-3 text-xs text-stone-400 hover:text-red-600 transition p-1"
                        >
                          ✕
                        </button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between text-xs text-stone-400 pt-2 border-t border-stone-100">
            <p>
              Only you and the people in your team can open these clients, each by their role.
            </p>
            <div className="flex gap-4">
              <Link href="/tools/interest" className="hover:text-brand-700 underline">
                Section 234 Interest Engine
              </Link>
              <Link href="/tools/notices" className="hover:text-brand-700 underline">
                AI Notice Defense Studio
              </Link>
              <Link href="/tools/corporate-tax" className="hover:text-brand-700 underline">
                Corporate MAT Simulator
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      <AddClientModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onClientAdded={load}
        firm={book?.firm ?? null}
      />

      {/* Team Workspace Modal */}
      <TeamWorkspaceModal
        isOpen={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        firm={book?.firm ?? null}
      />
    </main>
  );
}
