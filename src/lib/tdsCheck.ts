import { workbook, type Cell } from "./files/office";

/**
 * A list of payments with the TDS cut on each, checked before the quarterly
 * statement goes in. Pure: no model, no network.
 *
 * The limits run through the year, party by party, so the tax due on a payment
 * depends on what came before it. The engine therefore works on the running
 * total for one party under one rule: what should have been cut by now, less
 * what was. A payment on its own is never called short for that reason.
 *
 * Rates and limits: tax year 2026-27, resident payees. FY 2025-26 has the same
 * ones. Codes: the four-digit payment codes that replace section numbers in
 * statements for payments from 1 April 2026.
 */
export type RuleId = "contract" | "professional" | "technical" | "commission" | "rent-land" | "rent-plant" | "interest" | "interest-bank" | "goods" | "benefit" | "partner";
type Base = "whole" | "excess" | "month" | "contract";
export type Rule = { id: RuleId; name: string; old: string; ref: string; code: { person: string; other: string }; rate: { person: number; other: number }; limit: number; single?: number; base: Base; noPan: number; says: string };
const r = (id: RuleId, name: string, old: string, ref: string, code: string | [string, string], rate: number | [number, number], limit: number, base: Base, says: string, o: Partial<Rule> = {}): Rule =>
  ({ id, name, old, ref, code: Array.isArray(code) ? { person: code[0], other: code[1] } : { person: code, other: code }, rate: Array.isArray(rate) ? { person: rate[0], other: rate[1] } : { person: rate, other: rate }, limit, base, noPan: 20, says, ...o });
export const RULES: Rule[] = [
  r("contract", "Contract work", "194C", "393(1), Sl. 6(i)", ["1023", "1024"], [1, 2], 100_000, "contract", "over ₹30,000 in one payment, or over ₹1,00,000 in the year", { single: 30_000 }),
  r("professional", "Professional fees", "194J(b)", "393(1), Sl. 6(iii)", "1027", 10, 50_000, "whole", "over ₹50,000 in the year"),
  r("technical", "Technical fees", "194J(a)", "393(1), Sl. 6(iii)", "1026", 2, 50_000, "whole", "over ₹50,000 in the year"),
  r("commission", "Commission or brokerage", "194H", "393(1), Sl. 1(ii)", "1006", 2, 20_000, "whole", "over ₹20,000 in the year"),
  r("rent-land", "Rent of land, building or furniture", "194I(b)", "393(1), Sl. 2(ii)", "1009", 10, 50_000, "month", "over ₹50,000 in the month"),
  r("rent-plant", "Rent of plant or machinery", "194I(a)", "393(1), Sl. 2(ii)", "1008", 2, 50_000, "month", "over ₹50,000 in the month"),
  r("interest", "Interest, paid by a business", "194A", "393(1), Sl. 5(iii)", "1022", 10, 10_000, "whole", "over ₹10,000 in the year"),
  r("interest-bank", "Interest, paid by a bank or post office", "194A", "393(1), Sl. 5(ii)", "1021", 10, 50_000, "whole", "over ₹50,000 in the year"),
  r("goods", "Purchase of goods", "194Q", "393(1), Sl. 8(ii)", "1031", 0.1, 5_000_000, "excess", "on what is over ₹50,00,000 in the year", { noPan: 5 }),
  r("benefit", "Benefit or perquisite", "194R", "393(1), Sl. 8(iv)", "1033", 10, 20_000, "whole", "over ₹20,000 in the year"),
  r("partner", "Partner's pay or interest", "194T", "393(3), Sl. 7", "1067", 10, 20_000, "whole", "over ₹20,000 in the year"),
];
const RULE = Object.fromEntries(RULES.map((x) => [x.id, x])) as Record<RuleId, Rule>;
export const NEW_ACT = "2026-04-01";

export type Entry = { row: number; party: string; pan: string; section: string; date: string; amount: number; tds: number; deposited: string | null; cert: number | null; rule: RuleId | null; oldCode: boolean; assumed: string | null };
export type Finding = { kind: "short" | "pan" | "late" | "unpaid" | "code" | "over" | "twice" | "unknown" | "assumed" | "bad"; tone: "problem" | "look"; party: string; title: string; detail: string; fix: string; amount: number; interest: number; rows: number[] };
export type Checked = {
  entries: Entry[]; findings: Finding[]; skipped: number;
  totals: { paid: number; cut: number; due: number; short: number; interest: number };
  /** What to put in the statement: one line for each party and kind of payment. */
  lines: { party: string; pan: string; rule: Rule; code: string; paid: number; liable: number; rate: number; due: number; cut: number }[];
  notes: string[]; statement: { quarter: string; due: string } | null;
};

const PAN = /^[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]$/;
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** Every calendar month touched, the way the department counts "month or part of a month". */
export const monthsTouched = (from: string, to: string) => Math.max(0, (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + 1);
/** The 7th of the next month; for March, 30 April. */
export function depositBy(iso: string): string { const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7)); if (m === 3) return `${y}-04-30`; const d = new Date(Date.UTC(y, m, 7)); return d.toISOString().slice(0, 10); }
export function readDate(v: string): string | null {
  const t = v.trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t), y = 0, mo = 0, d = 0;
  if (m) [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else if ((m = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2,4})$/.exec(t))) [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  else if ((m = /^(\d{1,2})[/.\- ]?([A-Za-z]{3})[A-Za-z]*[/.\- ,]*(\d{2,4})$/.exec(t))) { d = Number(m[1]); mo = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2]!.toLowerCase()) / 3 + 1; y = Number(m[3]); }
  if (y < 100) y += 2000; const x = new Date(Date.UTC(y, mo - 1, d));
  return Number.isInteger(mo) && mo >= 1 && y > 2000 && y < 2100 && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null;
}
const money = (v: string) => { const t = v.replace(/[₹,\s]|rs\.?|inr/gi, "").replace(/\/-$/, ""), neg = /^\(.*\)$/.test(t) || t.startsWith("-"), n = Number(t.replace(/[()]/g, "").replace(/^-/, "")); return t && Number.isFinite(n) ? (neg ? -n : n) : null; };

/** Which rule a row is under, from a new code, an old section in any spelling, or words. The rate settles 194J and 194I when the sub-clause is missing, and that is said. */
export function ruleFor(section: string, amount: number, tds: number): { rule: RuleId | null; oldCode: boolean; assumed: string | null } {
  const t = section.toUpperCase().replace(/[^A-Z0-9()]/g, ""), pct = amount > 0 ? (tds / amount) * 100 : 0, yes = (rule: RuleId, oldCode = false, assumed: string | null = null) => ({ rule, oldCode, assumed });
  const byCode = RULES.find((x) => t === x.code.person || t === x.code.other || (x.id === "benefit" && t === "1034") || (x.id === "interest-bank" && t === "1020")); if (byCode) return yes(byCode.id);
  const o = /^(?:UNDER|US|SECTION|SEC)*1?94([A-Z]{0,2})(?:\(1?\)?)?(?:\(?([AB])\)?)?(?:\(.*)?$/.exec(t);
  if (o) {
    /* 194-IA is the sale of property and 194-IB rent paid by an individual, each on its own challan. 194I(a) and (b), with brackets, are the two kinds of rent. */
    const sub = o[2] ?? "", k = o[1]!; if (/^I[AB]$/.test(k) || (k === "I" && sub && !section.includes("("))) return { rule: null, oldCode: true, assumed: null };
    const plain: Record<string, RuleId> = { C: "contract", H: "commission", A: "interest", Q: "goods", R: "benefit", T: "partner" }; if (plain[k]) return yes(plain[k]!, true);
    const small = pct > 0 && pct < 4, kind = k === "JA" || (k === "J" && sub === "A") ? "a" : k === "JB" || (k === "J" && sub === "B") ? "b" : sub.toLowerCase();
    if (/^J/.test(k)) return kind === "a" ? yes("technical", true) : kind === "b" ? yes("professional", true) : small ? yes("technical", true, "Read as technical fees, because about 2% was cut") : yes("professional", true, "Read as professional fees. If it was technical work, the rate is 2%");
    if (k === "I") return kind === "a" ? yes("rent-plant", true) : kind === "b" ? yes("rent-land", true) : small ? yes("rent-plant", true, "Read as rent of plant or machinery, because about 2% was cut") : yes("rent-land", true, "Read as rent of a building. If it was plant or machinery, the rate is 2%");
    return { rule: null, oldCode: true, assumed: null };
  }
  const w = section.toLowerCase();
  if (/contract|labour|freight|transport|job ?work|advertis/.test(w)) return yes("contract"); if (/technical|call cent/.test(w)) return yes("technical"); if (/profession|legal|audit fee|consult/.test(w)) return yes("professional");
  if (/commission|brokerage/.test(w)) return yes("commission"); if (/rent|lease|hire/.test(w)) return yes(/plant|machin|equipment|vehicle/.test(w) ? "rent-plant" : "rent-land"); if (/partner/.test(w)) return yes("partner"); if (/interest/.test(w)) return yes("interest"); if (/goods|purchase/.test(w)) return yes("goods"); if (/perquisite|benefit/.test(w)) return yes("benefit");
  return { rule: null, oldCode: false, assumed: null };
}

/* ── Reading the list ─────────────────────────────────────────────────────── */
const COLS: Record<string, RegExp> = {
  deposited: /deposit|challan ?date|paid to govt|remit/i, cert: /certificate|lower ?rate|197/i, pan: /\bpan\b/i, tds: /\btds\b(?!.*rate)|tax ?(?:deducted|cut|amount)|deducted/i, section: /section|payment ?code|\bcode\b|nature/i,
  date: /date|\bdt\b/i, party: /party|name|deductee|vendor|supplier|payee|ledger/i, amount: /amount|paid|credited|taxable|value|gross/i,
};
export type Table = { ok: true; entries: Entry[]; skipped: number; missing: string[] } | { ok: false; error: string };
export function readRows(rows: string[][]): Table {
  let head = -1, at: Record<string, number> = {};
  for (let i = 0; i < Math.min(rows.length, 25) && head < 0; i++) {
    const row = rows[i]!, got: Record<string, number> = {}, used = new Set<number>();
    for (const [k, re] of Object.entries(COLS)) { const j = row.findIndex((c, x) => !used.has(x) && c && c.length < 60 && !/\d{3,}/.test(c.replace(/19[2-6]\w?|197|2025|2026/g, "")) && re.test(c) && !(k === "tds" && /rate|%|date|section/i.test(c)) && !(k === "amount" && /tds|tax d|rate/i.test(c)) && !(k === "date" && /deposit|challan/i.test(c)) && !(k === "party" && /bank|file/i.test(c))); if (j >= 0) { got[k] = j; used.add(j); } }
    if (got.amount !== undefined && got.party !== undefined && (got.section !== undefined || got.tds !== undefined)) { head = i; at = got; }
  }
  const need = [["party", "the party's name"], ["section", "the section or payment code"], ["date", "the date paid or credited"], ["amount", "the amount"], ["tds", "the TDS cut"]].filter(([k]) => at[k!] === undefined).map(([, n]) => n!);
  if (head < 0 || need.length) return { ok: false, error: `These columns were not found: ${(need.length ? need : ["a heading row"]).join(", ")}. The first row should name the columns. Download the blank list to see the layout.` };
  const cell = (row: string[], k: string) => (at[k] === undefined ? "" : (row[at[k]!] ?? "").trim()), entries: Entry[] = []; let skipped = 0;
  rows.slice(head + 1).forEach((row, i) => {
    if (!row.some((c) => c.trim())) return; const party = cell(row, "party"), amount = money(cell(row, "amount")), date = readDate(cell(row, "date"));
    if (!party || /^(?:grand )?total/i.test(party) || amount === null || !date) { if (!/total/i.test(row.join(" "))) skipped++; return; }
    const tds = money(cell(row, "tds")) ?? 0, section = cell(row, "section"), cert = money(cell(row, "cert").replace("%", "")), k = ruleFor(section, amount, tds);
    entries.push({ row: head + i + 2, party, pan: cell(row, "pan").toUpperCase().replace(/\s/g, ""), section, date, amount, tds, deposited: readDate(cell(row, "deposited")), cert: cert !== null && cert >= 0 && cert < 40 && cell(row, "cert") ? cert : null, ...k });
  });
  if (!entries.length) return { ok: false, error: "The columns were found, but no row has a name, an amount and a date that could be read." };
  return { ok: true, entries, skipped, missing: ["pan", "deposited"].filter((k) => at[k] === undefined) };
}

/* ── Checking it ──────────────────────────────────────────────────────────── */
/** Of these payments, how much is taxable so far. */
function liable(rule: Rule, xs: Entry[]): number {
  const total = xs.reduce((s, x) => s + x.amount, 0);
  if (rule.base === "excess") return Math.max(0, total - rule.limit);
  if (rule.base === "month") { const by = new Map<string, number>(); for (const x of xs) by.set(x.date.slice(0, 7), (by.get(x.date.slice(0, 7)) ?? 0) + x.amount); return [...by.values()].filter((v) => v > rule.limit).reduce((s, v) => s + v, 0); }
  if (total > rule.limit) return total;
  return rule.base === "contract" ? xs.filter((x) => x.amount > rule.single!).reduce((s, x) => s + x.amount, 0) : 0;
}
const yearOf = (iso: string) => (Number(iso.slice(5, 7)) >= 4 ? Number(iso.slice(0, 4)) : Number(iso.slice(0, 4)) - 1);
const rowsSay = (n: number[]) => (n.length === 1 ? `Row ${n[0]}` : `Rows ${n.slice(0, 6).join(", ")}${n.length > 6 ? ` and ${n.length - 6} more` : ""}`);

export function checkTds(table: Extract<Table, { ok: true }>, today: string): Checked {
  const es = [...table.entries].sort((a, b) => a.date.localeCompare(b.date) || a.row - b.row), f: Finding[] = [], lines: Checked["lines"] = [], put = (x: Partial<Finding> & Pick<Finding, "kind" | "tone" | "party" | "title" | "detail" | "fix" | "rows">) => f.push({ amount: 0, interest: 0, ...x });
  const groups = new Map<string, Entry[]>(); for (const x of es) if (x.rule && x.amount > 0) { const k = `${PAN.test(x.pan) ? x.pan : x.party.toLowerCase().replace(/[^a-z0-9]/g, "")}|${x.rule}|${yearOf(x.date)}`; groups.set(k, [...(groups.get(k) ?? []), x]); }
  let due = 0, short = 0;
  for (const xs of groups.values()) {
    const rule = RULE[xs[0]!.rule!], pan = xs.find((x) => PAN.test(x.pan))?.pan ?? "", party = xs[0]!.party, person = pan ? "PH".includes(pan[3]!) : false, cert = xs.find((x) => x.cert !== null)?.cert ?? null, noPanColumn = table.missing.includes("pan");
    const normal = person ? rule.rate.person : rule.rate.other, rate = pan || noPanColumn ? cert ?? normal : Math.max(normal, rule.noPan), base = liable(rule, xs), want = Math.round((base * rate) / 100), cut = xs.reduce((s, x) => s + x.tds, 0), paid = xs.reduce((s, x) => s + x.amount, 0), slack = xs.length + 1;
    due += want; lines.push({ party, pan, rule, code: person ? rule.code.person : rule.code.other, paid, liable: base, rate, due: want, cut });
    if (!pan && !noPanColumn && base > 0) put({ kind: "pan", tone: "problem", party, title: `No valid PAN for ${party}`, detail: xs.some((x) => x.pan) ? `"${xs.find((x) => x.pan)!.pan}" is not in the shape of a PAN. Without one, tax is cut at ${rule.noPan}% and not ${normal}%.` : `Without a PAN, tax is cut at ${rule.noPan}% and not ${normal}%.`, fix: "Get the PAN and check it on the department's site before you file. A wrong one leaves the party without credit.", rows: xs.map((x) => x.row) });
    if (want - cut > slack) {
      /* Where it went short: the running tax due, less the running tax cut. */
      let had = 0, was = 0, interest = 0; const at: Entry[] = [];
      xs.forEach((x, i) => { had += x.tds; const gap = Math.max(0, (liable(rule, xs.slice(0, i + 1)) * rate) / 100 - had); if (gap - was > 1) { at.push(x); interest += (gap - was) * 0.01 * monthsTouched(x.date, today); } was = Math.max(was, gap); });
      const s = want - cut; short += s;
      const crossed = rule.base !== "month" && cut < want / 2 && base === paid && xs.length > 1;
      put({ kind: "short", tone: "problem", party, title: `${party}: ${inr(s)} short`, amount: s, interest: Math.round(Math.min(interest, s * 0.01 * monthsTouched(xs[0]!.date, today))), rows: at.map((x) => x.row), detail: `${rule.name}: ${inr(paid)} paid, ${base === paid ? "all of it" : inr(base)} taxable at ${rate}%, so ${inr(want)}. ${cut > 0 ? `${inr(cut)} was cut.` : "Nothing was cut."} The limit is ${rule.says}.${crossed ? " Once it is crossed, tax is due on the earlier payments too." : ""}`, fix: `Cut ${inr(s)} from the next payment or pay it yourself, and deposit it with interest at 1% for each month or part of a month since it was due.` });
    } else if (cut - want > slack) put({ kind: "over", tone: "look", party, title: `${party}: ${inr(cut - want)} more than needed`, amount: cut - want, rows: xs.filter((x) => x.tds > 0).map((x) => x.row), detail: base === 0 ? `${rule.name}: ${inr(paid)} so far is within the limit (${rule.says}), so nothing had to be cut yet.` : `${rule.name}: ${inr(base)} at ${rate}% is ${inr(want)}, and ${inr(cut)} was cut.`, fix: base === 0 ? "This is allowed, and the party gets credit. Tell them so they can claim it." : "Check the rate and the kind of payment. If it is a mistake, adjust it in the next payment, before the statement goes in." });
    const guess = xs.filter((x) => x.assumed); if (guess.length) put({ kind: "assumed", tone: "look", party, title: `${party}: which kind of payment?`, detail: `"${guess[0]!.section}" covers two rates. ${guess[0]!.assumed}.`, fix: `The statement needs the exact kind. Use code ${person ? rule.code.person : rule.code.other} if this is right.`, rows: guess.map((x) => x.row) });
  }
  if (!table.missing.includes("deposited")) {
    const late = new Map<string, Entry[]>(); for (const x of es) if (x.tds > 0) { const by = depositBy(x.date); if (x.deposited ? x.deposited > by : by < today) { const k = `${by}|${x.deposited ?? ""}`; late.set(k, [...(late.get(k) ?? []), x]); } }
    for (const [k, xs] of late) { const [by, on] = k.split("|") as [string, string], tax = xs.reduce((s, x) => s + x.tds, 0), interest = Math.round(xs.reduce((s, x) => s + x.tds * 0.015 * monthsTouched(x.date, on || today), 0)); put({ kind: on ? "late" : "unpaid", tone: "problem", party: "", title: on ? `${inr(tax)} deposited late, on ${day(on)}` : `${inr(tax)} has no deposit date`, amount: on ? 0 : tax, interest, rows: xs.map((x) => x.row), detail: `It was due by ${day(by)}. Interest is 1.5% for each month or part of a month, counted from the day it was cut${on ? "" : " to today"}.`, fix: on ? `Pay ${inr(interest)} interest before the statement, or it comes back with a demand.` : `Deposit it with ${inr(interest)} interest, or add the challan date if it was paid.` }); }
  }
  const coded = es.filter((x) => x.oldCode && x.rule && x.date >= NEW_ACT); if (coded.length) { const by = new Map<string, number[]>(); for (const x of coded) { const person = PAN.test(x.pan) && "PH".includes(x.pan[3]!), k = `${x.section.trim()} is now ${person ? RULE[x.rule!].code.person : RULE[x.rule!].code.other}`; by.set(k, [...(by.get(k) ?? []), x.row]); } put({ kind: "code", tone: "problem", party: "", title: `${coded.length} ${coded.length === 1 ? "row uses" : "rows use"} an old section number`, detail: `Payments from 1 April 2026 come under the Income-tax Act, 2025, and the statement asks for a payment code. ${[...by.keys()].slice(0, 8).join("; ")}.`, fix: "Use the new codes. The department says an old section number may stop the statement from being processed and need a correction.", rows: coded.map((x) => x.row) }); }
  const seen = new Map<string, Entry[]>(); for (const x of es) { const k = `${x.party.toLowerCase()}|${x.date}|${x.amount}|${x.rule}`; seen.set(k, [...(seen.get(k) ?? []), x]); }
  for (const xs of seen.values()) if (xs.length > 1) put({ kind: "twice", tone: "look", party: xs[0]!.party, title: `${xs[0]!.party}: the same payment ${xs.length === 2 ? "twice" : `${xs.length} times`}`, detail: `${inr(xs[0]!.amount)} on ${day(xs[0]!.date)}.`, fix: "Keep both if there were two bills. Otherwise remove one, or the year's total and the tax are too high.", rows: xs.map((x) => x.row) });
  const none = es.filter((x) => !x.rule); if (none.length) put({ kind: "unknown", tone: "look", party: "", title: `${none.length} ${none.length === 1 ? "row was" : "rows were"} not checked`, detail: `${[...new Set(none.map((x) => x.section || "no section"))].slice(0, 6).join(", ")}: not one of the eleven kinds of payment checked here. Salary, property, payments abroad, dividends and tax collected at source have their own rules.`, fix: "Check these by hand.", rows: none.map((x) => x.row) });
  if (table.skipped) put({ kind: "bad", tone: "look", party: "", title: `${table.skipped} ${table.skipped === 1 ? "row" : "rows"} could not be read`, detail: "A name, an amount or a date is missing or not in a form that could be read.", fix: "Fix them in your list and bring it again. They are in none of the totals here.", rows: [] });
  const order = { short: 0, pan: 1, unpaid: 2, late: 3, code: 4, assumed: 5, over: 6, twice: 7, unknown: 8, bad: 9 }; f.sort((a, b) => order[a.kind] - order[b.kind] || b.amount - a.amount);
  const notes: string[] = [], first = es[0]!.date, last = es[es.length - 1]!.date;
  if (first.slice(5, 7) !== "04") notes.push(`The list starts in ${new Date(`${first}T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}. The limits are for the whole year, so bring everything from April or some tax due will not show.`);
  if (table.missing.includes("pan")) notes.push("There is no PAN column, so companies' rates were used and PANs were not checked.");
  if (table.missing.includes("deposited")) notes.push("There is no deposit date column, so late payment was not checked.");
  const q = Math.floor(((Number(last.slice(5, 7)) + 8) % 12) / 3), y = yearOf(last), statement = { quarter: ["April to June", "July to September", "October to December", "January to March"][q]!, due: [`${y}-07-31`, `${y}-10-31`, `${y + 1}-01-31`, `${y + 1}-05-31`][q]! };
  return { entries: es, findings: f, skipped: table.skipped, lines, notes, statement, totals: { paid: es.reduce((s, x) => s + x.amount, 0), cut: es.reduce((s, x) => s + x.tds, 0), due, short, interest: f.reduce((s, x) => s + x.interest, 0) } };
}

/* ── Files ────────────────────────────────────────────────────────────────── */
const HEAD = ["Party", "PAN", "Section or code", "Date paid or credited", "Amount before GST", "TDS cut", "Date deposited", "Lower rate certificate %"];
export const SAMPLE: string[][] = [HEAD,
  ["Mehta Legal LLP", "AAFFM1234K", "194J", "2026-05-12", "30000", "0", "", ""], ["Mehta Legal LLP", "AAFFM1234K", "194J", "2026-10-20", "45000", "4500", "2026-11-06", ""],
  ["Ravi Kumar Transport", "ABCPK4321M", "194C", "2026-10-08", "42000", "420", "2026-11-14", ""], ["Suryodaya Engineers Pvt Ltd", "AAACS9876Q", "1024", "2026-11-03", "180000", "3600", "2026-12-05", ""],
  ["Neelam Estates", "AAAFN5555D", "1009", "2026-10-05", "85000", "8500", "2026-11-07", ""], ["Neelam Estates", "AAAFN5555D", "1009", "2026-11-05", "85000", "8500", "2026-12-07", ""],
  ["Quick Print House", "", "1024", "2026-11-18", "64000", "1280", "2026-12-07", ""], ["Bharat Steel Traders", "AABCB2222L", "1031", "2026-12-02", "6200000", "1200", "", ""],
];
const head = (xs: string[]) => xs.map((v): Cell => ({ v, style: "head" })), wrap = (v: string): Cell => ({ v, style: "check" });
export const blankList = () => workbook([{ name: "TDS list", widths: [30, 14, 16, 20, 18, 12, 16, 22], freeze: 1, rows: [head(HEAD)] }]);
export function tdsWorkbook(c: Checked): Uint8Array {
  return workbook([
    { name: "To put right", widths: [12, 40, 60, 60, 14, 14, 24], freeze: 3, rows: [[{ v: "TDS check before the statement", style: "title" }], c.notes.length ? [{ v: c.notes.join(" "), style: "note" }] : [], head(["", "What", "Why", "What to do", "Tax", "Interest", "Rows in your list"]), ...c.findings.map((x): Cell[] => [x.tone === "problem" ? "Fix" : "Look", wrap(x.title), wrap(x.detail), wrap(x.fix), x.amount || null, x.interest || null, wrap(x.rows.join(", "))])] },
    { name: "For the statement", widths: [32, 14, 30, 12, 22, 16, 16, 10, 14, 14, 14], freeze: 1, rows: [head(["Party", "PAN", "Kind of payment", "Code", "Income-tax Act, 2025", "Paid", "Taxable", "Rate %", "Tax due", "Tax cut", "Difference"]), ...c.lines.map((x, i): Cell[] => [x.party, x.pan || "missing", x.rule.name, x.code, x.rule.ref, x.paid, x.liable, { v: String(x.rate) }, x.due, x.cut, { f: `I${i + 2}-J${i + 2}`, v: x.due - x.cut }])] },
  ]);
}
