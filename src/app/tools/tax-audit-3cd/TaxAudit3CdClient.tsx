"use client";

import { useState } from "react";
import Link from "next/link";
import {
  calculateTaxAudit3Cd,
  evaluateMsmeInvoices,
  evaluateTdsDefaults,
  type CashExpenditureItem,
  type MsmeInvoice,
  type StatutoryLiabilityItem,
  type TaxAuditInput,
  type TdsDefaultItem,
} from "@/lib/taxAudit3cd";
import AddRow, { type RowField } from "./AddRow";

const RETURN_DUE = "2026-10-31";
const MSME_FIELDS: readonly RowField[] = [
  { key: "supplierName", label: "Supplier" },
  { key: "supplierType", label: "Udyam category", type: "select", options: [["micro", "Micro"], ["small", "Small"], ["medium", "Medium"]] },
  { key: "invoiceAmount", label: "Bill amount (₹)", type: "number" },
  { key: "invoiceDate", label: "Bill date", type: "date" },
  { key: "hasWrittenAgreement", label: "Written agreement on credit days", type: "check" },
  { key: "agreedDays", label: "Agreed days (45 at most)", type: "number", start: "45", optional: true },
  { key: "actualPaymentDate", label: "Paid on (blank if unpaid)", type: "date", optional: true },
];
const CASH_FIELDS: readonly RowField[] = [
  { key: "payeeName", label: "Paid to" },
  { key: "natureOfPayment", label: "For" },
  { key: "amount", label: "Cash paid in one day (₹)", type: "number" },
  { key: "paymentDate", label: "Date", type: "date" },
  { key: "isGoodsCarriage", label: "Transporter", type: "check" },
  { key: "coveredByRule6DD", label: "Rule 6DD exception applies", type: "check" },
  { key: "rule6DdReason", label: "Which exception", optional: true },
];
const TDS_FIELDS: readonly RowField[] = [
  { key: "payeeName", label: "Paid to" },
  { key: "natureOfExpense", label: "For" },
  { key: "section", label: "Section", type: "select", options: ["194C", "194J", "194H", "194I", "194A", "194Q", "194T"].map((x) => [x, x] as [string, string]) },
  { key: "amount", label: "Expense (₹)", type: "number" },
  { key: "tdsDeductible", label: "TDS that was due (₹)", type: "number" },
  { key: "tdsDeducted", label: "TDS deducted (₹)", type: "number", optional: true },
  { key: "dateOfDepositWithGovt", label: "Deposited on (blank if not)", type: "date", optional: true },
];
const DUES_FIELDS: readonly RowField[] = [
  { key: "head", label: "Head", type: "select", options: [["GST", "GST"], ["Provident_Fund", "Provident fund"], ["ESI", "ESI"], ["Bonus_Commission", "Bonus or commission"], ["Bank_Interest", "Bank interest"], ["Leave_Encashment", "Leave encashment"]] },
  { key: "amountPayableAsOnMarch31", label: "Payable on 31 March (₹)", type: "number" },
  { key: "paidBeforeDueDate139", label: `Paid by ${RETURN_DUE} (₹)`, type: "number", optional: true },
];

const SAMPLE_DATA: TaxAuditInput = {
  financialYear: "2025-26",
  assessmentYear: "2026-27",
  entityName: "Apex Forge & Engineering LLP",
  pan: "AALFA4910C",
  entityType: "llp",
  grossTurnover: 42_500_000,
  netProfitPerProfitLoss: 3_800_000,
  msmeInvoices: [
    {
      id: "msme-1",
      supplierName: "Micro Tools & Dies (Micro)",
      supplierType: "micro",
      invoiceAmount: 280_000,
      invoiceDate: "2026-01-12",
      hasWrittenAgreement: true,
      agreedDays: 45,
      actualPaymentDate: "2026-05-18",
    },
    {
      id: "msme-2",
      supplierName: "Apex Corrugated Boxes (Small)",
      supplierType: "small",
      invoiceAmount: 140_000,
      invoiceDate: "2026-03-24",
      hasWrittenAgreement: false,
      actualPaymentDate: "2026-03-29",
    },
    {
      id: "msme-3",
      supplierName: "Omni Steels (Medium)",
      supplierType: "medium",
      invoiceAmount: 950_000,
      invoiceDate: "2026-01-15",
      hasWrittenAgreement: true,
      agreedDays: 60,
      actualPaymentDate: "2026-06-10",
    },
  ],
  cashExpenditures: [
    {
      id: "cash-1",
      payeeName: "Mittal Plant Overhaulers",
      natureOfPayment: "Press machine emergency repair",
      amount: 35_000,
      paymentDate: "2025-10-14",
      isGoodsCarriage: false,
      coveredByRule6DD: false,
    },
    {
      id: "cash-2",
      payeeName: "All India Roadways",
      natureOfPayment: "Inter-state freight transportation",
      amount: 32_000,
      paymentDate: "2025-11-20",
      isGoodsCarriage: true,
      coveredByRule6DD: false,
    },
    {
      id: "cash-3",
      payeeName: "Village Producer Co-op",
      natureOfPayment: "Raw timber / agricultural produce",
      amount: 60_000,
      paymentDate: "2026-02-18",
      isGoodsCarriage: false,
      coveredByRule6DD: true,
      rule6DdReason: "Rule 6DD(e) agricultural/cottage produce purchased directly from grower",
    },
  ],
  tdsDefaults: [
    {
      id: "tds-1",
      payeeName: "Cybertech Advisors Pvt Ltd",
      natureOfExpense: "ERP software consultancy",
      section: "194J",
      amount: 250_000,
      tdsDeductible: 25_000,
      tdsDeducted: 0,
      tdsPaidToGovt: 0,
      returnDueDate: "2026-10-31",
    },
  ],
  statutoryLiabilities: [
    {
      id: "stat-1",
      head: "GST",
      amountPayableAsOnMarch31: 450_000,
      paidBeforeDueDate139: 350_000,
      paidAfterDueDate: 100_000,
      unpaidAmount: 100_000,
      dueDate139: "2026-10-31",
    },
    {
      id: "stat-2",
      head: "Bonus_Commission",
      amountPayableAsOnMarch31: 180_000,
      paidBeforeDueDate139: 180_000,
      paidAfterDueDate: 0,
      unpaidAmount: 0,
      dueDate139: "2026-10-31",
    },
  ],
  personalExpensesChargedToPl: 45_000,
  penaltiesAndFinesChargedToPl: 12_000,
  csrExpenditureChargedToPl: 80_000,
};

/** An empty desk: nothing in it is anybody's figure. */
const BLANK: TaxAuditInput = {
  ...SAMPLE_DATA, entityName: "", pan: "", grossTurnover: 0, netProfitPerProfitLoss: 0,
  msmeInvoices: [], cashExpenditures: [], tdsDefaults: [], statutoryLiabilities: [],
  personalExpensesChargedToPl: 0, penaltiesAndFinesChargedToPl: 0, csrExpenditureChargedToPl: 0,
};

export default function TaxAudit3CdClient() {
  const [data, setData] = useState<TaxAuditInput>(SAMPLE_DATA);
  const [activeTab, setActiveTab] = useState<"summary" | "msme" | "cash" | "tds" | "statutory" | "report">("summary");
  const [copied, setCopied] = useState(false);

  const result = calculateTaxAudit3Cd(data);
  // The tables read the same rulings as the totals above them.
  const msmeRuling = new Map(evaluateMsmeInvoices(data.msmeInvoices).overdueInvoices.map((i) => [i.id, i.isDisallowedCurrentYear]));
  const tdsRuling = new Map(evaluateTdsDefaults(data.tdsDefaults).breachedItems.map((i) => [i.id, i]));
  type Lists = "msmeInvoices" | "cashExpenditures" | "tdsDefaults" | "statutoryLiabilities";
  const add = (list: Lists, row: { id: string }) => setData((d) => ({ ...d, [list]: [...d[list], row] }));
  const remove = (list: Lists, id: string, name: string) => (
    <button type="button" aria-label={`Remove ${name}`} onClick={() => setData((d) => ({ ...d, [list]: d[list].filter((x) => x.id !== id) }))} className="ml-2 font-normal text-stone-400 hover:text-rose-700">Remove</button>
  );

  function handleCopyReport() {
    const reportText = [
      `========================================================================`,
      `FORM 3CD TAX AUDIT REPORT OBSERVATIONS & DISALLOWANCE RECONCILIATION`,
      `Assessee: ${data.entityName} | PAN: ${data.pan} | AY: ${data.assessmentYear}`,
      `Statutory Authority: Sec. 44AB (Act 1961) ↔ Sec. 58/59 (Act 2025)`,
      `========================================================================\n`,
      `1. NET PROFIT & BUSINESS INCOME RECONCILIATION:`,
      `   Net Profit as per Profit & Loss A/c: ₹${data.netProfitPerProfitLoss.toLocaleString("en-IN")}`,
      `   Add: Total Inadmissible Disallowances: ₹${result.totalDisallowances.toLocaleString("en-IN")}`,
      `   ------------------------------------------------------------------------`,
      `   Computed Taxable Business Income:    ₹${result.taxableIncomeFromBusiness.toLocaleString("en-IN")}\n`,
      `2. SPECIFIC CLAUSE DISALLOWANCES:`,
      ...result.clauses.map(
        (c) =>
          `   - ${c.clauseNumber} [${c.section1961} / ${c.section2025}]: ₹${c.disallowedAmount.toLocaleString("en-IN")}\n     ${c.clauseTitle}\n     Note: ${c.statutoryNote}`
      ),
      `\n3. AUDITOR'S STATUTORY QUALIFICATIONS & NOTES (FOR FORM 3CA/3CB):`,
      ...result.auditQualifications.map((q, i) => `   (${i + 1}) ${q}`),
      `\n========================================================================`,
      `Generated deterministically via TaxSense AI Form 3CD Clause Engine`,
    ].join("\n");

    navigator.clipboard.writeText(reportText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-20">
      {data.entityName === SAMPLE_DATA.entityName && (
        <div role="note" className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-stone-800 sm:px-6 lg:px-8">
            <span>These are example figures for {SAMPLE_DATA.entityName}, not yours.</span>
            <button type="button" onClick={() => setData(BLANK)} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold hover:border-brand-600">Start with my own figures</button>
          </div>
        </div>
      )}
      {/* Top Banner */}
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                <Link href="/tools" className="hover:text-brand-700">Tools Directory</Link>
                <span>/</span>
                <span className="text-brand-700 font-bold">Tax Audit Desk</span>
              </div>
              <h1 className="mt-1 text-2xl font-black text-stone-900 sm:text-3xl">
                Form 3CD Tax Audit Suite (Section 44AB)
              </h1>
              <p className="mt-1 text-sm text-stone-600">
                Autonomous clause auditor for CAs. Instant Clause 43B(h) MSME overdue calculations, Clause 40A(3) cash limits, Clause 40(a)(ia) TDS defaults, and dual-act citations (Act 1961 ↔ Act 2025).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                ✓ Act 2025 Sec. 58/59 Ready
              </span>
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700 transition"
              >
                {copied ? "✓ Copied to Clipboard" : "📋 Copy Audit Notes"}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-b border-stone-200">
            {[
              { id: "summary", label: "📊 1. Reconciliation & Overview" },
              { id: "msme", label: "🏭 2. Clause 43B(h) MSME Checker" },
              { id: "cash", label: "💵 3. Clause 40A(3) Cash Limit" },
              { id: "tds", label: "📑 4. Clause 40(a)(ia) TDS Defaults" },
              { id: "statutory", label: "⚖️ 5. Clause 26 & Sec. 37 Items" },
              { id: "report", label: "📝 6. Form 3CB/CD Notes" },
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
        {/* TAB 1: SUMMARY & RECONCILIATION */}
        {activeTab === "summary" && (
          <div className="space-y-6">
            {/* Entity Header Card */}
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-stone-900 mb-4">Assessee Details & Financial Overview</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-500">Entity Name</label>
                  <input
                    type="text"
                    value={data.entityName}
                    onChange={(e) => setData({ ...data, entityName: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-500">Permanent Account Number (PAN)</label>
                  <input
                    type="text"
                    value={data.pan}
                    onChange={(e) => setData({ ...data, pan: e.target.value.toUpperCase() })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono font-semibold text-stone-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-500">Gross Turnover (₹)</label>
                  <input
                    type="number"
                    value={data.grossTurnover}
                    onChange={(e) => setData({ ...data, grossTurnover: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                  />
                  <label className="mt-2 flex items-center gap-2 text-xs text-stone-600"><input type="checkbox" checked={Boolean(data.mostlyDigital)} onChange={(e) => setData({ ...data, mostlyDigital: e.target.checked })} /> Cash is 5% or less of receipts and of payments</label>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-500">Net Profit per P&amp;L (₹)</label>
                  <input
                    type="number"
                    value={data.netProfitPerProfitLoss}
                    onChange={(e) => setData({ ...data, netProfitPerProfitLoss: Number(e.target.value) || 0 })}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                  />
                </div>
              </div>
            </div>

            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">Audit Status</span>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-xl font-extrabold text-brand-700">
                    {result.isAuditMandatory ? "Mandatory u/s 44AB" : "Not Required"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {result.isAuditMandatory
                    ? "Turnover exceeds ₹1 Cr statutory floor (Sec. 58/59 Act 2025)"
                    : "Turnover within presumptive or safe bounds"}
                </p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Total Disallowances</span>
                <div className="mt-2 text-2xl font-black text-rose-900">
                  + ₹{result.totalDisallowances.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-rose-600">Added back across 5 Form 3CD clauses</p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Taxable Business Income</span>
                <div className="mt-2 text-2xl font-black text-emerald-900">
                  ₹{result.taxableIncomeFromBusiness.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-emerald-600">Reconciled figure for ITR-3 / 5 / 6</p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">MSME 43B(h) Add-Back</span>
                <div className="mt-2 text-2xl font-black text-amber-900">
                  ₹{result.msmeClause43BhDisallowance.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-amber-700">Sec. 57(h) delayed payments</p>
              </div>
            </div>

            {/* Reconciliation Table */}
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-200 bg-stone-50/80 px-6 py-4">
                <h3 className="text-sm font-bold text-stone-900">
                  Reconciliation of Accounting Net Profit to Taxable Business Income
                </h3>
              </div>
              <div className="divide-y divide-stone-200 text-sm">
                <div className="flex items-center justify-between px-6 py-3.5 bg-stone-50/30 font-semibold text-stone-800">
                  <span>Net Profit as per Audited Profit &amp; Loss Account</span>
                  <span className="font-mono text-base">₹{data.netProfitPerProfitLoss.toLocaleString("en-IN")}</span>
                </div>

                {result.clauses.map((clause) => (
                  <div key={clause.clauseNumber} className="flex items-center justify-between px-6 py-3 hover:bg-stone-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-700">
                          {clause.clauseNumber}
                        </span>
                        <span className="font-semibold text-stone-900">{clause.clauseTitle}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-stone-500">
                        {clause.section1961} &bull; <span className="font-medium text-brand-700">{clause.section2025}</span>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-rose-700">
                      + ₹{clause.disallowedAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}

                <div className="flex items-center justify-between px-6 py-4 bg-brand-50/40 font-extrabold text-stone-900 border-t-2 border-stone-300">
                  <span className="text-base text-brand-950">
                    Computed Taxable Income under the Head &quot;Profits &amp; Gains of Business or Profession&quot;
                  </span>
                  <span className="font-mono text-lg text-brand-800">
                    ₹{result.taxableIncomeFromBusiness.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MSME CLAUSE 43B(h) */}
        {activeTab === "msme" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                      High Audit Scrutiny
                    </span>
                    <span className="text-xs font-bold text-brand-700">Sec. 43B(h) / Sec. 57(h) Act 2025</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-stone-900">
                    Clause 43B(h): MSME Overdue Payment Disallowance &amp; Sec. 16 Interest
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    Payments to Micro and Small enterprises must be made within 15 days (no agreement) or agreed period up to 45 days.
                    Unpaid amounts at year-end paid after statutory due dates are <strong>100% disallowed</strong> in the current assessment year.
                    Proviso to Section 43B (filing due date) does NOT apply!
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-stone-500">Disallowed Amount</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.msmeClause43BhDisallowance.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Invoices List */}
              <div className="mt-6 overflow-hidden rounded-xl border border-stone-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 border-b border-stone-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">Supplier Name</th>
                      <th className="px-3 py-3 font-bold">Type</th>
                      <th className="px-3 py-3 font-bold">Invoice Date</th>
                      <th className="px-3 py-3 font-bold">Credit Limit</th>
                      <th className="px-3 py-3 font-bold">Payment Date</th>
                      <th className="px-3 py-3 font-bold text-right">Amount (₹)</th>
                      <th className="px-4 py-3 font-bold text-center">43B(h) Disallowed?</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.msmeInvoices.map((inv) => {
                      const isDisallowed = msmeRuling.get(inv.id) === true;
                      return (
                        <tr key={inv.id} className={isDisallowed ? "bg-rose-50/40" : "hover:bg-stone-50"}>
                          <td className="px-4 py-3 font-semibold text-stone-900">{inv.supplierName}{remove("msmeInvoices", inv.id, inv.supplierName)}</td>
                          <td className="px-3 py-3 capitalize">
                            <span className={`rounded px-1.5 py-0.5 font-bold ${
                              inv.supplierType === "micro"
                                ? "bg-purple-100 text-purple-800"
                                : inv.supplierType === "small"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-stone-100 text-stone-600"
                            }`}>
                              {inv.supplierType}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-mono">{inv.invoiceDate}</td>
                          <td className="px-3 py-3">
                            {inv.hasWrittenAgreement ? `${inv.agreedDays ?? 45} days (Agreed)` : "15 days (Statutory)"}
                          </td>
                          <td className="px-3 py-3 font-mono">{inv.actualPaymentDate || "Unpaid"}</td>
                          <td className="px-3 py-3 font-mono font-bold text-right">
                            ₹{inv.invoiceAmount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isDisallowed ? (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                                ❌ Disallowed
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                                ✓ Allowed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <AddRow<Omit<MsmeInvoice, "id">> fields={MSME_FIELDS} what="Add bill" onAdd={(x) => add("msmeInvoices", x)} />
              <div className="mt-4 rounded-lg bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                <strong>Statutory Note for CAs:</strong> In terms of Office Memorandum of Ministry of MSME dated 02.07.2021, traders (retail and wholesale) are registered only for priority sector lending and are NOT considered suppliers for Section 15 of MSMED Act. Only micro and small manufacturers and service enterprises attract Section 43B(h) disallowance.
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CASH PAYMENTS 40A(3) */}
        {activeTab === "cash" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                      Statutory Ceiling
                    </span>
                    <span className="text-xs font-bold text-brand-700">Sec. 40A(3) / Sec. 55(3) Act 2025</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-stone-900">
                    Clause 21(d): Cash Expenditures Exceeding Prescribed Limit
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    Payments in cash exceeding ₹10,000 per person per day (or ₹35,000 for transport operators) are <strong>100% disallowed</strong>,
                    unless covered by the exceptions enumerated in Rule 6DD of the Income-tax Rules.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-stone-500">Disallowed Amount</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.cashDisallowance40A3.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-xl border border-stone-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 border-b border-stone-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">Payee Name</th>
                      <th className="px-3 py-3 font-bold">Nature of Payment</th>
                      <th className="px-3 py-3 font-bold">Category</th>
                      <th className="px-3 py-3 font-bold text-right">Amount (₹)</th>
                      <th className="px-3 py-3 font-bold">Rule 6DD Exception</th>
                      <th className="px-4 py-3 font-bold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.cashExpenditures.map((item) => {
                      const limit = item.isGoodsCarriage ? 35_000 : 10_000;
                      const isBreach = item.amount > limit && !item.coveredByRule6DD;
                      return (
                        <tr key={item.id} className={isBreach ? "bg-rose-50/40" : "hover:bg-stone-50"}>
                          <td className="px-4 py-3 font-semibold text-stone-900">{item.payeeName}{remove("cashExpenditures", item.id, item.payeeName)}</td>
                          <td className="px-3 py-3 text-stone-600">{item.natureOfPayment}</td>
                          <td className="px-3 py-3">
                            <span className="rounded bg-stone-100 px-1.5 py-0.5 font-medium text-stone-700">
                              {item.isGoodsCarriage ? "Transport (>₹35k)" : "General (>₹10k)"}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-mono font-bold text-right">
                            ₹{item.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-3 text-stone-500">
                            {item.coveredByRule6DD ? item.rule6DdReason || "Rule 6DD Covered" : "None"}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isBreach ? (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                                ❌ Disallowed
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                                ✓ Allowed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <AddRow<Omit<CashExpenditureItem, "id">> fields={CASH_FIELDS} what="Add cash payment" onAdd={(x) => add("cashExpenditures", x)} />
            </div>
          </div>
        )}

        {/* TAB 4: TDS DEFAULTS 40(a)(ia) */}
        {activeTab === "tds" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                      TDS Compliance
                    </span>
                    <span className="text-xs font-bold text-brand-700">Sec. 40(a)(ia) / Sec. 54(a)(ia) Act 2025</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-stone-900">
                    Clause 21(b) / 34: TDS Non-Deduction &amp; Late Deposit (30% Disallowance)
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    Failure to deduct TDS on payments to resident contractors, professionals, or rent — or failure to deposit the deducted tax on or before the return filing due date u/s 139(1) — triggers a <strong>30% disallowance</strong> of the gross expense.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-stone-500">30% Disallowance</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.tdsDisallowance40a_ia.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-xl border border-stone-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 border-b border-stone-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">Payee / Expense</th>
                      <th className="px-3 py-3 font-bold">Section</th>
                      <th className="px-3 py-3 font-bold text-right">Expense Amount (₹)</th>
                      <th className="px-3 py-3 font-bold text-right">TDS Deducted</th>
                      <th className="px-3 py-3 font-bold">Deposit Due Date</th>
                      <th className="px-4 py-3 font-bold text-right">30% Disallowance (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.tdsDefaults.map((tds) => (
                      <tr key={tds.id} className={tdsRuling.has(tds.id) ? "bg-rose-50/40" : "hover:bg-stone-50"}>
                        <td className="px-4 py-3 font-semibold text-stone-900">
                          {tds.payeeName}{remove("tdsDefaults", tds.id, tds.payeeName)}
                          <div className="text-stone-500">{tds.natureOfExpense}</div>
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-brand-700">{tds.section}</td>
                        <td className="px-3 py-3 font-mono text-right">₹{tds.amount.toLocaleString("en-IN")}</td>
                        <td className="px-3 py-3 font-mono text-right text-rose-600">
                          ₹{tds.tdsDeducted} / ₹{tds.tdsDeductible}
                        </td>
                        <td className="px-3 py-3 font-mono">{tds.returnDueDate}</td>
                        <td className="px-4 py-3 font-mono font-bold text-right text-rose-700">
                          ₹{(tdsRuling.get(tds.id)?.disallowance ?? 0).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AddRow<Omit<TdsDefaultItem, "id">> fields={TDS_FIELDS} what="Add expense" onAdd={(x) => add("tdsDefaults", { ...x, tdsPaidToGovt: x.dateOfDepositWithGovt ? x.tdsDeducted : 0, returnDueDate: RETURN_DUE } as TdsDefaultItem)} />
            </div>
          </div>
        )}

        {/* TAB 5: STATUTORY LIABILITIES & SEC 37 */}
        {activeTab === "statutory" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold text-brand-700">Sec. 43B / Sec. 57 Act 2025</span>
                  <h2 className="mt-1 text-lg font-bold text-stone-900">
                    Clause 26: Statutory Liabilities Unpaid Before Sec. 139(1) Due Date
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    GST, Provident Fund, ESI, and employee bonus unpaid on or before the due date specified under Section 139(1) are disallowed under Section 43B.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-stone-500">Unpaid Disallowance</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.statutoryDisallowance43B.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-hidden rounded-xl border border-stone-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-600 border-b border-stone-200">
                    <tr>
                      <th className="px-4 py-3 font-bold">Statutory Head</th>
                      <th className="px-3 py-3 font-bold text-right">Payable as on 31 March (₹)</th>
                      <th className="px-3 py-3 font-bold text-right">Paid before Due Date (₹)</th>
                      <th className="px-3 py-3 font-bold text-right">Unpaid Amount (₹)</th>
                      <th className="px-4 py-3 font-bold text-center">Audit Treatment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.statutoryLiabilities.map((item) => (
                      <tr key={item.id} className={item.unpaidAmount > 0 ? "bg-rose-50/40" : "hover:bg-stone-50"}>
                        <td className="px-4 py-3 font-semibold text-stone-900">{item.head.replace(/_/g, " ")}{remove("statutoryLiabilities", item.id, item.head.replace(/_/g, " "))}</td>
                        <td className="px-3 py-3 font-mono text-right">₹{item.amountPayableAsOnMarch31.toLocaleString("en-IN")}</td>
                        <td className="px-3 py-3 font-mono text-right text-emerald-700">₹{item.paidBeforeDueDate139.toLocaleString("en-IN")}</td>
                        <td className="px-3 py-3 font-mono font-bold text-right text-rose-700">₹{item.unpaidAmount.toLocaleString("en-IN")}</td>
                        <td className="px-4 py-3 text-center">
                          {item.unpaidAmount > 0 ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                              ❌ Disallowed u/s 43B
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                              ✓ Allowed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AddRow<Omit<StatutoryLiabilityItem, "id">> fields={DUES_FIELDS} what="Add amount due" onAdd={(x) => add("statutoryLiabilities", { ...x, paidAfterDueDate: 0, unpaidAmount: Math.max(0, x.amountPayableAsOnMarch31 - x.paidBeforeDueDate139), dueDate139: RETURN_DUE } as StatutoryLiabilityItem)} />

              {/* General Inadmissible Inputs */}
              <div className="mt-8 border-t border-stone-200 pt-6">
                <h3 className="text-sm font-bold text-stone-900 mb-3">
                  Clause 21(a): Inadmissible General Expenses (Section 37(1) / Sec. 52(1))
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Personal Expenses (₹)</label>
                    <input
                      type="number"
                      value={data.personalExpensesChargedToPl}
                      onChange={(e) => setData({ ...data, personalExpensesChargedToPl: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Penalties &amp; Fines for Law Infringement (₹)</label>
                    <input
                      type="number"
                      value={data.penaltiesAndFinesChargedToPl}
                      onChange={(e) => setData({ ...data, penaltiesAndFinesChargedToPl: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Corporate Social Responsibility (CSR) (₹)</label>
                    <input
                      type="number"
                      value={data.csrExpenditureChargedToPl}
                      onChange={(e) => setData({ ...data, csrExpenditureChargedToPl: Number(e.target.value) || 0 })}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: FORM 3CB/CD NOTES & AUDIT REPORT DRAFT */}
        {activeTab === "report" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-stone-900">
                    Form 3CA / 3CB Statutory Audit Report Observations &amp; Annexures
                  </h2>
                  <p className="mt-1 text-xs text-stone-600">
                    Ready-to-sign qualification notes and crosswalk references formatted strictly in accordance with ICAI Guidance Notes on Tax Audit.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
                >
                  {copied ? "✓ Copied" : "📋 Copy Full Report"}
                </button>
              </div>

              {/* Text Box */}
              <div className="mt-6 rounded-xl border border-stone-200 bg-stone-900 p-6 font-mono text-xs text-stone-200 leading-relaxed overflow-x-auto shadow-inner">
                <p className="text-amber-400 font-bold mb-3">
                  ### AUDIT QUALIFICATIONS / OBSERVATIONS TO BE FURNISHED UNDER PARAGRAPH 3 OF FORM 3CA / PARAGRAPH 5 OF FORM 3CB:
                </p>
                {result.auditQualifications.map((q, idx) => (
                  <div key={idx} className="mb-2 pl-4 border-l-2 border-amber-400 text-stone-100">
                    {idx + 1}. {q}
                  </div>
                ))}

                <p className="text-emerald-400 font-bold mt-6 mb-3">
                  ### CLAUSE-BY-CLAUSE STATUTORY OBSERVATIONS (FORM 3CD):
                </p>
                {result.clauses.map((c) => (
                  <div key={c.clauseNumber} className="mb-3 pl-4 border-l-2 border-emerald-500">
                    <span className="text-brand-300 font-bold">[{c.clauseNumber}]</span> {c.clauseTitle} &bull;{" "}
                    <span className="text-stone-400">{c.section1961} (2025 Act: {c.section2025})</span>
                    <div className="text-stone-300 mt-1">{c.auditObservation}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
