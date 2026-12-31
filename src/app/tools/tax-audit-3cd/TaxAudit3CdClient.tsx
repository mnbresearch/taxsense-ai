"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  calculateTaxAudit3Cd,
  evaluateMsmeInvoices,
  evaluateTdsDefaults,
  evaluateCashExpenditures,
  evaluatePartners,
  returnDue,
  type CashExpenditureItem,
  type MsmeInvoice,
  type StatutoryLiabilityItem,
  type TaxAuditInput,
  type TdsDefaultItem,
} from "@/lib/taxAudit3cd";
import AddRow, { type RowField } from "./AddRow";
import { auditBooks, auditWorkbook, yearOfBooks } from "@/lib/booksTo3cd";
import { indiaToday } from "@/lib/bankRate";
import { download, XLSX } from "@/lib/files/office";
import { BooksDrop, Found, PayBy, type Loaded } from "./FromBooks";

const YEARS = ["2024-25", "2025-26", "2026-27"], AY = (fy: string) => `${Number(fy.slice(0, 4)) + 1}-${String((Number(fy.slice(5)) + 1) % 100).padStart(2, "0")}`;
const nice = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const MSME_FIELDS: readonly RowField[] = [
  { key: "supplierName", label: "Supplier" },
  { key: "supplierType", label: "Udyam category", type: "select", options: [["micro", "Micro"], ["small", "Small"], ["medium", "Medium"]] },
  { key: "invoiceAmount", label: "Bill amount (₹)", type: "number" },
  { key: "invoiceDate", label: "Bill date", type: "date" },
  { key: "hasWrittenAgreement", label: "Written agreement on credit days", type: "check" },
  { key: "agreedDays", label: "Agreed days (45 at most)", type: "number", start: "45", optional: true },
  { key: "actualPaymentDate", label: "Paid on (blank if unpaid)", type: "date", optional: true },
  { key: "isTrader", label: "Only buys and sells (trader)", type: "check" },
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
  { key: "head", label: "Head", type: "select", options: [["GST", "GST"], ["Provident_Fund", "Employer's PF"], ["ESI", "Employer's ESI"], ["Gratuity", "Gratuity"], ["Bonus_Commission", "Bonus or commission"], ["Bank_Interest", "Bank interest"], ["Leave_Encashment", "Leave encashment"]] },
  { key: "amountPayableAsOnMarch31", label: "Payable on 31 March (₹)", type: "number" },
  { key: "paidBeforeDueDate139", label: "Paid by the due date of the return (₹)", type: "number", optional: true },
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
  const [typed, setData] = useState<TaxAuditInput>(SAMPLE_DATA);
  const [loaded, setLoaded] = useState<Loaded[]>([]), [skip, setSkip] = useState<ReadonlySet<string>>(new Set()), [except, setExcept] = useState<ReadonlySet<string>>(new Set()), [addBack, setAddBack] = useState<ReadonlySet<string>>(new Set());
  const fy = typed.financialYear, flip = (set: typeof setSkip, id: string) => set((o) => { const n = new Set(o); if (!n.delete(id)) n.add(id); return n; });
  const audit = useMemo(() => (loaded.length ? auditBooks(loaded.map((l) => l.book), fy, indiaToday()) : null), [loaded, fy]);
  /** What was typed, with what the books gave. */
  const data = useMemo<TaxAuditInput>(() => {
    if (!audit) return typed; const keep = <T extends { id: string }>(xs: T[]) => xs.filter((x) => !skip.has(x.id)), f = audit.fill, more = (w: string) => audit.clauses.filter((c) => c.id.startsWith(`w-${w}`) && addBack.has(c.id)).reduce((t, c) => t + c.amount, 0);
    return { ...typed, msmeInvoices: [...keep(f.msmeInvoices), ...typed.msmeInvoices], cashExpenditures: [...keep(f.cashExpenditures).map((x) => (except.has(x.id) ? { ...x, coveredByRule6DD: !x.coveredByRule6DD, rule6DdReason: x.coveredByRule6DD ? undefined : "Marked by you" } : x)), ...typed.cashExpenditures], tdsDefaults: [...keep(f.tdsDefaults), ...typed.tdsDefaults], statutoryLiabilities: [...keep(f.statutoryLiabilities), ...typed.statutoryLiabilities],
      employeeFundLate: f.employeeFundLate + (typed.employeeFundLate ?? 0), personalExpensesChargedToPl: typed.personalExpensesChargedToPl + more("Personal"), penaltiesAndFinesChargedToPl: typed.penaltiesAndFinesChargedToPl + more("Fines"), csrExpenditureChargedToPl: typed.csrExpenditureChargedToPl + more("Donations") };
  }, [audit, typed, skip, except, addBack]);
  const setYear = (y: string) => setData((d) => ({ ...d, financialYear: y, assessmentYear: AY(y) }));
  const addBooks = (l: Loaded[]) => { const next = [...loaded.filter((x) => !l.some((n) => n.id === x.id)), ...l], y = yearOfBooks(next.map((x) => x.book)); setLoaded(next); setData((d) => ({ ...(d.entityName === SAMPLE_DATA.entityName ? { ...BLANK, msmeInterestBooked: false } : d), financialYear: loaded.length ? d.financialYear : y, assessmentYear: AY(loaded.length ? d.financialYear : y) })); setActiveTab("books"); };
  const [activeTab, setActiveTab] = useState<"summary" | "books" | "msme" | "cash" | "tds" | "statutory" | "partners" | "report">("summary");
  const [copied, setCopied] = useState(false);

  const result = calculateTaxAudit3Cd(data);
  // The tables read the same rulings as the totals above them.
  const msmeRuling = new Map(evaluateMsmeInvoices(data.msmeInvoices, `${Number(fy.slice(0, 4)) + 1}-03-31`).overdueInvoices.map((i) => [i.id, i.isDisallowedCurrentYear]));
  const tdsRuling = new Map(evaluateTdsDefaults(data.tdsDefaults).breachedItems.map((i) => [i.id, i]));
  const cashRuling = new Set(evaluateCashExpenditures(data.cashExpenditures).breachedItems.map((i) => i.id));
  const partners = data.partners ?? { bookProfit: 0, remuneration: 0, deedAllows: true, interest: [] }, partnerResult = evaluatePartners(partners), setPartners = (x: Partial<typeof partners>) => setData((d) => ({ ...d, partners: { ...partners, ...x } }));
  const excel = () => download(`Tax audit ${data.entityName || "working papers"} ${fy}.xlsx`.replace(/[^\p{L}\p{N} ._-]/gu, ""), auditWorkbook(audit, data, result), XLSX);
  type Lists = "msmeInvoices" | "cashExpenditures" | "tdsDefaults" | "statutoryLiabilities";
  const add = (list: Lists, row: { id: string }) => setData((d) => ({ ...d, [list]: [...d[list], row] }));
  const remove = (list: Lists, id: string, name: string) => (
    <button type="button" aria-label={`Remove ${name}`} onClick={() => { setSkip((o) => new Set(o).add(id)); setData((d) => ({ ...d, [list]: d[list].filter((x) => x.id !== id) })); }} className="ml-2 font-normal text-stone-400 hover:text-rose-700">Remove</button>
  );

  function handleCopyReport() {
    const reportText = [
      `========================================================================`,
      `FORM 3CD TAX AUDIT REPORT OBSERVATIONS & DISALLOWANCE RECONCILIATION`,
      `Assessee: ${data.entityName} | PAN: ${data.pan} | AY: ${data.assessmentYear}`,
      `Statutory Authority: Sec. 44AB (Act 1961) ↔ Sec. 63 (Act 2025)`,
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
      `Prepared with TaxSense AI for the auditor to check. Not the signed report.`,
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
                Bring the books, and the clauses fill themselves: supplier bills under 43B(h), cash under 40A(3), loans and large receipts, TDS, PF and ESI, dues, GST status and partners&apos; pay. Every figure keeps its row.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">Year <select value={fy} onChange={(e) => setYear(e.target.value)} className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-3 text-sm">{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
              <button type="button" onClick={excel} className="min-h-[44px] rounded-lg bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">Download working papers</button>
              <button
                type="button"
                onClick={handleCopyReport}
                className="min-h-[44px] rounded-lg border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-800 hover:border-brand-600"
              >
                {copied ? "Copied" : "Copy the remarks"}
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-b border-stone-200">
            {[
              { id: "summary", label: "Overview" },
              ...(audit ? [{ id: "books", label: "Found in the books" }] : []),
              { id: "msme", label: "Suppliers 43B(h)" },
              { id: "cash", label: "Cash 40A(3)" },
              { id: "tds", label: "TDS 40(a)(ia)" },
              { id: "statutory", label: "Dues and section 37" },
              { id: "partners", label: "Partners 40(b)" },
              { id: "report", label: "Remarks" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`min-h-[44px] px-4 text-sm font-bold rounded-t-lg transition border-b-2 ${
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
        <div className="mb-8"><BooksDrop loaded={loaded} onAdd={addBooks} onRemove={(id) => setLoaded((l) => { const n = l.filter((x) => x.id !== id); if (!n.length && activeTab === "books") setActiveTab("summary"); return n; })} /></div>
        {activeTab === "books" && audit && <Found audit={audit} added={addBack} onAddBack={(id) => flip(setAddBack, id)} />}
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
                    onChange={(e) => setData((d) => ({ ...d, entityName: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-500">Permanent Account Number (PAN)</label>
                  <input
                    type="text"
                    value={data.pan}
                    onChange={(e) => setData((d) => ({ ...d, pan: e.target.value.toUpperCase() }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono font-semibold text-stone-800"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-500">Gross Turnover (₹)</label>
                  <input
                    type="number"
                    value={data.grossTurnover}
                    onChange={(e) => setData((d) => ({ ...d, grossTurnover: Number(e.target.value) || 0 }))}
                    className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                  />
                  <label className="mt-2 flex items-center gap-2 text-xs text-stone-600"><input type="checkbox" checked={Boolean(data.mostlyDigital)} onChange={(e) => setData((d) => ({ ...d, mostlyDigital: e.target.checked }))} /> Cash is 5% or less of receipts and of payments</label>
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-500">Net Profit per P&amp;L (₹)</label>
                  <input
                    type="number"
                    value={data.netProfitPerProfitLoss}
                    onChange={(e) => setData((d) => ({ ...d, netProfitPerProfitLoss: Number(e.target.value) || 0 }))}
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
                    ? `Turnover is over ₹${result.turnoverLimit === 100_000_000 ? "10 crore" : "1 crore"} (section 63 of the 2025 Act)`
                    : `Turnover is within ₹${result.turnoverLimit === 100_000_000 ? "10 crore" : "1 crore"}. Check the presumptive rules too`}
                </p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Total Disallowances</span>
                <div className="mt-2 text-2xl font-black text-rose-900">
                  + ₹{result.totalDisallowances.toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-rose-600">{result.clauses.length === 1 ? "Under one clause" : `Under ${result.clauses.length} clauses`}</p>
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
                <p className="mt-1 text-xs text-amber-700">Section 37(2)(g) of the 2025 Act</p>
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
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                      High Audit Scrutiny
                    </span>
                    <span className="text-xs font-bold text-brand-700">Section 43B(h), now 37(2)(g)</span>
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
                <div className="sm:text-right">
                  <span className="text-xs font-semibold text-stone-500">Disallowed Amount</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.msmeClause43BhDisallowance.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {/* Invoices List */}
              <div className="mt-6 overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full min-w-[44rem] text-left text-xs">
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
                                Added back
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                                Allowed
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
              {result.msmeDelayedInterestSection23 > 0 && <label className="mt-4 flex items-start gap-2 text-sm text-stone-800"><input type="checkbox" className="mt-1" checked={data.msmeInterestBooked !== false} onChange={(e) => setData((d) => ({ ...d, msmeInterestBooked: e.target.checked }))} /> <span>The ₹{result.msmeDelayedInterestSection23.toLocaleString("en-IN")} of interest owed to these suppliers is in the profit and loss account. If it is not, it is reported and not added back.</span></label>}
              {audit && <PayBy audit={audit} company={data.entityName} />}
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
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                      Statutory Ceiling
                    </span>
                    <span className="text-xs font-bold text-brand-700">Section 40A(3), now 36(4)</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-stone-900">
                    Clause 21(d): Cash Expenditures Exceeding Prescribed Limit
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    Payments in cash exceeding ₹10,000 per person per day (or ₹35,000 for transport operators) are <strong>100% disallowed</strong>,
                    unless covered by the exceptions enumerated in Rule 6DD of the Income-tax Rules.
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs font-semibold text-stone-500">Disallowed Amount</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.cashDisallowance40A3.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full min-w-[44rem] text-left text-xs">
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
                      const isBreach = cashRuling.has(item.id);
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
                            {item.coveredByRule6DD ? item.rule6DdReason || "Rule 6DD" : "None"}{audit?.fill.cashExpenditures.some((x) => x.id === item.id) && <button type="button" onClick={() => flip(setExcept, item.id)} className="ml-2 min-h-[32px] font-semibold text-brand-700 underline">{item.coveredByRule6DD ? "Not an exception" : "Mark as an exception"}</button>}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isBreach ? (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                                Added back
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                                Allowed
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
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">
                      TDS Compliance
                    </span>
                    <span className="text-xs font-bold text-brand-700">Section 40(a)(ia), now 35(b)(i)</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-stone-900">
                    Clause 21(b) / 34: TDS Non-Deduction &amp; Late Deposit (30% Disallowance)
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    Failure to deduct TDS on payments to resident contractors, professionals, or rent — or failure to deposit the deducted tax on or before the return filing due date u/s 139(1) — triggers a <strong>30% disallowance</strong> of the gross expense.
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs font-semibold text-stone-500">30% Disallowance</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.tdsDisallowance40a_ia.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full min-w-[44rem] text-left text-xs">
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
              <AddRow<Omit<TdsDefaultItem, "id">> fields={TDS_FIELDS} what="Add expense" onAdd={(x) => add("tdsDefaults", { ...x, tdsPaidToGovt: x.dateOfDepositWithGovt ? x.tdsDeducted : 0, returnDueDate: returnDue(fy) } as TdsDefaultItem)} />
            </div>
          </div>
        )}

        {/* TAB 5: STATUTORY LIABILITIES & SEC 37 */}
        {activeTab === "statutory" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-brand-700">Section 43B, now 37</span>
                  <h2 className="mt-1 text-lg font-bold text-stone-900">
                    Clause 26: Statutory Liabilities Unpaid Before Sec. 139(1) Due Date
                  </h2>
                  <p className="mt-1 text-xs text-stone-600 max-w-3xl">
                    GST, the employer&apos;s PF and ESI, bonus and leave pay not paid by the due date of the return, {nice(returnDue(fy))} for an audited business without transfer pricing. The staff&apos;s own share of PF and ESI is a separate clause, below.
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="text-xs font-semibold text-stone-500">Unpaid Disallowance</span>
                  <div className="text-2xl font-black text-rose-700">
                    ₹{result.statutoryDisallowance43B.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full min-w-[44rem] text-left text-xs">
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
                              Added back
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                              Allowed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <AddRow<Omit<StatutoryLiabilityItem, "id">> fields={DUES_FIELDS} what="Add amount due" onAdd={(x) => add("statutoryLiabilities", { ...x, paidAfterDueDate: 0, unpaidAmount: Math.max(0, x.amountPayableAsOnMarch31 - x.paidBeforeDueDate139), dueDate139: returnDue(fy) } as StatutoryLiabilityItem)} />

              <div className="mt-6 max-w-md">
                <label htmlFor="fund-late" className="text-sm font-bold text-stone-900">Clause 20(b): staff&apos;s share of PF and ESI paid late (₹)</label>
                <input id="fund-late" type="number" value={typed.employeeFundLate ?? 0} onChange={(e) => setData((d) => ({ ...d, employeeFundLate: Number(e.target.value) || 0 }))} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800" />
                <p className="mt-1 text-xs leading-relaxed text-stone-600">{fy >= "2026-27" ? "Late now means after the due date of the return." : "Late means after the 15th of the next month, even if it was paid before the return."}{audit && audit.fill.employeeFundLate > 0 ? ` The books already give ₹${audit.fill.employeeFundLate.toLocaleString("en-IN")}, so enter only what is not in them.` : ""}</p>
              </div>

              {/* General Inadmissible Inputs */}
              <div className="mt-8 border-t border-stone-200 pt-6">
                <h3 className="text-sm font-bold text-stone-900 mb-3">
                  Clause 21(a): Inadmissible General Expenses (section 37(1), now 34)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Personal Expenses (₹)</label>
                    <input
                      type="number"
                      value={typed.personalExpensesChargedToPl}
                      onChange={(e) => setData((d) => ({ ...d, personalExpensesChargedToPl: Number(e.target.value) || 0 }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Penalties &amp; Fines for Law Infringement (₹)</label>
                    <input
                      type="number"
                      value={typed.penaltiesAndFinesChargedToPl}
                      onChange={(e) => setData((d) => ({ ...d, penaltiesAndFinesChargedToPl: Number(e.target.value) || 0 }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Corporate Social Responsibility (CSR) (₹)</label>
                    <input
                      type="number"
                      value={typed.csrExpenditureChargedToPl}
                      onChange={(e) => setData((d) => ({ ...d, csrExpenditureChargedToPl: Number(e.target.value) || 0 }))}
                      className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-800"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "partners" && (
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="text-lg font-bold text-stone-900">Clause 21(c): partners&apos; pay and interest</h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone-600">Section 40(b), now 35(e). For a firm or an LLP. Pay is allowed up to the higher of ₹3,00,000 or 90% of the first ₹6,00,000 of book profit, and 60% of the rest. Interest is allowed up to 12% a year.</p>
            {!/partnership|llp/.test(data.entityType) && <p className="mt-3 text-sm text-stone-800">This client is set as a {data.entityType.replace(/_/g, " ")}, so it is not counted. <button type="button" onClick={() => setData((d) => ({ ...d, entityType: "llp" }))} className="min-h-[40px] font-semibold text-brand-700 underline">It is a firm or an LLP</button></p>}
            <div className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-stone-800">Book profit, before partners&apos; pay (₹)<input type="number" value={partners.bookProfit} onChange={(e) => setPartners({ bookProfit: Number(e.target.value) || 0 })} className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3" /></label>
              <label className="text-sm font-semibold text-stone-800">Pay to working partners (₹)<input type="number" value={partners.remuneration} onChange={(e) => setPartners({ remuneration: Number(e.target.value) || 0 })} className="mt-1 min-h-[44px] w-full rounded-lg border border-stone-300 px-3" /></label>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm text-stone-800"><input type="checkbox" checked={partners.deedAllows} onChange={(e) => setPartners({ deedAllows: e.target.checked })} /> The deed gives the pay, or how to work it out</label>
            <h3 className="mt-6 font-bold text-stone-900">Interest on capital</h3>
            {partners.interest.map((p) => <p key={p.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2 text-sm"><span>{p.name}: ₹{p.capital.toLocaleString("en-IN")} at {p.rate}%</span><button type="button" onClick={() => setPartners({ interest: partners.interest.filter((x) => x.id !== p.id) })} className="min-h-[40px] font-semibold text-stone-600 hover:text-rose-700">Remove</button></p>)}
            <AddRow<{ name: string; capital: number; rate: number }> fields={[{ key: "name", label: "Partner" }, { key: "capital", label: "Capital, average for the year (₹)", type: "number" }, { key: "rate", label: "Rate given, % a year", type: "number", start: "12" }]} what="Add partner" onAdd={(x) => setPartners({ interest: [...partners.interest, x] })} />
            <p className="mt-5 text-sm text-stone-800" aria-live="polite">{partnerResult.disallowedAmount > 0 ? partnerResult.says.join(" ") : `Nothing to add back. The ceiling on pay is ₹${partnerResult.payLimit.toLocaleString("en-IN")}.`}</p>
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
                    Draft remarks for the auditor to read, change and sign. They are not advice.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
                >
                  {copied ? "Copied" : "Copy the remarks"}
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
                {result.notAdded.map((n) => <div key={n} className="mb-3 border-l-2 border-stone-500 pl-4 text-stone-300">{n}</div>)}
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
