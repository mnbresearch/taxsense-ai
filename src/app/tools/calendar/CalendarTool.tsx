"use client";

/**
 * Statutory Compliance & Client Nudge Hub — TaxSense AI
 * Complete AY 2026-27 & TY 2026-27 (Income-tax Act 1961 ↔ Income-tax Act 2025)
 * compliance calendar, RFC-5545 .ics generator, 1-click Google Calendar web intents,
 * and automated WhatsApp/Email compliance dispatchers for CAs and tax consultants.
 */
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { DEADLINES, nextDeadline, type TaxDeadline } from "@/lib/deadlines";

function toIcs(deadlines: TaxDeadline[]): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const events = deadlines.map((d) => {
    const ymd = d.date.replace(/-/g, "");
    const uid = `taxsense-${d.date}-${d.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}@taxsense.mnbresearch.com`;
    const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;");
    return [
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd}`,
      `SUMMARY:🧮 ${esc(d.label)}`,
      `DESCRIPTION:${esc(d.detail + " — via TaxSense AI (taxsense.mnbresearch.com/deadlines)")}`,
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      `DESCRIPTION:Tomorrow: ${esc(d.label)}`,
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  }).join("\r\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TaxSense AI//Tax Deadlines//EN", "CALSCALE:GREGORIAN", events, "END:VCALENDAR"].join("\r\n");
}

function googleCalendarUrl(d: TaxDeadline): string {
  const ymd = d.date.replace(/-/g, "");
  const nextDay = new Date(d.date);
  nextDay.setDate(nextDay.getDate() + 1);
  const ymdEnd = nextDay.toISOString().slice(0, 10).replace(/-/g, "");
  const text = encodeURIComponent(`Tax Deadline: ${d.label}`);
  const details = encodeURIComponent(`${d.detail}\n\nManaged via TaxSense AI Compliance Hub`);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${ymd}/${ymdEnd}&details=${details}`;
}

type CategoryFilter = "all" | "advance_tax" | "itr" | "audit" | "revised";

export default function CalendarTool() {
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedDeadlineForNudge, setSelectedDeadlineForNudge] = useState<TaxDeadline | null>(null);
  const [clientName, setClientName] = useState("Rajiv Mehta");
  const [estimatedTaxDue, setEstimatedTaxDue] = useState("45,000");
  const [copiedNudge, setCopiedNudge] = useState<"whatsapp" | "email" | null>(null);
  const [todayIso, setTodayIso] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => setTodayIso(new Date().toISOString().slice(0, 10)));
  }, []);

  const next = useMemo(() => (todayIso ? nextDeadline(new Date(todayIso + "T12:00:00+05:30")) : null), [todayIso]);

  const filteredDeadlines = useMemo(() => {
    return DEADLINES.filter((d) => {
      const q = search.toLowerCase();
      const matchesSearch = !q || d.label.toLowerCase().includes(q) || d.detail.toLowerCase().includes(q) || d.date.includes(q);
      if (!matchesSearch) return false;

      if (filter === "all") return true;
      if (filter === "advance_tax") return d.label.toLowerCase().includes("advance tax");
      if (filter === "itr") return d.label.toLowerCase().includes("itr") && !d.label.toLowerCase().includes("revised");
      if (filter === "audit") return d.label.toLowerCase().includes("audit");
      if (filter === "revised") return d.label.toLowerCase().includes("revised") || d.label.toLowerCase().includes("belated");
      return true;
    });
  }, [search, filter]);

  function downloadIcs() {
    const blob = new Blob([toIcs(DEADLINES)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "taxsense-statutory-tax-calendar.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Pre-composed WhatsApp message
  const whatsappText = selectedDeadlineForNudge
    ? `Dear ${clientName},\n\nThis is a statutory tax compliance reminder from your tax consultant regarding *${selectedDeadlineForNudge.label}* due on *${new Date(selectedDeadlineForNudge.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}*.\n\nEstimated Amount Due: ₹${estimatedTaxDue}\n\n${selectedDeadlineForNudge.detail}\n\nTo avoid mandatory statutory interest under Section 234B/234C (or late fee u/s 234F), kindly arrange payment via the Income Tax Portal: https://eportal.incometax.gov.in\n\nBest regards,\nTax & Regulatory Advisory Team`
    : "";

  const emailSubject = selectedDeadlineForNudge
    ? `Tax Compliance Advisory: Due Date for ${selectedDeadlineForNudge.label}`
    : "";

  function copyWhatsApp() {
    navigator.clipboard.writeText(whatsappText).then(() => {
      setCopiedNudge("whatsapp");
      setTimeout(() => setCopiedNudge(null), 2500);
    });
  }

  function copyEmail() {
    navigator.clipboard.writeText(`Subject: ${emailSubject}\n\n${whatsappText}`).then(() => {
      setCopiedNudge("email");
      setTimeout(() => setCopiedNudge(null), 2500);
    });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
          <Link href="/tools" className="hover:text-brand-700">Tools</Link>
          <span>/</span>
          <span className="text-brand-700 font-bold">Statutory Compliance Calendar</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-stone-900 sm:text-4xl">
              Statutory Tax Calendar &amp; Client Compliance Hub
            </h1>
            <p className="mt-2 text-sm text-stone-600 max-w-3xl">
              Real-time tracker for Advance Tax installments, ITR filings, Tax Audit reports (44AB), and Finance Act 2026 return revision windows.
              Generate instant 1-click WhatsApp/Email client nudges and sync with Google/Apple Calendar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={downloadIcs}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-700 transition"
            >
              📅 Download All (.ics)
            </button>
          </div>
        </div>

        {/* Real-Time Nearest Deadline Alert Card */}
        {next && (
          <div className="mt-6 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-amber-50/50 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                  🔔 Next Immediate Due Date
                </span>
                <h3 className="mt-2 text-xl font-black text-stone-900">{next.label}</h3>
                <p className="mt-1 text-xs text-stone-600 max-w-2xl">{next.detail}</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-brand-700">{next.days} Days</div>
                <div className="text-xs font-semibold text-stone-500">
                  {new Date(next.date + "T00:00:00").toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDeadlineForNudge(next)}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  💬 Dispatch Client Nudge
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Filter and Search Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All Due Dates" },
            { id: "advance_tax", label: "Advance Tax" },
            { id: "itr", label: "ITR Filing" },
            { id: "audit", label: "Tax Audit (44AB)" },
            { id: "revised", label: "Belated / Revised (Mar 31)" },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id as CategoryFilter)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                filter === cat.id
                  ? "bg-brand-600 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <div className="w-full sm:w-64">
          <input
            type="text"
            placeholder="Search dates, sections..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Deadlines Table */}
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 text-stone-600 border-b border-stone-200 font-bold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-5 py-3.5">Statutory Due Date</th>
              <th className="px-4 py-3.5">Compliance Event &amp; Scope</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filteredDeadlines.map((d) => {
              const dt = new Date(d.date + "T00:00:00");
              const isPast = todayIso ? d.date < todayIso : false;
              return (
                <tr key={d.date + d.label} className={isPast ? "bg-stone-50/50 opacity-70" : "hover:bg-stone-50"}>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono">
                    <span className="block text-sm font-extrabold text-brand-700">
                      {dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                    <span className="text-[11px] text-stone-500">
                      {dt.toLocaleDateString("en-IN", { weekday: "short" })}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-bold text-stone-900 text-sm">{d.label}</div>
                    <div className="mt-0.5 text-stone-600 leading-relaxed text-xs">{d.detail}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDeadlineForNudge(d)}
                        className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                      >
                        💬 Nudge
                      </button>
                      <a
                        href={googleCalendarUrl(d)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-200 transition"
                        title="Add to Google Calendar"
                      >
                        + GCal
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Client Nudge Generator Drawer / Modal */}
      {selectedDeadlineForNudge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-stone-200 pb-4">
              <div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  Client Compliance Dispatcher
                </span>
                <h3 className="mt-1 text-lg font-bold text-stone-900">{selectedDeadlineForNudge.label}</h3>
                <p className="text-xs text-stone-500">
                  Due: {new Date(selectedDeadlineForNudge.date + "T00:00:00").toLocaleDateString("en-IN", { dateStyle: "long" })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDeadlineForNudge(null)}
                className="text-stone-400 hover:text-stone-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-stone-600">Client / Assessee Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-600">Estimated Amount Due (₹)</label>
                <input
                  type="text"
                  value={estimatedTaxDue}
                  onChange={(e) => setEstimatedTaxDue(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold"
                />
              </div>
            </div>

            {/* Generated Message Preview */}
            <div className="mt-4">
              <label className="text-xs font-semibold text-stone-600">Message Preview</label>
              <div className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-4 font-mono text-xs text-stone-800 whitespace-pre-wrap">
                {whatsappText}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={copyWhatsApp}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  {copiedNudge === "whatsapp" ? "✓ Copied" : "📋 Copy WhatsApp Text"}
                </button>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition"
                >
                  🚀 Open WhatsApp Web
                </a>
              </div>
              <button
                type="button"
                onClick={copyEmail}
                className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 transition"
              >
                {copiedNudge === "email" ? "✓ Copied" : "✉️ Copy Email Draft"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
