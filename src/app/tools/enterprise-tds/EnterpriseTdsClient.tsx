"use client";

import { useState } from "react";
import {
  TDS_STATUTORY_REGISTRY,
  validateTdsTransaction,
  computeTdsLateFiling,
  Quarter,
} from "@/lib/tdsCompliance";

export default function EnterpriseTdsClient() {
  const [tab, setTab] = useState<"validator" | "latefee">("validator");

  // Validator state
  const [payeeName, setPayeeName] = useState("Alpha Advisory LLP");
  const [payeePan, setPayeePan] = useState("AAFFA1234F");
  const [sectionCode, setSectionCode] = useState<keyof typeof TDS_STATUTORY_REGISTRY>("194J_PROF");
  const [amountPaid, setAmountPaid] = useState<number>(150_000);
  const [tdsDeducted, setTdsDeducted] = useState<number>(15_000);

  // Late fee state
  const [quarter, setQuarter] = useState<Quarter>("Q1");
  const [totalTdsReturn, setTotalTdsReturn] = useState<number>(85_000);
  const [daysDelayed, setDaysDelayed] = useState<number>(25);

  const testTx = {
    id: "tx_1",
    payeeName,
    payeePan,
    sectionCode,
    amountPaid,
    tdsDeducted,
  };

  const issues = validateTdsTransaction(testTx);
  const rule = TDS_STATUTORY_REGISTRY[sectionCode];

  // Calculate late filing based on the statutory deadline for the selected quarter
  const qDeadlines: Record<string, string> = {
    Q1: "2025-07-31T00:00:00.000Z",
    Q2: "2025-10-31T00:00:00.000Z",
    Q3: "2026-01-31T00:00:00.000Z",
    Q4: "2026-05-31T00:00:00.000Z",
  };
  const baseDueDate = new Date(qDeadlines[quarter] || "2025-07-31T00:00:00.000Z");
  const filingDate = new Date(baseDueDate.getTime() + daysDelayed * 86_400_000);
  const lateFeeResult = computeTdsLateFiling({
    quarter,
    filingYear: 2025,
    actualFilingDate: filingDate,
    totalTdsAmount: totalTdsReturn,
  });

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex border-b border-stone-200">
        <button
          onClick={() => setTab("validator")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
            tab === "validator"
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          1 · Payment Rate &amp; PAN Health Check
        </button>
        <button
          onClick={() => setTab("latefee")}
          className={`pb-3 px-4 text-sm font-bold border-b-2 transition ${
            tab === "latefee"
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          2 · Section 234E Late Filing Fee Calculator
        </button>
      </div>

      {tab === "validator" ? (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                TDS Statutory Section
              </label>
              <select
                value={sectionCode}
                onChange={(e) => {
                  const sc = e.target.value as keyof typeof TDS_STATUTORY_REGISTRY;
                  setSectionCode(sc);
                  const newRule = TDS_STATUTORY_REGISTRY[sc];
                  if (newRule) {
                    setTdsDeducted(Math.round(amountPaid * (newRule.standardRatePct / 100)));
                  }
                }}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
              >
                {Object.entries(TDS_STATUTORY_REGISTRY).map(([code, r]) => (
                  <option key={code} value={code}>
                    {r.section} — {r.description} ({r.standardRatePct}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                Payee Legal Name / Vendor
              </label>
              <input
                type="text"
                value={payeeName}
                onChange={(e) => setPayeeName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
                placeholder="Alpha Advisory LLP"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                Payee PAN (Format: 5 letters, 4 digits, 1 letter)
              </label>
              <input
                type="text"
                value={payeePan}
                onChange={(e) => setPayeePan(e.target.value.toUpperCase().slice(0, 10))}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold font-mono"
                placeholder="ABCDE1234F"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                Gross Payment / Bill Amount ₹
              </label>
              <input
                type="number"
                value={amountPaid}
                onChange={(e) => {
                  const amt = Math.max(0, Number(e.target.value) || 0);
                  setAmountPaid(amt);
                  setTdsDeducted(Math.round(amt * (rule.standardRatePct / 100)));
                }}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
              >
              </input>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                Actual TDS Deducted ₹
              </label>
              <input
                type="number"
                value={tdsDeducted}
                onChange={(e) => setTdsDeducted(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
              />
            </div>
          </div>

          {/* Section guidance */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs text-stone-600">
            <strong>Statutory Rule u/s {rule.section}:</strong> {rule.statutoryNotes} (Limit: ₹
            {rule.thresholdAnnual.toLocaleString("en-IN")} {rule.per === "month" ? "a month" : "a year"})
          </div>

          {/* Audit Results */}
          <div>
            <h3 className="text-sm font-bold text-stone-900">Compliance Audit Result</h3>
            {issues.length === 0 ? (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                ✓ <strong>Fully Compliant!</strong> TDS of ₹{tdsDeducted.toLocaleString("en-IN")} at {rule.standardRatePct}% matches the statutory requirement under Section {rule.section}. Valid PAN provided.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {issues.map((iss, idx) => (
                  <div
                    key={`issue_${idx}`}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
                  >
                    <div className="font-bold flex items-center gap-2">
                      <span className="text-rose-600">⚠</span> {iss.message}
                    </div>
                    <p className="mt-1 text-xs text-rose-700">
                      <strong>Recourse:</strong> {iss.statutoryRecourse}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Late Fee Calculator */
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                TDS Return Quarter
              </label>
              <select
                value={quarter}
                onChange={(e) => setQuarter(e.target.value as Quarter)}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
              >
                <option value="Q1">Q1 (Due: 31 July)</option>
                <option value="Q2">Q2 (Due: 31 October)</option>
                <option value="Q3">Q3 (Due: 31 January)</option>
                <option value="Q4">Q4 (Due: 31 May)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                Total TDS in Return ₹
              </label>
              <input
                type="number"
                value={totalTdsReturn}
                onChange={(e) => setTotalTdsReturn(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-stone-500">
                Days of Delay
              </label>
              <input
                type="number"
                value={daysDelayed}
                onChange={(e) => setDaysDelayed(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-stone-300 p-2.5 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="rounded-xl bg-linear-to-r from-stone-900 to-stone-800 p-6 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-stone-400">
                  Section 234E Late Filing Fee
                </div>
                <div className="mt-1 text-3xl font-black text-amber-300">
                  ₹{lateFeeResult.lateFee234E.toLocaleString("en-IN")}
                </div>
                <p className="mt-2 text-xs text-stone-300">{lateFeeResult.summary}</p>
              </div>
              <div className="text-right text-xs text-stone-400 border-l border-white/10 pl-6">
                <div>Statutory Due: {lateFeeResult.statutoryDueDate}</div>
                <div>Statutory Rate: ₹200 / day</div>
                <div>Max Cap: ₹{totalTdsReturn.toLocaleString("en-IN")}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
