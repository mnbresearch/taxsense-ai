"use client";

import { useCallback, useEffect, useState } from "react";
import { ROLES, ROLE_LABEL, type WorkspaceInvite, type WorkspaceMember, type WorkspaceRole } from "@/lib/workspace/types";

interface Team { firm: { id: string; name: string }; members: WorkspaceMember[]; invites: WorkspaceInvite[]; clients: string[] }

/** The firm's people: invite, change a role, choose their clients, remove. */
export default function TeamWorkspaceModal({ isOpen, onClose, firm }: { isOpen: boolean; onClose: () => void; firm: string | null }) {
  const [team, setTeam] = useState<Team | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("associate");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ bad: boolean; text: string; link?: string } | null>(null);
  const [choosing, setChoosing] = useState<{ id: string; picked: string[] } | null>(null);

  const load = useCallback(async (alive: () => boolean = () => true) => {
    const res = await fetch(`/api/workspace/team${firm ? `?firm=${encodeURIComponent(firm)}` : ""}`).catch(() => null);
    const d = await res?.json().catch(() => null);
    if (!alive()) return;
    if (!res?.ok || !d) return setNote({ bad: true, text: d?.error ?? "Your team could not be loaded. Close this and try again." });
    setTeam(d); setName(d.firm.name);
  }, [firm]);

  useEffect(() => {
    if (!isOpen) return;
    let on = true;
    const t = setTimeout(() => void load(() => on), 0);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => { on = false; clearTimeout(t); window.removeEventListener("keydown", esc); };
  }, [isOpen, load, onClose]);

  /** One path for every change, so none can fail without a word. */
  async function send(method: "POST" | "PATCH" | "DELETE", what: Record<string, unknown>, done: string): Promise<boolean> {
    if (!team) return false;
    setBusy(true); setNote(null);
    try {
      const url = method === "DELETE" ? `/api/workspace/team?${new URLSearchParams({ firm: team.firm.id, ...(what as Record<string, string>) })}` : "/api/workspace/team";
      const res = await fetch(url, method === "DELETE" ? { method } : { method, headers: { "content-type": "application/json" }, body: JSON.stringify({ firm: team.firm.id, ...what }) });
      const d = await res.json().catch(() => ({}));
      setNote(res.ok ? { bad: false, text: d.message ?? done, link: d.link } : { bad: true, text: d.error ?? "That did not go through. Try again." });
      await load();
      return res.ok;
    } catch {
      setNote({ bad: true, text: "No connection. Try again." });
      return false;
    } finally { setBusy(false); }
  }

  if (!isOpen) return null;
  const field = "rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-brand-600";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Your team" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="text-lg font-bold">{team?.firm.name ?? "Your team"}</h2>
            <p className="mt-0.5 text-xs text-stone-500">Everyone here works in the firm&rsquo;s client book. Their own tax profile stays private to them.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-200">Close</button>
        </div>

        {note && (
          <div role={note.bad ? "alert" : "status"} className={`mt-4 rounded-xl border p-3 text-xs ${note.bad ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
            <p>{note.text}</p>
            {note.link && (
              <div className="mt-2 flex gap-2">
                <input readOnly value={note.link} aria-label="Invitation link" onFocus={(e) => e.target.select()} className={`flex-1 ${field}`} />
                <button type="button" onClick={() => void navigator.clipboard?.writeText(note.link!)} className="rounded-xl border border-stone-300 bg-white px-3 text-xs font-bold text-stone-800">Copy link</button>
              </div>
            )}
          </div>
        )}
        {!team && !note && <p className="py-10 text-center text-xs text-stone-500">Loading your team…</p>}

        {team && (<>
          <form className="mt-5 flex flex-col gap-2 rounded-xl border border-brand-200 bg-brand-50/50 p-4 sm:flex-row sm:items-end"
            onSubmit={async (e) => { e.preventDefault(); if (await send("POST", { email, role }, "Invitation ready.")) setEmail(""); }}>
            <label className="flex-1 text-xs font-semibold text-stone-700">Invite by email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="associate@yourfirm.in" className={`mt-1 w-full font-normal ${field}`} /></label>
            <label className="text-xs font-semibold text-stone-700">As
              <select value={role} onChange={(e) => setRole(e.target.value as WorkspaceRole)} className={`mt-1 w-full ${field}`}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r].name}: {ROLE_LABEL[r].can}</option>)}
              </select></label>
            <button type="submit" disabled={busy || !email.trim()} className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50">{busy ? "Working…" : "Send invite"}</button>
          </form>

          <h3 className="mt-6 text-sm font-bold">People ({team.members.length})</h3>
          <ul className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200">
            {team.members.map((m) => (
              <li key={m.id} className="px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{m.name}{m.isYou ? " (you)" : ""}</p>
                    <p className="truncate text-stone-500">{m.email}</p>
                  </div>
                  {m.isOwner ? <span className="font-semibold text-stone-600">Owner</span> : (
                    <div className="flex flex-wrap items-center gap-2">
                      <select aria-label={`Role of ${m.name}`} value={m.role} disabled={busy} onChange={(e) => void send("PATCH", { memberId: m.id, role: e.target.value }, `${m.name} is now ${ROLE_LABEL[e.target.value as WorkspaceRole].name}.`)} className={field}>
                        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r].name}</option>)}
                      </select>
                      {m.role !== "partner" && (
                        <button type="button" onClick={() => setChoosing(choosing?.id === m.id ? null : { id: m.id, picked: m.assignedClients })} aria-expanded={choosing?.id === m.id} className="rounded-xl border border-stone-300 px-3 py-2 font-semibold hover:border-brand-600">
                          {m.assignedClients.length ? `${m.assignedClients.length} clients` : "All clients"}
                        </button>
                      )}
                      <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Remove ${m.name}? They lose access to the firm's clients at once.`)) void send("DELETE", { memberId: m.id }, `${m.name} was removed.`); }} className="px-2 py-2 font-semibold text-stone-500 hover:text-red-700">Remove</button>
                    </div>
                  )}
                </div>
                {choosing?.id === m.id && (
                  <fieldset className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
                    <legend className="px-1 font-semibold">Clients {m.name} can open</legend>
                    <p className="text-stone-500">Choose none to give them every client.</p>
                    <div className="mt-2 grid max-h-44 gap-1 overflow-y-auto sm:grid-cols-2">
                      {team.clients.map((c) => (
                        <label key={c} className="flex items-center gap-2 py-1">
                          <input type="checkbox" checked={choosing.picked.includes(c)} onChange={(e) => setChoosing({ id: m.id, picked: e.target.checked ? [...choosing.picked, c] : choosing.picked.filter((x) => x !== c) })} />
                          <span className="truncate">{c}</span>
                        </label>
                      ))}
                      {!team.clients.length && <p className="text-stone-500">The firm has no clients yet.</p>}
                    </div>
                    <button type="button" disabled={busy} onClick={async () => { if (await send("PATCH", { memberId: m.id, clients: choosing.picked }, "Clients saved.")) setChoosing(null); }} className="mt-3 rounded-xl bg-brand-600 px-4 py-2 font-bold text-white disabled:opacity-50">Save clients</button>
                  </fieldset>
                )}
              </li>
            ))}
          </ul>

          {team.invites.length > 0 && (<>
            <h3 className="mt-6 text-sm font-bold">Waiting to join ({team.invites.length})</h3>
            <ul className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200">
              {team.invites.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                  <span><span className="font-semibold">{i.email}</span> <span className="text-stone-500">{ROLE_LABEL[i.role].name}, link open until {new Date(i.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></span>
                  <button type="button" disabled={busy} onClick={() => void send("DELETE", { inviteId: i.id }, "Invitation withdrawn.")} className="font-semibold text-stone-500 hover:text-red-700">Withdraw</button>
                </li>
              ))}
            </ul>
          </>)}

          <form className="mt-6 flex items-end gap-2 border-t border-stone-100 pt-4" onSubmit={(e) => { e.preventDefault(); void send("PATCH", { name }, "Name saved."); }}>
            <label className="flex-1 text-xs font-semibold text-stone-700">Firm name
              <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className={`mt-1 w-full font-normal ${field}`} /></label>
            <button type="submit" disabled={busy || name.trim().length < 2 || name === team.firm.name} className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-bold disabled:opacity-50">Save name</button>
          </form>
        </>)}
      </div>
    </div>
  );
}
