/**
 * CAPITAL GAINS FROM A BROKER'S LIST OF SALES.
 *
 * One line for each lot sold. The rule for each comes from what it is, when it
 * was bought and when it was sold; losses are then set off in the order the Act
 * gives, and the tax is what the whole return would cost with the gains less
 * what it would cost without them, so a rebate lost to the gains is counted.
 * Lots still held are read too: what waiting would save, and which losses can be
 * used before 31 March. Pure: no model, no network.
 *
 * MNB Cortex carries a copy (src/lib/taxsense/gains.ts) and tests it.
 *
 * Income-tax Act, 2025: s. 196 (short-term, 20%), s. 197 (long-term, 12.5%),
 * s. 198 (listed equity, 12.5% over 1,25,000), s. 90(7) (shares held on 31
 * January 2018), s. 108 and 111 (losses), s. 76 (debt funds). For 2025-26 the
 * same rules were ss. 111A, 112, 112A, 55(2)(ac), 70, 74 and 50AA.
 */
import { computeRegime, emptyProfile, type Regime } from "./tax-engine";

export type Kind = "equity" | "listed" | "other" | "debt" | "intraday" | "fno";
export const KINDS: Record<Kind, [name: string, rule: string]> = {
  equity: ["Listed share or equity fund", "Long-term after 12 months, 12.5% over ₹1,25,000 in the year. Sooner, 20%."],
  listed: ["Gold or silver ETF, listed bond", "Long-term after 12 months, 12.5%. Sooner, at your slab."],
  other: ["Gold or overseas fund, unlisted share", "Long-term after 24 months, 12.5%. Sooner, at your slab."],
  debt: ["Debt fund", "Bought from 1 April 2023: always at your slab. Bought before: 12.5% after 24 months."],
  intraday: ["Intraday trade", "Speculative business income, not a capital gain."],
  fno: ["Futures and options", "Business income, not a capital gain."],
};
export type Row = { row: number; name: string; isin: string; kind: Kind; /** The kind was worked out from the name. */ guessed: boolean; buy: string; sell: string | null; qty: number; cost: number; price: number; /** For one unit, on 31 January 2018. */ fmv: number | null; charges: number; buyback: boolean };
export type Need = "name" | "buy" | "sell" | "cost" | "price";
export type Read = { ok: true; rows: Row[]; skipped: { row: number; why: string }[] } | { ok: false; error: string; heads: string[]; at: number; found: Partial<Record<Col, number>> };
export type Col = "name" | "isin" | "type" | "buy" | "sell" | "qty" | "cost" | "costEach" | "price" | "priceEach" | "now" | "nowEach" | "fmv" | "charges";

const num = (v: string) => { const t = v.replace(/[₹,\s]|\b(?:rs|inr)\b\.?/gi, ""), n = Number(t.replace(/^\((.*)\)$/, "-$1")); return t && t !== "-" && Number.isFinite(n) ? n : null; };
const MON = "janfebmaraprmayjunjulaugsepoctnovdec";
export function readDay(v: string): string | null {
  const t = v.trim(); let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(t), y = 0, mo = 0, d = 0;
  if (m) [y, mo, d] = [+m[1]!, +m[2]!, +m[3]!];
  else if ((m = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2}|\d{4})(?:\s|$)/.exec(t))) [d, mo, y] = [+m[1]!, +m[2]!, +m[3]!];
  else if ((m = /^(\d{1,2})[/.\- ]?([A-Za-z]{3})[A-Za-z]*[/.\- ,]*(\d{4}|\d{2})\b/.exec(t))) { const k = MON.indexOf(m[2]!.toLowerCase()); if (k < 0 || k % 3) return null; [d, mo, y] = [+m[1]!, k / 3 + 1, +m[3]!]; }
  else if (/^\d{5}(?:\.\d+)?$/.test(t)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+t) * 864e5).toISOString().slice(0, 10);
  else return null;
  if (y < 100) y += y > 60 ? 1900 : 2000; const x = new Date(Date.UTC(y, mo - 1, d));
  return y > 1950 && y < 2100 && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null;
}
/** The first day on which a lot bought on `iso` is long-term: the day after `months` full months. */
export function longFrom(iso: string, months: number): string { const y = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + months, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m, Math.min(+iso.slice(8), last)) + 864e5).toISOString().slice(0, 10); }
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

const IN = /buy|bought|purchase|entry|acqui|\bcost\b/i, OUT = /sell|sale|sold|exit|redem|redeem|transfer|consideration/i, EACH = /price|rate|nav|per (?:unit|share)|average|avg|unit cost/i, DATE = /date|\bon$/i;
const is: Record<Col, (h: string) => boolean> = {
  isin: (h) => /isin/i.test(h),
  buy: (h) => (IN.test(h) && DATE.test(h)) || /^entry$/i.test(h),
  sell: (h) => (OUT.test(h) && DATE.test(h)) || /^exit$/i.test(h),
  fmv: (h) => /fair market|\bfmv\b|grandfather|31[ \-/.]*(?:st )?[ \-/.]*(?:jan|0?1\b)/i.test(h) && !/units? as on|quantity/i.test(h),
  charges: (h) => /brokerage|charges|expens|expenditure/i.test(h) && !/\bstt\b|securities transaction/i.test(h),
  costEach: (h) => IN.test(h) && EACH.test(h) && !/value|amount|index/i.test(h),
  cost: (h) => IN.test(h) && /value|amount|cost|consideration|total/i.test(h) && !/index|date/i.test(h),
  priceEach: (h) => OUT.test(h) && EACH.test(h) && !/value|amount/i.test(h),
  price: (h) => OUT.test(h) && /value|amount|proceeds|consideration|total/i.test(h) && !/date/i.test(h),
  now: (h) => /(?:current|present|market|cur\.?|mkt\.?) ?val/i.test(h),
  nowEach: (h) => /\bltp\b|\bcmp\b|(?:last|current|closing|market|prev(?:ious|\.)? ?clos\w*) ?(?:traded )?(?:price|nav)|^nav$/i.test(h),
  qty: (h) => /qty|quantity|\bunits\b|no\.? ?of (?:shares|units)/i.test(h) && !/price|value|cost|nav|pledg|free|discrep/i.test(h),
  type: (h) => /asset (?:type|class)|scheme type|instrument type|category|segment|product|^type$/i.test(h),
  name: (h) => /symbol|scrip|stock|security|instrument|script|scheme|company|name|share|particular/i.test(h) && !/exchange|code|account|holder|client|pan|date|value|price/i.test(h),
};
const ORDER = Object.keys(is) as Col[];
export function matchCols(cells: string[]): Partial<Record<Col, number>> {
  const at: Partial<Record<Col, number>> = {}, used = new Set<number>();
  for (const k of ORDER) { const j = cells.findIndex((c, i) => !used.has(i) && c && c.length < 90 && is[k](c)); if (j >= 0) { at[k] = j; used.add(j); } }
  return at;
}
const enough = (a: Partial<Record<Col, number>>) => a.name !== undefined && a.buy !== undefined && (a.cost !== undefined || (a.costEach !== undefined && a.qty !== undefined)) && (a.price !== undefined || a.priceEach !== undefined || a.now !== undefined || a.nowEach !== undefined);

/** What a holding is, from the heading it stands under, its own type and its name. */
export function kindFor(name: string, isin: string, type = "", heading = ""): { kind: Kind; guessed: boolean; buyback: boolean } {
  const say = `${type} | ${heading}`, buyback = /buy ?-?back/i.test(`${say} ${name}`), n = name.toUpperCase();
  if (/intra ?day|speculat/i.test(say)) return { kind: "intraday", guessed: false, buyback: false };
  if (/f ?& ?o|f and o|futures?|options?|derivativ|currency|commodit/i.test(say) || /\d{2}(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\d*(?:\.\d+)?(?:FUT|CE|PE)$|\d(?:CE|PE)$|\dFUT$/.test(n.replace(/\s/g, ""))) return { kind: "fno", guessed: false, buyback: false };
  const metal = /\b(?:GOLD|SILVER)\b/.test(n) || /(?:GOLD|SILVER)(?:BEES|ETF|IETF|CASE)|^SGB/.test(n), fund = /^INF/i.test(isin) || /\b(?:FUND|FOF|ETF|SCHEME|DIRECT|REGULAR|GROWTH)\b|BEES$|ETF$|IETF$/.test(n), etf = /\bETF\b|ETF$|BEES$|EXCHANGE TRADED/.test(n);
  if (/^SGB|SOVEREIGN GOLD/.test(n)) return { kind: "listed", guessed: true, buyback };
  if (fund && !/FOF|FUND OF FUND/.test(n) && /\b(?:LIQUID|OVERNIGHT|GILT|MONEY MARKET|MONEY MANAGER|CORPORATE BOND|BANKING (?:AND|&) PSU|SHORT (?:TERM|DURATION)|LOW DURATION|MEDIUM (?:TERM|DURATION)|LONG DURATION|ULTRA SHORT|DYNAMIC BOND|CREDIT RISK|FLOATER|FLOATING|SDL|G-?SEC|BHARAT BOND|TARGET MATURITY|DEBT|INCOME FUND|BOND)\b|^LIQUID|LIQUIDBEES|LIQUIDCASE/.test(n)) return { kind: "debt", guessed: true, buyback };
  if (metal && (fund || etf)) return { kind: etf && !/FOF|FUND OF FUND/.test(n) ? "listed" : "other", guessed: true, buyback };
  if (fund && /NASDAQ|S&P 500|S & P 500|HANG SENG|NYSE|\bUS\b|\bGLOBAL\b|OVERSEAS|INTERNATIONAL|WORLD|GREATER CHINA|EMERGING MARKETS/.test(n)) return { kind: "other", guessed: true, buyback };
  if (/\b(?:NCD|DEBENTURE|BOND)\b/i.test(`${n} ${say}`) && !fund) return { kind: "listed", guessed: true, buyback };
  if (/unlisted/i.test(say)) return { kind: "other", guessed: false, buyback };
  if (/\bdebt\b/i.test(say) && !/non[- ]?debt/i.test(say)) return { kind: "debt", guessed: false, buyback };
  if (/non[- ]?equity/i.test(say)) return { kind: "listed", guessed: true, buyback };
  return { kind: "equity", guessed: !/equity|stock|share/i.test(say) && fund, buyback };
}

/** Reads one sheet: any broker's columns, with headings that come again for each section. `map` is the reader's own choice of columns. */
export function readSales(sheet: string[][], map?: { at: number; cols: Partial<Record<Col, number>> }): Read {
  const rows: Row[] = [], skipped: { row: number; why: string }[] = []; let cols: Partial<Record<Col, number>> | null = null, heading = "", best = { at: 0, heads: [] as string[], found: {} as Partial<Record<Col, number>>, n: 0 };
  sheet.forEach((raw, i) => {
    const r = raw.map((c) => String(c ?? "").trim()), full = r.filter(Boolean); if (!full.length) return;
    if (map ? i === map.at : full.length >= 4 && !r.some((c) => readDay(c) && !/^\d{5}$/.test(c))) { const got = map ? map.cols : matchCols(r), n = Object.keys(got).length; if (n > best.n) best = { at: i, heads: r, found: got, n }; if (map || enough(got)) { cols = got; return; } if (n >= 5) { cols = null; return; } }
    if (full.length <= 2 && full[0]!.length < 80 && num(full[0]!) === null) { heading = full[0]!; return; }
    if (!cols) return; const c = cols, g = (k: Col) => (c[k] === undefined ? "" : r[c[k]!] ?? ""), name = g("name");
    if (!name || /^(?:grand |sub ?-?)?total\b/i.test(name) || /^(?:grand |sub ?-?)?total\b/i.test(full[0]!)) return;
    const bought = readDay(g("buy")), soldText = g("sell"), sold = readDay(soldText), qty = Math.abs(num(g("qty")) ?? 0), each = (total: Col, one: Col) => { const t = num(g(total)); if (t !== null) return Math.abs(t); const o = num(g(one)); return o !== null && qty ? Math.abs(o) * qty : null; };
    const cost = each("cost", "costEach"), price = each("price", "priceEach") ?? null, now = each("now", "nowEach");
    if (!bought) { skipped.push({ row: i + 1, why: `${name}: no purchase date` }); return; } if (cost === null) { skipped.push({ row: i + 1, why: `${name}: no cost` }); return; }
    if (soldText && !sold) { skipped.push({ row: i + 1, why: `${name}: the sale date could not be read` }); return; } if (sold ? price === null : (now ?? price) === null) { skipped.push({ row: i + 1, why: `${name}: no ${sold ? "sale" : "current"} value` }); return; }
    if (sold && sold < bought) { skipped.push({ row: i + 1, why: `${name}: sold before it was bought` }); return; }
    const value = sold ? price! : (now ?? price)!, isin = /\bIN[A-Z0-9]{10}\b/.exec(g("isin").toUpperCase())?.[0] ?? "", k = kindFor(name, isin, g("type"), heading); let fmv = num(g("fmv"));
    // Some brokers print the price of one unit, some the whole lot: the one nearer the sale is taken.
    if (fmv && qty > 1 && value > 0 && Math.abs(Math.log(fmv / value)) < Math.abs(Math.log((fmv * qty) / value))) fmv /= qty;
    const sameDay = sold === bought && k.kind === "equity" && !k.buyback && !/^INF/.test(isin);
    rows.push({ row: i + 1, name, isin, ...k, ...(sameDay ? { kind: "intraday" as Kind, guessed: true } : {}), buy: bought, sell: sold, qty, cost, price: value, fmv: fmv && fmv > 0 ? fmv : null, charges: Math.abs(num(g("charges")) ?? 0) });
  });
  return rows.length ? { ok: true, rows, skipped } : { ok: false, error: skipped.length ? `No line could be used. ${skipped[0]!.why}.` : "The columns could not be told apart. Say which is which below.", heads: best.heads, at: best.at, found: best.found };
}

export type Bucket = "st20" | "stSlab" | "lt112A" | "lt125";
export const BUCKETS: Record<Bucket, [name: string, rate: string, now: string, was: string]> = {
  st20: ["Short-term, listed equity", "20%", "s. 196", "s. 111A"], stSlab: ["Short-term, everything else", "your slab", "slab", "slab"],
  lt112A: ["Long-term, listed equity", "12.5% over ₹1,25,000", "s. 198", "s. 112A"], lt125: ["Long-term, everything else", "12.5%", "s. 197", "s. 112"],
};
export const EXEMPT = 125_000, BEFORE_2018 = "2018-02-01", DEBT_CUT = "2023-04-01", BUYBACK_GAIN = "2026-04-01";
export type Worked = Row & { bucket: Bucket | null; days: number; /** Cost the Act allows. */ allowed: number; gain: number; why: string };

/** One lot, by the rule for its kind and dates. */
export function work(r: Row, on = r.sell ?? r.buy): Worked {
  const d = days(r.buy, on), old = r.buy < BEFORE_2018;
  if (r.kind === "intraday" || r.kind === "fno") return { ...r, bucket: null, days: d, allowed: r.cost, gain: r.price - r.cost - r.charges, why: KINDS[r.kind][1] };
  if (r.kind === "debt" && r.buy >= DEBT_CUT) return { ...r, bucket: "stSlab", days: d, allowed: r.cost, gain: r.price - r.cost - r.charges, why: "Debt fund bought from 1 April 2023: always short-term, at the slab." };
  const months = r.kind === "equity" || r.kind === "listed" ? 12 : 24, long = on >= longFrom(r.buy, months), bucket: Bucket = r.kind === "equity" ? (long ? "lt112A" : "st20") : long ? "lt125" : "stSlab";
  // Until 31 March 2026 the money from a buyback was a dividend, so the shares were sold for nothing.
  if (r.buyback && on < BUYBACK_GAIN) return { ...r, bucket, days: d, allowed: r.cost, gain: -r.cost, why: "Buyback before 1 April 2026: the money is a dividend, at your slab, and the cost is a capital loss." };
  const fair = r.fmv && r.qty ? r.fmv * r.qty : null, allowed = r.kind === "equity" && long && old && fair ? Math.max(r.cost, Math.min(fair, r.price)) : r.cost;
  return { ...r, bucket, days: d, allowed, gain: r.price - allowed - r.charges, why: `${long ? "Long-term" : "Short-term"}: held ${d} days, long-term after ${months} months.${allowed > r.cost ? " Cost taken from the price on 31 January 2018." : ""}` };
}

export type Buckets = Record<Bucket, number>;
export type Step = { what: string; amount: number };
/** Losses against gains, as ss. 108 and 111 allow: a long-term loss only against long-term gains, a short-term loss against any. */
export function setOff(net: Buckets, brought: { short: number; long: number }): { left: Buckets; steps: Step[]; carry: { short: number; long: number }; /** Loss used up on gains that were free of tax anyway. */ wasted: number } {
  const g: Buckets = { st20: Math.max(0, net.st20), stSlab: Math.max(0, net.stSlab), lt112A: Math.max(0, net.lt112A), lt125: Math.max(0, net.lt125) }, steps: Step[] = [], before = g.lt112A;
  const spend = (loss: number, on: Bucket[], what: string) => { let l = loss; for (const b of on) { const x = Math.min(l, g[b]); if (x > 0) { g[b] -= x; l -= x; steps.push({ what: `${what} against ${BUCKETS[b][0].toLowerCase()} gains`, amount: x }); } } return l; };
  const LT: Bucket[] = ["lt125", "lt112A"], ST: Bucket[] = ["st20", "stSlab"], lose = (a: number, b: number) => Math.max(0, -a) + Math.max(0, -b);
  let long = spend(lose(net.lt112A, net.lt125), LT, "Long-term loss"), short = spend(lose(net.st20, net.stSlab), [...ST, ...LT], "Short-term loss");
  long += spend(Math.max(0, brought.long), LT, "Long-term loss of earlier years"); short += spend(Math.max(0, brought.short), [...ST, ...LT], "Short-term loss of earlier years");
  return { left: g, steps, carry: { short, long }, wasted: Math.max(0, Math.min(before - g.lt112A, EXEMPT - g.lt112A)) };
}

export type Person = { other: number; regime: Regime; age: number; brought: { short: number; long: number } };
/** The return with these gains, less the return without them: cess, surcharge, the unused basic exemption and a lost rebate are all in it. */
export function taxOn(left: Buckets, p: Person): { tax: number; without: number; rebateLost: number } {
  const of = (g: Buckets) => computeRegime({ ...emptyProfile(), age: p.age, otherSources: { savingsInterest: 0, fdInterest: 0, dividends: 0, familyPension: 0, other: Math.max(0, p.other) }, capitalGains: { stcg111A: Math.round(g.st20), stcgOther: Math.round(g.stSlab), ltcg112A: Math.round(g.lt112A), ltcgOther: Math.round(g.lt125) } }, p.regime);
  const a = of(left), b = of({ st20: 0, stSlab: 0, lt112A: 0, lt125: 0 }), relief = (x: typeof a) => x.rebate87A + x.rebateMarginalRelief;
  return { tax: Math.max(0, a.totalTaxLiability - b.totalTaxLiability), without: b.totalTaxLiability, rebateLost: Math.max(0, Math.round((relief(b) - relief(a)) * 1.04)) };
}

/** The rate on the last rupee of the other income. A rebate does not change it: gains are taxed past the rebate. */
export function slabRate(p: Person): number { const l = computeRegime({ ...emptyProfile(), age: p.age, otherSources: { savingsInterest: 0, fdInterest: 0, dividends: 0, familyPension: 0, other: Math.max(1, p.other) } }, p.regime).slabLines.filter((x) => x.taxableInSlab > 0); return (l[l.length - 1]?.ratePct ?? 0) / 100; }

export const yearOf = (iso: string) => (iso.slice(5) >= "04-01" ? +iso.slice(0, 4) : +iso.slice(0, 4) - 1);
export const yearName = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
/** The five periods the return asks for, so interest on advance tax runs only from when the gain arose. */
export const PERIODS = ["To 15 June", "16 June to 15 September", "16 September to 15 December", "16 December to 15 March", "16 to 31 March"];
const periodOf = (iso: string) => { const m = iso.slice(5); return m >= "04-01" && m <= "06-15" ? 0 : m >= "06-16" && m <= "09-15" ? 1 : m >= "09-16" && m <= "12-15" ? 2 : m >= "12-16" || m <= "03-15" ? 3 : 4; };

export type Open = { row: Worked; /** The day it becomes long-term, if it is not yet. */ from: string | null; wait: number; saves: number };
export type Gains = {
  year: number; years: number[]; sales: Worked[]; net: Buckets; count: Record<Bucket, number>; left: Buckets; steps: Step[]; carry: { short: number; long: number }; wasted: number;
  tax: number; without: number; rebateLost: number; exemptLeft: number; periods: Record<Bucket, number>[]; intraday: { net: number; turnover: number; n: number }; fno: { net: number; turnover: number; n: number }; dividend: number;
  looks: { row: number | null; what: string; todo: string }[]; open: Open[]; harvest: { lots: Worked[]; gain: number } | null; losses: Worked[]; earlier: number;
};

const key = (r: Row) => [r.name.toUpperCase(), r.buy, r.sell, r.qty, r.cost, r.price].join("|");
const inr = (n: number) => `₹${Math.round(Math.abs(n)).toLocaleString("en-IN")}`;
export const FIRST_YEAR = 2025;

export function computeGains(rows: Row[], p: Person, today: string, want?: number): Gains {
  const sold = rows.filter((r) => r.sell), years = [...new Set(sold.map((r) => yearOf(r.sell!)))].filter((y) => y >= FIRST_YEAR).sort((a, b) => b - a), year = want !== undefined && years.includes(want) ? want : years[0] ?? yearOf(today);
  const sales = sold.filter((r) => yearOf(r.sell!) === year).map((r) => work(r)), zero = (): Buckets => ({ st20: 0, stSlab: 0, lt112A: 0, lt125: 0 }), net = zero(), count = zero(), periods = PERIODS.map(zero), looks: Gains["looks"] = [];
  const side = (k: Kind) => { const l = sales.filter((s) => s.kind === k); return { net: l.reduce((n, s) => n + s.gain, 0), turnover: l.reduce((n, s) => n + Math.abs(s.price - s.cost), 0), n: l.length }; };
  const seen = new Map<string, number>();
  for (const s of sales) {
    if (s.bucket) { net[s.bucket] += s.gain; count[s.bucket]++; periods[periodOf(s.sell!)]![s.bucket] += s.gain; }
    const twin = seen.get(key(s)); if (twin !== undefined) looks.push({ row: s.row, what: `${s.name}: the same lot is on lines ${twin} and ${s.row}.`, todo: "Two equal trades are possible. If it is one trade listed twice, take a line out." }); else seen.set(key(s), s.row);
    if (s.bucket === "lt112A" && s.buy < BEFORE_2018 && !s.fmv) looks.push({ row: s.row, what: `${s.name} was bought before 1 February 2018, and the list has no price for 31 January 2018.`, todo: `Add the day's highest price on that date. The gain of ${inr(s.gain)} can only come down.` });
    if (s.cost === 0 && s.kind !== "fno") looks.push({ row: s.row, what: `${s.name} has no cost.`, todo: "Right for bonus shares. For shares moved from another broker, put the real cost, or the whole sale is taxed." });
    if (s.buyback && s.sell! >= BUYBACK_GAIN) looks.push({ row: s.row, what: `${s.name} was a buyback.`, todo: "It is taxed as a capital gain from 1 April 2026. A promoter pays more: ask your CA." });
    if (s.kind === "listed" && s.bucket === "lt125" && s.sell! < longFrom(s.buy, 24)) looks.push({ row: s.row, what: `${s.name} was held between 12 and 24 months.`, todo: "Taken as long-term, because it is listed. Some fund houses print 24 months in their tables: check with your CA." });
  }
  const byGuess = [...new Set(sales.filter((s) => s.guessed && s.kind !== "equity" && s.kind !== "intraday").map((s) => s.name))]; if (byGuess.length) looks.push({ row: null, what: `${byGuess.slice(0, 4).join(", ")}${byGuess.length > 4 ? ` and ${byGuess.length - 4} more` : ""}: the kind was taken from the name.`, todo: "Check it in the list of sales, and change it there if it is wrong." });
  const so = setOff(net, p.brought), t = taxOn(so.left, p), dividend = sales.filter((s) => s.buyback && s.sell! < BUYBACK_GAIN).reduce((n, s) => n + s.price, 0), exemptLeft = Math.max(0, EXEMPT - so.left.lt112A);
  if (t.rebateLost > 0) looks.push({ row: null, what: `The gains take your income past ₹${p.regime === "new" ? "12" : "5"},00,000, so ${inr(t.rebateLost)} of rebate on your other income is lost.`, todo: "It is in the tax above. If you have not sold yet, a smaller sale this year may keep it." });
  if (so.wasted > 1) looks.push({ row: null, what: `${inr(so.wasted)} of loss was used on gains that were free of tax anyway.`, todo: "The Act sets the loss off first and gives the ₹1,25,000 after. Booking the loss in another year would have kept it." });
  if (dividend) looks.push({ row: null, what: `${inr(dividend)} came from buybacks before 1 April 2026.`, todo: "Show it as dividend, at your slab. It is not in the tax above. The cost is in the losses." });
  if (so.carry.short + so.carry.long > 0) looks.push({ row: null, what: `${inr(so.carry.short + so.carry.long)} of loss is left to carry forward.`, todo: "For eight years, and only if the return is filed by its due date." });

  // Lots still held.
  const live = rows.filter((r) => !r.sell && r.kind !== "intraday" && r.kind !== "fno").map((r) => work({ ...r, buyback: false }, today)), slab = slabRate(p);
  const open: Open[] = live.map((row) => { const st = row.bucket === "st20" || row.bucket === "stSlab", never = row.kind === "debt" && row.buy >= DEBT_CUT, from = st && !never ? longFrom(row.buy, row.kind === "equity" || row.kind === "listed" ? 12 : 24) : null, rate = row.bucket === "st20" ? 0.2 : slab; return { row, from, wait: from ? days(today, from) : 0, saves: from && row.gain > 0 ? Math.max(0, Math.round(row.gain * (rate - 0.125) * 1.04)) : 0 }; }).sort((a, b) => b.saves - a.saves);
  const sameYear = year === yearOf(today), room = sameYear ? exemptLeft : EXEMPT, lots: Worked[] = []; let gain = 0;
  for (const l of live.filter((x) => x.bucket === "lt112A" && x.gain > 0).sort((a, b) => b.gain / (b.price || 1) - a.gain / (a.price || 1))) { if (gain + l.gain <= room) { lots.push(l); gain += l.gain; } }
  return { year, years, sales, net, count, ...so, ...t, exemptLeft, periods, intraday: side("intraday"), fno: side("fno"), dividend, looks, open, harvest: lots.length ? { lots, gain } : null, losses: live.filter((x) => x.gain < 0).sort((a, b) => a.gain - b.gain), earlier: sold.filter((r) => yearOf(r.sell!) < FIRST_YEAR).length };
}

/** Sheets for the CA. The first is the answer, the second every sale with its rule, the third the listed equity held long. */
export function gainsSheets(g: Gains): { name: string; widths: number[]; rows: (string | number | null)[][] }[] {
  const r = Math.round, B = Object.keys(BUCKETS) as Bucket[], sec = g.year >= 2026 ? 2 : 3, eq = g.sales.filter((s) => s.bucket === "lt112A"), old = eq.filter((s) => s.buy < BEFORE_2018), nw = eq.filter((s) => s.buy >= BEFORE_2018), sum = (l: Worked[], f: (s: Worked) => number) => r(l.reduce((n, s) => n + f(s), 0));
  return [
    { name: "Summary", widths: [44, 16, 16, 24, 14], rows: [[`Capital gains, ${yearName(g.year)}`], [], ["Kind", "Net of the year", "After losses", "Rate", "Section"], ...B.map((b) => [BUCKETS[b][0], r(g.net[b]), r(g.left[b]), BUCKETS[b][1], BUCKETS[b][sec]]), [], ["Tax on the gains, with cess", g.tax], ["Short-term loss to carry forward", r(g.carry.short)], ["Long-term loss to carry forward", r(g.carry.long)], [], ...(g.steps.length ? [["How losses were set off"], ...g.steps.map((s): (string | number)[] => [s.what, r(s.amount)]), []] : []), ["When the gains arose", ...B.map((b) => BUCKETS[b][0])], ...PERIODS.map((p, i) => [p, ...B.map((b) => r(g.periods[i]![b]))]), [], ["To check"], ...g.looks.map((l) => [`${l.what} ${l.todo}`])] },
    { name: "Every sale", widths: [34, 15, 26, 12, 12, 10, 14, 14, 14, 12, 14, 60], rows: [["Name", "ISIN", "Kind", "Bought", "Sold", "Quantity", "Cost", "Cost allowed", "Sale value", "Charges", "Gain", "Rule"], ...g.sales.map((s) => [s.name, s.isin, KINDS[s.kind][0], s.buy, s.sell, s.qty, r(s.cost), r(s.allowed), r(s.price), r(s.charges), r(s.gain), s.why])] },
    ...(eq.length ? [{ name: `Schedule 112A`, widths: [14, 16, 34, 12, 14, 16, 16, 16, 18, 16, 14, 14], rows: [["Bought", "ISIN", "Name", "Units", "Price of one", "Sale value", "Cost allowed", "Actual cost", "Price on 31-Jan-2018", "Value on 31-Jan-2018", "Expenses", "Balance"],
      ...old.map((s) => ["On or before 31-Jan-2018", s.isin, s.name, s.qty, s.qty ? +(s.price / s.qty).toFixed(4) : null, r(s.price), r(s.allowed), r(s.cost), s.fmv, s.fmv ? r(s.fmv * s.qty) : null, r(s.charges), r(s.gain)]),
      ...(nw.length ? [["After 31-Jan-2018", "", "All together", null, null, sum(nw, (s) => s.price), sum(nw, (s) => s.allowed), sum(nw, (s) => s.cost), null, null, sum(nw, (s) => s.charges), sum(nw, (s) => s.gain)]] : [])] }] : []),
  ];
}

export const GAINS_EXAMPLE: string[][] = [
  ["Equity - Long Term"], ["Symbol", "ISIN", "Entry Date", "Exit Date", "Quantity", "Buy Value", "Sell Value", "Fair Market Value", "Brokerage"],
  ["NORTHERN STEEL", "INE000A01011", "2016-08-12", "2026-05-20", "200", "48000", "310000", "190000", "300"], ["LOTUS FOODS", "INE000B01019", "2024-11-04", "2026-07-15", "100", "145000", "221000", "", "250"],
  ["Equity - Short Term"], ["Symbol", "ISIN", "Entry Date", "Exit Date", "Quantity", "Buy Value", "Sell Value", "Fair Market Value", "Brokerage"],
  ["HARBOUR LOGISTICS", "INE000C01017", "2026-02-02", "2026-09-09", "500", "210000", "164000", "", "200"], ["KAVERI MOTORS", "INE000D01015", "2026-01-19", "2026-10-06", "80", "96000", "171000", "", "180"],
  ["Mutual Funds"], ["Scheme name", "ISIN", "Purchase date", "Redemption date", "Units", "Purchase amount", "Redemption amount", "Fair Market Value", "Charges"],
  ["Meridian Corporate Bond Fund Direct Growth", "INF000E01013", "2024-03-01", "2026-08-03", "4000", "200000", "238000", "", ""], ["Meridian Gold ETF", "INF000F01010", "2024-06-10", "2026-11-12", "1000", "62000", "118000", "", ""],
  ["Still held"], ["Symbol", "ISIN", "Buy date", "Sell date", "Quantity", "Buy value", "Current value"],
  ["SUNRISE PAPER", "INE000G01018", "2026-02-10", "", "300", "120000", "198000"], ["CORAL BANK", "INE000H01016", "2023-05-05", "", "150", "90000", "152000"], ["PEAK CEMENT", "INE000I01014", "2025-09-01", "", "60", "84000", "61000"],
];
