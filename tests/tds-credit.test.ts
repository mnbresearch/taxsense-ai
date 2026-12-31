import { describe, expect, it } from "vitest";
import { SAMPLE_26AS, SAMPLE_BOOKS, creditLetter, creditWorkbook, matchCredit, readReceivable, readShown, type BookRow } from "../src/lib/tdsCredit";

const b = (party: string, tds: number, tan = ""): BookRow => ({ row: 2, party, tan, date: "2025-06-01", bill: "1", amount: tds * 10, tds }), s = (party: string, tds: number, tan = "") => ({ party, tan, paid: tds * 10, tds });
describe("TDS credit", () => {
  it("reads both files and finds the four kinds of gap", () => {
    const x = readReceivable(SAMPLE_BOOKS), y = readShown(SAMPLE_26AS); if (!x.ok || !y.ok) throw new Error("not read"); const c = matchCredit(x.rows, y.rows);
    expect(c.matches.map((m) => [m.party, m.status, m.gap])).toEqual([["Greenfield Hotels", "missing", 18_000], ["Narmada Motors Ltd", "less", 25_000], ["KAVERI ENGINEERING WORKS", "new", -12_000], ["Orbit Infra Pvt Ltd", "match", 0], ["Sunrise Schools Trust", "match", 0]]); expect([c.lost, c.unbooked]).toEqual([43_000, 120_000]); expect(creditWorkbook(c).length).toBeGreaterThan(2000);
  });
  it("TAN decides over the name, and one name never takes another's credit", () => {
    expect(matchCredit([b("Old Name Ltd", 100, "MUMT01234E")], [s("New Name Ltd", 100, "MUMT01234E")]).matches[0]!.status).toBe("match");
    const c = matchCredit([b("Tata Power", 100), b("Tata Motors", 200)], [s("TATA MOTORS LIMITED", 200)]); expect(c.matches.map((m) => [m.party, m.status])).toEqual([["Tata Power", "missing"], ["Tata Motors", "match"]]);
  });
  it("a close name is matched and said so; two equally close are left alone", () => {
    expect(matchCredit([b("Greenfield Hotels", 100)], [s("GREENFIELD HOTELS RESORTS", 100)]).matches[0]!.guessed).toBe("GREENFIELD HOTELS RESORTS");
    expect(matchCredit([b("Greenfield Hotels", 100)], [s("GREENFIELD HOTELS GOA", 100), s("GREENFIELD HOTELS PUNE", 100)]).matches[0]!.status).toBe("missing");
  });
  it("credit follows the tax deposited, not the tax cut", () => { const y = readShown("Form 26AS\nPART-I - Details of Tax Deducted at Source\n1 NARMADA MOTORS LIMITED MUMT01234E 400000.00 40000.00 0.00\n1 194J 12-Jun-2025 U - - 400000.00 40000.00 0.00"); expect(y.ok && y.rows[0]!.tds).toBe(0); });
  it("the letter asks for the quarter and leaves what it does not know marked", () => { const l = creditLetter(matchCredit([b("A", 100)], []).matches[0]!, { name: "", pan: "" }); expect(l).toContain("April to June"); expect(l).toContain("[YOUR PAN]"); });
  it("a file that is neither says so", () => { expect(readShown("hello").ok).toBe(false); expect(readReceivable([["x"]]).ok).toBe(false); });
});
