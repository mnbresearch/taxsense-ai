"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { NOTICES } from "@/lib/notices";
import {
  analyzeAndDraftNoticeDefense,
  type NoticeSection,
  type DiscrepancyReason,
} from "@/lib/noticeDefense";
import { useEntitlements } from "../../app/Account";

const FEAR = {
  1: { label: "Routine", cls: "bg-green-100 text-green-800" },
  2: { label: "Needs attention", cls: "bg-amber-100 text-amber-800" },
  3: { label: "Serious — get help", cls: "bg-red-100 text-red-800" },
} as const;

export default function NoticeHelper() {
  const ent = useEntitlements();
  const unlocked = !!ent?.features.proTools;

  const [activeTab, setActiveTab] = useState<"studio" | "playbook" | "matcher">("studio");
  const [sel, setSel] = useState<string | null>("143-1");
  const [copied, setCopied] = useState(false);

  // Studio State
  const [noticeSection, setNoticeSection] = useState<NoticeSection>("143(1)");
  const [pan, setPan] = useState("ABCDE1234F");
  const [name, setName] = useState("Rajiv Mehta");
  const [ay, setAy] = useState("AY 2026-27");
  const [din, setDin] = useState("DIN202611048291048");
  const [demand, setDemand] = useState<number>(34_500);
  const [discrepancy, setDiscrepancy] = useState<DiscrepancyReason>("tds_26as_mismatch");
  const [explanation, setExplanation] = useState(
    "Employer deducted TDS in full under TAN DELT12345A but delayed depositing in the Central Govt account. Form 16 Part A issued by employer is enclosed."
  );

  // CPC 143(1) Matcher State
  const [cpcGrossTaxpayer, setCpcGrossTaxpayer] = useState(1_450_000);
  const [cpcGrossCpc, setCpcGrossCpc] = useState(1_450_000);
  const [cpcDeductionsTaxpayer, setCpcDeductionsTaxpayer] = useState(250_000);
  const [cpcDeductionsCpc, setCpcDeductionsCpc] = useState(150_000); // 1L disallowed by CPC
  const [cpcRebateTaxpayer, setCpcRebateTaxpayer] = useState(25_000);
  const [cpcRebateCpc, setCpcRebateCpc] = useState(0); // 87A denied by CPC!
  const [cpcTdsTaxpayer, setCpcTdsTaxpayer] = useState(120_000);
  const [cpcTdsCpc, setCpcTdsCpc] = useState(95_000); // 25k TDS short credited
  const [cpcAdvanceTaxTaxpayer, setCpcAdvanceTaxTaxpayer] = useState(30_000);
  const [cpcAdvanceTaxCpc, setCpcAdvanceTaxCpc] = useState(30_000);
  const [cpcInterestTaxpayer, setCpcInterestTaxpayer] = useState(0);
  const [cpcInterestCpc, setCpcInterestCpc] = useState(14_500); // 234B/C interest levied by CPC


  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const s = sp.get("section") as NoticeSection | null;
    const iss = sp.get("issue") as DiscrepancyReason | null;
    Promise.resolve().then(() => {
      if (s && ["143(1)", "139(9)", "148A", "142(1)", "245", "154"].includes(s)) setNoticeSection(s);
      if (iss) setDiscrepancy(iss);
    });
  }, []);

  const defenseResult = analyzeAndDraftNoticeDefense({
    noticeSection,
    din,
    pan,
    assesseeName: name,
    assessmentYear: ay,
    demandAmount: demand,
    discrepancyType: discrepancy,
    assesseeExplanation: explanation,
  });

  const n = NOTICES.find((x) => x.id === sel);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
          <Link href="/tools" className="hover:text-brand-700">Tools</Link>
          <span>/</span>
          <span className="text-brand-700 font-bold">AI Notice Defense Studio</span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-stone-900 sm:text-4xl">
          AI Notice Defense &amp; Scrutiny Studio
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
          Turn scary CPC intimations and scrutiny notices (143(1), 139(9), 148A, 142(1), 245) into a structured reply with jurisdiction checks, authorities for you to verify, and step-by-step e-Proceedings instructions. Have the notice in hand? <Link href="/tools/notice-room" className="font-semibold text-brand-700 underline">Paste it into the Notice Room</Link> and it reads the dates, the Act and the gaps for you.
        </p>

        {/* View Switcher */}
        <div className="mt-6 flex border-b border-stone-200">
          <button
            type="button"
            onClick={() => setActiveTab("studio")}
            className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
              activeTab === "studio"
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            ⚡ 1 · Interactive Legal Petition Builder
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("playbook")}
            className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
              activeTab === "playbook"
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            📖 2 · Notice Directory &amp; Response Playbook
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("matcher")}
            className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
              activeTab === "matcher"
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            🔍 3 · Direct CPC 143(1) Computation Matcher
          </button>
        </div>
      </header>

      {activeTab === "studio" && (
        <div className="space-y-8">
          {/* Form Controls */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-stone-900">Configure Notice Parameters</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600">Notice Section</label>
                <select
                  value={noticeSection}
                  onChange={(e) => setNoticeSection(e.target.value as NoticeSection)}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
                >
                  <option value="143(1)">Section 143(1) · Summary Intimation / Demand</option>
                  <option value="139(9)">Section 139(9) · Defective Return Notice</option>
                  <option value="148A">Section 148A · Reassessment Inquiry (Escaped Income)</option>
                  <option value="142(1)">Section 142(1) · Call for Accounts / Production of Docs</option>
                  <option value="245">Section 245 · Intimation to Set Off Refund</option>
                  <option value="154">Section 154 · Rectification of Apparent Mistake</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Primary Discrepancy / Issue</label>
                <select
                  value={discrepancy}
                  onChange={(e) => setDiscrepancy(e.target.value as DiscrepancyReason)}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
                >
                  <option value="tds_26as_mismatch">TDS 26AS/AIS Mismatch (Employer Delayed)</option>
                  <option value="deduction_80c_disallowed">Chapter VI-A (80C) Deduction Disallowed</option>
                  <option value="deduction_80d_disallowed">Health Insurance (80D) Disallowed</option>
                  <option value="hra_rule2a_adjustment">HRA Exemption (Rule 2A) Adjusted</option>
                  <option value="section87a_rebate_denial">Section 87A Rebate Denied / Cliff</option>
                  <option value="ais_unreported_interest">AIS Bank Interest Unreported</option>
                  <option value="sft_high_value_transaction">High Value Cash / SFT Transaction Notice</option>
                  <option value="unpaid_self_assessment_tax">Unpaid Self-Assessment Tax u/s 140A</option>
                  <option value="wrong_itr_form_used">Wrong ITR Form Uploaded</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Proposed Demand Amount ₹</label>
                <input
                  type="number"
                  value={demand}
                  onChange={(e) => setDemand(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Assessment Year</label>
                <select
                  value={ay}
                  onChange={(e) => setAy(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm font-semibold"
                >
                  <option value="TY 2026-27">TY 2026-27 (FY 2026-27 · Income-tax Act, 2025)</option>
                  <option value="AY 2026-27">AY 2026-27 (FY 2025-26 · 1961 Act)</option>
                  <option value="AY 2025-26">AY 2025-26 (FY 2024-25)</option>
                  <option value="AY 2024-25">AY 2024-25 (FY 2023-24)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Notice Document ID (DIN)</label>
                <input
                  type="text"
                  value={din}
                  onChange={(e) => setDin(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm font-mono"
                  placeholder="DIN202511048291048"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Assessee PAN</label>
                <input
                  type="text"
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm font-mono"
                  placeholder="ABCDE1234F"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600">Assessee Legal Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-sm font-semibold"
                  placeholder="Rajiv Mehta"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-stone-600">
                Factual Narrative / Background (Will be woven into the petition)
              </label>
              <textarea
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                rows={2}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-xs"
              />
            </div>
          </div>

          {/* Defense Assessment Banner */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`rounded-xl border p-4 ${defenseResult.isValidDin ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-900"}`}>
              <div className="text-xs font-bold uppercase tracking-wider">DIN Statutory Validity</div>
              <div className="mt-1 text-sm font-bold">
                {defenseResult.isValidDin ? "✓ Valid System DIN Present" : "⚠️ DIN Missing (CBDT Circular 19/2019 Violation)"}
              </div>
            </div>

            <div className={`rounded-xl border p-4 ${defenseResult.statutoryJurisdictionValid ? "border-blue-200 bg-blue-50 text-blue-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              <div className="text-xs font-bold uppercase tracking-wider">CPC Jurisdiction Scope</div>
              <div className="mt-1 text-sm font-bold">
                {defenseResult.statutoryJurisdictionValid
                  ? "Standard Section 143(1)(a) Scope"
                  : "Ultra Vires 143(1)(a) — Debatable Adjustment"}
              </div>
            </div>

            <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 text-purple-900">
              <div className="text-xs font-bold uppercase tracking-wider">Recommended Strategy</div>
              <div className="mt-1 text-sm font-bold uppercase">
                {defenseResult.recommendedAction.replace(/_/g, " ")}
              </div>
            </div>
          </div>

          {/* Judicial Precedents Box */}
          {defenseResult.caseLawPrecedents.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-600">
                Binding Judicial Authorities Cited in Defense
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {defenseResult.caseLawPrecedents.map((c, i) => (
                  <div key={i} className="rounded-xl border border-stone-100 bg-stone-50 p-3 text-xs">
                    <span className="font-bold text-brand-700">{c.citation}</span>
                    <p className="mt-1 text-stone-600 italic">“{c.principle}”</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Generated Petition */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
              <div>
                <h3 className="font-bold text-stone-900">Generated Written Submission / Petition</h3>
                <p className="text-xs text-stone-500">Ready to copy into the e-Proceedings response on incometax.gov.in.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(defenseResult.draftPetitionText);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 transition"
              >
                {copied ? "Copied to Clipboard ✓" : "Copy Legal Petition"}
              </button>
            </div>

            <pre className="mt-4 max-h-96 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-stone-700 bg-stone-50 p-4 rounded-xl border border-stone-200">
              {defenseResult.draftPetitionText}
            </pre>
          </div>

          {/* e-Proceedings Steps */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-700">
              How to Submit on the Income Tax Portal (Step-by-Step)
            </h3>
            <ol className="mt-3 space-y-2 text-xs text-stone-600">
              {defenseResult.portalSubmissionSteps.map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-bold text-brand-700">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {activeTab === "playbook" && (
        <div className="space-y-6">
          <div className="grid gap-2 sm:grid-cols-3">
            {NOTICES.map((x) => (
              <button
                key={x.id}
                onClick={() => setSel(x.id)}
                className={
                  "rounded-xl border p-3 text-left transition " +
                  (sel === x.id ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-brand-600")
                }
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-brand-700">s.{x.section}</span>
                  <span className={"rounded-full px-2 py-0.5 text-[10px] font-bold " + FEAR[x.fear].cls}>{FEAR[x.fear].label}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-stone-800">{x.title}</div>
              </button>
            ))}
          </div>

          {n && (
            <section className="relative mt-6 rounded-xl border border-brand-200 bg-white p-5">
              <div className={unlocked ? "" : "pointer-events-none select-none blur-[5px]"} aria-hidden={!unlocked}>
                <h2 className="text-lg font-bold text-stone-800">s.{n.section} — {n.title}</h2>
                <p className="mt-2 text-sm text-stone-700">{n.meaning}</p>
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-900">⏱ {n.deadline}</p>
                <h3 className="mt-4 text-sm font-bold text-stone-800">Response checklist</h3>
                <ol className="mt-2 space-y-2">
                  {n.checklist.map((c, i) => (
                    <li key={i} className="flex gap-2.5 text-sm text-stone-700">
                      <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">{i + 1}</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-4 rounded-lg bg-stone-50 p-3 text-xs text-stone-600"><strong>If it goes further:</strong> {n.escalation}</p>
                <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-stone-800">✍️ Draft reply — skeleton</h3>
                    <button
                      onClick={() => { navigator.clipboard?.writeText(n.draftReply); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                      className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-brand-600"
                    >
                      {copied ? "Copied ✓" : "Copy draft"}
                    </button>
                  </div>
                  <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-stone-600">{n.draftReply}</pre>
                  <p className="mt-1.5 text-[11px] text-stone-400">Replace every [BRACKET] with the client&apos;s facts; delete limbs that don&apos;t apply.</p>
                </div>
              </div>
              {!unlocked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl p-6 text-center">
                  <div className="text-3xl">🔒</div>
                  <p className="mt-2 text-sm font-semibold text-stone-800">The playbook unlocks with Pro</p>
                  <p className="mt-1 text-xs text-stone-600">Meaning, deadline, response checklist and escalation path for each of the six notices.</p>
                  <Link href="/pricing" className="mt-3 rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700">Get Pro — ₹399/mo</Link>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* Tab 3: Direct CPC 143(1) Computation Matcher */}
      {activeTab === "matcher" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                  Direct Line-by-Line Reconciler
                </span>
                <h2 className="mt-2 text-xl font-bold text-stone-900">
                  CPC Section 143(1) Intimation vs Return of Income Matcher
                </h2>
                <p className="mt-1 text-xs text-stone-600 max-w-2xl">
                  Compare the exact numbers from the CPC Intimation order (Column &quot;As Computed u/s 143(1)&quot;) against your original ITR.
                  Pinpoints erroneous 87A rebate denial, Chapter VI-A disallowances, TDS short credit, and excess Section 234 interest.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const excessDemandEst =
                    Math.round((cpcDeductionsTaxpayer - cpcDeductionsCpc) * 0.3) +
                    (cpcRebateTaxpayer - cpcRebateCpc) +
                    (cpcTdsTaxpayer - cpcTdsCpc) +
                    (cpcInterestCpc - cpcInterestTaxpayer);
                  setDemand(Math.max(1000, excessDemandEst));
                  setNoticeSection("143(1)");
                  if (cpcRebateTaxpayer > cpcRebateCpc) {
                    setDiscrepancy("section87a_rebate_denial");
                    setExplanation(
                      "CPC has erroneously denied statutory rebate under Section 87A of ₹" +
                        (cpcRebateTaxpayer - cpcRebateCpc).toLocaleString("en-IN") +
                        " despite total taxable income being within the statutory threshold, contrary to statutory mandate."
                    );
                  } else if (cpcTdsTaxpayer > cpcTdsCpc) {
                    setDiscrepancy("tds_26as_mismatch");
                    setExplanation(
                      "CPC has failed to grant credit for TDS of ₹" +
                        (cpcTdsTaxpayer - cpcTdsCpc).toLocaleString("en-IN") +
                        " deducted by deductors as reflected in Form 16 / 26AS."
                    );
                  } else {
                    setDiscrepancy("deduction_80c_disallowed");
                    setExplanation(
                      "Disallowance of Chapter VI-A deductions of ₹" +
                        (cpcDeductionsTaxpayer - cpcDeductionsCpc).toLocaleString("en-IN") +
                        " made under Section 143(1) without issuing prior communication."
                    );
                  }
                  setActiveTab("studio");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-700 transition"
              >
                🚀 Transfer to Petition Generator
              </button>
            </div>

            {/* Line-by-Line Comparison Table */}
            <div className="mt-6 overflow-hidden rounded-xl border border-stone-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-600 border-b border-stone-200 font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3">Computation Line Item</th>
                    <th className="px-4 py-3 text-right">As in ITR (₹)</th>
                    <th className="px-4 py-3 text-right">As by CPC (₹)</th>
                    <th className="px-5 py-3 text-right">Variance / Discrepancy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {/* Gross Total Income */}
                  <tr className="hover:bg-stone-50">
                    <td className="px-5 py-3 font-semibold text-stone-900">Gross Total Income</td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcGrossTaxpayer}
                        onChange={(e) => setCpcGrossTaxpayer(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcGrossCpc}
                        onChange={(e) => setCpcGrossCpc(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {cpcGrossCpc - cpcGrossTaxpayer !== 0 ? (
                        <span className="text-rose-700">+₹{(cpcGrossCpc - cpcGrossTaxpayer).toLocaleString("en-IN")} Added</span>
                      ) : (
                        <span className="text-emerald-700">✓ Matched</span>
                      )}
                    </td>
                  </tr>

                  {/* Chapter VI-A Deductions */}
                  <tr className="hover:bg-stone-50">
                    <td className="px-5 py-3 font-semibold text-stone-900">
                      Chapter VI-A Deductions (80C, 80D, etc.)
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcDeductionsTaxpayer}
                        onChange={(e) => setCpcDeductionsTaxpayer(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcDeductionsCpc}
                        onChange={(e) => setCpcDeductionsCpc(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {cpcDeductionsTaxpayer - cpcDeductionsCpc > 0 ? (
                        <span className="text-rose-700">
                          -₹{(cpcDeductionsTaxpayer - cpcDeductionsCpc).toLocaleString("en-IN")} Disallowed
                        </span>
                      ) : (
                        <span className="text-emerald-700">✓ Matched</span>
                      )}
                    </td>
                  </tr>

                  {/* Rebate u/s 87A */}
                  <tr className="hover:bg-stone-50">
                    <td className="px-5 py-3 font-semibold text-stone-900">
                      Rebate under Section 87A (Sec. 156 of 2025 Act)
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcRebateTaxpayer}
                        onChange={(e) => setCpcRebateTaxpayer(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcRebateCpc}
                        onChange={(e) => setCpcRebateCpc(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {cpcRebateTaxpayer - cpcRebateCpc > 0 ? (
                        <span className="text-rose-700">
                          -₹{(cpcRebateTaxpayer - cpcRebateCpc).toLocaleString("en-IN")} Denied by CPC!
                        </span>
                      ) : (
                        <span className="text-emerald-700">✓ Granted</span>
                      )}
                    </td>
                  </tr>

                  {/* TDS Credit */}
                  <tr className="hover:bg-stone-50">
                    <td className="px-5 py-3 font-semibold text-stone-900">TDS &amp; TCS Tax Credits Allowed</td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcTdsTaxpayer}
                        onChange={(e) => setCpcTdsTaxpayer(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcTdsCpc}
                        onChange={(e) => setCpcTdsCpc(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {cpcTdsTaxpayer - cpcTdsCpc > 0 ? (
                        <span className="text-rose-700">
                          -₹{(cpcTdsTaxpayer - cpcTdsCpc).toLocaleString("en-IN")} Short-credited
                        </span>
                      ) : (
                        <span className="text-emerald-700">✓ Fully Credited</span>
                      )}
                    </td>
                  </tr>

                  {/* Advance Tax */}
                  <tr className="hover:bg-stone-50">
                    <td className="px-5 py-3 font-semibold text-stone-900">Advance &amp; Self-Assessment Tax</td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcAdvanceTaxTaxpayer}
                        onChange={(e) => setCpcAdvanceTaxTaxpayer(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcAdvanceTaxCpc}
                        onChange={(e) => setCpcAdvanceTaxCpc(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {cpcAdvanceTaxTaxpayer - cpcAdvanceTaxCpc > 0 ? (
                        <span className="text-rose-700">
                          -₹{(cpcAdvanceTaxTaxpayer - cpcAdvanceTaxCpc).toLocaleString("en-IN")} Missing Challan
                        </span>
                      ) : (
                        <span className="text-emerald-700">✓ Fully Credited</span>
                      )}
                    </td>
                  </tr>

                  {/* Interest u/s 234 */}
                  <tr className="hover:bg-stone-50">
                    <td className="px-5 py-3 font-semibold text-stone-900">
                      Interest Levied u/s 234A / 234B / 234C
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcInterestTaxpayer}
                        onChange={(e) => setCpcInterestTaxpayer(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        type="number"
                        value={cpcInterestCpc}
                        onChange={(e) => setCpcInterestCpc(Number(e.target.value) || 0)}
                        className="w-32 rounded border border-stone-300 px-2 py-1 text-right font-mono"
                      />
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold">
                      {cpcInterestCpc - cpcInterestTaxpayer > 0 ? (
                        <span className="text-rose-700">
                          +₹{(cpcInterestCpc - cpcInterestTaxpayer).toLocaleString("en-IN")} Excess Interest
                        </span>
                      ) : (
                        <span className="text-emerald-700">✓ Zero</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Automated Diagnosis & Remedy */}
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-900 leading-relaxed">
              <div className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                <span>🛡️ AI Statutory Diagnosis &amp; Remedy Strategy</span>
              </div>
              <ul className="mt-2 list-disc pl-5 space-y-1.5">
                {cpcRebateTaxpayer > cpcRebateCpc && (
                  <li>
                    <strong>Erroneous Section 87A Rebate Denial:</strong> CPC software frequently restricts Section 87A rebate when income includes short-term capital gains (s.111A) or special rate gains. Judicial rulings (Bombay HC / ITAT) hold that Section 87A rebate is admissible from the total income tax payable. File Section 154 Rectification or Grievance on the e-filing portal.
                  </li>
                )}
                {cpcDeductionsTaxpayer > cpcDeductionsCpc && (
                  <li>
                    <strong>Chapter VI-A Disallowance:</strong> The deduction of ₹{(cpcDeductionsTaxpayer - cpcDeductionsCpc).toLocaleString("en-IN")} was removed because the corresponding schedule or employer proof was not synced with the XML/JSON schema. An application under Section 154 with investment proofs is the appropriate remedy.
                  </li>
                )}
                {cpcTdsTaxpayer > cpcTdsCpc && (
                  <li>
                    <strong>TDS Mismatch:</strong> ₹{(cpcTdsTaxpayer - cpcTdsCpc).toLocaleString("en-IN")} of TDS was not credited. Verify deductor&apos;s TAN and request deductor to file a correction statement in Form 24Q/26Q, then file rectification.
                  </li>
                )}
                {cpcInterestCpc > cpcInterestTaxpayer && (
                  <li>
                    <strong>Consequential Interest u/s 234B/C:</strong> The excess interest of ₹{(cpcInterestCpc - cpcInterestTaxpayer).toLocaleString("en-IN")} is purely consequential to the above adjustments and will be automatically waived upon recomputation of tax liability.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
