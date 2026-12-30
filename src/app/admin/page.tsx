"use client";

/** Admin dashboard (Session 5) — aggregates only; raw financial data never leaves RLS. */
import { useEffect, useState } from "react";
import Link from "next/link";
import AdminPlatform from "./AdminPlatform";
import { SignInForm } from "../app/Account";

export default function AdminPage() {
  const [data, setData] = useState<any>(null);
  const [leads, setLeads] = useState<any[] | null>(null);
  const [err, setErr] = useState<string>("");
  const [errEmail, setErrEmail] = useState<string | null>(null);
  const [emails, setEmails] = useState<any[] | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [suppressions, setSuppressions] = useState<any[]>([]);
  const [traffic, setTraffic] = useState<any>(null);
  const [activeTpl, setActiveTpl] = useState<string | null>(null);
  function loadTemplates() {
    fetch("/api/admin/emails/templates")
      .then((r) => r.json())
      .then((d) => !d.error && setTemplates(d.templates ?? []))
      .catch(() => {});
  }
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sendMsg, setSendMsg] = useState("");
  const [ops, setOps] = useState<any>(null);
  const [subs, setSubs] = useState<any[] | null>(null);

  function loadSubs() {
    fetch("/api/admin/reminders")
      .then((r) => r.json())
      .then((d) => !d.error && setSubs(d.subs ?? []))
      .catch(() => {});
  }

  async function deactivateSub(email: string) {
    if (!window.confirm(`Stop deadline reminders for ${email}?`)) return;
    await fetch(`/api/admin/reminders?email=${encodeURIComponent(email)}`, { method: "DELETE" }).catch(() => {});
    loadSubs();
  }

  function loadLeads() {
    fetch("/api/admin/access-requests")
      .then((r) => r.json())
      .then((d) => !d.error && setLeads(d.leads ?? []))
      .catch(() => {});
  }

  async function setPlan(email: string, plan: string) {
    const res = await fetch(`/api/admin/access-requests?email=${encodeURIComponent(email)}&action=setPlan&plan=${encodeURIComponent(plan)}`, { method: "PATCH" });
    if (!res.ok) window.alert((await res.json().catch(() => ({})))?.error ?? "plan change failed");
    loadLeads();
  }

  async function revokeAccess(email: string) {
    if (!window.confirm(`REVOKE access for ${email}?\n\nTheir paid features lock immediately (billing record becomes a lead again). No email is sent.`)) return;
    const res = await fetch(`/api/admin/access-requests?email=${encodeURIComponent(email)}&action=revoke`, { method: "PATCH" });
    if (!res.ok) window.alert((await res.json().catch(() => ({})))?.error ?? "revoke failed");
    loadLeads();
  }

  async function activateLead(email: string) {
    if (!window.confirm(`Mark ${email} as PAID & ACTIVE?\n\nThis sends them the activation email immediately.`)) return;
    await fetch(`/api/admin/access-requests?email=${encodeURIComponent(email)}`, { method: "PATCH" }).catch(() => {});
    loadLeads();
    loadEmails();
  }

  async function deleteLead(email: string) {
    if (!window.confirm(`Remove ${email} from the access-request list?`)) return;
    await fetch(`/api/admin/access-requests?email=${encodeURIComponent(email)}`, { method: "DELETE" }).catch(() => {});
    loadLeads();
  }

  function loadEmails() {
    loadTemplates();
    fetch("/api/admin/traffic").then((r) => r.json()).then((d) => !d.error && setTraffic(d)).catch(() => {});
    fetch("/api/admin/emails")
      .then((r) => r.json())
      .then((d) => { if (!d.error) { setEmails(d.emails ?? []); setSuppressions(d.suppressions ?? []); } })
      .catch(() => {});
  }

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((d) => (d.error ? (setErr(d.error), setErrEmail(d.email ?? null)) : setData(d)))
      .catch((e) => setErr(String(e)));
    loadLeads();
    loadEmails();
    loadSubs();
    fetch("/api/admin/ops")
      .then((r) => r.json())
      .then((d) => !d.error && setOps(d))
      .catch(() => {});
  }, []);

  async function saveTemplate() {
    if (!subject.trim() || !body.trim()) { setSendMsg("Write the subject and body first, then save."); return; }
    const name = window.prompt("Template name (existing name = overwrite):", activeTpl ?? "");
    if (!name?.trim()) return;
    const res = await fetch("/api/admin/emails/templates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name.trim(), subject, body }),
    });
    const d = await res.json();
    setSendMsg(res.ok ? `✓ Template "${d.name}" saved` : d.error ?? "save failed");
    if (res.ok) { setActiveTpl(d.name); loadTemplates(); }
  }

  function applyTemplate(t: any) {
    setSubject(t.subject);
    setBody(t.body);
    setActiveTpl(t.name);
    setSendMsg(`Template "${t.name}" loaded — sends will be tracked under it.`);
  }

  async function deleteTemplate(name: string) {
    if (!window.confirm(`Delete template "${name}"? Past analytics keep the name.`)) return;
    await fetch(`/api/admin/emails/templates?name=${encodeURIComponent(name)}`, { method: "DELETE" });
    if (activeTpl === name) setActiveTpl(null);
    loadTemplates();
  }

  async function sendTest() {
    if (!subject.trim() || !body.trim()) { setSendMsg("Write the subject and body first."); return; }
    setSending(true);
    setSendMsg("");
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subject: `[TEST] ${subject}`, body, recipients: ["mridulnanda2004@gmail.com"], templateName: activeTpl ?? undefined }),
      });
      const d = await res.json();
      setSendMsg(res.ok ? "🧪 Test sent to your inbox — check it before the real send." : d.error ?? "test failed");
    } catch (e: any) {
      setSendMsg(e.message ?? "test failed");
    } finally {
      setSending(false);
    }
  }

  async function sendCampaign() {
    const recipients = to.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
    if (recipients.length === 0 || !subject.trim() || !body.trim()) {
      setSendMsg("Fill recipients, subject and body first.");
      return;
    }
    if (!window.confirm(`Send this email to ${recipients.length} recipient${recipients.length > 1 ? "s" : ""}?`)) return;
    setSending(true);
    setSendMsg("");
    try {
      const res = await fetch("/api/admin/emails", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ subject, body, recipients, templateName: activeTpl ?? undefined }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "send failed");
      setSendMsg(`✓ Sent ${d.sent}${d.failed ? ` · ${d.failed} failed` : ""}`);
      if (d.sent > 0) { setSubject(""); setBody(""); }
      loadEmails();
    } catch (e: any) {
      setSendMsg(e.message ?? "send failed");
    } finally {
      setSending(false);
    }
  }

  const s = data?.stats ?? {};
  const cards: [string, any][] = [
    ["Users", s.users],
    ["Tax profiles", s.profiles],
    ["Computed profiles", s.computed],
    ["Chat messages", s.messages],
    ["PDFs generated", s.pdfs],
    ["Signups (7d)", s.signups_7d],
    ["Pending deletions", s.pending_deletions],
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin dashboard</h1>
          <p className="text-sm text-stone-500">
            Aggregates only — user financial data stays behind row-level security.
            {data?.mode === "demo" && " (Demo mode: connect Supabase for live metrics.)"}
          </p>
        </div>
        <Link href="/app" className="text-sm text-brand-700 hover:underline">← Back to app</Link>
      </header>

      {err === "signin_required" && (
        <div className="max-w-sm rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="text-base font-bold text-stone-800">Sign in to the admin dashboard</h2>
          <p className="mt-1 text-sm text-stone-500">Use the email listed in ADMIN_EMAILS. We&apos;ll email you a one-time code.</p>
          <SignInForm onSignedIn={() => window.location.reload()} />
        </div>
      )}
      {err === "forbidden" && (
        <div className="max-w-sm rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>
            {errEmail ? <>You&apos;re signed in as <strong>{errEmail}</strong>, which</> : "This account"} isn&apos;t on the
            ADMIN_EMAILS list. Sign in with the admin email instead:
          </p>
          <SignInForm onSignedIn={() => window.location.reload()} />
        </div>
      )}
      {err && err !== "signin_required" && err !== "forbidden" && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{err}</div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {cards.map(([label, v]) => (
              <div key={label} className="rounded-xl border border-stone-200 bg-white p-5">
                <div className="text-3xl font-bold text-brand-700">{v ?? 0}</div>
                <div className="mt-1 text-xs uppercase tracking-wide text-stone-500">{label}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold">Regime recommendations</h2>
            {s.regime_split && Object.keys(s.regime_split).length > 0 ? (
              <div className="mt-3 flex gap-6">
                {Object.entries(s.regime_split).map(([k, v]) => (
                  <div key={k}>
                    <span className="text-2xl font-bold">{String(v)}</span>
                    <span className="ml-2 text-sm text-stone-500">{k} regime</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-stone-500">No computed profiles yet.</p>
            )}
          </div>

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Access requests {leads && <span className="ml-1 rounded-sm bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{leads.length}</span>}</h2>
              {leads && leads.length > 0 && (
                <button
                  onClick={() => {
                    const csv = "email,name,phone,plan,source,created_at\n" + leads.map((l) => [l.email, l.name ?? "", l.phone ?? "", l.plan ?? "", l.source, l.created_at].join(",")).join("\n");
                    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
                    const a = document.createElement("a"); a.href = url; a.download = "taxsense-access-requests.csv"; a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="text-xs text-brand-700 underline"
                >
                  Export CSV
                </button>
              )}
              {leads && leads.length > 0 && (
                <button
                  onClick={() => {
                    const all = Array.from(new Set(leads.map((l) => String(l.email).toLowerCase()))).join(", ");
                    navigator.clipboard?.writeText(all);
                  }}
                  className="ml-3 text-xs text-brand-700 underline"
                  title="Copy every lead email, comma-separated — paste straight into the composer"
                >
                  📋 Copy emails
                </button>
              )}
            </div>
            {leads && leads.length > 1 && (() => {
              const days: string[] = [];
              for (let i = 13; i >= 0; i--) {
                const d = new Date(); d.setDate(d.getDate() - i);
                days.push(d.toLocaleDateString("en-CA"));
              }
              const counts = days.map((day) => leads.filter((l) => new Date(l.created_at).toLocaleDateString("en-CA") === day).length);
              const max = Math.max(...counts, 1);
              return (
                <div className="mt-3 flex h-12 items-end gap-1" title="Leads per day, last 14 days">
                  {counts.map((c, i) => (
                    <div key={i} className="flex-1 rounded-t bg-brand-600/80" style={{ height: `${Math.max((c / max) * 100, c > 0 ? 12 : 4)}%`, opacity: c > 0 ? 1 : 0.25 }} title={`${days[i]}: ${c}`} />
                  ))}
                </div>
              );
            })()}
            {!leads || leads.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">No access requests yet — they appear here the moment someone signs up on the landing page.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-stone-400">
                    <th className="py-1 font-medium">Email</th>
                    <th className="font-medium">Name</th>
                    <th className="font-medium">Phone</th>
                    <th className="font-medium">Plan</th>
                    <th className="font-medium">Source</th>
                    <th className="text-right font-medium">When</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {leads.slice(0, 50).map((l, i) => (
                    <tr key={i} className="border-t border-stone-100">
                      <td className="py-1.5 font-medium">{l.email}</td>
                      <td className="text-stone-600">{l.name ?? "—"}</td>
                      <td className="text-stone-600">
                        {l.phone
                          ? <a href={`tel:${String(l.phone).replace(/[^+\d]/g, "")}`} className="font-semibold text-brand-700 hover:underline" title="Tap to call">📞 {l.phone}</a>
                          : "—"}
                      </td>
                      <td className="text-stone-600">
                        <span className="flex items-center gap-1.5">
                          {l.status === "active" && <span className="rounded-sm bg-green-100 px-1.5 py-0.5 text-xs font-bold text-green-700">✓ ACTIVE</span>}
                          <select
                            value={l.plan ?? ""}
                            onChange={(e) => setPlan(l.email, e.target.value)}
                            title="Change plan — takes effect immediately for active users"
                            className="rounded-sm border border-stone-200 bg-white px-1 py-0.5 text-xs text-stone-700 outline-hidden hover:border-brand-600"
                          >
                            <option value="">no plan</option>
                            <option value="Pro (₹399/mo or ₹3,999/yr)">Pro</option>
                            <option value="Business (₹999/mo or ₹9,999/yr)">Business</option>
                            <option value="Concierge (₹2,499/mo or ₹24,999/yr)">Concierge</option>
                            <option value="Filed For You (₹4,999/return)">Filed For You</option>
                            {l.plan && !["Pro (₹399/mo or ₹3,999/yr)", "Business (₹999/mo or ₹9,999/yr)", "Concierge (₹2,499/mo or ₹24,999/yr)", "Filed For You (₹4,999/return)"].includes(l.plan) && (
                              <option value={l.plan}>{l.plan}</option>
                            )}
                          </select>
                        </span>
                      </td>
                      <td className="text-stone-500">{l.source}</td>
                      <td className="text-right text-xs text-stone-500">
                        {new Date(l.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="whitespace-nowrap pl-2 text-right">
                        {l.status !== "active" ? (
                          <button onClick={() => activateLead(l.email)} title="Mark paid & activate (sends email)" className="mr-2 rounded-sm bg-green-600 px-2 py-0.5 text-xs font-bold text-white hover:bg-green-700">₹ Paid</button>
                        ) : (
                          <button onClick={() => revokeAccess(l.email)} title="Revoke access — locks paid features immediately" className="mr-2 rounded-sm bg-amber-500 px-2 py-0.5 text-xs font-bold text-white hover:bg-amber-600">Revoke</button>
                        )}
                        <button onClick={() => deleteLead(l.email)} title="Remove lead" className="text-xs text-stone-400 hover:text-red-600">✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold">Compose email</h2>
            <p className="mt-1 text-xs text-stone-500">
              Sends live via Resend from <code>hello@updates.mnbresearch.com</code>. Use <code>{"{name}"}</code> anywhere to personalise per recipient.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {/* Batch 48 — template library */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">Templates:</span>
                {templates.length === 0 && <span className="text-xs text-stone-400">none yet — write an email and hit 💾</span>}
                {templates.map((t) => (
                  <span key={t.name} className={"group flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold " + (activeTpl === t.name ? "border-brand-600 bg-brand-50 text-brand-700" : "border-stone-300 text-stone-600 hover:border-brand-600")}>
                    <button onClick={() => applyTemplate(t)} title={t.subject}>{t.name}</button>
                    <button onClick={() => deleteTemplate(t.name)} className="text-stone-300 hover:text-red-600" title="Delete template">✕</button>
                  </span>
                ))}
                <button onClick={saveTemplate} className="rounded-full border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:border-brand-600 hover:text-brand-700" title="Save current subject+body as a template">
                  💾 Save as template
                </button>
                {activeTpl && (
                  <button onClick={() => { setActiveTpl(null); setSendMsg("Detached from template — send will be untracked."); }} className="text-[11px] text-stone-400 underline">
                    detach
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="Recipients — comma-separated emails"
                  className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm outline-hidden focus:border-brand-600"
                />
                {leads && leads.length > 0 && (
                  <>
                    <button
                      onClick={() => setTo(Array.from(new Set(leads.map((l) => String(l.email).toLowerCase()))).join(", "))}
                      className="rounded-lg border border-brand-600 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                    >
                      All ({new Set(leads.map((l) => String(l.email).toLowerCase())).size})
                    </button>
                    <button
                      onClick={() => setTo(Array.from(new Set(leads.filter((l) => l.status === "active").map((l) => String(l.email).toLowerCase()))).join(", "))}
                      className="rounded-lg border border-green-600 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
                    >
                      Active ({new Set(leads.filter((l) => l.status === "active").map((l) => String(l.email).toLowerCase())).size})
                    </button>
                    <button
                      onClick={() => setTo(Array.from(new Set(leads.filter((l) => l.status !== "active").map((l) => String(l.email).toLowerCase()))).join(", "))}
                      className="rounded-lg border border-amber-500 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                    >
                      Unconverted ({new Set(leads.filter((l) => l.status !== "active").map((l) => String(l.email).toLowerCase())).size})
                    </button>
                  </>
                )}
              </div>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-hidden focus:border-brand-600"
              />
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={"Hi {name},\n\nYour TaxSense AI access is live...\n\nBlank line = new paragraph."}
                rows={7}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-hidden focus:border-brand-600"
              />
              <div className="flex items-center gap-3">
                <button
                  onClick={sendCampaign}
                  disabled={sending}
                  className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {sending ? "Sending…" : "Send email"}
                </button>
                <button
                  onClick={sendTest}
                  disabled={sending}
                  title="Send the current draft only to your own inbox"
                  className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:border-brand-600 disabled:opacity-50"
                >
                  🧪 Test to me
                </button>
                {sendMsg && <span className="text-sm text-stone-600">{sendMsg}</span>}
              </div>
            </div>
          </div>

          {emails && emails.some((m) => m.template_name) && (() => {
            // Batch 48 — per-template performance from the live log.
            const byTpl = new Map<string, { sent: number; opened: number; failed: number; last: string }>();
            for (const m of emails) {
              if (!m.template_name) continue;
              const b = byTpl.get(m.template_name) ?? { sent: 0, opened: 0, failed: 0, last: m.created_at };
              if (m.status === "sent") b.sent += 1; else if (m.status === "failed") b.failed += 1;
              if (m.opened_at) b.opened += 1;
              if (m.created_at > b.last) b.last = m.created_at;
              byTpl.set(m.template_name, b);
            }
            const rows = [...byTpl.entries()].sort((a, b) => b[1].sent - a[1].sent);
            return (
              <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
                <h2 className="font-semibold">Template performance <span className="text-xs font-normal text-stone-500">opens via tracking pixel — undercounts (image-blocking clients), never overcounts</span></h2>
                <table className="mt-3 w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase text-stone-400">
                      <th className="py-1 font-medium">Template</th>
                      <th className="text-right font-medium">Sent</th>
                      <th className="text-right font-medium">Opened</th>
                      <th className="w-1/3 font-medium pl-4">Open rate</th>
                      <th className="text-right font-medium">Last used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(([name, b]) => {
                      const rate = b.sent > 0 ? Math.round((b.opened / b.sent) * 100) : 0;
                      return (
                        <tr key={name} className="border-t border-stone-100">
                          <td className="py-1.5 font-semibold text-stone-700">{name}{b.failed > 0 && <span className="ml-1.5 text-xs text-red-600">({b.failed} failed)</span>}</td>
                          <td className="text-right">{b.sent}</td>
                          <td className="text-right font-semibold text-brand-700">{b.opened}</td>
                          <td className="pl-4">
                            <div className="flex items-center gap-2">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                                <div className="h-full rounded-full bg-brand-600" style={{ width: `${rate}%` }} />
                              </div>
                              <span className="w-9 text-right text-xs font-bold text-stone-600">{rate}%</span>
                            </div>
                          </td>
                          <td className="text-right text-xs text-stone-500">{new Date(b.last).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                Email activity {emails && <span className="ml-1 rounded-sm bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{emails.length}</span>}
              </h2>
              <div className="flex items-center gap-3">
                {emails && emails.length > 0 && (
                  <button
                    onClick={() => {
                      const csv = "to,subject,kind,status,created_at\n" + emails.map((m) => [m.to_email, JSON.stringify(m.subject), m.kind, m.status, m.created_at].join(",")).join("\n");
                      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
                      const a = document.createElement("a"); a.href = url; a.download = "taxsense-email-log.csv"; a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="text-xs text-brand-700 underline"
                  >
                    Export CSV
                  </button>
                )}
                <button onClick={loadEmails} className="text-xs text-brand-700 underline">Refresh</button>
              </div>
            </div>
            {!emails || emails.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">No emails logged yet — every notification, confirmation and campaign send shows up here.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase text-stone-400">
                    <th className="py-1 font-medium">To</th>
                    <th className="font-medium">Subject</th>
                    <th className="font-medium">Kind</th>
                    <th className="font-medium">Status</th>
                    <th className="font-medium">Opened</th>
                    <th className="text-right font-medium">When</th>
                  </tr>
                </thead>
                <tbody>
                  {emails.slice(0, 50).map((m, i) => (
                    <tr key={i} className="border-t border-stone-100">
                      <td className="py-1.5 font-medium">{m.to_email}</td>
                      <td className="max-w-[220px] truncate text-stone-600" title={m.subject}>{m.subject}</td>
                      <td className="text-stone-500">{m.kind}</td>
                      <td>
                        <span className={m.status === "sent" ? "rounded-sm bg-green-50 px-1.5 py-0.5 text-xs font-semibold text-green-700" : "rounded-sm bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700"} title={m.error ?? ""}>
                          {m.status}
                        </span>
                      </td>
                      <td>
                        {m.opened_at
                          ? <span className="text-xs font-semibold text-green-700" title={new Date(m.opened_at).toLocaleString("en-IN")}>✓ {new Date(m.opened_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                          : <span className="text-xs text-stone-300">—</span>}
                      </td>
                      <td className="text-right text-xs text-stone-500">
                        {new Date(m.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {traffic && traffic.total7d > 0 && (
            <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="font-semibold">
                Traffic — last 7 days
                <span className="ml-2 rounded-sm bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{traffic.total7d} views</span>
                <span className="ml-1.5 rounded-sm bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-600">{traffic.today} today</span>
              </h2>
              <div className="mt-3 space-y-1.5">
                {traffic.paths.map((p: any) => {
                  const max = traffic.paths[0]?.views ?? 1;
                  return (
                    <div key={p.path} className="flex items-center gap-3 text-sm">
                      <span className="w-56 truncate font-mono text-xs text-stone-600">{p.path}</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                        <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(3, Math.round((p.views / max) * 100))}%` }} />
                      </div>
                      <span className="w-10 text-right text-xs font-bold text-stone-700">{p.views}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {traffic && traffic.errorCount7d > 0 && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50/60 p-5">
              <h2 className="font-semibold text-red-900">
                Client errors — last 7 days
                <span className="ml-2 rounded-sm bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">{traffic.errorCount7d}</span>
              </h2>
              <ul className="mt-2 space-y-1">
                {traffic.errors.map((e: any) => (
                  <li key={e.message} className="flex justify-between gap-3 text-xs text-red-900">
                    <span className="truncate font-mono">{e.message}</span>
                    <span className="font-bold">×{e.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {leads && leads.some((l) => l.plan) && (() => {
            // Batch 34 — split revenue: money in the bank (active) vs money on the phone (pipeline).
            const buckets = { active: { mrr: 0, oneTime: 0 }, lead: { mrr: 0, oneTime: 0 } };
            for (const l of leads) {
              if (!l.plan) continue;
              const b = l.status === "active" ? buckets.active : buckets.lead;
              const mo = /₹([\d,]+)\/mo/.exec(l.plan);
              const ret = /₹([\d,]+)\/return/.exec(l.plan);
              const yr = /₹([\d,]+)\/yr\)/.exec(l.plan);
              if (mo) b.mrr += Number(mo[1].replace(/,/g, ""));
              else if (ret) b.oneTime += Number(ret[1].replace(/,/g, ""));
              else if (yr) b.mrr += Math.round(Number(yr[1].replace(/,/g, "")) / 12);
            }
            return (
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-green-200 bg-green-50/70 p-5">
                  <h2 className="font-semibold text-green-900">Active revenue <span className="text-xs font-normal text-green-700">customers you've marked ₹ Paid</span></h2>
                  <div className="mt-2 flex gap-6">
                    <div><span className="text-2xl font-bold text-green-700">₹{buckets.active.mrr.toLocaleString("en-IN")}</span><span className="ml-1 text-xs text-green-800">MRR</span></div>
                    <div><span className="text-2xl font-bold text-green-700">₹{buckets.active.oneTime.toLocaleString("en-IN")}</span><span className="ml-1 text-xs text-green-800">one-time</span></div>
                  </div>
                </div>
                <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-5">
                  <h2 className="font-semibold">Pipeline <span className="text-xs font-normal text-stone-500">plan requests awaiting your call</span></h2>
                  <div className="mt-2 flex gap-6">
                    <div><span className="text-2xl font-bold text-brand-700">₹{buckets.lead.mrr.toLocaleString("en-IN")}</span><span className="ml-1 text-xs text-stone-500">potential MRR</span></div>
                    <div><span className="text-2xl font-bold text-brand-700">₹{buckets.lead.oneTime.toLocaleString("en-IN")}</span><span className="ml-1 text-xs text-stone-500">one-time (filings)</span></div>
                  </div>
                </div>
              </div>
            );
          })()}

          {suppressions.length > 0 && (
            <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="font-semibold">
                Unsubscribed <span className="ml-1 rounded-sm bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">{suppressions.length}</span>
                <span className="ml-2 text-xs font-normal text-stone-500">campaigns skip these addresses automatically</span>
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {suppressions.map((u) => (
                  <span key={u.email} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600" title={new Date(u.created_at).toLocaleString("en-IN")}>
                    {u.email}
                  </span>
                ))}
              </div>
            </div>
          )}

          {subs && subs.length > 0 && (
            <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="font-semibold">
                Reminder subscribers <span className="ml-1 rounded-sm bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{subs.filter((s) => s.active).length}</span>
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {subs.slice(0, 30).map((s, i) => (
                  <span key={i} className={"inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs " + (s.active ? "border-stone-200 bg-stone-50 text-stone-700" : "border-stone-100 text-stone-400 line-through")}>
                    {s.email}
                    {s.active && <button onClick={() => deactivateSub(s.email)} title="Stop reminders" className="text-stone-400 hover:text-red-600">✕</button>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {ops && (
            <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
              <h2 className="font-semibold">System status</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div><div className="text-xs uppercase text-stone-400">Intake AI</div><div className="font-semibold">{ops.providers?.intake}</div></div>
                <div><div className="text-xs uppercase text-stone-400">Email</div><div className="font-semibold">{ops.providers?.email}</div></div>
                <div><div className="text-xs uppercase text-stone-400">Cron secret</div><div className="font-semibold">{ops.providers?.cronSecret}</div></div>
                <div>
                  <div className="text-xs uppercase text-stone-400">Last keep-alive</div>
                  <div className="font-semibold">
                    {ops.lastKeepalive ? new Date(ops.lastKeepalive.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "not yet run"}
                  </div>
                </div>
              </div>
              {ops.lastKeepalive && (ops.failedSteps?.length ? (
                <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900"><p className="font-semibold">Last night&apos;s job: {ops.failedSteps.length} to look at</p><ul className="mt-1 list-disc pl-5">{ops.failedSteps.map((f: { step: string; why: string }) => <li key={f.step}>{f.step}: {f.why}</li>)}</ul></div>
              ) : <p className="mt-4 text-sm text-emerald-800">Every step of last night&apos;s job went through.</p>)}
              {ops.adminActions && ops.adminActions.length > 0 && (
                <div className="mt-4 text-xs text-stone-500">
                  Recent admin actions:{" "}
                  {ops.adminActions.slice(0, 5).map((a: any, i: number) => (
                    <span key={i} className="mr-2 rounded-sm bg-stone-100 px-1.5 py-0.5">
                      {a.event.replace("admin_", "")} · {new Date(a.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <AdminPlatform />

          <div className="mt-6 rounded-xl border border-stone-200 bg-white p-5 text-sm text-stone-600">
            <h2 className="font-semibold text-stone-900">Operational runbook</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Daily cron (<code>/api/cron/keepalive</code>) runs account erasure, retention purges, reminders, checkout follow-ups and webhook retries.</li>
              <li>Backups &amp; rollback: see <code>docs/OPERATIONS.md</code>.</li>
              <li>Rules-engine year rollover: swap <code>src/lib/tax-engine/constants.ts</code> when Budget 2026 figures are notified.</li>
            </ul>
          </div>
        </>
      )}
    </main>
  );
}
