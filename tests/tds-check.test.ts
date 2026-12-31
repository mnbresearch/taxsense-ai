import { describe, expect, it } from "vitest";
import { SAMPLE, checkTds, depositBy, monthsTouched, readDate, readRows, ruleFor, tdsWorkbook, type Table } from "@/lib/tdsCheck";
import { TDS_STATUTORY_REGISTRY } from "@/lib/tdsCompliance";

const H = ["Party", "PAN", "Section", "Date", "Amount", "TDS", "Date deposited"], T = "2026-12-31";
const run = (rows: string[][], head = H) => { const t = readRows([head, ...rows]) as Extract<Table, { ok: true }>; if (!t.ok) throw new Error((t as unknown as { error: string }).error); return checkTds(t, T); };
const kinds = (c: ReturnType<typeof run>) => c.findings.map((f) => f.kind).sort();
const P = "ABCPK4321M", F = "AAFFM1234K", C = "AAACS9876Q";

describe("TDS check", () => {
  it("a clean list says nothing", () => { expect(kinds(run([["A", P, "1023", "2026-04-10", "40000", "400", "2026-05-07"], ["B", F, "1027", "2026-04-11", "60000", "6000", "2026-05-06"]]))).toEqual([]); });
  it("a yearly limit crossed later makes the earlier payment taxable", () => {
    // 30,000 + 45,000 = 75,000 > 50,000: 7,500 due, 4,500 cut. Short 3,000 from October: 3 months at 1% = 90
    const f = run([["M", F, "1027", "2026-04-12", "30000", "0", ""], ["M", F, "1027", "2026-10-20", "45000", "4500", "2026-11-06"]]).findings[0]!; expect([f.kind, f.amount, f.interest, f.rows]).toEqual(["short", 3000, 90, [3]]);
  });
  it("contract work: a single payment over 30,000 is taxed alone until the year passes 1,00,000", () => {
    expect(run([["A", C, "1024", "2026-04-02", "25000", "0", ""], ["A", C, "1024", "2026-05-02", "40000", "800", "2026-06-07"]]).lines[0]).toMatchObject({ liable: 40000, due: 800 });
    // then 25,000 + 40,000 + 45,000 = 1,10,000 at 2% = 2,200
    expect(run([["A", C, "1024", "2026-04-02", "25000", "0", ""], ["A", C, "1024", "2026-05-02", "40000", "800", "2026-06-07"], ["A", C, "1024", "2026-06-02", "45000", "1400", "2026-07-07"]]).findings).toEqual([]);
  });
  it("an individual contractor is 1%, a company 2%, from the fourth letter of the PAN", () => { const c = run([["A", P, "194C", "2026-04-02", "50000", "500", "2026-05-07"], ["B", C, "194C", "2026-04-02", "50000", "1000", "2026-05-07"]]); expect(c.lines.map((l) => [l.rate, l.code])).toEqual([[1, "1023"], [2, "1024"]]); expect(kinds(c)).toEqual(["code"]); });
  it("rent is judged month by month", () => { const c = run([["R", F, "1009", "2026-04-05", "48000", "0", ""], ["R", F, "1009", "2026-05-05", "30000", "0", ""], ["R", F, "1009", "2026-05-20", "30000", "6000", "2026-06-07"]]); expect(c.lines[0]).toMatchObject({ liable: 60000, due: 6000 }); expect(kinds(c)).toEqual([]); });
  it("goods: only what is over 50 lakh", () => { expect(run([["S", C, "1031", "2026-04-05", "6200000", "1200", "2026-05-07"]]).lines[0]).toMatchObject({ liable: 1200000, due: 1200 }); });
  it("no PAN is 20%, and 5% for goods", () => { expect(run([["Q", "", "1024", "2026-04-05", "64000", "1280", "2026-05-07"]]).lines[0]!.due).toBe(12800); expect(run([["Q", "ABC", "1031", "2026-04-05", "6000000", "50000", "2026-05-07"]]).lines[0]!.due).toBe(50000); });
  it("a list without a PAN column is not accused of missing PANs", () => { const c = run([["A", "194C", "2026-04-05", "50000", "1000"]], ["Party", "Section", "Date", "Amount", "TDS"]); expect(kinds(c)).toEqual(["code"]); expect(c.notes.join()).toMatch(/no PAN column/); expect(c.notes.join()).toMatch(/late payment was not checked/); });
  it("late deposit: 1.5% for each calendar month touched", () => { const f = run([["A", F, "1027", "2026-05-25", "100000", "10000", "2026-06-10"]]).findings[0]!; expect([f.kind, f.interest]).toEqual(["late", 300]); expect(run([["A", F, "1027", "2026-05-25", "100000", "10000", "2026-06-07"]]).findings).toEqual([]); });
  it("tax with no deposit date is only raised once it is due", () => { expect(kinds(run([["A", F, "1027", "2026-12-20", "100000", "10000", ""]]))).toEqual([]); expect(kinds(run([["A", F, "1027", "2026-10-20", "100000", "10000", ""]]))).toEqual(["unpaid"]); });
  it("March is deposited by 30 April, December by 7 January", () => { expect(depositBy("2027-03-05")).toBe("2027-04-30"); expect(depositBy("2026-12-31")).toBe("2027-01-07"); expect(monthsTouched("2026-12-31", "2027-01-01")).toBe(2); });
  it("old section numbers are fine for last year's payments and not for this year's", () => { expect(kinds(run([["A", C, "194C", "2026-03-05", "50000", "1000", "2026-04-30"]]))).toEqual([]); expect(kinds(run([["A", C, "194C", "2026-04-05", "50000", "1000", "2026-05-07"]]))).toEqual(["code"]); });
  it("the limits start again each April", () => { expect(kinds(run([["A", F, "194J(b)", "2026-03-05", "40000", "0", ""], ["A", F, "1027", "2026-04-05", "40000", "0", ""]]))).toEqual([]); });
  it("sections in any spelling; rent and property are not confused", () => {
    const of = (s: string, tds = 10000) => ruleFor(s, 100000, tds).rule;
    expect(["194J(b)", "94JB", "Sec 194-J(b)", "194J(1)(b)"].map((s) => of(s))).toEqual(Array(4).fill("professional")); expect(["194JA", "194J(a)", "1026"].map((s) => of(s))).toEqual(Array(3).fill("technical"));
    expect([of("194I(a)"), of("194I(b)"), of("194-IA"), of("194IB"), of("195"), of("192"), of("194M")]).toEqual(["rent-plant", "rent-land", null, null, null, null, null]); expect([of("194J", 2000), of("194J"), of("194I", 2000)]).toEqual(["technical", "professional", "rent-plant"]);
  });
  it("more than needed is a look, not a fault", () => { const c = run([["A", F, "1027", "2026-04-05", "20000", "2000", "2026-05-07"]]); expect(c.findings[0]).toMatchObject({ kind: "over", tone: "look" }); expect(c.totals.short).toBe(0); });
  it("a lower rate certificate is honoured", () => { expect(run([["A", F, "1027", "2026-04-05", "100000", "3000", "2026-05-07", "3"]], [...H, "Certificate rate"]).findings).toEqual([]); });
  it("dates as Indian books write them", () => { expect(["05/04/2026", "5-4-26", "5 Apr 2026", "05-APR-2026", "2026-04-05"].map(readDate)).toEqual(Array(5).fill("2026-04-05")); expect(["31/02/2026", "13/13/2026", "soon"].map(readDate)).toEqual([null, null, null]); });
  it("totals and broken rows are left out, and said", () => { const c = run([["A", F, "1027", "2026-04-05", "60000", "6000", "2026-05-07"], ["", "", "", "", "60000", "6000", ""], ["Total", "", "", "", "60000", "6000", ""]]); expect(c.entries).toHaveLength(1); expect(kinds(c)).toEqual(["bad"]); });
  it("missing columns are named", () => { const t = readRows([["Party", "Section", "Amount"], ["A", "194C", "5"]]); expect(t.ok ? "" : t.error).toMatch(/date paid.*TDS cut/); });
  it("the example and the Excel file work", () => { const t = readRows(SAMPLE); expect(t.ok).toBe(true); if (t.ok) expect(tdsWorkbook(checkTds(t, T)).length).toBeGreaterThan(2000); });
  it("the TDS desk has the limits that apply since April 2025", () => { const r = TDS_STATUTORY_REGISTRY; expect([r["194J_PROF"]!.thresholdAnnual, r["194H"]!.thresholdAnnual, r["194I_RENT_LAND"]!.thresholdAnnual, r["194I_RENT_LAND"]!.per, r["194A"]!.thresholdAnnual]).toEqual([50000, 20000, 50000, "month", 10000]); });
});

describe("dates in an Excel file", () => {
  it("are dates whether or not the program marked the cell as a number", async () => {
    const { sheetRows } = await import("@/lib/files/readFile"), x = (t: string) => `<row r="1"><c r="A1" s="1"${t}><v>46124</v></c></row>`;
    expect(sheetRows(x(""), [], new Set([1]))[0]![0]).toBe("2026-04-12"); expect(sheetRows(x(' t="n"'), [], new Set([1]))[0]![0]).toBe("2026-04-12"); expect(sheetRows(x(' t="n"'), [], new Set())[0]![0]).toBe("46124");
  });
});
