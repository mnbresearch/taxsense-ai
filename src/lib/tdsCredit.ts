/**
 * TDS YOUR CUSTOMERS CUT, AGAINST WHAT THE DEPARTMENT SHOWS.
 *
 * The books say how much each customer held back. Form 26AS or the AIS says how
 * much of it was reported. Credit is given for what is reported, so a gap is tax
 * paid twice unless the customer corrects its statement. This matches the two,
 * customer by customer, and writes the letter to each. Pure: no model, no network.
 */
import { workbook, type Cell } from "./files/office";
import { readStatement } from "./returnCheck";
import { samePayee } from "./taxAudit3cd";
import { readDate } from "./tdsCheck";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const money = (v: string) => { const t = v.replace(/[₹,\s]|\b(?:rs|inr|dr|cr)\b\.?/gi, ""), n = Number(t.replace(/^\((.*)\)$/, "-$1")); return t && Number.isFinite(n) ? n : null; };
const TAN = /\b[A-Z]{4}\d{5}[A-Z]\b/;

export type BookRow = { row: number; party: string; tan: string; date: string | null; bill: string; amount: number; tds: number };
export type Shown = { party: string; tan: string; paid: number; tds: number };
export type Match = { party: string; tan: string; status: "missing" | "less" | "more" | "new" | "match"; books: number; shown: number; gap: number; income: number; shownIncome: number; rows: BookRow[]; /** Matched by a name that is close, not the same. */ guessed: string | null };
export type Credit = { matches: Match[]; books: number; shown: number; lost: number; unbooked: number };

const COLS: [string, RegExp, RegExp?][] = [["tan", /\btan\b/i], ["tds", /\btds\b|tax (?:cut|deducted|withheld)/i, /rate|%|section|date/i], ["date", /date/i], ["bill", /(?:bill|invoice|inv|voucher|vch|ref)[ .]*(?:no|number|#)/i], ["party", /customer|client|party|deductor|name|particular|debtor|ledger/i], ["amount", /amount|value|gross|taxable|income|total|receipt/i]];
export type BooksRead = { ok: true; rows: BookRow[]; skipped: number } | { ok: false; error: string };
export function readReceivable(sheet: string[][]): BooksRead {
  for (let i = 0; i < Math.min(sheet.length, 25); i++) {
    const row = sheet[i]!.map((c) => (c ?? "").trim()), at: Record<string, number> = {}, used = new Set<number>();
    for (const [k, re, not] of COLS) { const j = row.findIndex((c, x) => !used.has(x) && c && c.length < 60 && re.test(c) && !(not && not.test(c))); if (j >= 0) { at[k] = j; used.add(j); } }
    // A Tally ledger of TDS receivable has only a debit column for the tax.
    if (at.tds === undefined && at.party !== undefined && at.date !== undefined) { const j = row.findIndex((c, x) => !used.has(x) && /^debit|^dr\b/i.test(c)); if (j >= 0) at.tds = j; }
    if (at.party === undefined || at.tds === undefined) continue;
    const rows: BookRow[] = []; let skipped = 0; const get = (r: string[], k: string) => (at[k] === undefined ? "" : (r[at[k]!] ?? "").trim());
    sheet.slice(i + 1).forEach((r, n) => { if (!r.some((c) => (c ?? "").trim())) return; const party = get(r, "party"), tds = money(get(r, "tds")); if (/^(?:grand )?total\b|(?:opening|closing) balance/i.test(party)) return; if (!party || !tds) { skipped++; return; } rows.push({ row: i + n + 2, party, tan: TAN.exec(get(r, "tan").toUpperCase())?.[0] ?? "", date: readDate(get(r, "date")), bill: get(r, "bill"), amount: money(get(r, "amount")) ?? 0, tds }); });
    if (rows.length) return { ok: true, rows, skipped };
  }
  return { ok: false, error: "The list needs a column for the customer and one for the TDS they cut. The first row should name the columns." };
}

/** Form 26AS (PDF or text) or the AIS. One line for each deductor. */
export function readShown(text: string): { ok: true; from: string; rows: Shown[] } | { ok: false; error: string } {
  const s = readStatement(text), by = new Map<string, Shown>();
  for (const it of s.items) {
    if (it.cat !== "tds") continue; const tan = TAN.exec(it.line.toUpperCase())?.[0] ?? TAN.exec(it.source.toUpperCase())?.[0] ?? "", party = it.source.replace(/\(?\b[A-Z]{4}\d{5}[A-Z]\b\)?/, "").trim() || tan, k = tan || samePayee(party);
    // Form 26AS prints paid, cut, deposited: credit follows the last of them.
    const f = /(\d[\d,]*(?:\.\d+)?)\s+(\d[\d,]*(?:\.\d+)?)\s+(\d[\d,]*(?:\.\d+)?)$/.exec(it.line), paid = s.kind === "Form 26AS" && f ? money(f[1]!)! : 0, tds = s.kind === "Form 26AS" && f ? money(f[3]!)! : it.amount;
    const was = by.get(k); if (was) { was.paid += paid; was.tds += tds; } else by.set(k, { party, tan, paid, tds });
  }
  if (!by.size) return { ok: false, error: s.kind ? `No TDS was found in this ${s.kind}.` : "This is not a Form 26AS or an AIS that can be read. Download it again from the e-filing site as a PDF or text file." };
  return { ok: true, from: s.kind ?? "Form 26AS", rows: [...by.values()] };
}

const wordsOf = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !/^(?:pvt|private|ltd|limited|llp|the|and|company|india|indian|corporation|corp|inc|services?|solutions?|enterprises?|industries)$/.test(w)));
/** Share of the words the two names have in common, and the first of them the same. */
function close(a: string, b: string): number { const x = wordsOf(a), y = wordsOf(b); if (!x.size || !y.size || [...x][0] !== [...y][0]) return 0; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.max(x.size, y.size); }

export function matchCredit(rows: BookRow[], shown: Shown[]): Credit {
  const groups: { party: string; tan: string; rows: BookRow[] }[] = [];
  for (const r of rows) { const g = groups.find((x) => (r.tan && x.tan === r.tan) || samePayee(x.party) === samePayee(r.party)); if (g) { g.rows.push(r); g.tan ||= r.tan; } else groups.push({ party: r.party, tan: r.tan, rows: [r] }); }
  const left = new Set(shown), matches: Match[] = [], took = new Map<(typeof groups)[number], { s: Shown[]; guessed: string | null }>();
  const take = (g: (typeof groups)[number], hit: Shown[], guessed: string | null = null) => { hit.forEach((s) => left.delete(s)); took.set(g, { s: hit, guessed }); };
  // The surest match first, so that a close name never takes what another customer matches exactly.
  for (const g of groups) if (g.tan) { const h = [...left].filter((s) => s.tan === g.tan); if (h.length) take(g, h); }
  for (const g of groups) if (!took.has(g)) { const h = [...left].filter((s) => samePayee(s.party) === samePayee(g.party) && !(g.tan && s.tan)); if (h.length) take(g, h); }
  for (const g of groups) if (!took.has(g) && !g.tan) { const best = [...left].map((s) => ({ s, c: close(g.party, s.party) })).sort((a, b) => b.c - a.c); if (best[0] && best[0].c >= 0.6 && best[0].c > (best[1]?.c ?? 0)) take(g, [best[0].s], best[0].s.party); }
  for (const g of groups) {
    const t = took.get(g), books = g.rows.reduce((a, r) => a + r.tds, 0), sh = t?.s.reduce((a, s) => a + s.tds, 0) ?? 0, gap = Math.round(books - sh);
    matches.push({ party: g.party, tan: g.tan || (t?.s[0]?.tan ?? ""), status: !t ? "missing" : gap > 5 ? "less" : gap < -5 ? "more" : "match", books, shown: sh, gap, income: g.rows.reduce((a, r) => a + r.amount, 0), shownIncome: t?.s.reduce((a, s) => a + s.paid, 0) ?? 0, rows: g.rows, guessed: t?.guessed ?? null });
  }
  for (const s of left) if (s.tds > 0) matches.push({ party: s.party, tan: s.tan, status: "new", books: 0, shown: s.tds, gap: -s.tds, income: 0, shownIncome: s.paid, rows: [], guessed: null });
  const order = { missing: 0, less: 1, new: 2, more: 3, match: 4 }; matches.sort((a, b) => order[a.status] - order[b.status] || Math.abs(b.gap) - Math.abs(a.gap));
  return { matches, books: rows.reduce((a, r) => a + r.tds, 0), shown: shown.reduce((a, s) => a + s.tds, 0), lost: matches.filter((m) => m.gap > 5).reduce((a, m) => a + m.gap, 0), unbooked: matches.filter((m) => m.status === "new").reduce((a, m) => a + m.shownIncome, 0) };
}
export const SAYS: Record<Match["status"], [title: string, what: string, fix: string]> = {
  missing: ["Not in the statement at all", "Your books show TDS from this customer and the department shows none.", "Send the letter. If the customer cut it only after 31 March, it will show in the next year, and the credit goes with the income."],
  less: ["Less than you booked", "Part of the TDS was not reported, or was reported and not deposited.", "Send the letter with the bills. A late or missed quarter is the usual reason."],
  new: ["In the statement, and not in your books", "Somebody reported paying you and cutting tax.", "Check that the income is in your books. If it is not yours, ask the deductor to take it out."],
  more: ["More than you booked", "The department shows more TDS than your books do.", "Look for a bill where the TDS was not booked, and claim the full credit."],
  match: ["Matches", "The two agree.", ""],
};
const quarter = (iso: string) => ["April to June", "July to September", "October to December", "January to March"][Math.floor(((Number(iso.slice(5, 7)) + 8) % 12) / 3)]!;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export function creditLetter(m: Match, me: { name: string; pan: string }): string {
  const qs = [...new Set(m.rows.filter((r) => r.date).map((r) => quarter(r.date!)))], list = m.rows.slice(0, 25).map((r) => `- ${[r.bill && `Bill ${r.bill}`, r.date && day(r.date), r.amount ? `amount ${inr(r.amount)}` : "", `TDS ${inr(r.tds)}`].filter(Boolean).join(", ")}`);
  return `Subject: TDS of ${inr(m.gap)} not showing against our PAN

To
The accounts team, ${m.party}

You cut TDS of ${inr(m.books)} from our bills. Our tax statement shows ${m.shown > 0 ? `only ${inr(m.shown)}` : "none of it"}, so ${inr(m.gap)} is missing.

Our name: ${me.name || "[YOUR NAME]"}
Our PAN: ${me.pan || "[YOUR PAN]"}
${m.tan ? `Your TAN: ${m.tan}\n` : ""}
The bills:
${list.join("\n")}${m.rows.length > 25 ? `\n- and ${m.rows.length - 25} more, on request` : ""}

Please check your TDS statement${qs.length ? ` for ${qs.join(", ")}` : ""}. Our PAN may be wrong or missing in it, or the payment may not be matched to the challan. A correction statement will put it right.

Please send us the corrected Form 16A when it is done.

${me.name || "[YOUR NAME]"}`;
}
const head = (xs: string[]) => xs.map((v): Cell => ({ v, style: "head" })), wrap = (v: string): Cell => ({ v, style: "check" });
export const blankReceivable = () => workbook([{ name: "TDS receivable", widths: [34, 14, 14, 16, 18, 14], freeze: 1, rows: [head(["Customer", "TAN", "Bill no", "Bill date", "Amount before GST", "TDS cut"])] }]);
export function creditWorkbook(c: Credit): Uint8Array {
  const n = c.matches.length;
  return workbook([{ name: "By customer", widths: [36, 14, 28, 16, 16, 16, 18, 18, 56], freeze: 1, rows: [head(["Customer", "TAN", "Result", "TDS in books", "TDS in statement", "Difference", "Income in books", "Income in statement", "What to do"]), ...c.matches.map((m, i): Cell[] => [m.party, m.tan, wrap(SAYS[m.status][0]), m.books, m.shown, { f: `D${i + 2}-E${i + 2}`, v: m.books - m.shown }, m.income || null, m.shownIncome || null, wrap(`${m.guessed ? `Matched to "${m.guessed}" by name. ` : ""}${SAYS[m.status][2]}`)]), [{ v: "Total", style: "bold" }, "", "", { f: `SUM(D2:D${n + 1})`, v: c.books, style: "bold" }, { f: `SUM(E2:E${n + 1})`, v: c.shown, style: "bold" }, { f: `D${n + 2}-E${n + 2}`, v: c.books - c.shown, style: "bold" }]] },
    { name: "Bills to follow up", widths: [36, 14, 16, 16, 18, 14, 10], freeze: 1, rows: [head(["Customer", "TAN", "Bill no", "Date", "Amount", "TDS", "Row"]), ...c.matches.filter((m) => m.gap > 5).flatMap((m) => m.rows.map((r): Cell[] => [m.party, m.tan, r.bill, r.date ? day(r.date) : "", r.amount || null, r.tds, r.row]))] }]);
}
export const SAMPLE_BOOKS: string[][] = [["Customer", "TAN", "Bill no", "Bill date", "Amount before GST", "TDS cut"], ["Narmada Motors Ltd", "", "INV-101", "2025-06-12", "400000", "40000"], ["Narmada Motors Ltd", "", "INV-140", "2025-11-08", "250000", "25000"], ["Orbit Infra Pvt Ltd", "", "INV-117", "2025-08-19", "300000", "6000"], ["Greenfield Hotels", "", "INV-122", "2025-09-02", "180000", "18000"], ["Sunrise Schools Trust", "", "INV-150", "2026-01-14", "90000", "9000"]];
export const SAMPLE_26AS = `Form 26AS
PART-I - Details of Tax Deducted at Source
Sr. No. Name of Deductor TAN of Deductor Total Amount Paid/Credited Total Tax Deducted Total TDS Deposited
1 NARMADA MOTORS LIMITED MUMT01234E 400000.00 40000.00 40000.00
1 194J 12-Jun-2025 F 30-Jul-2025 - 400000.00 40000.00 40000.00
2 ORBIT INFRA PRIVATE LIMITED PNEO04321B 300000.00 6000.00 6000.00
1 194C 19-Aug-2025 F 31-Oct-2025 - 300000.00 6000.00 6000.00
3 SUNRISE SCHOOLS TRUST DELS07654C 90000.00 9000.00 9000.00
1 194J 14-Jan-2026 F 30-May-2026 - 90000.00 9000.00 9000.00
4 KAVERI ENGINEERING WORKS BLRK09876D 120000.00 12000.00 12000.00
1 194J 20-Dec-2025 F 31-Jan-2026 - 120000.00 12000.00 12000.00`;
