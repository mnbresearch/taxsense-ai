"use client";

import { useState } from "react";
import Link from "next/link";
import { computeTurnoverReconciliation, type TurnoverReconInput } from "@/lib/turnoverRecon";

const SAMPLE_RECON: TurnoverReconInput = {
  financialYear: "2025-26",
  pan: "AABCS9821K",
  entityName: "Saraswati Technical Services Pvt Ltd",
  turnoverPerProfitLoss: 52_000_000,
  turnoverPerGstr1: 61_200_000,
  turnoverPerGstr3b: 61_200_000,
  turnoverPerAis: 61_200_000,

  advancesReceivedForServices: 4_500_000,
  interStateBranchTransfers: 6_000_000,
  capitalAssetsGrossSaleValue: 800_000,
  recoveryOfExpensesNotChargedToPl: 0,

  exemptNonGstSuppliesInPl: 1_200_000,
  unbilledRevenueRecognizedInPl: 600_000,
  financialCreditNotesIssued: 300_000,
  pureAgentReimbursements: 0,
};

/** An empty form: nothing in it is anybody's figure. */
const BLANK: TurnoverReconInput = {
  financialYear: SAMPLE_RECON.financialYear, pan: "", entityName: "",
  turnoverPerProfitLoss: 0, turnoverPerGstr1: 0, turnoverPerGstr3b: 0, turnoverPerAis: 0,
  advancesReceivedForServices: 0, interStateBranchTransfers: 0, capitalAssetsGrossSaleValue: 0, recoveryOfExpensesNotChargedToPl: 0,
  exemptNonGstSuppliesInPl: 0, unbilledRevenueRecognizedInPl: 0, financialCreditNotesIssued: 0, pureAgentReimbursements: 0,
};

export default function TurnoverReconClient() {
  const [input, setInput] = useState<TurnoverReconInput>(SAMPLE_RECON);
  const [activeTab, setActiveTab] = useState<"statement" | "inputs" | "objection">("statement");
  const [copied, setCopied] = useState(false);

  const recon = computeTurnoverReconciliation(input);

  function handleCopyObjection() {
    navigator.clipboard.writeText(recon.section143ObjectionDraft).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-20">
      {input.entityName === SAMPLE_RECON.entityName && (
        <div role="note" className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-stone-800 sm:px-6 lg:px-8">
            <span>These are example figures for {SAMPLE_RECON.entityName}, not yours.</span>
            <button type="button" onClick={() => { setInput(BLANK); setActiveTab("inputs"); }} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold hover:border-brand-600">Start with my own figures</button>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <Link href="/tools" className="hover:text-brand-700">Tools Directory</Link>
                <span>/</span>
                <span className="text-brand-700 font-bold">Turnover Reconciliation</span>
              </div>
              <h1 className="mt-1 text-2xl font-black text-stone-900 sm:text-3xl">
                GSTR vs ITR Turnover Reconciliation Engine
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                Defend against Section 143(1)(a)(vi) prima-facie mismatch notices. Reconciles P&amp;L turnover with GSTR-1, GSTR-3B &amp; AIS in compliance with ICAI Guidance Notes.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-bold border ${
                recon.isFullyReconciled
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-rose-50 text-rose-800 border-rose-200"
              }`}>
                {recon.isFullyReconciled ? "✓ 100% Reconciled (Zero Variance)" : `⚠️ ₹${Math.abs(recon.varianceGstr1VsComputed).toLocaleString("en-IN")} Difference`}
              </span>
              <button
                type="button"
                onClick={handleCopyObjection}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700 transition"
              >
                {copied ? "✓ Copied Written Submission" : "📋 Copy s.143(1) Objection Letter"}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-b border-stone-200">
            {[
              { id: "statement", label: "📄 1. ICAI Turnover Reconciliation Statement" },
              { id: "inputs", label: "⚙️ 2. Data & Adjustment Inputs" },
              { id: "objection", label: "⚖️ 3. Formal s.143(1)(a)(vi) Defense Petition" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2.5 text-xs font-bold rounded-t-lg transition border-b-2 ${
                  activeTab === tab.id
                    ? "border-brand-600 text-brand-700 bg-brand-50/50"
                    : "border-transparent text-stone-600 hover:text-stone-900 hover:bg-stone-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">P&amp;L Revenue (ITR)</span>
            <div className="mt-2 text-2xl font-black text-stone-900">
              ₹{recon.turnoverPerProfitLoss.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-stone-500">Revenue from operations in audited books</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-700">GSTR-1 Outward Supply</span>
            <div className="mt-2 text-2xl font-black text-brand-900">
              ₹{recon.reportedGstr1Turnover.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-stone-500">Aggregated GST outward returns</p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">Computed GST Base</span>
            <div className="mt-2 text-2xl font-black text-purple-900">
              ₹{recon.computedGstTurnover.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-stone-500">P&amp;L + Additions - Deductions</p>
          </div>

          <div className={`rounded-xl border p-5 shadow-sm ${
            recon.isFullyReconciled ? "border-emerald-200 bg-emerald-50/50" : "border-rose-200 bg-rose-50/50"
          }`}>
            <span className={`text-xs font-bold uppercase tracking-wider ${
              recon.isFullyReconciled ? "text-emerald-700" : "text-rose-700"
            }`}>
              Unreconciled Delta
            </span>
            <div className={`mt-2 text-2xl font-black ${
              recon.isFullyReconciled ? "text-emerald-900" : "text-rose-900"
            }`}>
              ₹{recon.varianceGstr1VsComputed.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-stone-600">
              {recon.isFullyReconciled ? "100% matched to GSTR-1" : "Adjustment required"}
            </p>
          </div>
        </div>

        {/* TAB 1: STATEMENT */}
        {activeTab === "statement" && (
          <div className="space-y-6">
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-200 bg-stone-50 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Statutory Statement of Turnover Reconciliation (ICAI Standard Format)
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Assessee: {input.entityName} &bull; PAN: {input.pan} &bull; FY: {input.financialYear}
                  </p>
                </div>
                <span className="rounded bg-stone-200/70 px-2.5 py-1 text-xs font-mono font-bold text-stone-700">
                  Form 3CD Clause 21 / ICAI Guidance
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 border-b border-stone-200 font-bold">
                    <tr>
                      <th className="px-6 py-3.5">Particulars of Reconciling Item</th>
                      <th className="px-4 py-3.5">Statutory &amp; Accounting Basis</th>
                      <th className="px-6 py-3.5 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {recon.icaiScheduleItems.map((item, idx) => (
                      <tr
                        key={idx}
                        className={
                          item.type === "base"
                            ? "bg-stone-50/50 font-semibold"
                            : item.type === "result"
                            ? "bg-brand-50/40 font-extrabold border-t-2 border-stone-300"
                            : item.type === "addition"
                            ? "hover:bg-stone-50"
                            : "hover:bg-stone-50 text-stone-700"
                        }
                      >
                        <td className="px-6 py-3">
                          <span className={item.type === "addition" ? "text-emerald-800 font-medium" : item.type === "deduction" ? "text-rose-800 font-medium" : "text-stone-900 font-bold"}>
                            {item.particulars}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-stone-500 font-mono text-[11px]">{item.legalReference}</td>
                        <td className="px-6 py-3 font-mono font-bold text-right text-sm">
                          {item.amount < 0 ? `(₹${Math.abs(item.amount).toLocaleString("en-IN")})` : `₹${item.amount.toLocaleString("en-IN")}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INPUTS */}
        {activeTab === "inputs" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-stone-900 mb-4">Reported Turnovers</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-600">P&amp;L Turnover (ITR) (₹)</label>
                  <input
                    type="number"
                    value={input.turnoverPerProfitLoss}
                    onChange={(e) => setInput({ ...input, turnoverPerProfitLoss: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">GSTR-1 Outward Supplies (₹)</label>
                  <input
                    type="number"
                    value={input.turnoverPerGstr1}
                    onChange={(e) => setInput({ ...input, turnoverPerGstr1: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">GSTR-3B Taxable Supplies (₹)</label>
                  <input
                    type="number"
                    value={input.turnoverPerGstr3b}
                    onChange={(e) => setInput({ ...input, turnoverPerGstr3b: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">AIS Turnover (₹)</label>
                  <input
                    type="number"
                    value={input.turnoverPerAis}
                    onChange={(e) => setInput({ ...input, turnoverPerAis: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Additions */}
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">+ Additions</span>
                  <h3 className="text-sm font-bold text-stone-900">Items Taxable in GST but Not in P&amp;L</h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Advances for Services (Sec. 13 CGST Act) (₹)
                    </label>
                    <input
                      type="number"
                      value={input.advancesReceivedForServices}
                      onChange={(e) => setInput({ ...input, advancesReceivedForServices: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Inter-State Branch Transfers (Schedule I distinct persons) (₹)
                    </label>
                    <input
                      type="number"
                      value={input.interStateBranchTransfers}
                      onChange={(e) => setInput({ ...input, interStateBranchTransfers: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Capital Assets Gross Sale Invoices (₹)
                    </label>
                    <input
                      type="number"
                      value={input.capitalAssetsGrossSaleValue}
                      onChange={(e) => setInput({ ...input, capitalAssetsGrossSaleValue: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                </div>
              </div>

              {/* Deductions */}
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">- Deductions</span>
                  <h3 className="text-sm font-bold text-stone-900">Items in P&amp;L but Not in GST Turnover</h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Exempt &amp; Non-GST Income in P&amp;L (Interest, Dividends) (₹)
                    </label>
                    <input
                      type="number"
                      value={input.exemptNonGstSuppliesInPl}
                      onChange={(e) => setInput({ ...input, exemptNonGstSuppliesInPl: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Unbilled Revenue Accrued under Ind AS 115 (No GST invoice yet) (₹)
                    </label>
                    <input
                      type="number"
                      value={input.unbilledRevenueRecognizedInPl}
                      onChange={(e) => setInput({ ...input, unbilledRevenueRecognizedInPl: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Financial / Commercial Credit Notes Issued (₹)
                    </label>
                    <input
                      type="number"
                      value={input.financialCreditNotesIssued}
                      onChange={(e) => setInput({ ...input, financialCreditNotesIssued: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: OBJECTION PETITION */}
        {activeTab === "objection" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Formal Legal Submission under Section 143(1)(a)(vi)
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Ready-to-upload objection letter citing jurisdictional precedents on GST vs Income-tax turnover differences.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyObjection}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
                >
                  {copied ? "✓ Copied" : "📋 Copy Submission Text"}
                </button>
              </div>

              <div className="mt-6 rounded-xl border border-stone-200 bg-stone-900 p-6 font-mono text-xs text-stone-200 leading-relaxed overflow-x-auto shadow-inner whitespace-pre-wrap">
                {recon.section143ObjectionDraft}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
