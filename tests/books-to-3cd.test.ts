import { describe, expect, it } from "vitest";
import { LISTS, auditBooks, auditWorkbook, readBook, readMonth, sampleBooks, yearOfBooks, type Audit, type Book } from "../src/lib/booksTo3cd";
import { calculateTaxAudit3Cd, evaluateCashExpenditures, evaluateMsmeInvoices, evaluatePartners, evaluateTdsDefaults, type TaxAuditInput } from "../src/lib/taxAudit3cd";
import { ALL_FEATURES } from "../src/lib/personalization/featureCatalog";
import { PRO_TOOLS } from "../src/lib/pro";
import { readZip } from "../src/lib/files/zip";

const TODAY = "2026-12-31", book = (rows: string[][], name = ""): Book => { const r = readBook(rows, name); if (!r.ok) throw new Error(r.error); return r.book; };
const of = (a: Audit, id: string) => a.clauses.find((c) => c.id === id);
const cash = (...rows: string[][]) => auditBooks([book([["Date", "Particulars", "Expense head", "Mode", "Receipts", "Payments"], ...rows])], "2025-26", TODAY);

describe("the lists are known by their headings", () => {
  it("each blank list is read as its own kind, and the example fills every clause", () => {
    expect(LISTS.map((l) => book([l.head, ...l.sample]).kind)).toEqual(["cash", "bills", "dues", "tds"]);
    const a = auditBooks(sampleBooks(), "2025-26", TODAY); expect(yearOfBooks(sampleBooks())).toBe("2025-26");
    expect(Object.fromEntries(a.clauses.filter((c) => c.tone === "add").map((c) => [c.id, c.amount]))).toEqual({ cash: 17_500, msme: 280_000, staff: 49_700, dues: 180_000, tds: 75_000 });
  });
  it("a Tally cash book: title rows, a blank date on the second entry, no mode column", () => {
    const b = book([["Sharma Fabrics Pvt Ltd"], ["Cash Book"], ["1-Apr-2025 to 31-Mar-2026"], ["Date", "Particulars", "Vch Type", "Vch No.", "Debit", "Credit"], ["1-Apr-2025", "Opening Balance", "", "", "5000", ""], ["3-Apr-2025", "Ravi Electricals", "Payment", "1", "", "6,000.00"], ["", "Ravi Electricals", "Payment", "2", "", "6000"], ["4-Apr-2025", "HDFC Bank", "Contra", "3", "50000", ""], ["", "Total", "", "", "55000", "12000"]]);
    expect(b.kind === "cash" && [b.opening, b.modeUnknown, b.rows.length, b.skipped]).toEqual([5000, false, 3, 0]);
    const a = auditBooks([b], "2025-26", TODAY); expect(of(a, "cash")!.rows[0]![5]).toBe("6, 7"); expect(of(a, "cash")!.amount).toBe(12_000); expect(of(a, "short-cash")!.tone).toBe("look");
  });
  it("one amount column takes its direction from the voucher type", () => { const b = book([["Date", "Party", "Voucher Type", "Amount", "Mode"], ["2025-05-01", "A Traders", "Receipt", "500", "Cash"], ["2025-05-01", "B Traders", "Payment", "700", "UPI"]]); expect(b.kind === "cash" && b.rows.map((r) => [r.got, r.paid, r.cash])).toEqual([[500, 0, true], [0, 700, false]]); });
  it("a list with no headings says what is needed", () => { const r = readBook([["a", "b", "c"], ["1", "2", "3"]]); expect(r.ok).toBe(false); });
  it("months in the ways people write them", () => { expect(["Apr-25", "April 2025", "2025-04", "04/2025", "Apr'25", "15-04-2025", "Foo 25"].map(readMonth)).toEqual(["2025-04", "2025-04", "2025-04", "2025-04", "2025-04", "2025-04", null]); });
});

describe("cash", () => {
  it("adds up one person's day, whatever the spelling, and leaves another day alone", () => {
    const a = cash(["2025-06-01", "M/s Verma Bros.", "Repairs", "Cash", "", "7000"], ["2025-06-01", "Verma Bros", "Repairs", "Cash", "", "4000"], ["2025-06-02", "Verma Bros", "Repairs", "Cash", "", "9000"]);
    expect([of(a, "cash")!.amount, of(a, "cash")!.rows.length]).toEqual([11_000, 1]);
    expect(evaluateCashExpenditures(a.fill.cashExpenditures).disallowedAmount).toBe(11_000);
  });
  it("exactly ₹10,000 is within the limit, a transporter has ₹35,000, and a bank payment does not count", () => { expect(of(cash(["2025-06-01", "Verma Bros", "Repairs", "Cash", "", "10000"], ["2025-06-01", "Gati Transport", "Freight", "Cash", "", "35000"], ["2025-06-01", "Big Supplier", "Goods", "NEFT", "", "900000"], ["2025-06-03", "HDFC Bank", "", "Cash", "", "500000"]), "cash")!.tone).toBe("clear"); });
  it("wages under one name, farm produce, government dues and assets are set apart and not added back", () => {
    const a = cash(["2025-06-01", "Labour", "Wages", "Cash", "", "45000"], ["2025-06-01", "Kisan growers", "Cotton", "Cash", "", "45000"], ["2025-06-01", "RTO office", "Road tax", "Cash", "", "45000"], ["2025-06-01", "Dell Store", "Laptop purchase", "Cash", "", "45000"]);
    expect(["cash", "cash-crowd", "cash-exempt", "cash-asset"].map((id) => [of(a, id)!.tone, of(a, id)!.amount])).toEqual([["clear", 0], ["look", 45_000], ["look", 90_000], ["look", 45_000]]);
  });
  it("a loan is tested on its running balance, coming in and going back", () => {
    const a = cash(["2025-06-01", "S Gupta", "Unsecured loan", "Cash", "15000", ""], ["2025-06-20", "S Gupta", "Unsecured loan", "Cash", "15000", ""], ["2025-07-20", "S Gupta", "Unsecured loan", "Cash", "", "9000"]);
    expect([of(a, "loan-in")!.amount, of(a, "loan-out")!.amount, of(a, "cash")!.tone]).toEqual([15_000, 9_000, "clear"]);
    expect(of(cash(["2025-06-01", "S Gupta", "Unsecured loan", "RTGS", "500000", ""]), "loan-in")!.tone).toBe("report");
  });
  it("₹2,00,000 from one person: in a day, and over several days", () => {
    const a = cash(["2025-06-01", "Rao Textiles", "Sale", "Cash", "120000", ""], ["2025-06-01", "Rao Textiles", "Sale", "Cash", "80000", ""], ["2025-06-02", "Iyer Stores", "Sale", "Cash", "150000", ""], ["2025-06-09", "Iyer Stores", "Sale", "Cash", "60000", ""], ["2025-06-09", "Cash sales", "Sale", "Cash", "260000", ""]);
    expect([of(a, "two-lakh")!.amount, of(a, "spread")!.amount, of(a, "counter")!.amount]).toEqual([200_000, 210_000, 260_000]);
  });
  it("many payments just under the limit are pointed out", () => { expect(of(cash(...["01", "03", "05"].map((d) => [`2025-06-${d}`, "Verma Bros", "Repairs", "Cash", "", "9900"])), "cash-near")!.amount).toBe(29_700); });
});

describe("suppliers, dues and TDS", () => {
  const H = ["Supplier", "MSME", "Bill date", "Amount", "Agreed credit days", "Paid on", "Trader"];
  it("43B(h) looks at the right year, the right suppliers and the right days", () => {
    const a = auditBooks([book([H, ["Late", "Micro", "2026-01-01", "100", "45", "2026-04-05", ""], ["Before year end", "Micro", "2026-01-01", "200", "", "2026-03-31", ""], ["Not yet due", "Small", "2026-03-20", "400", "", "2026-04-04", ""], ["Trader", "Micro", "2026-01-01", "800", "", "", "Yes"], ["Medium", "Medium", "2026-01-01", "1600", "", "", ""], ["Last year", "Micro", "2025-02-01", "3200", "", "2025-05-01", ""], ["Next year", "Micro", "2026-04-10", "6400", "", "", ""], ["Terms of 90 days", "Small", "2026-02-10", "12800", "90", "2026-04-20", ""]])], "2025-26", TODAY);
    expect(of(a, "msme")!.amount).toBe(12_900); expect(of(a, "msme")!.rows.map((r) => r[0])).toEqual(["Late", "Terms of 90 days"]); expect(of(a, "msme-back")!.amount).toBe(3_200);
  });
  it("in an open year it says whom to pay and by when", () => {
    const a = auditBooks([book([H, ["A", "Micro", "2026-12-01", "50000", "", "", ""], ["B", "Small", "2027-03-25", "70000", "45", "", ""], ["C", "", "2026-12-05", "9000", "", "", ""]])], "2026-27", "2027-03-28");
    expect(a.pay.map((p) => [p.supplier, p.limit, p.by, p.late])).toEqual([["A", "2026-12-16", "2027-03-31", true], ["B", "2027-05-09", "2027-05-09", false]]); expect(a.pay[0]!.interest).toBeGreaterThan(0); expect(a.askStatus).toEqual([{ supplier: "C", owed: 9000 }]);
  });
  it("a bill paid in part has two answers", () => { const a = auditBooks([book([["Supplier", "MSME", "Bill date", "Bill amount", "Amount paid", "Paid on"], ["A", "Micro", "2026-01-01", "100000", "60000", "2026-01-10"]])], "2025-26", TODAY); expect(of(a, "msme")!.amount).toBe(40_000); });
  const dues = (fy: string, today: string, ...r: string[][]) => auditBooks([book([["Head", "Month", "Amount", "Due date", "Paid on"], ...r])], fy, today);
  it("the staff's share of PF: the 15th up to March 2026, and the return date after it", () => {
    expect(of(dues("2025-26", TODAY, ["Employee PF", "Sep 2025", "100", "", "2025-10-16"], ["Employees' contribution to ESI", "Sep 2025", "50", "", "2025-10-15"]), "staff")!.amount).toBe(100);
    expect(of(dues("2026-27", "2027-11-05", ["Employee PF", "Sep 2026", "100", "", "2026-10-16"], ["Employee PF", "Oct 2026", "70", "", ""]), "staff")!.amount).toBe(70);
  });
  it("GST and bonus have until the due date of the return, which CBDT moved to 21 November 2026", () => {
    expect(of(dues("2025-26", TODAY, ["GST", "Mar 2026", "100", "2026-04-20", "2026-11-21"], ["Bonus", "Mar 2026", "40", "", "2026-11-22"]), "dues")!.amount).toBe(40);
    const early = dues("2025-26", "2026-06-01", ["GST", "Mar 2026", "100", "2026-04-20", ""]); expect([of(early, "dues"), of(early, "dues-pay")!.amount]).toEqual([undefined, 100]);
  });
  it("no TDS is 30%, TDS cut short is only reported", () => {
    const t = { id: "a", payeeName: "A", natureOfExpense: "Fees", section: "194J", amount: 100_000, tdsDeductible: 10_000, tdsPaidToGovt: 0, returnDueDate: "2026-11-21" };
    expect(evaluateTdsDefaults([{ ...t, tdsDeducted: 0 }]).disallowedAmount).toBe(30_000);
    const short = evaluateTdsDefaults([{ ...t, tdsDeducted: 2_000, dateOfDepositWithGovt: "2025-09-01" }]); expect([short.disallowedAmount, short.shortItems.length]).toEqual([0, 1]);
  });
  it("clause 44 splits by status, leaves salaries out, and catches a wrong GSTIN", () => {
    const a = auditBooks([book([["Party", "Head", "Amount", "GSTIN", "GST type"], ["A", "Rent", "100", "27AAPFU0939F1ZV", ""], ["B", "Packing", "200", "27AAPFU0939F1ZV", "Composition"], ["C", "Tea", "400", "", ""], ["D", "Salary", "800", "", ""], ["E", "Oil", "1600", "27AAPFU0939F1ZX", ""]])], "2025-26", TODAY);
    expect(of(a, "gst")!.rows[0]).toEqual([2300, 0, 200, 1700, 1900, 400]); expect(of(a, "gst-bad")!.amount).toBe(1600);
  });
});

describe("the suite and its papers", () => {
  const input: TaxAuditInput = { financialYear: "2025-26", assessmentYear: "2026-27", entityName: "A & B LLP", pan: "", entityType: "llp", grossTurnover: 2e7, netProfitPerProfitLoss: -500_000, msmeInvoices: [], cashExpenditures: [], tdsDefaults: [], statutoryLiabilities: [], personalExpensesChargedToPl: 0, penaltiesAndFinesChargedToPl: 0, csrExpenditureChargedToPl: 0 };
  it("partners: the ceiling on pay, 12% on capital, and a deed that must allow it", () => {
    const p = { bookProfit: 1_000_000, remuneration: 900_000, deedAllows: true, interest: [{ id: "1", name: "Asha", capital: 1_000_000, rate: 15 }] };
    expect(evaluatePartners(p)).toMatchObject({ payLimit: 780_000, payOver: 120_000, interestOver: 30_000, disallowedAmount: 150_000 }); expect(evaluatePartners({ ...p, deedAllows: false }).payOver).toBe(900_000);
    expect(calculateTaxAudit3Cd({ ...input, partners: p }).taxableIncomeFromBusiness).toBe(-350_000); // a loss stays a loss
    expect(calculateTaxAudit3Cd({ ...input, entityType: "private_limited", partners: p }).totalDisallowances).toBe(0);
  });
  it("what the books give and what the suite adds back are the same figures", () => {
    const a = auditBooks(sampleBooks(), "2025-26", TODAY), r = calculateTaxAudit3Cd({ ...input, ...a.fill }), sum = a.clauses.filter((c) => c.tone === "add").reduce((t, c) => t + c.amount, 0);
    expect(r.totalDisallowances - r.msmeDelayedInterestSection23).toBe(sum); expect(evaluateMsmeInvoices(a.fill.msmeInvoices, "2026-03-31", TODAY).disallowedAmount).toBe(280_000);
  });
  it("the workbook has a sheet for each clause, with names Excel accepts", async () => {
    const a = auditBooks(sampleBooks(), "2025-26", TODAY), x = await readZip(auditWorkbook(a, { ...input, ...a.fill }, calculateTaxAudit3Cd({ ...input, ...a.fill })), (n) => n === "xl/workbook.xml"), names = [...x.get("xl/workbook.xml")!.matchAll(/<sheet name="([^"]*)"/g)].map((m) => m[1]!);
    expect(names.length).toBe(3 + a.clauses.filter((c) => c.rows.length).length); expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length); expect(names.every((n) => n.length <= 31 && !/[\\/?*[\]:]/.test(n))).toBe(true);
  });
  it("interest to small suppliers is added back only if it was booked", () => { const f = auditBooks(sampleBooks(), "2025-26", TODAY).fill, a = calculateTaxAudit3Cd({ ...input, ...f }), b = calculateTaxAudit3Cd({ ...input, ...f, msmeInterestBooked: false }); expect(a.totalDisallowances - b.totalDisallowances).toBe(a.msmeDelayedInterestSection23); expect(b.notAdded.join()).toContain("clause 22"); });
  it("every tool on the home page is in the tools directory", () => { const have = new Set(ALL_FEATURES.map((f) => f.route.split("?")[0])); expect(PRO_TOOLS.map((t) => t.href.split("?")[0]!).filter((h) => !have.has(h))).toEqual([]); });
});
