"use client";

import { useState, useEffect } from "react";
import type { WorkspaceInvite, WorkspaceMember, WorkspaceRole } from "@/lib/workspace/types";

export default function TeamWorkspaceModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invites, setInvites] = useState<WorkspaceInvite[]>([]);
  const [workspaceName, setWorkspaceName] = useState("CA Practice Firm");
  const [plan, setPlan] = useState("Business");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("associate");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  async function loadTeam() {
    try {
      const res = await fetch("/api/workspace/team");
      if (res.ok) {
        const d = await res.json();
        setMembers(d.members || []);
        setInvites(d.invites || []);
        if (d.workspaceName) setWorkspaceName(d.workspaceName);
        if (d.plan) setPlan(d.plan);
      }
    } catch {
      /* best effort */
    }
  }

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch("/api/workspace/team")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        setMembers(d.members || []);
        setInvites(d.invites || []);
        if (d.workspaceName) setWorkspaceName(d.workspaceName);
        if (d.plan) setPlan(d.plan);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  async function handleSendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim() || busy) return;
    setBusy(true);
    setMsg("");
    setIsError(false);

    try {
      const res = await fetch("/api/workspace/team", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const data = await res.json();
      if (res.ok) {
        setMsg(`Invitation sent to ${inviteEmail}!`);
        setInviteEmail("");
        await loadTeam();
      } else {
        setIsError(true);
        setMsg(data.error || "Failed to send invitation.");
      }
    } catch {
      setIsError(true);
      setMsg("Connection error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateRole(memberId: string, role: WorkspaceRole) {
    try {
      const res = await fetch("/api/workspace/team", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memberId, role }),
      });
      if (res.ok) await loadTeam();
    } catch {
      /* best effort */
    }
  }

  async function handleRemoveMember(memberId: string, name: string) {
    if (!window.confirm(`Remove "${name}" from this workspace? They will lose access to all client files.`)) return;
    try {
      const res = await fetch(`/api/workspace/team?memberId=${encodeURIComponent(memberId)}`, {
        method: "DELETE",
      });
      if (res.ok) await loadTeam();
    } catch {
      /* best effort */
    }
  }

  async function handleCancelInvite(inviteId: string) {
    try {
      const res = await fetch(`/api/workspace/team?inviteId=${encodeURIComponent(inviteId)}`, {
        method: "DELETE",
      });
      if (res.ok) await loadTeam();
    } catch {
      /* best effort */
    }
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🏢</span>
              <h2 className="text-lg font-bold text-stone-900">{workspaceName}</h2>
              <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold">
                {plan}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Manage CA partners, senior associates, audit interns, and external reviewers across your client book.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-200"
          >
            ✕ Close
          </button>
        </div>

        {/* Invite Form */}
        <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-900 flex items-center gap-1.5">
            <span>✉️</span> Invite Team Member to Practice
          </h3>

          <form onSubmit={handleSendInvite} className="mt-3 flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="associate@taxpractice.in"
              className="flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-brand-600 focus:outline-hidden"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 focus:border-brand-600 focus:outline-hidden"
            >
              <option value="partner">Partner (Full Admin &amp; Sign-Off)</option>
              <option value="senior_associate">Senior Associate (Compute &amp; Defense)</option>
              <option value="associate">Associate / Intern (Intake &amp; Drafts)</option>
              <option value="reviewer">External Reviewer (Read-Only)</option>
            </select>
            <button
              type="submit"
              disabled={busy || !inviteEmail.trim()}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-700 disabled:opacity-50 transition"
            >
              {busy ? "Inviting…" : "Send Invite →"}
            </button>
          </form>

          {msg && (
            <p className={`mt-2 text-xs font-medium ${isError ? "text-red-600" : "text-emerald-700"}`}>
              {msg}
            </p>
          )}
        </div>

        {/* Active Members Table */}
        <div className="mt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
            Active Team Members ({members.length})
          </h3>

          <div className="overflow-hidden rounded-xl border border-stone-200">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-500 text-[10px] uppercase font-bold tracking-wider">
                  <th className="px-4 py-2.5">Member</th>
                  <th className="py-2.5">Practice Role</th>
                  <th className="py-2.5 text-center">Assigned Clients</th>
                  <th className="py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-stone-50/60">
                    <td className="px-4 py-3 font-semibold text-stone-900">
                      <div>{m.name}</div>
                      <div className="text-[11px] text-stone-500 font-normal">{m.email}</div>
                    </td>
                    <td className="py-3">
                      <select
                        value={m.role}
                        onChange={(e) => handleUpdateRole(m.id, e.target.value as WorkspaceRole)}
                        className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-semibold text-stone-800"
                      >
                        <option value="partner">Partner</option>
                        <option value="senior_associate">Senior Associate</option>
                        <option value="associate">Associate</option>
                        <option value="reviewer">Reviewer</option>
                      </select>
                    </td>
                    <td className="py-3 text-center font-mono font-bold text-stone-700">
                      {m.assignedClientsCount}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold uppercase">
                        {m.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {m.role !== "partner" && (
                        <button
                          onClick={() => handleRemoveMember(m.id, m.name)}
                          className="text-stone-400 hover:text-red-600 font-medium text-xs"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Invites */}
        {invites.length > 0 && (
          <div className="mt-6 pt-4 border-t border-stone-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Pending Invitations ({invites.length})
            </h3>
            <div className="space-y-2">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-stone-800">{inv.email}</span>
                    <span className="ml-2 rounded bg-stone-200 px-1.5 py-0.2 text-[10px] font-bold uppercase text-stone-700">
                      {inv.role.replace("_", " ")}
                    </span>
                    <p className="text-[10px] text-stone-500 mt-0.5">Invited by {inv.invitedBy}</p>
                  </div>
                  <button
                    onClick={() => handleCancelInvite(inv.id)}
                    className="text-xs text-stone-400 hover:text-red-600 font-medium"
                  >
                    Revoke ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
