import { describe, expect, it } from "vitest";
import { computeGains, EXEMPT, GAINS_EXAMPLE, gainsSheets, kindFor, longFrom, readDay, readSales, setOff, taxOn, work, type Buckets, type Person, type Row } from "@/lib/gains";

const me: Person = { other: 2_500_000, regime: "new", age: 40, brought: { short: 0, long: 0 } }, H = ["Symbol", "ISIN", "Entry Date", "Exit Date", "Quantity", "Buy Value", "Sell Value", "Fair Market Value"];
const read = (...rows: string[][]) => { const r = readSales([H, ...rows]); if (!r.ok) throw new Error(r.error); return r; };
const row = (o: Partial<Row>): Row => ({ row: 2, name: "A", isin: "", kind: "equity", guessed: false, buy: "2025-01-10", sell: "2026-06-10", qty: 10, cost: 1000, price: 2000, fmv: null, charges: 0, buyback: false, ...o });
const B = (o: Partial<Buckets>): Buckets => ({ st20: 0, stSlab: 0, lt112A: 0, lt125: 0, ...o });

describe("capital gains from a broker's list", () => {
  it("a lot is long-term the day after twelve full months, not on the day", () => {
    expect(longFrom("2025-04-10", 12)).toBe("2026-04-11"); expect(longFrom("2024-02-29", 12)).toBe("2025-03-01"); expect(longFrom("2025-08-31", 24)).toBe("2027-09-01");
    expect(work(row({ buy: "2025-06-10", sell: "2026-06-10" })).bucket).toBe("st20"); expect(work(row({ buy: "2025-06-09", sell: "2026-06-10" })).bucket).toBe("lt112A");
  });
  it("each kind goes by its own rule", () => {
    expect(work(row({ kind: "listed", buy: "2025-01-01" })).bucket).toBe("lt125"); expect(work(row({ kind: "other", buy: "2025-01-01" })).bucket).toBe("stSlab"); expect(work(row({ kind: "other", buy: "2024-01-01" })).bucket).toBe("lt125");
    expect(work(row({ kind: "debt", buy: "2023-04-01" })).bucket).toBe("stSlab"); expect(work(row({ kind: "debt", buy: "2023-03-31" })).bucket).toBe("lt125");
    expect(work(row({ kind: "intraday" })).bucket).toBeNull();
  });
  it("shares held on 31 January 2018: the higher of cost and the lower of that day's price and the sale", () => {
    const g = (cost: number, fmv: number, price: number) => work(row({ buy: "2015-01-01", qty: 1, cost, fmv, price })).gain;
    expect(g(100, 300, 500)).toBe(200); expect(g(100, 300, 250)).toBe(0); expect(g(100, 50, 500)).toBe(400); expect(g(400, 300, 250)).toBe(-150);
    expect(work(row({ buy: "2018-02-01", qty: 1, cost: 100, fmv: 300, price: 500 })).gain).toBe(400);
  });
  it("the price of 31 January 2018 is read for one unit or for the lot", () => {
    for (const f of ["950", "190000"]) expect(read(["STEEL", "", "2016-08-12", "2026-05-20", "200", "48000", "310000", f]).rows[0]!.fmv).toBe(950);
  });
  it("a buyback before April 2026 is a dividend and a capital loss, and after it a gain", () => {
    expect(work(row({ buyback: true, sell: "2026-03-31" })).gain).toBe(-1000); expect(work(row({ buyback: true, sell: "2026-04-01" })).gain).toBe(1000);
    const g = computeGains([row({ buyback: true, sell: "2026-02-01" })], me, "2026-12-31"); expect(g.dividend).toBe(2000); expect(g.carry.long).toBe(1000);
  });
  it("a long-term loss touches only long-term gains, a short-term loss any", () => {
    let s = setOff(B({ st20: 50_000, lt125: -80_000 }), { short: 0, long: 0 }); expect(s.left.st20).toBe(50_000); expect(s.carry).toEqual({ short: 0, long: 80_000 });
    s = setOff(B({ st20: -90_000, stSlab: 20_000, lt125: 30_000, lt112A: 10_000 }), { short: 0, long: 0 }); expect(s.left).toEqual(B({})); expect(s.carry.short).toBe(30_000);
    s = setOff(B({ lt125: 40_000, lt112A: 200_000 }), { short: 10_000, long: 60_000 }); expect(s.left).toEqual(B({ lt112A: 170_000 })); expect(s.carry).toEqual({ short: 0, long: 0 });
  });
  it("no loss is lost or used twice, over 500 random years", () => {
    let x = 11; const R = () => ((x = (x * 16807) % 2147483647) % 400_000) - 200_000;
    for (let i = 0; i < 500; i++) { const n = B({ st20: R(), stSlab: R(), lt112A: R(), lt125: R() }), b = { short: Math.abs(R()), long: Math.abs(R()) }, s = setOff(n, b), v = Object.values(n), pos = v.filter((a) => a > 0).reduce((a, c) => a + c, 0), neg = -v.filter((a) => a < 0).reduce((a, c) => a + c, 0) + b.short + b.long, used = s.steps.reduce((a, c) => a + c.amount, 0);
      expect(Object.values(s.left).reduce((a, c) => a + c, 0)).toBeCloseTo(pos - used, 4); expect(s.carry.short + s.carry.long).toBeCloseTo(neg - used, 4); expect(Object.values(s.left).every((a) => a >= 0)).toBe(true); if (s.carry.short > 0) expect(pos - used).toBeCloseTo(0, 4); if (s.carry.long > 0) expect(s.left.lt112A + s.left.lt125).toBeCloseTo(0, 4); }
  });
  it("a loss used on gains that were free of tax is pointed out", () => {
    expect(setOff(B({ lt112A: 100_000, st20: -60_000 }), { short: 0, long: 0 }).wasted).toBe(60_000); expect(setOff(B({ lt112A: 300_000, st20: -60_000 }), { short: 0, long: 0 }).wasted).toBe(0); expect(setOff(B({ lt112A: 150_000, st20: -60_000 }), { short: 0, long: 0 }).wasted).toBe(35_000);
  });
  it("tax by hand: 20%, 12.5% over the exemption, and the slab, with cess", () => {
    expect(taxOn(B({ st20: 100_000 }), me).tax).toBe(20_800); expect(taxOn(B({ lt112A: 225_000 }), me).tax).toBe(13_000); expect(taxOn(B({ lt112A: EXEMPT }), me).tax).toBe(0); expect(taxOn(B({ stSlab: 100_000 }), me).tax).toBe(31_200);
    expect(taxOn(B({ st20: 300_000 }), { ...me, other: 100_000 }).tax).toBe(0);
  });
  it("a rebate lost to the gains is in the tax and is named", () => {
    const g = computeGains([row({ cost: 0, price: 200_000, buy: "2026-04-10" })], { ...me, other: 1_150_000 }, "2026-12-31"); expect(g.tax).toBe(41_600 + 57_200); expect(g.rebateLost).toBe(57_200); expect(g.looks.some((l) => /rebate/.test(l.what))).toBe(true);
    expect(computeGains([row({ cost: 0, price: 40_000, buy: "2026-04-10" })], { ...me, other: 1_150_000 }, "2026-12-31").tax).toBe(8_320);
  });
  it("reads sections with their own headings, and says what each name was taken to be", () => {
    const r = readSales(GAINS_EXAMPLE); if (!r.ok) throw new Error(); expect(r.rows).toHaveLength(9); expect(r.rows.map((x) => x.kind)).toEqual(["equity", "equity", "equity", "equity", "debt", "listed", "equity", "equity", "equity"]); expect(r.rows.filter((x) => !x.sell)).toHaveLength(3);
    const i = readSales([["Equity - Intraday"], H, ["A", "", "2026-05-01", "2026-05-01", "5", "100", "90", ""], ["Total", "", "", "", "", "100", "90", ""]]); expect(i.ok && i.rows.map((x) => x.kind)).toEqual(["intraday"]);
  });
  it("prices for one unit are multiplied, and other brokers' words are understood", () => {
    const r = readSales([["Stock name", "ISIN", "Quantity", "Buy date", "Buy price", "Sell date", "Sell price", "Realised P&L"], ["Lotus Foods", "INE000B01019", "100", "04-Nov-2024", "1,450.00", "15/07/2026", "2,210.00", "76000"]]); expect(r.ok && [r.rows[0]!.cost, r.rows[0]!.price, r.rows[0]!.buy, r.rows[0]!.sell]).toEqual([145_000, 221_000, "2024-11-04", "2026-07-15"]);
    const t = readSales([["Name of share", "Date of purchase", "Purchase value", "Date of sale", "Sale consideration", "STT", "Expenses"], ["X", "1.1.2024", "10", "2.1.2026", "30", "5", "2"]]); expect(t.ok && t.rows[0]!.charges).toBe(2);
  });
  it("names are told apart without mistaking a company for a fund", () => {
    const k = (n: string, i = "") => kindFor(n, i).kind; expect(k("GOLDIAM INTL", "INE025B01025")).toBe("equity"); expect(k("GOLDBEES", "INF204KB17I5")).toBe("listed"); expect(k("Nippon India Gold Savings Fund Direct", "INF000")).toBe("other"); expect(k("LIQUIDBEES")).toBe("debt"); expect(k("Motilal Oswal Nasdaq 100 FOF Direct Growth")).toBe("other"); expect(k("Parag Flexi Cap Fund Direct Growth", "INF879O01027")).toBe("equity"); expect(k("NIFTY24JUL24000CE")).toBe("fno"); expect(k("BANKNIFTY26AUGFUT")).toBe("fno"); expect(k("NIFTYBEES", "INF204KB14I2")).toBe("equity"); expect(k("CREDITACC", "INE741K01010")).toBe("equity"); expect(k("BONDADA", "INE0Q8P01011")).toBe("equity"); expect(k("ADVANCE", "INE334L01012")).toBe("equity");
  });
  it("dates, and what cannot be used is said with its line", () => {
    expect([readDay("12/08/98"), readDay("45000"), readDay("31-02-2026"), readDay("5 Mar 2024"), readDay("2026-04-01T10:00")]).toEqual(["1998-08-12", "2023-03-15", null, "2024-03-05", "2026-04-01"]);
    const r = read(["A", "", "2026-05-01", "2026-06-01", "1", "10", "20", ""], ["B", "", "", "2026-06-01", "1", "10", "20", ""], ["C", "", "2026-07-01", "2026-06-01", "1", "10", "20", ""], ["D", "", "2026-07-01", "soon", "1", "10", "20", ""]); expect(r.rows).toHaveLength(1); expect(r.skipped.map((s) => s.row)).toEqual([3, 4, 5]);
  });
  it("columns that cannot be told apart come back to be named, and then work", () => {
    const sheet = [["Alpha", "Beta", "Gamma", "Delta", "Eps"], ["Lotus", "2024-11-04", "100", "2026-07-15", "300"]], r = readSales(sheet); expect(r.ok).toBe(false);
    const m = readSales(sheet, { at: 0, cols: { name: 0, buy: 1, cost: 2, sell: 3, price: 4 } }); expect(m.ok && m.rows[0]!.price).toBe(300);
  });
  it("what is still held: when to wait, what to book, and never past the exemption", () => {
    const r = readSales(GAINS_EXAMPLE); if (!r.ok) throw new Error(); const g = computeGains(r.rows, me, "2026-12-31"), s = g.open[0]!; expect([s.row.name, s.from, s.wait, s.saves]).toEqual(["SUNRISE PAPER", "2027-02-11", 42, 6084]); expect(g.losses.map((l) => l.name)).toEqual(["PEAK CEMENT"]);
    expect(g.harvest).toBeNull(); const only = computeGains(r.rows.filter((x) => !x.sell), me, "2026-12-31"); expect(only.harvest!.gain).toBe(62_000); expect(only.year).toBe(2026);
  });
  it("the year is chosen, older years are left out, and the periods add up", () => {
    const g = computeGains([row({ sell: "2024-06-01", buy: "2024-01-01" }), row({ sell: "2026-03-31" }), row({ sell: "2026-06-15" }), row({ sell: "2026-06-16", cost: 500 })], me, "2026-12-31"); expect(g.years).toEqual([2026, 2025]); expect(g.earlier).toBe(1); expect(g.sales).toHaveLength(2); expect(g.periods.map((p) => p.lt112A)).toEqual([1000, 1500, 0, 0, 0]); expect(computeGains([row({ sell: "2026-03-31" })], me, "2026-12-31", 2025).periods[4]!.lt112A).toBe(1000);
  });
  it("sheets carry the section numbers of the right Act, and one line for shares bought after January 2018", () => {
    const r = readSales(GAINS_EXAMPLE); if (!r.ok) throw new Error(); const s = gainsSheets(computeGains(r.rows, me, "2026-12-31")); expect(s.map((x) => x.name)).toEqual(["Summary", "Every sale", "Schedule 112A"]); expect(JSON.stringify(s[0]!.rows)).toContain("s. 198"); expect(s[2]!.rows).toHaveLength(3); expect(s[1]!.rows).toHaveLength(7);
    expect(JSON.stringify(gainsSheets(computeGains([row({ sell: "2026-03-01" })], me, "2026-12-31"))[0]!.rows)).toContain("s. 112A");
  });
});
