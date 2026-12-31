/**
 * THE YEAR'S BOOKS, READ INTO THE CLAUSES OF FORM 3CD.
 *
 * Four lists a business already has: the cash or day book, supplier bills with
 * the day each was paid, statutory dues with the day each was paid, and the TDS
 * payment list. Each is known by its headings. Every row that touches a clause
 * is set out under it, with the row number, so an auditor can go back to it.
 *
 * What the law decides on the figures alone is added back. What needs a fact the
 * books do not hold (is this lender a relative, was this fine a penalty) is
 * listed under "look at" and not added. Pure: no model, no network.
 */
import { indiaToday, msmedInterest } from "./bankRate";
import { workbook, type Cell, type Sheet } from "./files/office";
import { checkTds, readDate, readRows as readTdsRows, type Table as TdsTable } from "./tdsCheck";
import { evaluateMsmeInvoices, returnDue, samePayee, yearEnd, yearOf, yearStart, type CashExpenditureItem, type MsmeInvoice, type StatutoryLiabilityItem, type TaxAuditInput, type TaxAuditReportResult, type TdsDefaultItem } from "./taxAudit3cd";
import { checkTaxNumber } from "./world/tax-number";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const addDays = (iso: string, d: number) => new Date(Date.parse(iso) + d * 86_400_000).toISOString().slice(0, 10);
const money = (v: string) => { const t = v.replace(/[₹,\s]|\brs\.?|\binr\b|\b(?:dr|cr)\.?$/gi, "").replace(/\/-$/, ""), neg = /^\(.*\)$/.test(t) || t.startsWith("-"), n = Number(t.replace(/[()]/g, "").replace(/^-/, "")); return t && Number.isFinite(n) ? (neg ? -n : n) : null; };

/* ── What each list looks like ────────────────────────────────────────────── */
export type CashRow = { row: number; date: string; party: string; head: string; note: string; cash: boolean; paid: number; got: number };
export type BillRow = MsmeInvoice & { row: number; known: boolean; gstin: string };
export type DueRow = { row: number; head: string; kind: "staff-pf" | "staff-esi" | "gst" | "pf" | "esi" | "bonus" | "leave" | "interest" | "gratuity" | "other"; month: string | null; due: string | null; amount: number; paid: string | null };
export type SpendRow = { row: number; party: string; head: string; amount: number; gstin: string; scheme: "regular" | "composition" | "exempt" | "none"; bad: boolean };
export type Book =
  | { kind: "cash"; rows: CashRow[]; opening: number | null; /** No column says how each was paid. */ modeUnknown: boolean; skipped: number }
  | { kind: "bills"; rows: BillRow[]; spend: SpendRow[]; skipped: number; noStatus: boolean }
  | { kind: "dues"; rows: DueRow[]; skipped: number }
  | { kind: "tds"; table: Extract<TdsTable, { ok: true }>; skipped: number }
  | { kind: "spend"; rows: SpendRow[]; skipped: number };
export type Read = { ok: true; book: Book } | { ok: false; error: string };
export const KIND: Record<Book["kind"], string> = { cash: "Cash or day book", bills: "Supplier bills", dues: "Statutory dues", tds: "TDS list", spend: "Expenses with GSTIN" };

const find = (row: string[], used: Set<number>, re: RegExp, not?: RegExp) => { const j = row.findIndex((c, x) => !used.has(x) && !!c && c.length < 60 && re.test(c) && !(not && not.test(c))); if (j >= 0) used.add(j); return j; };
type Cols = Record<string, number>;
function columns(row: string[], want: [string, RegExp, RegExp?][]): Cols { const used = new Set<number>(), at: Cols = {}; for (const [k, re, not] of want) { const j = find(row, used, re, not); if (j >= 0) at[k] = j; } return at; }
const HEADS = {
  dues: [["paid", /paid ?(?:on|date)|date ?(?:of ?)?(?:payment|paid|deposit)|deposit(?:ed)? ?(?:on|date)|challan ?date/i], ["due", /due/i], ["month", /month|period|wage/i], ["head", /head|due ?for|nature|liability|particular|statute|law|type/i], ["amount", /amount|payable|contribution|value/i]] as [string, RegExp, RegExp?][],
  bills: [["gstin", /gst ?(?:in|no|number|id)|gst ?registration/i], ["paid", /paid ?(?:on|date)|date ?(?:of ?)?(?:payment|paid|clearing)|payment ?date|cleared/i], ["part", /(?:amount|amt|₹|value) ?paid|paid ?(?:amount|amt)/i], ["trader", /trader|activity|deals? in/i], ["agreed", /agreed|credit ?(?:days|period|terms)|terms/i], ["type", /msme|udyam|category|micro|enterprise|size/i], ["billno", /(?:bill|invoice|inv|vch|voucher|ref)[ .]*(?:no|number|#)/i], ["date", /accept|receipt ?date|delivery|bill ?date|invoice ?date|inv\.? ?date|^date$|date/i], ["party", /supplier|vendor|party|creditor|name|particular/i], ["amount", /amount|value|total|gross|payable/i]] as [string, RegExp, RegExp?][],
  cash: [["date", /date|\bdt\b/i], ["mode", /mode|paid ?by|paid ?through|instrument|cash ?\/ ?bank|bank ?\/ ?cash/i], ["vch", /vch ?type|voucher ?type|^type$/i, /no\b/i], ["got", /receipts?\b|received|debit|\bdr\b|cash ?in|inflow/i], ["paid", /payments?\b|\bpaid\b|credit|\bcr\b|withdraw|cash ?out|outflow/i], ["head", /head|nature|group|expense|account ?type|category|ledger ?group|purpose/i], ["note", /narration|remark|description|details|note/i], ["party", /party|particular|name|payee|paid ?to|account|ledger/i], ["way", /in ?\/ ?out|direction|receipt or payment/i], ["amount", /amount|value/i]] as [string, RegExp, RegExp?][],
  spend: [["gstin", /gst ?(?:in|no|number|id)|gst ?registration/i], ["scheme", /composition|scheme|gst ?type|exempt|status/i], ["head", /head|nature|ledger|expense|account/i], ["party", /supplier|vendor|party|name|particular/i], ["amount", /amount|value|total|gross/i]] as [string, RegExp, RegExp?][],
};
const total = (s: string) => /^(?:grand |sub ?)?total\b|closing balance|carried (?:over|forward)|brought forward$/i.test(s.trim());

const MONTHS = "janfebmaraprmayjunjulaugsepoctnovdec";
/** "Apr-25", "April 2025", "2025-04", "04/2025", or any day in the month. */
export function readMonth(v: string): string | null {
  const t = v.trim(); let m = /^([A-Za-z]{3})[A-Za-z]*[\s.,'’/-]*(\d{2,4})$/.exec(t);
  if (m) { const i = MONTHS.indexOf(m[1]!.toLowerCase()); return i >= 0 && i % 3 === 0 ? `${Number(m[2]) + (m[2]!.length === 2 ? 2000 : 0)}-${String(i / 3 + 1).padStart(2, "0")}` : null; }
  if ((m = /^(\d{4})[-/](\d{1,2})$/.exec(t))) return Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${m[1]}-${m[2]!.padStart(2, "0")}` : null;
  if ((m = /^(\d{1,2})[-/](\d{4})$/.exec(t))) return Number(m[1]) >= 1 && Number(m[1]) <= 12 ? `${m[2]}-${m[1]!.padStart(2, "0")}` : null;
  return readDate(t)?.slice(0, 7) ?? null;
}
const dueKind = (s: string): DueRow["kind"] | null => {
  const staff = /employees?['’`]?s?['’`]? (?:share|contribution|part|cont)|employees?['’`]?s?['’`]? *(?:pf|epf|esi)|staff|deducted from (?:salary|wages)|worker/i.test(s) && !/employer/i.test(s);
  if (/\besi|state insurance/i.test(s)) return staff ? "staff-esi" : "esi"; if (/\be?pf\b|provident/i.test(s)) return staff ? "staff-pf" : "pf";
  if (/\bgst|igst|cgst|sgst|excise|vat\b|customs|municipal tax|professional tax|labour welfare|cess/i.test(s)) return "gst"; if (/bonus|commission to (?:staff|employee)/i.test(s)) return "bonus"; if (/leave/i.test(s)) return "leave"; if (/gratuity/i.test(s)) return "gratuity"; if (/interest/i.test(s)) return "interest";
  return null;
};

/** One sheet, in whatever shape the books gave it. `name` helps when the sheet does not say it is a cash book. */
export function readBook(rows: string[][], name = ""): Read {
  const text = (r: string[]) => r.map((c) => (c ?? "").trim());
  let tried = "";
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const row = text(rows[i]!); if (row.filter(Boolean).length < 3 || row.filter((c) => /^[\d.,\-/₹ ]+$/.test(c)).length > 1) continue;
    const line = row.join(" | "), title = `${name} ${rows.slice(0, i).map((r) => r.join(" ")).join(" ")}`, body = rows.slice(i + 1).map(text), at0 = i + 2;
    // TDS list: it names the section and the tax cut on each row.
    if (/\btds\b|tax (?:cut|deducted)/i.test(line) && /section|code|nature/i.test(line)) { const t = readTdsRows(rows); if (t.ok) return { ok: true, book: { kind: "tds", table: t, skipped: t.skipped } }; tried = t.error; }
    // Statutory dues: a due for each month, and the day it was paid.
    const d = columns(row, HEADS.dues);
    if (d.head !== undefined && d.amount !== undefined && d.paid !== undefined && body.filter((r) => dueKind(r[d.head!] ?? "")).length >= Math.max(1, body.filter((r) => r.some(Boolean)).length * 0.5)) return dues(body, d, at0);
    const b = columns(row, HEADS.bills);
    if (b.party !== undefined && b.date !== undefined && b.amount !== undefined && (b.paid !== undefined || b.type !== undefined) && !/narration|vch type|voucher type/i.test(line)) return bills(body, b, at0);
    const s = columns(row, HEADS.spend);
    if (s.gstin !== undefined && s.party !== undefined && s.amount !== undefined) return { ok: true, book: { kind: "spend", ...spend(body, s, at0) } };
    const c = columns(row, HEADS.cash);
    if (c.date !== undefined && (c.party !== undefined || c.head !== undefined) && (c.amount !== undefined || c.got !== undefined || c.paid !== undefined)) return cashBook(body, c, at0, title);
  }
  return { ok: false, error: tried || "The headings were not recognised. The first row should name the columns: a date, a name and an amount at least. The blank lists show the layout." };
}

function cashBook(body: string[][], at: Cols, at0: number, title: string): Read {
  const get = (r: string[], k: string) => (at[k] === undefined ? "" : r[at[k]!] ?? ""), rows: CashRow[] = []; let skipped = 0, opening: number | null = null, last: string | null = null;
  const cashTitle = /\bcash\b/i.test(title) && !/bank/i.test(title);
  body.forEach((r, i) => {
    if (!r.some(Boolean)) return; const name = get(r, "party"), words = `${name} ${get(r, "head")} ${get(r, "note")}`;
    let got = Math.abs(money(get(r, "got")) ?? 0), paid = Math.abs(money(get(r, "paid")) ?? 0); const amt = money(get(r, "amount"));
    if (/opening balance|balance b\/?f|brought forward/i.test(words)) { if (opening === null) opening = got || -paid || amt || 0; return; }
    if (total(name) || total(r.find(Boolean) ?? "")) return;
    if (at.got === undefined && at.paid === undefined && amt !== null) { const way = `${get(r, "way")} ${get(r, "vch")}`; if (/receipt|\bin\b|received/i.test(way)) got = Math.abs(amt); else if (amt < 0 && !/pay|out/i.test(way)) got = -amt; else paid = Math.abs(amt); }
    else if (at.amount !== undefined && !got && !paid && amt) paid = Math.abs(amt);
    const own = readDate(get(r, "date")), date = own ?? (get(r, "date") ? null : last); if (own) last = own; // Tally leaves the date blank on the second entry of a day
    if (!date || !(got > 0 || paid > 0) || !words.trim()) { skipped++; return; }
    const mode = get(r, "mode"), cash = at.mode === undefined ? true : /cash|bearer|\bself\b/i.test(mode) && !/cash credit|cashless|cash ?back|a\/?c payee/i.test(mode);
    // A Tally bank or cash transfer is the business moving its own money.
    if (/contra/i.test(get(r, "vch"))) { rows.push({ row: at0 + i, date, party: "Own bank", head: "contra", note: words, cash, paid, got }); return; }
    rows.push({ row: at0 + i, date, party: name || get(r, "head"), head: get(r, "head"), note: get(r, "note"), cash, paid, got });
  });
  if (!rows.length) return { ok: false, error: "No row had both a date and an amount." };
  return { ok: true, book: { kind: "cash", rows, opening, modeUnknown: at.mode === undefined && !cashTitle, skipped } };
}
function bills(body: string[][], at: Cols, at0: number): Read {
  const get = (r: string[], k: string) => (at[k] === undefined ? "" : r[at[k]!] ?? ""), rows: BillRow[] = []; let skipped = 0;
  body.forEach((r, i) => {
    if (!r.some(Boolean)) return; const name = get(r, "party"), amount = money(get(r, "amount")), date = readDate(get(r, "date")); if (total(name)) return;
    if (!name || !amount || amount < 0 || !date) { skipped++; return; }
    const t = get(r, "type").toLowerCase(), trade = `${get(r, "trader")} ${t}`, isTrader = /trad|retail|wholesale|dealer|distributor|^y(?:es)?$/i.test(get(r, "trader").trim()) || /trader/.test(t), known = /micro|small|medium|^mi$|^sm$/.test(t) || isTrader || /\bno\b|not|none|large|^n$/.test(t);
    const supplierType = /micro/.test(t) ? "micro" : /small|^sm$/.test(t) ? "small" : "medium" as const, terms = Number(/\d+/.exec(get(r, "agreed"))?.[0] ?? 0), paidOn = readDate(get(r, "paid")) ?? undefined, part = money(get(r, "part"));
    const base = { row: at0 + i, supplierName: name, supplierType: supplierType as MsmeInvoice["supplierType"], invoiceDate: date, hasWrittenAgreement: terms > 0, agreedDays: terms > 0 ? Math.min(terms, 45) : undefined, isTrader, known: known && !!trade.trim(), gstin: get(r, "gstin").replace(/\s/g, "").toUpperCase() };
    // Part of a bill paid: the paid part and the rest have different answers.
    if (part !== null && part > 0 && part < amount) { rows.push({ ...base, id: `b${i}p`, invoiceAmount: part, actualPaymentDate: paidOn }, { ...base, id: `b${i}u`, invoiceAmount: amount - part }); return; }
    rows.push({ ...base, id: `b${i}`, invoiceAmount: amount, actualPaymentDate: paidOn });
  });
  if (!rows.length) return { ok: false, error: "No bill had a supplier, a date and an amount." };
  return { ok: true, book: { kind: "bills", rows, skipped, noStatus: at.type === undefined, spend: at.gstin === undefined ? [] : spend(body, at, at0).rows } };
}
function spend(body: string[][], at: Cols, at0: number): { rows: SpendRow[]; skipped: number } {
  const get = (r: string[], k: string) => (at[k] === undefined ? "" : r[at[k]!] ?? ""), rows: SpendRow[] = []; let skipped = 0;
  body.forEach((r, i) => {
    if (!r.some(Boolean) || total(get(r, "party")) || total(r.find(Boolean) ?? "")) return; const amount = money(get(r, "amount")); if (!amount) { skipped++; return; }
    const g = get(r, "gstin").replace(/\s/g, "").toUpperCase(), ok = g ? checkTaxNumber(g, "IN")?.ok === true : false, k = `${get(r, "scheme")} ${/unreg|composition|exempt/i.test(g) ? g : ""}`;
    rows.push({ row: at0 + i, party: get(r, "party"), head: get(r, "head"), amount, gstin: g, bad: /\d/.test(g) && !ok, scheme: /exempt|nil/i.test(k) ? "exempt" : /composition/i.test(k) ? "composition" : /\d/.test(g) && !/unreg/i.test(k) ? "regular" : "none" });
  });
  return { rows, skipped };
}
function dues(body: string[][], at: Cols, at0: number): Read {
  const get = (r: string[], k: string) => (at[k] === undefined ? "" : r[at[k]!] ?? ""), rows: DueRow[] = []; let skipped = 0;
  body.forEach((r, i) => {
    if (!r.some(Boolean)) return; const head = get(r, "head"), amount = money(get(r, "amount")); if (total(head)) return; const kind = dueKind(head);
    if (!kind || !amount || amount < 0) { skipped++; return; }
    const month = readMonth(get(r, "month")), own = readDate(get(r, "due")), fund = /pf|esi/.test(kind) && month ? addDays(`${month}-28`, 10).slice(0, 8) + "15" : null;
    rows.push({ row: at0 + i, head, kind, month, due: fund ?? own, amount, paid: readDate(get(r, "paid")) });
  });
  return rows.length ? { ok: true, book: { kind: "dues", rows, skipped } } : { ok: false, error: "No row named a due such as PF, ESI or GST with an amount." };
}

/* ── What the words on a row say it is ────────────────────────────────────── */
const words = (r: CashRow) => `${r.party} ${r.head} ${r.note}`;
const own = (r: CashRow) => /contra/i.test(r.head) || (/^(?:cash|self|petty cash)$|\bbank\b|\batm\b|cash (?:withdrawn|deposit)|(?:deposited|deposit) in(?:to)? bank|withdrawal|\b(?:hdfc|icici|sbi|axis|kotak|pnb|canara|idfc|yes) ?(?:bank)?\b.*(?:a\/c|account)/i.test(r.party) && !/interest|charge|loan/i.test(words(r)));
const isLoan = (r: CashRow) => /\bloan|unsecured|borrow|inter ?corporate|\bicd\b|\bdeposits? (?:from|to|repa|accept|taken)|public deposit/i.test(words(r)) && !/processing|security deposit|loan charges|staff (?:loan|advance)|loan to (?:staff|employee)|interest/i.test(words(r));
const isLand = (r: CashRow) => /(?:advance|token|earnest|booking).{0,40}(?:flat|plot|land|property|building|shop|house)|(?:flat|plot|land|property|house).{0,30}(?:advance|token|earnest|booking)/i.test(words(r));
const isCapital = (r: CashRow) => /drawing|capital (?:account|a\/c|introduced|withdrawn)|partner'?s? capital|proprietor/i.test(words(r));
const isAsset = (r: CashRow) => /machin(?:e|ery)|furniture|computer|laptop|printer|\bvehicle\b|\bcar\b|building|fixed asset|equipment|air ?condition/i.test(words(r)) && !/repair|hire|rent|service|maint|spare|insurance|oil/i.test(words(r));
const isGovt = (r: CashRow) => /\bgst\b|income.?tax|\btds\b|\be?pf\b|\besic?\b|challan|municipal|nagar|electricity board|discom|stamp duty|treasury|customs|railway|court fee|\brto\b|panchayat/i.test(words(r));
const isFarm = (r: CashRow) => /farmer|kisan|mandi|agricultur|cultivator|\bmilk\b|\bfish|poultry|dairy|vegetable|\bfruit/i.test(words(r));
const isTruck = (r: CashRow) => /transport|freight|lorry|truck|goods carriage|roadways|roadlines|cartage|\btempo\b|carrier/i.test(words(r));
/** Names that stand for many people. The limit is for each person, so one line cannot be judged. */
const isMany = (r: CashRow) => /^(?:labour|wages?|salary|salaries|staff|sundry|petty|miscellaneous|misc|various|expenses?|conveyance|travelling|staff welfare|daily wages|daily labour|general)\b[\s\w&.-]{0,24}$/i.test(r.party.trim()) && !/\b(?:m\/s|bros|traders?|enterprises?|agency|services?|works)\b/i.test(r.party);

/* ── The clauses ──────────────────────────────────────────────────────────── */
export type Tone = "add" | "report" | "look" | "clear";
export type Clause = { id: string; clause: string; title: string; law: string; tone: Tone; amount: number; says: string; fix: string; cols: string[]; rows: (string | number)[][] };
export type Pay = { supplier: string; bill: string; amount: number; limit: string; by: string; days: number; interest: number; late: boolean; row: number };
export type Audit = {
  fy: string; clauses: Clause[]; notes: string[]; today: string; yearOpen: boolean; returnBy: string;
  /** For the suite's own tables. */
  fill: { msmeInvoices: MsmeInvoice[]; cashExpenditures: CashExpenditureItem[]; tdsDefaults: TdsDefaultItem[]; statutoryLiabilities: StatutoryLiabilityItem[]; employeeFundLate: number };
  /** Bills of micro and small suppliers still to be paid, soonest first. */
  pay: Pay[]; askStatus: { supplier: string; owed: number }[];
};
export const yearOfBooks = (books: Book[], today = indiaToday()): string => {
  const n = new Map<string, number>(), put = (d: string | null | undefined) => { if (d) { const y = yearOf(d); n.set(y, (n.get(y) ?? 0) + 1); } };
  for (const b of books) { if (b.kind === "cash") b.rows.forEach((r) => put(r.date)); if (b.kind === "bills") b.rows.forEach((r) => put(r.invoiceDate)); if (b.kind === "dues") b.rows.forEach((r) => put(r.month ? `${r.month}-01` : r.due)); if (b.kind === "tds") b.table.entries.forEach((r) => put(r.date)); }
  return [...n].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] ?? yearOf(today);
};

export function auditBooks(books: Book[], fy: string, today = indiaToday()): Audit {
  const from = yearStart(fy), to = yearEnd(fy), returnBy = returnDue(fy), yearOpen = today <= to, clauses: Clause[] = [], notes: string[] = [], inYear = (d: string) => d >= from && d <= to;
  const fill: Audit["fill"] = { msmeInvoices: [], cashExpenditures: [], tdsDefaults: [], statutoryLiabilities: [], employeeFundLate: 0 };
  const act25 = fy >= "2026-27", law = (o: string, n: string) => (act25 ? `Section ${n} (old ${o})` : `Section ${o}`);
  const out = books.reduce((t, b) => t + (b.kind === "cash" ? b.rows.filter((r) => !inYear(r.date)).length : 0), 0); if (out) notes.push(`${many(out, "cash book row")} outside ${fy} ${out === 1 ? "was" : "were"} left out.`);
  const missed = books.reduce((t, b) => t + b.skipped, 0); if (missed) notes.push(`${many(missed, "row")} had no date, name or amount and ${missed === 1 ? "was" : "were"} left out.`);

  /* Cash and day books */
  const cb = books.filter((b): b is Extract<Book, { kind: "cash" }> => b.kind === "cash"), all = cb.flatMap((b) => b.rows).filter((r) => inYear(r.date)).sort((a, b) => a.date.localeCompare(b.date) || a.row - b.row);
  if (cb.length) {
    const spent = all.filter((r) => r.cash && r.paid > 0 && !own(r) && !isLoan(r) && !isCapital(r) && !isLand(r)), groups = new Map<string, CashRow[]>();
    for (const r of spent) { const k = `${samePayee(r.party) || r.party}|${r.date}|${isTruck(r)}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
    const over: CashRow[][] = [], exempt: CashRow[][] = [], crowd: CashRow[][] = [], assets: CashRow[][] = [];
    for (const g of groups.values()) { const sum = g.reduce((t, r) => t + r.paid, 0), r = g[0]!; if (sum <= (isTruck(r) ? 35_000 : 10_000)) continue; if (isAsset(r)) assets.push(g); else if (isMany(r)) crowd.push(g); else if (isGovt(r) || isFarm(r)) exempt.push(g); else over.push(g); }
    const sum = (gs: CashRow[][]) => gs.reduce((t, g) => t + g.reduce((a, r) => a + r.paid, 0), 0);
    const list = (gs: CashRow[][]) => gs.map((g) => [day(g[0]!.date), g[0]!.party, g[0]!.head || g[0]!.note, g.length, g.reduce((t, r) => t + r.paid, 0), g.map((r) => r.row).join(", ")]), cols = ["Date", "Paid to", "For", "Payments that day", "Cash paid", "Rows"];
    const split = over.filter((g) => g.length > 1 && g.every((r) => r.paid <= (isTruck(r) ? 35_000 : 10_000)));
    for (const g of [...over, ...exempt]) fill.cashExpenditures.push({ id: `c${g[0]!.row}-${g[0]!.date}-${samePayee(g[0]!.party)}`, payeeName: g[0]!.party, natureOfPayment: g[0]!.head || g[0]!.note || "Not stated", amount: g.reduce((t, r) => t + r.paid, 0), paymentDate: g[0]!.date, isGoodsCarriage: isTruck(g[0]!), coveredByRule6DD: exempt.includes(g), rule6DdReason: exempt.includes(g) ? (isGovt(g[0]!) ? "Paid to the government, to be confirmed" : "Farm produce bought from the grower, to be confirmed") : undefined });
    clauses.push(over.length ? { id: "cash", clause: "21(d)", title: "Cash paid over the limit for one person in one day", law: law("40A(3)", "36(4)"), tone: "add", amount: sum(over), cols, rows: list(over),
      says: `${many(over.length, "day")} where one person was paid more than ₹10,000 in cash, or ₹35,000 to a transporter.${split.length ? ` ${split.length === 1 ? "One was" : `${split.length} were`} split into payments that each looked small enough.` : ""} The whole amount is added back, not only the part over the limit.`, fix: "If an exception in Rule 6DD fits, leave it out and keep the proof. From here on, pay these by bank or UPI." }
      : { id: "cash", clause: "21(d)", title: "Cash paid over the limit for one person in one day", law: law("40A(3)", "36(4)"), tone: "clear", amount: 0, says: `None in ${many(spent.length, "cash payment")}.`, fix: "", cols, rows: [] });
    if (exempt.length) clauses.push({ id: "cash-exempt", clause: "21(d)", title: "Over the cash limit, and likely to be an exception", law: "Rule 6DD", tone: "look", amount: sum(exempt), cols, rows: list(exempt), says: "Paid to the government, or for farm produce. These were not added back.", fix: "Farm produce is excepted only when it is bought from the grower. Keep the grower's name and signature, or the challan." });
    if (crowd.length) clauses.push({ id: "cash-crowd", clause: "21(d)", title: "Cash booked under one name for many people", law: law("40A(3)", "36(4)"), tone: "look", amount: sum(crowd), cols, rows: list(crowd), says: "The limit is for each person. One line such as Labour does not show who was paid, so it cannot be cleared.", fix: "Attach the wage sheet or list the names. If nobody was paid more than ₹10,000 that day, nothing is added back." });
    if (assets.length) clauses.push({ id: "cash-asset", clause: "18", title: "Assets bought in cash", law: "Section 43(1), second proviso", tone: "look", amount: sum(assets), cols, rows: list(assets), says: "Cash over ₹10,000 to one person in a day is left out of the cost of the asset, so no depreciation is given on it.", fix: "Take these out of the block of assets, and out of the cost for GST papers too." });
    // Just under the limit, again and again
    const near = new Map<string, CashRow[]>(); for (const g of groups.values()) { const s = g.reduce((t, r) => t + r.paid, 0); if (!isTruck(g[0]!) && !isMany(g[0]!) && s >= 9_000 && s <= 10_000) { const k = samePayee(g[0]!.party); near.set(k, [...(near.get(k) ?? []), ...g]); } }
    const runs = [...near.values()].filter((g) => g.some((r, i) => i >= 2 && Date.parse(r.date) - Date.parse(g[i - 2]!.date) <= 10 * 86_400_000));
    if (runs.length) clauses.push({ id: "cash-near", clause: "21(d)", title: "Cash payments just under the limit, days apart", law: law("40A(3)", "36(4)"), tone: "look", amount: sum(runs), cols: ["Paid to", "Payments", "From", "To", "Total", "Rows"], rows: runs.map((g) => [g[0]!.party, g.length, day(g[0]!.date), day(g[g.length - 1]!.date), g.reduce((t, r) => t + r.paid, 0), g.map((r) => r.row).join(", ")]), says: "Each day is within the limit, so nothing is added back. An officer may still ask whether one bill was spread over several days.", fix: "Keep a bill for each payment." });

    // Loans and deposits: cash and otherwise
    const loans = new Map<string, CashRow[]>(); for (const r of all) if (isLoan(r)) { const k = samePayee(r.party) || r.party; loans.set(k, [...(loans.get(k) ?? []), r]); }
    const taken: (string | number)[][] = [], back: (string | number)[][] = []; let badIn = 0, badOut = 0;
    for (const g of loans.values()) {
      let bal = 0, peak = 0, inn = 0, cashIn = 0, outt = 0, cashOut = 0; const rowsIn: number[] = [], rowsOut: number[] = [];
      for (const r of g) {
        if (r.got > 0) { const before = bal; bal += r.got; peak = Math.max(peak, bal); inn += r.got; rowsIn.push(r.row); if (r.cash && Math.max(before, 0) + r.got >= 20_000) cashIn += r.got; }
        if (r.paid > 0) { const before = Math.max(bal, 0); bal -= r.paid; outt += r.paid; rowsOut.push(r.row); if (r.cash && Math.max(before, r.paid) >= 20_000) cashOut += r.paid; }
      }
      if (inn > 0) { taken.push([g[0]!.party, inn, peak, cashIn, bal <= 0 ? "Yes" : "No", rowsIn.join(", ")]); badIn += cashIn; }
      if (outt > 0) { back.push([g[0]!.party, outt, cashOut, rowsOut.join(", ")]); badOut += cashOut; }
    }
    if (taken.length) clauses.push({ id: "loan-in", clause: "31(a)", title: badIn > 0 ? "Loans or deposits taken in cash" : "Loans or deposits taken", law: law("269SS", "185"), tone: badIn > 0 ? "look" : "report", amount: badIn || taken.reduce((t, r) => t + Number(r[1]), 0), cols: ["Lender", "Taken in the year", "Highest in the year", "Taken in cash over the limit", "Squared up", "Rows"], rows: taken, says: badIn > 0 ? `${inr(badIn)} came in cash where the loan had reached ₹20,000. It is not added to income, but a penalty of the same amount can follow.` : "None came in cash over the limit. Each is still set out in the form.", fix: "Add each lender's PAN and address, and any balance brought from last year: the highest balance here counts this year's entries only." });
    if (back.length) clauses.push({ id: "loan-out", clause: "31(c)", title: badOut > 0 ? "Loans or deposits repaid in cash" : "Loans or deposits repaid", law: law("269T", "188"), tone: badOut > 0 ? "look" : "report", amount: badOut || back.reduce((t, r) => t + Number(r[1]), 0), cols: ["Paid to", "Paid in the year", "Paid in cash over the limit", "Rows"], rows: back, says: badOut > 0 ? `${inr(badOut)} went back in cash where the loan stood at ₹20,000 or more. A penalty of the same amount can follow.` : "None went back in cash over the limit.", fix: "If any of these is a loan you gave, take it out of this clause: the rule then falls on the borrower." });
    const land = all.filter((r) => r.cash && r.got >= 20_000 && isLand(r)); if (land.length) clauses.push({ id: "land", clause: "31(b)", title: "Cash advance for land or a building", law: law("269SS", "185"), tone: "look", amount: land.reduce((t, r) => t + r.got, 0), cols: ["Date", "From", "For", "Cash", "Row"], rows: land.map((r) => [day(r.date), r.party, r.head || r.note, r.got, r.row]), says: "₹20,000 or more towards a property cannot be taken in cash, even if the deal falls through.", fix: "Report it. A penalty of the same amount can follow." });

    // Two lakh or more in cash
    const got = new Map<string, CashRow[]>(), gave = new Map<string, CashRow[]>(), whole = new Map<string, CashRow[]>();
    for (const r of all) { if (!r.cash || own(r) || isLoan(r) || isLand(r)) continue; const k = samePayee(r.party) || r.party; if (r.got > 0) { got.set(`${k}|${r.date}`, [...(got.get(`${k}|${r.date}`) ?? []), r]); whole.set(k, [...(whole.get(k) ?? []), r]); } if (r.paid > 0 && !isGovt(r)) gave.set(`${k}|${r.date}`, [...(gave.get(`${k}|${r.date}`) ?? []), r]); }
    const big = [...got.values()].filter((g) => g.reduce((t, r) => t + r.got, 0) >= 200_000), bigNames = new Set(big.map((g) => samePayee(g[0]!.party))), spread = [...whole.entries()].filter(([k, g]) => !bigNames.has(k) && !isMany(g[0]!) && !/^(?:cash )?sales?\b|counter/i.test(g[0]!.party) && g.reduce((t, r) => t + r.got, 0) >= 200_000).map(([, g]) => g), counter = big.filter((g) => /^(?:cash )?sales?\b|counter/i.test(g[0]!.party)), named = big.filter((g) => !counter.includes(g)), inn = (g: CashRow[]) => g.reduce((t, r) => t + r.got, 0);
    if (named.length) clauses.push({ id: "two-lakh", clause: "31(ba)", title: "₹2,00,000 or more taken in cash from one person in a day", law: law("269ST", "186"), tone: "look", amount: named.reduce((t, g) => t + inn(g), 0), cols: ["Date", "From", "Entries", "Cash", "Rows"], rows: named.map((g) => [day(g[0]!.date), g[0]!.party, g.length, inn(g), g.map((r) => r.row).join(", ")]), says: "This is not added to income. The penalty can be the whole amount received.", fix: "Report each one, and keep the reason ready. From now on take these by bank or UPI." });
    if (counter.length) clauses.push({ id: "counter", clause: "31(ba)", title: "Cash sales of ₹2,00,000 or more on one line", law: law("269ST", "186"), tone: "look", amount: counter.reduce((t, g) => t + inn(g), 0), cols: ["Date", "Booked as", "Cash", "Rows"], rows: counter.map((g) => [day(g[0]!.date), g[0]!.party, inn(g), g.map((r) => r.row).join(", ")]), says: "The limit is for each customer. A day's sales on one line does not show whether any one bill reached it.", fix: "Check the bills of these days for any customer at ₹2,00,000 or more." });
    if (spread.length) clauses.push({ id: "spread", clause: "31(bb)", title: "One person's cash adds up to ₹2,00,000 over several days", law: law("269ST", "186"), tone: "look", amount: spread.reduce((t, g) => t + inn(g), 0), cols: ["From", "Entries", "First", "Last", "Cash", "Rows"], rows: spread.map((g) => [g[0]!.party, g.length, day(g[0]!.date), day(g[g.length - 1]!.date), inn(g), g.map((r) => r.row).join(", ")]), says: "The rule is broken only if it was all for one bill or one occasion.", fix: "Match each receipt to its bill. Separate bills under ₹2,00,000 are fine." });
    const paidBig = [...gave.values()].filter((g) => g.reduce((t, r) => t + r.paid, 0) >= 200_000); if (paidBig.length) clauses.push({ id: "two-lakh-out", clause: "31(bc)", title: "₹2,00,000 or more paid in cash to one person in a day", law: law("269ST", "186"), tone: "report", amount: sum(paidBig), cols: ["Date", "Paid to", "Cash", "Rows"], rows: paidBig.map((g) => [day(g[0]!.date), g[0]!.party, g.reduce((t, r) => t + r.paid, 0), g.map((r) => r.row).join(", ")]), says: "The payer has to list these. The penalty is on the person who took the cash.", fix: "Add the payee's PAN and address." });

    // Did the cash exist?
    for (const b of cb) if (b.opening !== null && !b.modeUnknown) {
      let bal = b.opening; const days = new Map<string, { bal: number; row: number }>(), rs = b.rows.filter((r) => r.cash).sort((x, y) => x.date.localeCompare(y.date) || x.row - y.row);
      for (const r of rs) { bal += r.got - r.paid; days.set(r.date, { bal, row: r.row }); }
      const neg = [...days].filter(([, x]) => x.bal < -1), worst = neg.reduce((m, [, x]) => Math.min(m, x.bal), 0);
      clauses.push(neg.length ? { id: "short-cash", clause: "Books", title: "The cash book goes below zero", law: "Sections 69A and 69C", tone: "look", amount: -worst, cols: ["Date", "Cash in hand at the end of the day", "Row"], rows: neg.map(([d, x]) => [day(d), x.bal, x.row]), says: `On ${many(neg.length, "day")} more cash was spent than the book says you had. The lowest is ${inr(worst)}.`, fix: "Look for a bank withdrawal or a receipt booked late. Left alone, an officer can treat the shortfall as money from outside the books." }
        : { id: "short-cash", clause: "Books", title: "Cash in hand at the end of each day", law: "", tone: "clear", amount: 0, says: "It never goes below zero.", fix: "", cols: [], rows: [] });
    }
    if (cb.some((b) => b.opening === null)) notes.push("There is no opening balance in the cash book, so it was not tested for days below zero. Add a first row called Opening balance.");
    if (cb.some((b) => b.modeUnknown)) notes.push("No column says how each entry was paid, so every row was read as cash. If the list has bank payments, add a column called Mode.");

    // Words that need a decision: any mode
    const say: [string, RegExp, string, string][] = [["Fines and penalties", /\bpenalt|\bfine\b|\bfines\b|compounding fee|challan traffic|traffic challan|offence/i, "21(a)", "A fine for breaking a law is not allowed. A charge that only makes good a delay, or a contract penalty, can be."], ["Donations and CSR", /donation|\bcsr\b|charity|political|\bchanda\b/i, "21(a)", "Not a business expense. A donation may earn a deduction under 80G, and CSR is never a business expense."], ["Personal spending", /school fee|club (?:fee|member|bill)|personal|\blic\b|life insurance|jewel|gift to family|family|wedding|marriage|holiday|\btour\b.*family/i, "21(a)", "Take out what was not for the business. In a company, it may be a perquisite of the director instead."], ["Income-tax charged as an expense", /income.?tax|advance tax|self.?assessment/i, "21(b)", "Income-tax is never an expense. Check it went to capital or a tax account."]];
    for (const [title, re, clause, why] of say) { const hit = all.filter((r) => r.paid > 0 && re.test(words(r)) && !(clause === "21(b)" && isCapital(r))); if (hit.length) clauses.push({ id: `w-${title}`, clause, title, law: law("37(1)", "34"), tone: "look", amount: hit.reduce((t, r) => t + r.paid, 0), cols: ["Date", "Paid to", "For", "Amount", "Row"], rows: hit.map((r) => [day(r.date), r.party, r.head || r.note, r.paid, r.row]), says: "Found by the words on the row.", fix: why }); }
  }

  /* Supplier bills */
  const bb = books.filter((b): b is Extract<Book, { kind: "bills" }> => b.kind === "bills"), pay: Pay[] = [], askStatus: Audit["askStatus"] = [];
  if (bb.length) {
    const inv = bb.flatMap((b, i) => b.rows.map((r) => ({ ...r, id: `${i}${r.id}` }))).filter((r) => r.invoiceDate <= to), known = inv.filter((r) => r.known && (r.supplierType !== "medium" || r.isTrader)), ev = evaluateMsmeInvoices(known, to, today), hit = ev.overdueInvoices.filter((x) => x.isDisallowedCurrentYear);
    fill.msmeInvoices = known.map((x): MsmeInvoice => ({ id: x.id, supplierName: x.supplierName, supplierType: x.supplierType, invoiceAmount: x.invoiceAmount, invoiceDate: x.invoiceDate, hasWrittenAgreement: x.hasWrittenAgreement, agreedDays: x.agreedDays, actualPaymentDate: x.actualPaymentDate, isTrader: x.isTrader }));
    const cols = ["Supplier", "Size", "Bill date", "Pay within", "Last day", "Paid on", "Amount", "Row"], line = (x: BillRow & { statutoryDueDate: string }) => [x.supplierName, x.supplierType, day(x.invoiceDate), x.hasWrittenAgreement ? `${x.agreedDays} days` : "15 days", day(x.statutoryDueDate), x.actualPaymentDate ? day(x.actualPaymentDate) : "Not paid", x.invoiceAmount, x.row];
    clauses.push(hit.length ? { id: "msme", clause: "22", title: yearOpen ? "Micro and small suppliers past their last day" : "Micro and small suppliers paid late, or not at all", law: law("43B(h)", "37(2)(g)"), tone: "add", amount: ev.disallowedAmount, cols, rows: hit.map(line), says: yearOpen ? `${many(hit.length, "bill")} would be added back if the year ended today. Paying by ${day(to)} saves the deduction for this year.` : `${many(hit.length, "bill")} went past the 15 or 45 days and ${hit.length === 1 ? "was" : "were"} unpaid on ${day(to)}. Paying before the return is filed does not save the deduction. It is given in the year of payment.`, fix: yearOpen ? "Pay these first. The list below has the date for each." : "Add it back this year, and claim it in the year it was paid." }
      : { id: "msme", clause: "22", title: "Micro and small suppliers paid in time", law: law("43B(h)", "37(2)(g)"), tone: "clear", amount: 0, says: known.length ? `No add-back in ${many(known.length, "bill")}.` : "No bill is marked micro or small.", fix: "", cols, rows: [] });
    if (ev.ineligibleInterest > 0) clauses.push({ id: "msme-int", clause: "22", title: "Interest owed to them for the delay", law: "MSMED Act, sections 16 and 23", tone: "look", amount: ev.ineligibleInterest, cols: ["Supplier", "Last day", "Paid on", "Amount", "Row"], rows: ev.overdueInvoices.filter((x) => x.daysDelayed > 0).map((x) => [x.supplierName, day(x.statutoryDueDate), x.actualPaymentDate ? day(x.actualPaymentDate) : "Not paid", x.invoiceAmount, x.row]), says: `Three times the Bank Rate, with monthly rests, to ${day(yearOpen ? today : to)}. If it is booked as an expense it is never allowed.`, fix: "Report it in clause 22 even if it was not booked." });
    // Last year's bill, added back last year and paid in this one
    const prev = yearStart(fy).slice(0, 4), before = known.filter((x) => x.invoiceDate < from && x.actualPaymentDate && inYear(x.actualPaymentDate)), late = evaluateMsmeInvoices(before, `${prev}-03-31`, today).overdueInvoices.filter((x) => x.isDisallowedCurrentYear);
    if (late.length) clauses.push({ id: "msme-back", clause: "26", title: "Last year's add-back, now paid", law: law("43B(h)", "37(2)(g)"), tone: "look", amount: late.reduce((t, x) => t + x.invoiceAmount, 0), cols, rows: late.map(line), says: "These bills were late last year and were paid in this one.", fix: "If they were added back last year, claim them this year. This is often missed." });
    const unknown = inv.filter((r) => !r.known), owed = new Map<string, number>(); for (const r of unknown) if (!r.actualPaymentDate || r.actualPaymentDate > to) owed.set(r.supplierName, (owed.get(r.supplierName) ?? 0) + r.invoiceAmount);
    askStatus.push(...[...owed].map(([supplier, o]) => ({ supplier, owed: o })).sort((a, b) => b.owed - a.owed));
    if (askStatus.length) clauses.push({ id: "ask", clause: "22", title: "Suppliers whose Udyam status is not known", law: "", tone: "look", amount: askStatus.reduce((t, x) => t + x.owed, 0), cols: ["Supplier", yearOpen ? "Owed now" : "Owed at the year end"], rows: askStatus.map((x) => [x.supplier, x.owed]), says: `${many(askStatus.length, "supplier")} with money owed and no size given. Any of them could be micro or small.`, fix: "Send each the letter below and fill in the size." });
    const traders = known.filter((r) => r.isTrader); if (traders.length) notes.push(`${many(new Set(traders.map((r) => samePayee(r.supplierName))).size, "supplier")} marked as a trader ${traders.length === 1 ? "was" : "were"} left out of 43B(h). The MSME ministry registers traders for bank lending only.`);
    // What to pay, and by when
    for (const x of known.filter((r) => !r.isTrader && !r.actualPaymentDate && r.invoiceDate >= from)) { const limit = addDays(x.invoiceDate, x.hasWrittenAgreement ? Math.min(x.agreedDays ?? 45, 45) : 15), by = limit > to ? limit : to; pay.push({ supplier: x.supplierName, bill: x.invoiceDate, amount: x.invoiceAmount, limit, by, days: Math.round((Date.parse(by) - Date.parse(today)) / 86_400_000), interest: limit < today ? Math.round(msmedInterest(x.invoiceAmount, limit, today)) : 0, late: limit < today, row: x.row }); }
    pay.sort((a, b) => a.by.localeCompare(b.by) || a.limit.localeCompare(b.limit) || b.amount - a.amount);
  }

  /* Statutory dues */
  const db = books.filter((b): b is Extract<Book, { kind: "dues" }> => b.kind === "dues");
  if (db.length) {
    const ds = db.flatMap((b) => b.rows).filter((r) => { const m = r.month ? `${r.month}-28` : r.due; return !m || inYear(m); }), staff = ds.filter((r) => r.kind.startsWith("staff")), rest = ds.filter((r) => !r.kind.startsWith("staff")), line = (r: DueRow) => [r.head, r.month ? new Date(`${r.month}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }) : "", r.due ? day(r.due) : "", r.paid ? day(r.paid) : "Not paid", r.amount, r.row], cols = ["Due", "Month", "Due date", "Paid on", "Amount", "Row"];
    const test = (r: DueRow) => (act25 ? returnBy : r.due), late = staff.filter((r) => { const t = test(r); return !!t && (r.paid ? r.paid > t : today > t); }), slow = act25 ? staff.filter((r) => !late.includes(r) && r.due && (r.paid ?? today) > r.due) : []; fill.employeeFundLate = late.reduce((t, r) => t + r.amount, 0);
    if (staff.length) clauses.push(late.length ? { id: "staff", clause: "20(b)", title: "Staff's share of PF and ESI paid late", law: law("36(1)(va)", "29(1)(e)"), tone: "add", amount: fill.employeeFundLate, cols, rows: late.map(line), says: act25 ? "It did not reach the fund by the due date of the return, so it is income and never comes back." : "It reached the fund after the 15th of the next month. It is added back for good, even though it was paid before the return.", fix: act25 ? "Pay the rest now." : "Nothing can be done for this year. From tax year 2026-27 the test is the due date of the return." }
      : { id: "staff", clause: "20(b)", title: "Staff's share of PF and ESI", law: law("36(1)(va)", "29(1)(e)"), tone: "clear", amount: 0, says: slow.length ? `${many(slow.length, "month")} went after the 15th. From tax year 2026-27 that costs interest and damages under the PF and ESI laws, and not the deduction.` : `Paid in time in ${many(staff.length, "entry", "entries")}.`, fix: "", cols, rows: slow.map(line) });
    const open = rest.filter((r) => !r.paid || r.paid > to), lost = open.filter((r) => (r.paid ? r.paid > returnBy : today > returnBy)), still = open.filter((r) => !r.paid && today <= returnBy && (!yearOpen || (r.due ?? "") < today));
    const HEAD: Record<string, StatutoryLiabilityItem["head"]> = { gst: "GST", pf: "Provident_Fund", esi: "ESI", bonus: "Bonus_Commission", leave: "Leave_Encashment", interest: "Bank_Interest", gratuity: "Gratuity", other: "GST" };
    for (const k of new Set(open.map((r) => r.kind))) { const g = open.filter((r) => r.kind === k), sum = g.reduce((t, r) => t + r.amount, 0), bad = lost.filter((r) => r.kind === k).reduce((t, r) => t + r.amount, 0); fill.statutoryLiabilities.push({ id: `d-${k}`, head: HEAD[k]!, amountPayableAsOnMarch31: sum, paidBeforeDueDate139: sum - bad, paidAfterDueDate: g.filter((r) => r.paid && r.paid > returnBy).reduce((t, r) => t + r.amount, 0), unpaidAmount: bad, dueDate139: returnBy }); }
    if (lost.length) clauses.push({ id: "dues", clause: "26", title: "Taxes and staff dues not paid by the due date of the return", law: law("43B", "37"), tone: "add", amount: lost.reduce((t, r) => t + r.amount, 0), cols, rows: lost.map(line), says: `Owed on ${day(to)} and not paid by ${day(returnBy)}.`, fix: "Add it back now and claim it in the year of payment. GST kept out of the profit and loss account is only reported." });
    if (still.length) clauses.push({ id: "dues-pay", clause: "26", title: `Pay by ${day(returnBy)} to keep the deduction`, law: law("43B", "37"), tone: "look", amount: still.reduce((t, r) => t + r.amount, 0), cols, rows: still.map(line), says: "Not added back yet.", fix: "Pay these before the return is due, and keep the challans." });
    if (rest.length && !lost.length && !still.length) clauses.push({ id: "dues", clause: "26", title: "Taxes and staff dues", law: law("43B", "37"), tone: "clear", amount: 0, says: "Nothing is left unpaid past its date.", fix: "", cols, rows: [] });
    const unsure = rest.filter((r) => /pf|esi/.test(r.kind) && !/employer|company|management/i.test(r.head)); if (unsure.length) notes.push(`${many(unsure.length, "PF or ESI row")} did not say whose share it is and ${unsure.length === 1 ? "was" : "were"} read as the employer's. The staff's share has a stricter rule: write "Employee PF" where it applies.`);
    if (staff.some((r) => !r.due)) notes.push("Some PF or ESI rows have no month or due date, so they were not tested.");
  }

  /* TDS list */
  for (const b of books) if (b.kind === "tds") {
    const es = b.table.entries.filter((e) => inYear(e.date)); if (!es.length) { notes.push(`The TDS list has no row in ${fy}.`); continue; }
    const c = checkTds({ ...b.table, entries: es }, today), none: (string | number)[][] = [], late: (string | number)[][] = [], short: (string | number)[][] = []; let a = 0;
    c.lines.forEach((l, i) => {
      const mine = es.filter((e) => e.rule === l.rule.id && samePayee(e.party) === samePayee(l.party)), rows = mine.map((e) => e.row).join(", "), put = (amount: number, deducted: number, dep?: string) => fill.tdsDefaults.push({ id: `t${i}${dep ?? ""}${deducted}`, payeeName: l.party, natureOfExpense: l.rule.name, section: l.rule.old, amount, tdsDeductible: l.due, tdsDeducted: deducted, tdsPaidToGovt: dep ? deducted : 0, returnDueDate: returnBy, dateOfDepositWithGovt: dep });
      if (l.due > 5 && l.cut <= 5) { const add = Math.round(l.liable * 0.3); a += add; none.push([l.party, l.rule.name, l.liable, l.due, 0, add, rows]); put(l.liable, 0); return; }
      const slow = mine.filter((e) => e.tds > 0 && (e.deposited ? e.deposited > returnBy : today > returnBy) && !b.table.missing.includes("deposited"));
      if (slow.length) { const amt = slow.reduce((t, e) => t + e.amount, 0), cut = slow.reduce((t, e) => t + e.tds, 0), add = Math.round(amt * 0.3); a += add; late.push([l.party, l.rule.name, amt, cut, cut, add, slow.map((e) => e.row).join(", ")]); fill.tdsDefaults.push({ id: `t${i}late`, payeeName: l.party, natureOfExpense: l.rule.name, section: l.rule.old, amount: amt, tdsDeductible: cut, tdsDeducted: cut, tdsPaidToGovt: 0, returnDueDate: returnBy, dateOfDepositWithGovt: slow[0]!.deposited ?? undefined }); }
      if (l.due - l.cut > 5) short.push([l.party, l.rule.name, l.liable, l.due, l.cut, l.due - l.cut, rows]);
    });
    const cols = ["Party", "For", "Expense", "TDS due", "TDS cut", "Added back, 30%", "Rows"];
    clauses.push(a ? { id: "tds", clause: "21(b)", title: "No TDS cut, or not deposited in time", law: law("40(a)(ia)", "35(b)(i)"), tone: "add", amount: a, cols, rows: [...none, ...late], says: `30% of the expense is added back. ${none.length ? `${many(none.length, "party", "parties")} had no tax cut.` : ""} ${late.length ? `${many(late.length, "party", "parties")} had tax cut and not deposited by ${day(returnBy)}.` : ""}`.trim(), fix: "If the payee has paid tax on it and gives a certificate in Form 26A, the add-back goes. Otherwise it comes back in the year the TDS is deposited." }
      : { id: "tds", clause: "21(b)", title: "TDS cut and deposited", law: law("40(a)(ia)", "35(b)(i)"), tone: "clear", amount: 0, says: `Nothing to add back in ${many(es.length, "payment")}.`, fix: "", cols, rows: [] });
    if (short.length) clauses.push({ id: "tds-short", clause: "34(a)", title: "TDS cut short", law: law("201", "398"), tone: "look", amount: short.reduce((t, r) => t + Number(r[5]), 0), cols: ["Party", "For", "Expense", "TDS due", "TDS cut", "Short", "Rows"], rows: short, says: "Some tax was cut, but less than was due. It is reported and not added back: the courts differ on whether section 40(a)(ia) reaches it.", fix: "Pay the difference with interest." });
  }

  /* Clause 44 */
  const sp = [...bb.flatMap((b) => b.spend), ...books.flatMap((b) => (b.kind === "spend" ? b.rows : []))], out44 = sp.filter((r) => /salar|wages|depreciat|\bbonus\b|provident|\besi\b/i.test(`${r.party} ${r.head}`)), s44 = sp.filter((r) => !out44.includes(r));
  if (s44.length) {
    const by = (k: SpendRow["scheme"]) => s44.filter((r) => r.scheme === k).reduce((t, r) => t + r.amount, 0), bad = s44.filter((r) => r.bad), tot = s44.reduce((t, r) => t + r.amount, 0);
    clauses.push({ id: "gst", clause: "44", title: "Expenses split by the supplier's GST status", law: "Form 3CD, clause 44", tone: "report", amount: tot, cols: ["Total", "Exempt from GST", "Composition suppliers", "Other registered suppliers", "All registered", "Not registered"], rows: [[tot, by("exempt"), by("composition"), by("regular"), by("exempt") + by("composition") + by("regular"), by("none")]], says: `From ${many(s44.length, "row")}.${out44.length ? ` Pay, depreciation and staff dues of ${inr(out44.reduce((t, r) => t + r.amount, 0))} were left out, as the clause asks.` : ""}`, fix: "A supplier under composition or an exempt supply is known only if a column says so." });
    if (bad.length) clauses.push({ id: "gst-bad", clause: "44", title: "GST numbers that cannot be right", law: "", tone: "look", amount: bad.reduce((t, r) => t + r.amount, 0), cols: ["Supplier", "GSTIN", "Amount", "Row"], rows: bad.map((r) => [r.party, r.gstin, r.amount, r.row]), says: "The check letter does not match, so there is a typing mistake, or the number is not real. Input credit on it is at risk too.", fix: "Get the number from the supplier's certificate." });
  }
  const order: Record<Tone, number> = { add: 0, look: 1, report: 2, clear: 3 }; clauses.sort((a, b) => order[a.tone] - order[b.tone]);
  return { fy, clauses, notes, today, yearOpen, returnBy, fill, pay, askStatus };
}

/** Asks a supplier for its Udyam status. */
export const udyamLetter = (from: string, supplier: string) => `Subject: Your Udyam registration

To
${supplier}

We are checking which of our suppliers are micro or small enterprises, so that bills are paid within the time in the MSMED Act, 2006.

Please reply with:
1. Your Udyam registration number and a copy of the certificate, or a line saying that you are not registered.
2. Whether you are registered as micro, small or medium.
3. Whether you make goods or provide services, or only buy and sell.

If we do not hear from you in 7 days, we will take it that you are not registered.

For ${from || "[YOUR COMPANY]"}`;

/* ── Files ────────────────────────────────────────────────────────────────── */
const head = (xs: string[]) => xs.map((v): Cell => ({ v, style: "head" })), wrap = (v: string): Cell => ({ v, style: "check" });
export const LISTS: { name: string; widths: number[]; head: string[]; sample: string[][] }[] = [
  { name: "Cash book", widths: [14, 30, 26, 34, 12, 14, 14], head: ["Date", "Particulars", "Expense head", "Narration", "Mode", "Receipts", "Payments"], sample: [
    ["2025-04-01", "Opening balance", "", "", "", "60000", ""], ["2025-04-09", "Mittal Plant Repairs", "Repairs", "Press overhaul, part 1", "Cash", "", "9500"], ["2025-04-09", "Mittal Plant Repairs", "Repairs", "Press overhaul, part 2", "Cash", "", "8000"],
    ["2025-06-14", "All India Roadways", "Freight", "Truck to Pune", "Cash", "", "32000"], ["2025-07-02", "Suresh Gupta", "Unsecured loan", "Loan taken", "Cash", "150000", ""], ["2025-08-20", "Daily labour", "Wages", "Loading for the week", "Cash", "", "18500"],
    ["2025-09-11", "Kisan Mandi growers", "Cotton purchase", "Bought from farmers", "Cash", "", "60000"], ["2025-10-05", "Verma Fabrics", "Sale", "Bill 214", "Cash", "210000", ""], ["2025-10-06", "HDFC Bank", "", "Cash deposited", "Cash", "", "200000"],
    ["2025-12-18", "Traffic police", "Vehicle expenses", "Fine for overloading", "Cash", "", "4000"], ["2026-01-07", "Suresh Gupta", "Unsecured loan", "Loan repaid", "Cash", "", "75000"], ["2026-02-10", "Rotary Club", "Donation", "", "Bank", "", "25000"] ] },
  { name: "Supplier bills", widths: [32, 22, 14, 14, 16, 14, 14, 18], head: ["Supplier", "MSME (micro, small, medium, no)", "Bill date", "Amount", "Agreed credit days", "Paid on", "Trader", "GSTIN"], sample: [
    ["Micro Tools and Dies", "Micro", "2026-01-12", "280000", "45", "2026-05-18", "", "27AAPFU0939F1ZV"], ["Apex Corrugated Boxes", "Small", "2026-03-05", "140000", "", "2026-03-18", "", ""], ["Omni Steels", "Medium", "2026-01-15", "950000", "60", "2026-06-10", "", "29AAACO1234A1Z5"],
    ["Shree Packaging", "Small", "2026-03-24", "88000", "", "2026-04-04", "", ""], ["Krishna Threads", "", "2026-02-20", "126000", "", "", "", ""], ["Balaji Cloth House", "Micro", "2026-01-30", "64000", "", "2026-04-30", "Yes", ""] ] },
  { name: "Dues", widths: [26, 14, 14, 14, 14], head: ["Head", "Month", "Amount", "Due date", "Paid on"], sample: [
    ["Employee PF", "Jun 2025", "42000", "", "2025-07-14"], ["Employee PF", "Sep 2025", "43500", "", "2025-10-19"], ["Employee ESI", "Sep 2025", "6200", "", "2025-10-19"], ["Employer PF", "Mar 2026", "44000", "", "2026-04-14"], ["GST", "Mar 2026", "350000", "2026-04-20", "2026-04-20"], ["Bonus to staff", "Mar 2026", "180000", "", ""] ] },
  { name: "TDS", widths: [30, 14, 16, 20, 18, 12, 16], head: ["Party", "PAN", "Section or code", "Date paid or credited", "Amount before GST", "TDS cut", "Date deposited"], sample: [
    ["Cybertech Advisors Pvt Ltd", "AAACC1234K", "194J", "2025-08-12", "250000", "0", ""], ["Neelam Estates", "AAAFN5555D", "194I(b)", "2025-07-05", "85000", "8500", "2025-08-06"], ["Suryodaya Engineers Pvt Ltd", "AAACS9876Q", "194C", "2025-11-03", "180000", "1800", "2025-12-05"] ] },
];
export const blankLists = () => workbook(LISTS.map((l): Sheet => ({ name: l.name, widths: l.widths, freeze: 1, rows: [head(l.head)] })));
export const sampleBooks = (): Book[] => LISTS.flatMap((l) => { const r = readBook([l.head, ...l.sample], l.name); return r.ok ? [r.book] : []; });

const TONE: Record<Tone, string> = { add: "Add back", look: "Look at", report: "Report", clear: "Clear" };
/** The auditor's working papers: a computation that adds up, and one sheet for each clause with its rows. */
export function auditWorkbook(a: Audit | null, input: TaxAuditInput, r: TaxAuditReportResult, app = "TaxSense"): Uint8Array {
  const n = r.clauses.length, cover: Cell[][] = [[{ v: `Tax audit working papers, ${input.financialYear}`, style: "title" }], [{ v: `${input.entityName || "Client"}${input.pan ? `, ${input.pan}` : ""}. Prepared with ${app} for the auditor to check. It is not the signed report.`, style: "note" }], [], head(["Clause", "What", "Section", "Income-tax Act, 2025", "Amount"]),
    ["", { v: "Profit as in the profit and loss account", style: "bold" }, "", "", { v: input.netProfitPerProfitLoss, style: "input" }], ...r.clauses.map((c): Cell[] => [c.clauseNumber.replace(/^Clause /, ""), wrap(c.clauseTitle), wrap(c.section1961), c.section2025, c.disallowedAmount]),
    ["", { v: "Business income after these add-backs", style: "bold" }, "", "", { f: `SUM(E5:E${5 + n})`, v: r.taxableIncomeFromBusiness, style: "bold" }], [], ...r.notAdded.map((x): Cell[] => [null, wrap(x)])];
  const sheets: Sheet[] = [{ name: "Computation", widths: [14, 52, 28, 22, 18], freeze: 4, rows: cover }, { name: "Remarks", widths: [16, 110], freeze: 1, rows: [head(["Clause", "Draft remark"]), ...r.clauses.map((c): Cell[] => [c.clauseNumber.replace(/^Clause /, ""), wrap(c.auditObservation)])] }];
  if (a) {
    sheets.push({ name: "Found in the books", widths: [12, 12, 50, 28, 18, 60, 60], freeze: 1, rows: [head(["Clause", "Result", "What", "Law", "Amount", "Why", "What to do"]), ...a.clauses.map((c): Cell[] => [c.clause, TONE[c.tone], wrap(c.title), wrap(c.law), c.amount || null, wrap(c.says), wrap(c.fix)]), ...(a.notes.length ? [[], ...a.notes.map((x): Cell[] => [null, "Note", wrap(x)])] : [])] });
    const used = new Set<string>();
    for (const c of a.clauses) if (c.rows.length) { let name = `${c.clause} ${c.title}`.replace(/[\\/?*[\]:]/g, " ");if (name.length > 28) name = name.slice(0, 29).replace(/\s+\S*$/, "").replace(/[\s,]+$/, ""); while (used.has(name.toLowerCase())) name = `${name.slice(0, 25)} ${used.size}`; used.add(name.toLowerCase()); sheets.push({ name, widths: c.cols.map((h) => (/^(?:Paid to|For|From|Supplier|Party|Lender|Due|Booked as)$/.test(h) ? 30 : /Rows?/.test(h) ? 18 : 18)), freeze: 3, rows: [[{ v: `Clause ${c.clause}: ${c.title}`, style: "title" }], [{ v: c.says, style: "note" }], head(c.cols), ...c.rows.map((x) => x.map((v): Cell => v))] }); }
    if (a.pay.length) sheets.push(paySheet(a));
  }
  return workbook(sheets);
}
const paySheet = (a: Audit): Sheet => ({ name: "Pay these suppliers", widths: [32, 14, 16, 20, 24, 16, 10], freeze: 1, rows: [head(["Supplier", "Bill date", "Amount", "Last day under the Act", "Pay by, to keep the deduction", "Interest to today", "Row"]), ...a.pay.map((p): Cell[] => [p.supplier, day(p.bill), p.amount, day(p.limit), day(p.by), p.interest || null, p.row])] });
export const payWorkbook = (a: Audit) => workbook([paySheet(a)]);
