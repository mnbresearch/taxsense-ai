/** Tax by country: figures worked by hand from the bands, sample numbers with known check digits, and what the pages claim. */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { MCP_TOOLS, executeMcpTool } from "@/lib/mcp/server";
import { PRO_TOOLS } from "@/lib/pro";
import * as w from "@/lib/world";

const p = (cc: string, n: number, y?: string, o?: Record<string, string>) => { const r = w.personalTax(cc, n, y, o); if ("error" in r) throw new Error(r.error); return r; };

describe("rates", () => {
  it("146 countries, each once, with a source and a review date", () => {
    expect(w.COUNTRY_TAX.length).toBe(146);
    expect(new Set(w.COUNTRY_TAX.map((c) => c.cc)).size).toBe(146);
    for (const c of w.COUNTRY_TAX) {
      expect(c.source, c.cc).toMatch(/^https:\/\/taxsummaries\.pwc\.com\/[a-z-]+$/);
      expect(c.vat.reviewed, c.cc).toMatch(/^20\d\d-\d\d-\d\d$/);
      if (c.vat.rate !== null) expect(c.vat.rate).toBeLessThanOrEqual(27);
      expect(JSON.stringify(c), c.cc).not.toMatch(/para\.|as printed|undefined|NOT READ|\(same/);
    }
  });
  it("the ones everybody can check", () => {
    const v = (cc: string) => w.taxOf(cc)!.vat.rate;
    expect([v("GB"), v("DE"), v("HU"), v("AE"), v("SG"), v("CH"), v("AU")]).toEqual([20, 19, 27, 5, 9, 8.1, 10]);
    expect(w.taxOf("US")!.vat.none).toBe(true); expect(w.taxOf("HK")!.vat.none).toBe(true); expect(w.vatText(w.taxOf("BR")!)).toBe("no single rate");
    expect(w.taxOf("GB")!.company.rate).toBe(25); expect(w.taxOf("AE")!.company.rate).toBe(9);
  });
  it("finds a country the way people write it", () => {
    for (const [q, cc] of [["uk", "GB"], ["The Netherlands", "NL"], ["U.S.A.", "US"], ["dubai", "AE"], ["el", "GR"], ["Germany", "DE"]] as const) expect(w.findTaxCountry(q)?.cc, q).toBe(cc);
    for (const q of ["", "zz", null, "x".repeat(99)]) expect(w.findTaxCountry(q)).toBeNull();
  });
});

describe("personal tax", () => {
  it("United States: 100,000 single in 2026 and 2027", () => {
    expect(p("US", 100000, "2026").tax).toBe(13170); // 1,240 + 4,560 + 22% of 33,500
    expect(p("US", 100000, "2027").tax).toBe(12889.5);
    expect(p("US", 16100, "2026").tax).toBe(0);
  });
  it("United Kingdom: the allowance falls away above 100,000", () => {
    expect(p("GB", 60000)).toMatchObject({ tax: 11432, contributions: 3210.6 });
    expect(p("GB", 110000).marginal).toBe(62);
    expect(p("GB", 125140).lines[0]!.amount).toBe(0 * -1);
    expect(p("GB", 60000, undefined, { where: "scot" }).tax).toBeGreaterThan(p("GB", 60000).tax);
  });
  it("Germany: the published example, and no surcharge below its line", () => {
    expect(p("DE", 50000).tax).toBe(10548);
    expect(w.germanTax(12348)).toBe(0); expect(w.germanTax(69879)).toBe(Math.floor(0.42 * 69879 - 11135.63));
    expect(p("DE", 50000).lines[1]!.amount).toBe(0); expect(p("DE", 100000).lines[1]!.amount).toBeGreaterThan(0);
    expect(p("DE", 100000, undefined, { status: "joint" }).tax).toBe(2 * 10548);
  });
  it("Ireland: the published 2027 example", () => { expect(p("IE", 50000, "2027").tax).toBe(6450); expect(p("IE", 50000, "2027").lines.find((l) => /USC|Social/.test(l.label))!.amount).toBe(1016.82); expect(p("IE", 50000, "2026").lines.find((l) => /Social/.test(l.label))!.amount).toBe(1032.82); });
  it("Singapore, Malaysia, Hong Kong, South Africa, Australia, New Zealand", () => {
    expect(p("SG", 120000).tax).toBe(7950); expect(p("SG", 1_000_000).tax).toBe(199150);
    expect(p("MY", 100000).tax).toBe(9400); expect(p("MY", 35000).tax).toBe(200);
    expect(p("HK", 600000).tax).toBe(59350); expect(p("HK", 6_000_000).tax).toBe(910000);
    expect(p("ZA", 245100).tax).toBe(26298); expect(p("AU", 135000).lines[0]!.amount).toBe(31020); expect(p("NZ", 15600).tax).toBe(1638);
  });
  it("Canada: the basic amount shrinks at the top", () => { expect(p("CA", 58523, "2026").tax).toBeGreaterThan(5000); expect(p("CA", 300000, "2026").marginal).toBe(33); });
  it("every place: never negative, never more than the income, and more income never leaves less", () => {
    for (const c of w.PERSONAL_COUNTRIES) for (const y of c.years) for (const o of c.options.length ? c.options[0]!.choices.map((x) => ({ [c.options[0]!.id]: x.value })) : [{}]) {
      let last = -1;
      for (const n of [0, 1, 5000, 12000, 13500, 20000, 30000, 45000, 60000, 90000, 120000, 200000, 500000, 2_000_000, 50_000_000]) {
        const r = p(c.cc, n, y, o); expect(r.tax).toBeGreaterThanOrEqual(0); expect(r.keep).toBeLessThanOrEqual(n); expect(r.keep, `${c.cc} ${y} ${n}`).toBeGreaterThan(last); last = r.keep - 1e-9;
        expect(r.leavesOut.length).toBeGreaterThan(0); expect(r.sources[0]).toMatch(/^https:/);
      }
    }
  });
  it("nonsense is refused", () => { for (const r of [w.personalTax("XX", 1), w.personalTax("US", NaN), w.personalTax("US", -1), w.personalTax("US", Infinity)]) expect("error" in r).toBe(true); });
});

describe("tax numbers", () => {
  it("each country's own example passes, and one changed digit fails", () => {
    for (const t of w.TAX_NUMBER_COUNTRIES) {
      expect(w.checkTaxNumber(t.example, t.cc)!.ok, t.example).toBe(true);
      const i = [...t.example].findLastIndex((c) => /\d/.test(c)), bad = t.example.slice(0, i) + ((Number(t.example[i]) + 1) % 10) + t.example.slice(i + 1), r = w.checkTaxNumber(t.example, t.cc)!;
      if (r.checked && !["CA", "CH", "NO", "SE", "NL"].includes(t.cc)) expect(w.checkTaxNumber(bad, t.cc)!.ok, bad).toBe(false);
    }
  });
  it("finds the country from the number, and copes with how people type", () => {
    expect(w.checkTaxNumber("de 136.695.976")).toMatchObject({ cc: "DE", ok: true }); expect(w.checkTaxNumber("EL094259216")!.cc).toBe("GR"); expect(w.checkTaxNumber("XI980780684")!.cc).toBe("GB"); expect(w.checkTaxNumber("27aapfu0939f1zv")).toMatchObject({ cc: "IN", ok: true });
    expect(w.checkTaxNumber("12345")).toBeNull(); expect(w.checkTaxNumber("", "DE")!.ok).toBe(false); expect(w.checkTaxNumber("<script>", "GB")!.ok).toBe(false);
  });
});

describe("US sales tax", () => {
  const one = (s: w.StateSales) => w.nexusFor([s])[0]!;
  it("reads each state's own line", () => {
    expect(one({ state: "CA", sales: 499_999 }).status).toBe("close"); expect(one({ state: "CA", sales: 500_000 }).status).toBe("register");
    expect(one({ state: "New Jersey", sales: 10, orders: 200 }).status).toBe("register"); expect(one({ state: "NY", sales: 600_000, orders: 50 }).status).toBe("no"); expect(one({ state: "NY", sales: 600_000, orders: 100 }).status).toBe("register");
    expect(one({ state: "OR", sales: 9e9 }).status).toBe("none"); expect(one({ state: "WA", sales: 0, presence: true }).status).toBe("register"); expect(one({ state: "KY", sales: 5, orders: 500 }).status).toBe("no");
  });
  it("45 states, DC and Alaska; the other four have no tax", () => { expect(w.NEXUS_RULES.length).toBe(47); expect(new Set(w.NEXUS_RULES.map((r) => r.code)).size).toBe(47); expect(w.NEXUS_RULES.length + w.NO_SALES_TAX.size).toBe(51); });
});

describe("selling abroad", () => {
  const s = (from: string, to: string, what: "goods" | "services", buyer: "business" | "consumer", taxNumber?: string) => { const r = w.sellingInto({ from, to, what, buyer, taxNumber }); if ("error" in r) throw new Error(r.error); return r; };
  it("services to a business: the customer accounts for it", () => { expect(s("IN", "DE", "services", "business").headline).toMatch(/Charge no VAT.*Germany's 19%/); expect(s("FR", "DE", "services", "business").invoiceNote).toMatch(/Article 196/); });
  it("goods: zero within the EU with a number, import VAT outside", () => { expect(s("FR", "DE", "goods", "business").invoiceNote).toMatch(/Article 138/); expect(s("IN", "GB", "goods", "business").headline).toMatch(/importer pays the United Kingdom's 20%/); });
  it("consumers, the US and places with no VAT", () => { expect(s("IN", "FR", "services", "consumer").headline).toMatch(/yourself/); expect(s("GB", "US", "services", "business").headline).toMatch(/No VAT/); expect(s("GB", "HK", "services", "business").headline).toMatch(/no VAT to charge/); });
  it("a wrong tax number is said first", () => { expect(s("IN", "DE", "services", "business", "DE136695977").points[0]!.title).toMatch(/wrong/); });
  it("every pair reads as sentences", () => { for (const c of w.COUNTRY_TAX) for (const what of ["goods", "services"] as const) for (const b of ["business", "consumer"] as const) if (c.cc !== "IN") expect(JSON.stringify(s("IN", c.cc, what, b)), c.cc).not.toMatch(/undefined|null%|NaN/); });
  it("the same country is not a sale abroad", () => expect("error" in w.sellingInto({ from: "IN", to: "IN", what: "goods", buyer: "business" })).toBe(true));
});

describe("what is said about it", () => {
  it("the catalogue and the pages give the real counts", () => {
    const t = PRO_TOOLS.find((x) => x.id === "world")!; expect(t.desc).toContain(`${w.TAX_COUNTS.personal} countries`); expect(t.desc).toContain(`${w.TAX_COUNTS.numbers} countries' tax numbers`);
    const log = readFileSync("src/lib/changelog.ts", "utf8"); expect(log).toContain(`Take-home pay in ${w.TAX_COUNTS.personal} countries`); expect(log).toContain(`from ${w.TAX_COUNTS.numbers} countries`); expect(log).toContain(`each of ${w.TAX_COUNTS.countries} countries`);
    expect(readFileSync("src/app/page.tsx", "utf8")).toContain(`"${MCP_TOOLS.length} MCP Tools"`); expect(readFileSync("src/app/developers/page.tsx", "utf8")).toContain(`${MCP_TOOLS.length} deterministic`);
  });
  it("the MCP tools answer, and refuse in words", () => {
    expect(executeMcpTool("country_tax", { country: "uk" })).toMatchObject({ isError: false, data: { cc: "GB" } }); expect(executeMcpTool("country_tax", { country: "Narnia" }).isError).toBe(true);
    expect(executeMcpTool("personal_tax_abroad", { country: "Germany", income: 50000 })).toMatchObject({ data: { tax: 10548 } }); expect(executeMcpTool("personal_tax_abroad", { country: "Chad", income: 5 }).isError).toBe(true);
    expect(executeMcpTool("us_sales_tax_registration", { states: [{ state: "Texas", sales: 600000 }] })).toMatchObject({ data: { states: [{ status: "register" }] } }); expect(executeMcpTool("us_sales_tax_registration", {}).isError).toBe(true);
    expect(executeMcpTool("check_tax_number", { number: "DE136695976" })).toMatchObject({ data: { ok: true } }); expect(executeMcpTool("selling_abroad", { from: "India", to: "Germany" }).isError).toBe(false);
  });
});
