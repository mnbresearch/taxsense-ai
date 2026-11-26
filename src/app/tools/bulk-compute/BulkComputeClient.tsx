"use client";

import { useState, useMemo } from "react";
import { batchComputeProfiles, parseCsvBatch } from "@/lib/batchCompute";

const SAMPLE_CSV = `Name, GrossSalary, BasicDA, HRA, RentPaid, City, 80C, 80D
Aarav Sharma, 1800000, 900000, 360000, 420000, Mumbai, 150000, 25000
Priya Nair, 2600000, 1300000, 520000, 600000, Bengaluru, 150000, 50000
Rohan Verma, 1150000, 575000, 180000, 120000, Pune, 100000, 15000
Kavita Joshi, 3800000, 1900000, 760000, 840000, Delhi, 150000, 75000
Siddharth Rao, 1500000, 750000, 300000, 0, Hyderabad, 50000, 25000`;

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function BulkComputeClient() {
  const [csv, setCsv] = useState<string>(SAMPLE_CSV);

  const summary = useMemo(() => {
    const profiles = parseCsvBatch(csv);
    return batchComputeProfiles(profiles);
  }, [csv]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCsv(reader.result);
    };
    reader.readAsText(file);
  }

  function exportResultCsv() {
    if (!summary.results.length) return;
    const headers = [
      "ID",
      "Client / Employee",
      "Gross Income (INR)",
      "Old Regime Tax",
      "New Regime Tax",
      "Recommended Regime",
      "Savings (INR)",
      "ITR Form",
      "Effective Rate %",
    ];
    const rows = summary.results.map((r) => [
      r.id,
      `"${r.name.replace(/"/g, '""')}"`,
      r.grossIncome,
      r.oldRegimeTax,
      r.newRegimeTax,
      r.recommendedRegime.toUpperCase(),
      r.savingsRupees,
      r.itrForm,
      r.effectiveRatePct,
    ]);
    const content = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((x) => x.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(content));
    link.setAttribute("download", `TaxSense_Bulk_Audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* CSV Input Area */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              1. Paste CSV or Upload Client Payroll Batch (up to 500 rows, computed 100% locally)
            </h2>
            <p className="text-[11px] text-stone-500">
              Columns: <code>Name, GrossSalary, BasicDA, HRA, RentPaid, City, 80C, 80D</code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100">
              Upload CSV File
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => setCsv(SAMPLE_CSV)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              Reset Sample Batch
            </button>
          </div>
        </div>

        <textarea
          rows={6}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          className="w-full rounded-xl border border-stone-300 bg-white p-3 font-mono text-xs text-stone-800 focus:border-brand-600 focus:outline-hidden"
        />
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">Clients Computed</span>
          <span className="mt-1 block text-2xl font-black text-stone-900">{summary.validRecords}</span>
          <span className="text-xs text-stone-500">
            New: {summary.regimeBreakdown.newRegimePct}% · Old: {summary.regimeBreakdown.oldRegimePct}%
          </span>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">Gross Income Audited</span>
          <span className="mt-1 block text-2xl font-black text-stone-900">{inr(summary.totalGrossIncome)}</span>
          <span className="text-xs text-stone-500">Aggregate client base</span>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">Aggregate Tax Saved</span>
          <span className="mt-1 block text-2xl font-black text-emerald-700">{inr(summary.aggregateSavings)}</span>
          <span className="text-xs text-emerald-700">Avg {inr(summary.averageSavingsPerEmployee)} / client</span>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 block">Export Firm Report</span>
            <span className="mt-1 block text-xs text-stone-600">Download full audit table for billing or filing.</span>
          </div>
          <button
            type="button"
            onClick={exportResultCsv}
            disabled={summary.results.length === 0}
            className="mt-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            ⬇ Export Audited CSV
          </button>
        </div>
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            <tr>
              <th className="p-3.5">Client / Employee</th>
              <th className="p-3.5 text-right">Gross Income</th>
              <th className="p-3.5 text-right">Old Regime Tax</th>
              <th className="p-3.5 text-right">New Regime Tax</th>
              <th className="p-3.5">Optimal Call</th>
              <th className="p-3.5 text-right text-emerald-700">Saved</th>
              <th className="p-3.5">ITR Form</th>
              <th className="p-3.5 text-right">Eff. Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-stone-700">
            {summary.results.map((r) => (
              <tr key={r.id} className="hover:bg-stone-50">
                <td className="p-3.5 font-semibold text-stone-900">{r.name}</td>
                <td className="p-3.5 text-right font-mono">{inr(r.grossIncome)}</td>
                <td className="p-3.5 text-right font-mono">{inr(r.oldRegimeTax)}</td>
                <td className="p-3.5 text-right font-mono">{inr(r.newRegimeTax)}</td>
                <td className="p-3.5">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                      r.recommendedRegime === "new"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {r.recommendedRegime}
                  </span>
                </td>
                <td className="p-3.5 text-right font-mono font-bold text-emerald-700">{inr(r.savingsRupees)}</td>
                <td className="p-3.5 font-mono text-stone-600">{r.itrForm}</td>
                <td className="p-3.5 text-right font-mono">{r.effectiveRatePct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
