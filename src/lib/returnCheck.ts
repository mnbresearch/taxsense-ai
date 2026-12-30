/**
 * THE RETURN AGAINST WHAT THE DEPARTMENT ALREADY HOLDS.
 *
 * The AIS, Form 26AS and Form 16 say what others reported about you. A notice
 * starts where the return says less. This reads those statements, counts income
 * reported twice only once, and sets each kind beside the return. No model.
 *
 * Counting once follows the AIS Handbook (sections 3.3 and 3.6): for one bank or
 * company the higher of the TDS and SFT figures stands and the lower is a
 * duplicate. Section 143(1)(a)(vi) has made no adjustment since AY 2018-19, so
 * missing income is described by the routes the department does use.
 */
import { workbook, type Cell } from "./files/office";

export type Cat = "salary" | "savings" | "deposits" | "refund" | "dividend" | "rent" | "securities" | "property" | "business" | "crypto" | "winnings" | "tds" | "tcs" | "explain";
type Meta = { label: string; sale?: boolean; credit?: boolean; where: string; fix: string };
export const CATS: Record<Cat, Meta> = {
  salary: { label: "Salary, before exemptions", where: "Schedule S", fix: "Add every employer in the year. If you changed jobs, the second Form 16 is the usual gap." },
  savings: { label: "Interest on savings accounts", where: "Schedule OS", fix: "Show it in full, then claim 80TTA or 80TTB if you are on the old regime." },
  deposits: { label: "Interest on deposits and bonds", where: "Schedule OS", fix: "Show interest earned in the year even if the deposit has not matured. Check that interest already taxed in an earlier year is not here again." },
  refund: { label: "Interest on an income-tax refund", where: "Schedule OS", fix: "The refund is not income, but the interest inside it is." },
  dividend: { label: "Dividends", where: "Schedule OS", fix: "Show the gross dividend, before tax was cut. Fill the quarter-wise table so that no interest is charged under 234C." },
  rent: { label: "Rent received", where: "Schedule HP", fix: "Show the full rent. Municipal tax and the 30% deduction come off inside the schedule." },
  securities: { label: "Shares and mutual funds sold, sale value", sale: true, where: "Schedules CG and 112A", fix: "Compare sale value with sale value. The gain is yours to work out: the statement does not know your cost." },
  property: { label: "Land or building sold, sale value", sale: true, where: "Schedule CG", fix: "Report the sale even where the gain is exempt. Section 50C may put the stamp value in place of the price." },
  business: { label: "Business and professional receipts", sale: true, where: "Schedule BP", fix: "Turnover in the return should cover these receipts. Leave out GST where the payer reported it inside the amount, and keep the working." },
  crypto: { label: "Crypto and other virtual assets sold", sale: true, where: "Schedule VDA", fix: "List each sale. Tax is 30% on the gain and a loss cannot be set off." },
  winnings: { label: "Lottery, game and race winnings", where: "Schedule OS", fix: "Taxed at 30% with no deduction." },
  tds: { label: "TDS claimed", credit: true, where: "Schedule TDS", fix: "Credit is given for what Form 26AS shows. If a deductor has not filed, ask them to, before you file." },
  tcs: { label: "TCS claimed", credit: true, where: "Schedule TCS", fix: "Collected on foreign remittances, cars and similar. It comes off your tax like TDS." },
  explain: { label: "Reported, and not income", where: "Nowhere in the return", fix: "Large deposits, purchases and card payments are not taxed, but be ready to show where the money came from." },
};
export const ASK: Cat[] = ["salary", "savings", "deposits", "refund", "dividend", "rent", "securities", "property", "business", "crypto", "winnings", "tds", "tcs"];

export interface Item { from: "AIS" | "Form 26AS" | "Form 16"; cat: Cat; code: string; source: string; amount: number; line: string; duplicate?: boolean; check?: string }
export type Figures = Partial<Record<Cat, number>>;

const DETAIL = /\bQ[1-4]\b.*?\s((?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?)\s+((?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?)\s+(?:(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?)\s+((active|inactive)\b.*)$/i;
const AMT = /(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d{1,2})?/;
const n = (s: string) => Math.round(Number(s.replace(/,/g, "")) * 100) / 100;
const rs = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;
const one = (s: string) => s.replace(/\s+/g, " ").trim();

/** From tax year 2026-27 the statement (Form 168) prints the table of section 393 instead of 194-something: "TDS-393(1)[Table: S.No. 6(iii)]". */
function newAct(sec: string, sub?: string, no?: string, part?: string): Cat {
  if (sec === "2") return "salary"; if (sub !== "1") return sub === "3" && no === "7" ? "business" : "explain";
  return ({ "1": "business", "2": "rent", "3": "property", "5": "deposits", "7": "dividend", "8": part === "VI" ? "crypto" : "business" } as Record<string, Cat>)[no ?? ""] ?? (no === "6" ? "business" : "explain");
}
function catOf(code: string, text: string): Cat {
  const c = code.toUpperCase().replace(/\s/g, ""), s = /(\d{3}[A-Z-]*)/.exec(c.replace(/^(TDS|TCS)-?/, ""))?.[1]?.replace(/-/g, "") ?? "";
  if (c.startsWith("SFT")) {
    const k = c.replace(/^SFT-?0*/, "");
    if (/\(PUR\)|PURCHASE OF/i.test(`${c} ${text}`) && !/SALE/i.test(text.replace(/sale and purchase/i, ""))) return "explain";
    if (k.startsWith("15")) return "dividend";
    if (k.startsWith("16")) return /SB|SAVING/i.test(`${c} ${text}`) ? "savings" : /REFUND/i.test(text) ? "refund" : "deposits";
    if (k.startsWith("17") || k.startsWith("18")) return "securities";
    if (k.startsWith("12")) return /purchase/i.test(text) && !/sale/i.test(text) ? "explain" : "property";
    return "explain";
  }
  if (c.startsWith("TCS") || s.startsWith("206")) return "explain";
  const n25 = /^(?:TDS-?)?39([23])(?:\((\d)\))?(?:.*?NO\.?(\d{1,2})(?:\.?\(([IVX]+)\))?)?/.exec(c); if (n25) {
    // The statement's own words come first: a table row can hold more than one kind of payment.
    const w: [RegExp, Cat][] = [[/salary/i, "salary"], [/virtual digital/i, "crypto"], [/dividend|units? of (?:a )?mutual fund/i, "dividend"], [/\brent\b/i, "rent"], [/immovable property/i, "property"], [/interest/i, "deposits"], [/winning|lottery|online gam/i, "winnings"]];
    return w.find(([re]) => re.test(text))?.[1] ?? newAct(n25[1], n25[2], n25[3], n25[4]);
  }
  if (/^192/.test(s)) return "salary";
  if (/^193|^194A$/.test(s)) return "deposits";
  if (/^194$|^194K/.test(s)) return "dividend";
  if (/^194IA/.test(s)) return "property";
  if (/^194I/.test(s)) return "rent";
  if (/^194S/.test(s)) return "crypto";
  if (/^194B/.test(s)) return "winnings";
  if (/^194[CDGHJMOQRT]/.test(s)) return "business";
  return /refund/i.test(text) ? "refund" : "explain";
}

/** One row of the AIS: a code, who reported it, how many entries, the amount. A row that wraps is joined to the next. */
export function readAis(text: string): Item[] {
  const lines = text.split(/\r?\n/).map(one).filter(Boolean), out: Item[] = [];
  const CODE = /\b((?:TDS|TCS)-?\s?39\d(?:\(\d\))?\s?\[[^\]]{3,30}\]|(?:TDS|TCS|SFT)-?\s?\d{2,3}[A-Z]{0,3}(?:-?I[AB])?(?:\([A-Za-z0-9-]{2,6}\))?)(?=\s|$)/;
  for (let i = 0; i < lines.length; i++) {
    const m = CODE.exec(lines[i]); if (!m || !/^(?:\d{1,4}\s+)?$/.test(lines[i].slice(0, m.index))) continue;
    let row = lines[i];
    const end = new RegExp(String.raw`\s(\d{1,4})\s+(?:₹|Rs\.?)?\s?(${AMT.source})$`), end1 = new RegExp(String.raw`\s(?:₹|Rs\.?)?\s?(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+\.\d{2})$`);
    for (let k = 1; k <= 3 && !end.test(row) && !end1.test(row) && lines[i + k] && !CODE.test(lines[i + k]); k++) row += ` ${lines[i + k]}`;
    const e = end.exec(row), e1 = e ? null : end1.exec(row); if (!e && !e1) continue;
    const amount = n(e ? e[2] : e1![1]); if (!(amount > 0)) continue;
    const mid = row.slice(row.indexOf(m[1]) + m[1].length, (e ?? e1)!.index).trim();
    const id = /\(([A-Z0-9.]{8,})\)\s*$/.exec(mid), body = (id ? mid.slice(0, id.index) : mid).trim();
    const cut = /^.*\((?:Section|SFT|u\/s)[^)]*\)\s*(?:[-–:]\s*)?/i.exec(body)?.[0] ?? "";
    const source = body.slice(cut.length).replace(/^(?:interest from (?:savings bank|deposits?|term deposits?|others)|dividend|salary)\s*/i, "").trim() || body;
    const cat = catOf(m[1], mid);
    const item: Item = { from: "AIS", cat, code: m[1].replace(/\s/g, ""), source: source.slice(0, 80), amount, line: row.slice(0, 220) }; out.push(item);
    // The entries under a TDS line carry the tax cut. One marked Inactive was corrected or withdrawn, and does not count.
    if (/^TDS/i.test(m[1])) {
      let paid = 0, tax = 0, n1 = 0;
      for (let k = i + 1; k < lines.length && !(CODE.test(lines[k]) && /^(?:\d{1,4}\s+)?(?:TDS|TCS|SFT)/.test(lines[k])); k++) { const d = DETAIL.exec(lines[k]); if (!d || !/^active/i.test(d[4])) continue; paid += n(d[1]); tax += n(d[2]); n1++; }
      if (tax > 0) out.push({ from: "AIS", cat: "tds", code: item.code, source: item.source, amount: Math.round(tax * 100) / 100, line: `${n1} ${n1 === 1 ? "entry" : "entries"} under ${item.code}, ${item.source}` });
      if (n1 && Math.abs(paid - amount) > 2) item.check = `Its ${n1 === 1 ? "entry adds" : `${n1} entries add`} to ${rs(paid)}, not ${rs(amount)}.`;
    }
  }
  return out;
}

/** Form 26AS: one heading per deductor (name, TAN, paid, tax cut, tax deposited), then its entries with the section. */
export function read26as(text: string): Item[] {
  // A scan can lose the space between the row number and the section: "1192 31-Mar-2026" is row 1, section 192.
  const lines = text.split(/\r?\n/).map((l) => one(l.replace(/\^/g, " ")).replace(/^(\d{1,2})(19[2-6][A-Z]{0,3}|206C[A-Z]*)(?=\s+\d{1,2}[-/])/, "$1 $2")).filter(Boolean), out: Item[] = [], TAN = /\b[A-Z]{4}O?[\dO]\d{4}[A-Z]\b/; // a scan can add or swap an O
  const A = String.raw`(-?\d[\d,]*(?:\.\d{1,2})?)`, tail = new RegExp(`${A}\\s+${A}\\s+${A}$`);
  let tcs = false;
  for (let i = 0; i < lines.length; i++) {
    if (/tax collected at source|details of tax collected/i.test(lines[i])) tcs = true; else if (/PART[- ]?(?:I\b|A\b|II\b|A1)|tax deducted at source/i.test(lines[i])) tcs = false;
    const t = TAN.exec(lines[i]), z = tail.exec(lines[i]); if (!t || !z || z.index < t.index) continue;
    const next = lines.slice(i + 1, i + 6).find((l) => !TAN.test(l) && /\b(19\d[A-Z]{0,3}(?:-?I?[AB])?|206C[A-Z]*)\b/.test(l)), sec = /\b(19[2-6][A-Z]{0,3}(?:-?I?[AB])?|206C[A-Z]*)\b/.exec(next ?? "")?.[1] ?? "";
    const source = lines[i].slice(0, t.index).replace(/^\d{1,3}\s+/, "").trim() || t[0], paid = n(z[1]), tax = n(z[2]), isTcs = tcs || sec.startsWith("206");
    if (tax > 0) out.push({ from: "Form 26AS", cat: isTcs ? "tcs" : "tds", code: sec || (isTcs ? "TCS" : "TDS"), source, amount: tax, line: lines[i].slice(0, 220) });
    if (!isTcs && sec && paid > 0) { const cat = catOf(sec, ""); if (cat !== "explain") out.push({ from: "Form 26AS", cat, code: sec, source, amount: paid, line: lines[i].slice(0, 220) }); }
  }
  return out;
}

export function readForm16(text: string): Item[] {
  const l = text.split(/\r?\n/).map(one), row = l.find((x) => /gross salary/i.test(x) && /\d,\d/.test(x)) ?? l.find((x) => /17\s*\(1\)/.test(x) && /\d,\d/.test(x)), a = row?.match(/\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?/g)?.pop();
  const who = l[l.findIndex((x) => /name and address of the (?:employer|deductor)/i.test(x)) + 1] ?? "";
  return a && row ? [{ from: "Form 16", cat: "salary", code: "Form 16", source: who.slice(0, 60) || "Employer", amount: n(a), line: row.slice(0, 220) }] : [];
}

/** Which statement this is, from its own words, and what it says. */
export function readStatement(text: string): { kind: Item["from"] | null; items: Item[] } {
  if (/\b(?:TDS|SFT)-?\s?\d{2,3}/.test(text) || /annual information statement|\bform (?:no\.? )?168\b/i.test(text)) return { kind: "AIS", items: readAis(text) };
  if (/form\s*(?:no\.?\s*)?26\s*AS|annual tax statement|total tax deducted/i.test(text)) { const items = read26as(text); if (items.length || /26\s*AS|annual tax statement/i.test(text)) return { kind: "Form 26AS", items }; }
  if (/form\s*(?:no\.?\s*)?16\b|certificate under section 203/i.test(text)) return { kind: "Form 16", items: readForm16(text) };
  return { kind: null, items: [] };
}

/** The figures in a return, from the JSON file the portal's utility saves. Keys are looked for by name because each form nests them differently. */
export function readReturnJson(raw: string): { figures: Figures; form: string } | null {
  let j: unknown; try { j = JSON.parse(raw); } catch { return null; }
  const top = (j as { ITR?: Record<string, unknown> })?.ITR; if (!top || typeof top !== "object") return null;
  const form = Object.keys(top).find((k) => /^ITR\d/i.test(k)) ?? "ITR", hits: Record<string, number[]> = {}, natures: [string, number][] = [];
  const walk = (o: unknown, depth: number) => {
    if (depth > 14 || !o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.slice(0, 5000).forEach((x) => walk(x, depth + 1));
    const r = o as Record<string, unknown>;
    if (typeof r.OthSrcNatureDesc === "string") natures.push([r.OthSrcNatureDesc, Number(r.OthSrcOthAmount) || 0]);
    for (const [k, v] of Object.entries(r)) if (v && typeof v === "object") walk(v, depth + 1); else if (typeof v === "number") (hits[k] ??= []).push(v);
  };
  walk(top, 0);
  const max = (...k: string[]) => { const v = k.flatMap((x) => hits[x] ?? []); return v.length ? Math.max(...v) : undefined; }, sum = (k: string) => (hits[k] ? hits[k].reduce((a, b) => a + b, 0) : undefined);
  const nat = (c: string) => { const v = natures.filter(([x]) => x === c); return v.length ? v.reduce((a, [, b]) => a + b, 0) : undefined; };
  const f: Figures = {
    salary: max("TotalGrossSalary", "GrossSalary"), savings: nat("SAV") ?? max("IntrstFrmSavingBank"), deposits: nat("IFD") ?? max("IntrstFrmTermDeposit"), refund: nat("TAX") ?? max("IntrstFrmIncmTaxRefund"),
    dividend: nat("DIV") ?? max("DividendGross"), rent: sum("AnnualLetableValue") ?? max("GrossRentReceived"), securities: undefined, tds: max("TDS"), tcs: max("TCS"),
  };
  const figures = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) as Figures;
  return Object.keys(figures).length ? { figures, form } : null;
}

export interface Row { cat: Cat; label: string; reported: number; inReturn: number | null; difference: number; status: "short" | "over" | "match" | "waiting"; says: string; fix: string; where: string; items: Item[] }
export interface Checked { rows: Row[]; explain: Item[]; shortIncome: number; creditAtRisk: number; creditUnclaimed: number }

const who = (s: string) => s.toUpperCase().replace(/\b(?:LTD|LIMITED|PVT|PRIVATE|THE|BANK|OF|INDIA|CO|COMPANY|CORPORATION)\b|[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 2).join(" ") || s.toUpperCase();
/** For one payer the same money can come by TDS, by SFT and in Form 26AS. The highest stands; the rest are marked. */
export function countOnce(items: Item[]): Item[] {
  const g = new Map<string, Map<string, Item[]>>();
  for (const it of items) {
    if (it.cat === "explain" || it.cat === "tcs") continue;
    const k = `${it.cat}|${it.cat === "property" || (it.cat === "salary" && items.some((x) => x.from === "Form 16")) && items.filter((x) => x.cat === "salary" && x.from !== "Form 16").length <= 1 ? "all" : who(it.source)}`, route = it.cat === "tds" ? it.from : `${it.from}|${it.code}`;
    const m = g.get(k) ?? new Map<string, Item[]>(); g.set(k, m); m.set(route, [...(m.get(route) ?? []), it]);
  }
  const drop = new Set<Item>();
  for (const m of g.values()) { const all = [...m.values()].sort((a, b) => b.reduce((n, x) => n + x.amount, 0) - a.reduce((n, x) => n + x.amount, 0)); all.slice(1).forEach((r) => r.forEach((x) => drop.add(x))); }
  return items.map((x) => (drop.has(x) ? { ...x, duplicate: true } : { ...x, duplicate: false }));
}

export function checkReturn(items: Item[], figures: Figures): Checked {
  const all = countOnce(items), rows: Row[] = [];
  for (const cat of ASK) {
    const mine = all.filter((x) => x.cat === cat), reported = Math.round(mine.filter((x) => !x.duplicate).reduce((a, x) => a + x.amount, 0)), f = figures[cat];
    if (!mine.length && !f) continue;
    const m = CATS[cat], inReturn = typeof f === "number" ? f : null, difference = reported - (inReturn ?? 0), close = Math.abs(difference) <= Math.max(10, reported * 0.0005);
    const status: Row["status"] = inReturn === null ? "waiting" : close ? "match" : difference > 0 ? "short" : "over";
    const says = status === "waiting" ? "Not compared yet. Put in the figure from your return, or 0 if it is not there." : status === "match" ? "Agrees with what was reported."
      : m.credit ? (status === "over" ? `You claim ${rs(-difference)} more than the statement shows. The extra credit is likely to be refused when the return is processed, and that comes back as a demand under section 143(1).` : `${rs(difference)} of tax already paid is not claimed. It is your money.`)
      : status === "over" ? (mine.length ? `The return shows ${rs(-difference)} more than was reported. That is usually fine: not everything gets reported.` : "Nobody reported this. That is fine.")
      : m.sale ? `Sales or receipts of ${rs(difference)} were reported and are not in the return. The department asks about these through e-verification or a section 142(1) notice.`
      : `${rs(difference)} was reported and is not in the return. This can draw an e-verification query, a section 142(1) notice, or later a reassessment, with a penalty of 50% of the tax on it under section 270A.`;
    rows.push({ cat, label: m.label, reported, inReturn, difference, status, says, fix: m.fix, where: m.where, items: mine });
  }
  const sum = (f: (r: Row) => boolean, s = 1) => rows.filter(f).reduce((a, r) => a + r.difference * s, 0);
  return { rows, explain: all.filter((x) => x.cat === "explain"), shortIncome: sum((r) => r.status === "short" && !CATS[r.cat].credit && !CATS[r.cat].sale), creditAtRisk: sum((r) => r.status === "over" && !!CATS[r.cat].credit, -1), creditUnclaimed: sum((r) => r.status === "short" && !!CATS[r.cat].credit) };
}

/** The working paper: the comparison adds up the lines on the second sheet, so a reviewer can follow any total to its row. */
export function returnCheckWorkbook(c: Checked, stored = true): Uint8Array {
  const items = [...c.rows.flatMap((r) => r.items), ...c.explain], last = items.length + 1;
  const lines: Cell[][] = [["Kind", "Statement", "Code", "Reported by", "Amount", "Counted (1 yes, 0 duplicate)", "The line it came from"].map((v) => ({ v, style: "head" as const })), ...items.map((i): Cell[] => [CATS[i.cat].label, i.from, i.code, i.source, i.amount, i.duplicate ? 0 : 1, { v: i.line, style: "note" }])];
  const cmp: Cell[][] = [[{ v: "Return against AIS, Form 26AS and Form 16", style: "title" }], [], ["Kind", "Reported", "In the return", "Difference", "What it means", "What to do", "Where in the return"].map((v) => ({ v, style: "head" as const })),
    ...c.rows.map((r, i): Cell[] => { const k = i + 4; return [r.label, { f: `SUMIFS(Lines!$E$2:$E$${last},Lines!$A$2:$A$${last},A${k},Lines!$F$2:$F$${last},1)`, v: stored ? r.reported : NaN }, { v: r.inReturn ?? "", style: "input" }, { f: `B${k}-C${k}`, v: stored ? r.difference : NaN }, r.says, r.fix, r.where]; })];
  return workbook([{ name: "Compare", widths: [38, 16, 16, 16, 60, 60, 22], rows: cmp, freeze: 3 }, { name: "Lines", widths: [38, 12, 14, 34, 16, 14, 90], rows: lines, freeze: 1 }]);
}
