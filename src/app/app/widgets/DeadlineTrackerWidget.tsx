"use client";

import Link from "next/link";
import { nextDeadline } from "@/lib/deadlines";

export default function DeadlineTrackerWidget() {
  const dl = nextDeadline();

  const QUARTERS = [
    { label: "Q1 · 15 Jun", pct: "15%", safe: "12%", passed: true },
    { label: "Q2 · 15 Sep", pct: "45%", safe: "36%", passed: true },
    { label: "Q3 · 15 Dec", pct: "75%", safe: "75%", passed: false },
    { label: "Q4 · 15 Mar", pct: "100%", safe: "100%", passed: false },
  ];

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 font-bold text-sm">
              🗓️
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Advance Tax &amp; Deadlines</h3>
              <p className="text-[11px] text-stone-400">Section 208–211 &amp; Section 234C Safe Harbours</p>
            </div>
          </div>
          <span className="rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            {dl ? `${dl.days} days to next deadline` : "Calendar Active"}
          </span>
        </div>

        {/* Next Urgent Deadline */}
        {dl ? (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 flex items-start gap-3">
            <div className="text-xl">⚠️</div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{dl.label}</span>
                <span className="text-[11px] text-amber-300 font-mono font-bold">{dl.date}</span>
              </div>
              <p className="text-[11px] text-stone-300 mt-1 leading-relaxed">{dl.detail}</p>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-stone-800 bg-stone-950 p-3 text-xs text-stone-400">
            No pending statutory deadlines for the immediate period.
          </div>
        )}

        {/* Quarterly Advance Tax Grid */}
        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {QUARTERS.map((q) => (
            <div
              key={q.label}
              className={`rounded-lg border p-2 ${
                q.passed
                  ? "border-stone-800 bg-stone-950/60 opacity-60"
                  : "border-stone-800 bg-stone-950"
              }`}
            >
              <span className="text-[10px] font-semibold text-stone-400 block truncate">{q.label}</span>
              <span className="text-xs font-bold text-white mt-0.5 block">{q.pct} cumulative</span>
              <span className="text-[9px] text-emerald-400 block mt-0.5">Safe: {q.safe}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/calendar" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Export .ics Calendar →
        </Link>
        <Link
          href="/tools/advance-tax"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Compute Q4 Payment
        </Link>
      </div>
    </div>
  );
}
