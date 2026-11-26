"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { analyzeAndDraftNoticeDefense, type NoticeSection, type DiscrepancyReason } from "@/lib/noticeDefense";

export default function NoticeDefenseWidget() {
  const [section, setSection] = useState<NoticeSection>("143(1)");
  const [issue, setIssue] = useState<DiscrepancyReason>("tds_26as_mismatch");

  const preview = useMemo(
    () =>
      analyzeAndDraftNoticeDefense({
        noticeSection: section,
        discrepancyType: issue,
        pan: "ABCDE1234F",
        assesseeName: "Client",
        assessmentYear: "AY 2026-27",
      }),
    [section, issue]
  );

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/10 text-red-400 font-bold text-sm">
              🛡️
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">AI Notice Defense Studio</h3>
              <p className="text-[11px] text-stone-400">Live Triage · 1961 ↔ 2025 Act Citations</p>
            </div>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
              preview.statutoryJurisdictionValid
                ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                : "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
            }`}
          >
            {preview.statutoryJurisdictionValid ? "Factual Cure Needed" : "Ultra Vires / Defensible"}
          </span>
        </div>

        {/* Inline Triage Selector */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <select
            value={section}
            onChange={(e) => setSection(e.target.value as NoticeSection)}
            className="rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-2 text-[11px] font-semibold text-white"
          >
            <option value="143(1)">u/s 143(1) / 270(1)</option>
            <option value="148A">u/s 148A / 281 Reopening</option>
            <option value="139(9)">u/s 139(9) Defective</option>
            <option value="245">u/s 245 Set-off</option>
            <option value="154">u/s 154 Rectification</option>
          </select>

          <select
            value={issue}
            onChange={(e) => setIssue(e.target.value as DiscrepancyReason)}
            className="rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-2 text-[11px] font-semibold text-white"
          >
            <option value="tds_26as_mismatch">TDS 26AS Mismatch</option>
            <option value="deduction_80c_disallowed">80C/123 Disallowed</option>
            <option value="hra_rule2a_adjustment">HRA Rule 2A Adjusted</option>
            <option value="section87a_rebate_denial">87A/156 Rebate Denied</option>
            <option value="unpaid_self_assessment_tax">Unpaid 140A Tax</option>
          </select>
        </div>

        <div className="mt-3 rounded-xl border border-stone-800 bg-stone-950 p-3 space-y-1.5">
          <p className="text-[11px] text-stone-300 leading-relaxed line-clamp-3">
            {preview.legalGrounds[0] || "Draft petition ready with e-Proceedings submission checklist."}
          </p>
          {preview.caseLawPrecedents[0] && (
            <p className="text-[10px] font-mono text-emerald-400">
              ⚖️ Cite: {preview.caseLawPrecedents[0].citation}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/playbook" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Tax-Saving Playbook →
        </Link>
        <Link
          href={`/tools/notices?section=${encodeURIComponent(section)}&issue=${encodeURIComponent(issue)}`}
          className="rounded-lg bg-red-600/20 border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-600/30 transition"
        >
          Generate Full Petition ⚡
        </Link>
      </div>
    </div>
  );
}
