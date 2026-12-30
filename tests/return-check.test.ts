import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkReturn, readAis, readReturnJson, readStatement, returnCheckWorkbook } from "@/lib/returnCheck";

const AIS = `Annual Information Statement (AIS)
PAN ABCPD1234E  Financial Year 2025-26
Part B1 Information relating to tax deducted or collected at source
SR. NO. INFORMATION CODE INFORMATION DESCRIPTION INFORMATION SOURCE COUNT AMOUNT
1 TDS-192 Salary received (Section 192) NORTHWIND SOFTWARE PRIVATE LIMITED (BLRN12345B) 12 18,00,000
SR. NO. QUARTER DATE OF PAYMENT/CREDIT AMOUNT PAID/CREDITED TDS DEDUCTED TDS DEPOSITED STATUS
1 Q4(Jan-Mar) 31/03/2026 1,50,000 12,000 12,000 Active
2 TDS-194A Interest other than Interest on securities received (Section 194A) HDFC BANK LIMITED (MUMH03189E) 4 61,000
3 TDS-194 Dividend received (Section 194) RELIANCE INDUSTRIES LTD (MUMR12345C) 1 9,000
Part B2 Information relating to specified financial transaction (SFT)
1 SFT-016(SB) Interest income (SFT-016) - Interest from savings bank HDFC BANK LTD (AAACH2702H.AB123) 1 8,450
2 SFT-016(TD) Interest income (SFT-016) - Interest from deposits
HDFC BANK LTD (AAACH2702H.AB123) 1 74,000
3 SFT-015 Dividend income (SFT-015) RELIANCE INDUSTRIES LTD (AAACR5055K.AR001) 1 9,000
4 SFT-017(LES) Sale of listed equity share (Depository) (SFT-017) CENTRAL DEPOSITORY SERVICES (AAACC6233A.BB001) 14 6,25,000
5 SFT-018(Pur) Purchase of mutual funds (SFT-018) CAMS (AAACC3035G.AZ999) 12 1,20,000`;
const S26 = `Form 26AS Annual Tax Statement
PART-I - Details of Tax Deducted at Source
Sr. No. Name of Deductor TAN of Deductor Total Amount Paid/ Credited Total Tax Deducted Total TDS Deposited
1 NORTHWIND SOFTWARE PRIVATE LIMITED BLRN12345B 18,00,000.00 1,44,000.00 1,44,000.00
1 192 31-Mar-2026 F 20-May-2026 - 1,50,000.00 12,000.00 12,000.00
2 HDFC BANK LIMITED MUMH03189E 61,000.00 6,100.00 6,100.00
1 194A 31-Mar-2026 F 20-May-2026 - 61,000.00 6,100.00 6,100.00`;
const items = [...readStatement(AIS).items, ...readStatement(S26).items];
const row = (c: ReturnType<typeof checkReturn>, k: string) => c.rows.find((r) => r.cat === k)!;

describe("the return against AIS and Form 26AS", () => {
  it("reads each AIS row, one that wraps too, and skips the detail under it", () => {
    const a = readAis(AIS); expect(a.map((x) => [x.cat, x.amount])).toEqual([["salary", 1800000], ["tds", 12000], ["deposits", 61000], ["dividend", 9000], ["savings", 8450], ["deposits", 74000], ["dividend", 9000], ["securities", 625000], ["explain", 120000]]);
    expect(a[5].source).toBe("HDFC BANK LTD"); expect(a[0].source).toBe("NORTHWIND SOFTWARE PRIVATE LIMITED");
  });
  it("counts income reported by two routes once, at the higher figure", () => {
    const c = checkReturn(items, {}); expect(row(c, "deposits").reported).toBe(74000); expect(row(c, "dividend").reported).toBe(9000); expect(row(c, "salary").reported).toBe(1800000); expect(row(c, "tds").reported).toBe(150100);
    expect(row(c, "deposits").items.filter((x) => x.duplicate).length).toBe(2); expect(row(c, "salary").status).toBe("waiting"); expect(c.explain.length).toBe(1);
  });
  it("two payers of the same kind are both counted", () => { const c = checkReturn(readAis(`${AIS}\n9 SFT-016(TD) Interest income (SFT-016) - Interest from deposits ICICI BANK LTD (AAACI1195H.AA001) 1 20,000`), {}); expect(row(c, "deposits").reported).toBe(94000); });
  it("says what is short, over and unclaimed", () => {
    const c = checkReturn(items, { salary: 1800000, savings: 8450, deposits: 0, dividend: 9000, tds: 160000 });
    expect(row(c, "salary").status).toBe("match"); expect(row(c, "deposits")).toMatchObject({ status: "short", difference: 74000 }); expect(row(c, "securities").status).toBe("waiting"); expect(row(checkReturn(items, { securities: 0 }), "securities").status).toBe("short"); expect(row(c, "tds").status).toBe("over");
    expect(c.shortIncome).toBe(74000); expect(c.creditAtRisk).toBe(9900); expect(checkReturn(items, { tds: 100000 }).creditUnclaimed).toBe(50100);
    expect(JSON.stringify(c)).not.toContain("143(1)(a)(vi)");
  });
  it("reads the figures out of a return file", () => {
    const j = JSON.stringify({ ITR: { ITR1: { ITR1_IncomeDeductions: { GrossSalary: 1800000, OthersInc: { OthersIncDtlsOthSrc: [{ OthSrcNatureDesc: "SAV", OthSrcOthAmount: 8450 }, { OthSrcNatureDesc: "IFD", OthSrcOthAmount: 74000 }] } }, TaxPaid: { TaxesPaid: { TDS: 150100, TCS: 0 } } } } });
    expect(readReturnJson(j)).toMatchObject({ form: "ITR1", figures: { salary: 1800000, savings: 8450, deposits: 74000, tds: 150100 } }); expect(readReturnJson("{}")).toBeNull(); expect(readReturnJson("hello")).toBeNull();
  });
  it("reads tax cut from the entries under a line, leaves out a withdrawn one, and says when they do not add up", () => {
    const t = `Annual Information Statement (AIS)
1 TDS-194J Fees for professional services (Section 194J) ACME DESIGN LLP (PNEA12345B) 3 90,000
1 Q1(Apr-Jun) 30/06/2025 50,000 5,000 5,000 Active
2 Q2(Jul-Sep) 30/09/2025 40,000 4,000 4,000 Active
3 Q2(Jul-Sep) 30/09/2025 40,000 4,000 4,000 Inactive`;
    const a = readAis(t); expect(a.find((x) => x.cat === "tds")?.amount).toBe(9000); expect(a[0].check).toBeUndefined();
    expect(readAis(t.replace("3 90,000", "3 95,000"))[0].check).toContain("₹90,000, not ₹95,000");
    const both = checkReturn([...a, { from: "Form 26AS", cat: "tds", code: "194J", source: "ACME DESIGN LLP", amount: 9000, line: "" }], {}); expect(row(both, "tds").reported).toBe(9000);
  });
  it("reads the new codes of Form 168, tax year 2026-27", () => {
    const a = readAis(`Form No. 168
1 TDS-393(1)[Table: S.No. 6(iii)] Fees for professional or technical services ACME DESIGN LLP (PNEA12345B) 2 90,000
2 TDS-393(1)[Table: S.No. 5(ii)] Interest other than interest on securities CITY BANK LIMITED (MUMC03189E) 4 61,000
3 TDS-393(1)[Table: S.No. 7] Dividend EASTERN INDUSTRIES LTD (MUME12345C) 1 9,000
4 TDS-392 Salary NORTHWIND SOFTWARE PVT LTD (BLRN12345B) 12 18,00,000`);
    expect(a.map((x) => [x.cat, x.amount])).toEqual([["business", 90000], ["deposits", 61000], ["dividend", 9000], ["salary", 1800000]]);
  });
  it("mends a TAN that a scan misread, and a lost space", async () => {
    const { fixShapes } = await import("@/lib/files/readFile"); expect(fixShapes("BLRN123458 27AAPFUO939F1ZV")).toBe("BLRN12345B 27AAPFU0939F1ZV"); expect(fixShapes("18.00.000.00 1,44,000.00 1,50.000.00 12.50")).toBe("18,00,000.00 1,44,000.00 1,50,000.00 12.50"); expect(fixShapes("1234567890 INVOICE NO")).toBe("1234567890 INVOICE NO");
    expect(readStatement("Form 26AS\n1 HDFC BANK LIMITED MUMHO3189E 61,000.00 6,100.00 6,100.00\n1194A 31-Mar-2026 F 20-May-2026 - 61,000.00 6,100.00 6,100.00").items.map((x) => x.cat)).toEqual(["tds", "deposits"]);
  });
  it("text that is not a statement gives nothing", () => { expect(readStatement("Dear customer, your account statement is attached.")).toEqual({ kind: null, items: [] }); });
  it.skipIf(!existsSync("/usr/bin/soffice"))("the Excel file adds up its own lines", () => {
    const d = mkdtempSync(join(tmpdir(), "rc-")), c = checkReturn(items, { salary: 1800000, tds: 160000 }); writeFileSync(join(d, "a.xlsx"), returnCheckWorkbook(c, false));
    execFileSync("soffice", ["--headless", "--convert-to", "csv", "--outdir", d, join(d, "a.xlsx")], { stdio: "ignore", env: { ...process.env, HOME: d } });
    const csv = readFileSync(join(d, "a.csv"), "utf8"); expect(csv).toMatch(/Interest on deposits and bonds,"?74,?000"?,/); expect(csv).toMatch(/TDS claimed,"?1,?50,?100"?,/);
  }, 60_000);
});

describe("the same two over MCP", () => {
  it("reads a notice, drafts only a letter the law gives, and checks a return", async () => {
    const { executeMcpTool } = await import("@/lib/mcp/server"), text = "FORM GST ASMT-10 Notice for discrepancies, GSTIN 27AAPFU0939F1ZV, dated 11/12/2026, Financial Year 2024-25 under section 61 of the CGST Act.";
    const r = executeMcpTool("read_notice", { text, letter: "reply" }); expect(r.isError).toBe(false); expect(JSON.stringify(r.data)).toContain("ASMT-11");
    expect(executeMcpTool("read_notice", { text, letter: "stay" }).isError).toBe(true); expect(executeMcpTool("read_notice", { text: "hi" }).isError).toBe(true);
    const c = executeMcpTool("check_return", { statements: [AIS, S26], figures: { deposits: 0, tds: "144000" } }); expect(c.isError).toBe(false); expect((c.data as { shortIncome: number }).shortIncome).toBe(74000);
  });
});
