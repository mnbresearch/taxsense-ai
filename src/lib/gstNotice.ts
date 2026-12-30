/**
 * GST NOTICES, read the same way as income-tax ones: by rule, over the words of
 * the notice, with what each finding rests on. Nothing is guessed.
 *
 * Sources checked 30 December 2026: CGST Act s.74A (CBIC tax information
 * portal), CBIC Circular 252/09/2025-GST on document numbers, and the yearly
 * GSTR-9 due dates with their extensions. Time limits under ss.73 and 74 are
 * counted from those due dates; the three earliest years use the dates the
 * government notified, which are under challenge, and the reading says so.
 */
import { addDays, AMOUNT, between, DATE, longDate, money, norm, parseDate, type CheckStatus, type NoticeAnalysis, type NoticeCheck, type NoticeKind } from "./noticeRoom";
import { istDate } from "./taxYear";

type GstKind = NoticeKind & { form: string; replyForm: string; match: RegExp; working?: boolean };
const k = (id: string, name: string, section: string, form: string, replyForm: string, days: number | null, daysBasis: string, match: RegExp, working = false): GstKind => ({ id, name, s61: section, s25: section, days, daysBasis, guideId: null, form, replyForm, match, working });

/* Order matters: a notice that names its own form is read by that form first. */
export const GST_KINDS: readonly GstKind[] = [
  k("DRC-01A", "Intimation before a show-cause notice", "73(5)/74(5)", "DRC-01A", "Part B of DRC-01A", null, "The date is stated in the intimation.", /\bDRC[\s-]*0?1\s*A\b/i),
  k("DRC-01B", "Tax in GSTR-3B is less than in GSTR-1", "rule 88C", "DRC-01B", "Part B of DRC-01B", 7, "7 days from the intimation. After that the next GSTR-1 is blocked.", /\bDRC[\s-]*0?1\s*B\b/i),
  k("DRC-01C", "Credit in GSTR-3B is more than in GSTR-2B", "rule 88D", "DRC-01C", "Part B of DRC-01C", 7, "7 days from the intimation. After that the next GSTR-1 is blocked.", /\bDRC[\s-]*0?1\s*C\b/i),
  k("DRC-07", "Order creating a demand", "107", "DRC-07", "APL-01 (appeal)", null, "An appeal lies within three months of the day the order was communicated.", /\bDRC[\s-]*0?7\b/i),
  k("DRC-01", "Show-cause notice for tax", "73/74/74A", "DRC-01", "DRC-06", null, "The date is stated in the notice.", /\bDRC[\s-]*0?1\b(?!\s*[A-C]\b)/i),
  k("ASMT-10", "Discrepancies found in your returns", "61", "ASMT-10", "ASMT-11", 30, "30 days from service, unless the notice gives another date.", /\bASMT[\s-]*10\b/i),
  k("REG-17", "Proposal to cancel your registration", "29", "REG-17", "REG-18", 7, "Seven working days from service.", /\bREG[\s-]*17\b/i, true),
  k("REG-03", "Question on your registration application", "25", "REG-03", "REG-04", 7, "Seven working days from the notice.", /\bREG[\s-]*0?3\b/i, true),
  k("GSTR-3A", "Return not filed", "46", "GSTR-3A", "The pending return itself", 15, "15 days from the notice. After that tax can be assessed without you.", /\bGSTR[\s-]*3\s*A\b/i),
  k("RFD-08", "Proposal to refuse a refund", "54", "RFD-08", "RFD-09", 15, "15 days from service.", /\bRFD[\s-]*0?8\b/i),
  k("ADT-01", "Notice of a GST audit", "65", "ADT-01", "Attendance with the records", null, "The date of the audit is stated in the notice.", /\bADT[\s-]*0?1\b/i),
];

/** Is this a GST notice? It must say so more than an income-tax one does. */
export function isGstNotice(raw: string): boolean {
  const n = (r: RegExp) => (raw.match(r) ?? []).length;
  return n(/\b(?:CGST|SGST|IGST|UTGST|GSTIN|GSTR|goods and services tax|DRC[\s-]*0?\d|ASMT[\s-]*1\d|REG[\s-]*(?:03|17)|RFD[\s-]*0\d|ADT[\s-]*0\d)\b/gi) > n(/\b(?:income[- ]tax|assessment year|PAN|ITBA|CPC)\b/gi);
}

const DUE9: Record<number, string> = { 2017: "2020-02-07", 2018: "2020-12-31", 2019: "2021-03-31", 2020: "2022-02-28", 2021: "2022-12-31", 2022: "2023-12-31", 2023: "2024-12-31", 2024: "2025-12-31", 2025: "2026-12-31" };
const NOTIFIED73: Record<number, string> = { 2017: "2023-12-31", 2018: "2024-04-30", 2019: "2024-08-31" };
function months(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number), last = d === new Date(Date.UTC(y, m, 0)).getUTCDate(), t = new Date(Date.UTC(y, m - 1 + n, 1)), end = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), last ? end : Math.min(d, end))).toISOString().slice(0, 10);
}
/** The last day for the notice and for the order, for a year and a section. */
export function gstLimits(startYear: number, section: "73" | "74" | "74A"): { notice: string; order: string; disputed: boolean } | null {
  const due = DUE9[startYear]; if (!due) return null;
  if (section === "74A") return startYear >= 2024 ? { notice: months(due, 42), order: months(months(due, 42), 12), disputed: false } : null;
  if (startYear >= 2024) return null;
  const order = section === "73" ? NOTIFIED73[startYear] ?? months(due, 36) : months(due, 60);
  return { notice: months(order, section === "73" ? -3 : -6), order, disputed: section === "73" && startYear in NOTIFIED73 };
}

/** Saturdays and Sundays are skipped. Public holidays are not known here, so the true date can only be later. */
export function addWorkingDays(iso: string, n: number): string { let d = iso; for (let left = n; left > 0;) { d = addDays(d, 1); const w = new Date(`${d}T00:00:00Z`).getUTCDay(); if (w !== 0 && w !== 6) left--; } return d; }

const EVIDENCE: Record<string, string[]> = {
  "DRC-01A": ["The working behind each amount in the intimation", "GSTR-1, GSTR-3B and GSTR-2B for the period", "Books: sales, purchase and tax ledgers for the period"],
  "DRC-01": ["The show-cause notice with its annexures and the documents relied on (ask for any not supplied)", "GSTR-1, GSTR-3B, GSTR-2B and GSTR-9 for the year", "Reconciliation of returns with the books", "Invoices, e-way bills and bank proof of payment for each supply questioned", "Any reply already given in ASMT-11 or DRC-01A"],
  "DRC-01B": ["GSTR-1 and GSTR-3B for the period, side by side", "Credit and debit notes, and amendments made later", "DRC-03, if the difference has been paid"],
  "DRC-01C": ["GSTR-2B and GSTR-3B for the period, side by side", "Invoices for credit not in GSTR-2B, with proof of receipt and payment", "Credit taken earlier, reversed or reclaimed, with the working"],
  "DRC-07": ["The order and the date it was communicated", "The show-cause notice and your reply", "Statement of facts and grounds", "Proof of the amount paid with the appeal"],
  "ASMT-10": ["The returns questioned", "Reconciliation for each discrepancy, with the reason", "DRC-03, for any part you accept and pay"],
  "REG-17": ["Pending returns, filed, with tax, interest and late fee paid", "Proof of the place of business: electricity bill, rent agreement, photographs", "Proof that business is being done: recent invoices, e-way bills, bank statement"],
  "REG-03": ["Each document the officer asked for, clear and complete", "Proof of the place of business", "Proof of identity and authority of the person who signs"],
  "GSTR-3A": ["The return for the period named, with tax, interest and late fee"],
  "RFD-08": ["The refund application and its acknowledgement", "The ground on which refusal is proposed, answered point by point", "Bank realisation certificates or proof of export, where that is the ground"],
  "ADT-01": ["Books of account for the period", "GST returns and annual return with reconciliation", "Invoices, contracts and stock records asked for in the notice"],
};

export function analyseGstNotice(raw: string, opts: { now?: Date; receivedOn?: string | null } = {}): NoticeAnalysis & { gstin: string | null; section: "73" | "74" | "74A" | null } {
  const t = norm(raw), today = istDate(opts.now ?? new Date());
  let kind: GstKind | null = null, at = Infinity;
  for (const g of GST_KINDS) { const m = g.match.exec(t); if (m && m.index < at) { kind = g; at = m.index; } }
  const said = /(?:u\/s\.?|under section|section|sec\.?|s\.)\s*(74\s*A|73|74|61|107)\b/i.exec(t)?.[1]?.replace(/\s/g, "").toUpperCase() ?? null;
  if (!kind) kind = said === "61" ? GST_KINDS.find((g) => g.id === "ASMT-10")! : said && said !== "107" ? GST_KINDS.find((g) => g.id === "DRC-01")! : null;
  const section = said === "73" || said === "74" || said === "74A" ? said : null;

  const fy = /(?:financial year|f\.?\s?y\.?|tax period|for the (?:year|period)|period)\s*[:-]?\s*(20\d{2})\s*-\s*(?:20)?(\d{2})\b/i.exec(t), span = new RegExp(`\\b(?:april|apr)[ ,'-]*(20\\d{2})\\s*(?:to|-)\\s*(?:march|mar)[ ,'-]*(20\\d{2})`, "i").exec(t);
  const y0 = fy && (Number(fy[1]) + 1) % 100 === Number(fy[2]) ? Number(fy[1]) : span && Number(span[2]) === Number(span[1]) + 1 ? Number(span[1]) : null;
  const year = y0 ? { label: `FY ${y0}-${String((y0 + 1) % 100).padStart(2, "0")}`, incomeStartYear: y0 } : null;

  const gstin = /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/.exec(t.toUpperCase())?.[0] ?? null;
  const din = /\b(?:din|rfn|arn|reference (?:no\.?|number)|document (?:identification )?number)\b[^A-Z0-9]{0,20}((?=[A-Z0-9/\-]*\d)[A-Z0-9][A-Z0-9/\-]{9,39})/i.exec(t)?.[1]?.replace(/[-/]+$/, "") ?? null;
  const dm = new RegExp(`\\b(?:dated?|date of (?:notice|order|issue)|issued on)\\b\\s*[:-]?\\s*(${DATE})`, "i").exec(t), noticeDate = dm ? parseDate(dm[1]) : null;
  const amounts = [...new Set([...t.matchAll(new RegExp(AMOUNT, "gi"))].map((m) => money(m[1])).filter((n) => n > 0))].slice(0, 20);
  const dem = new RegExp(`(?:total|demand|tax payable|short paid|not paid|payable)[^.\\n]{0,80}?${AMOUNT}`, "i").exec(t), demand = dem ? money(dem[1]) : null;

  /* The clock */
  const served = opts.receivedOn && parseDate(opts.receivedOn) ? opts.receivedOn : noticeDate, from = opts.receivedOn ? " (the date you received it)" : " (the notice date; enter the date you received it if that was later)";
  let reply: NoticeAnalysis["reply"] = { dueOn: null, daysLeft: null, from: "none", basis: kind?.daysBasis ?? "The notice states no date that could be read." };
  const set = (dueOn: string, how: "stated" | "period" | "usual", basis: string) => { reply = { dueOn, daysLeft: between(today, dueOn), from: how, basis }; };
  const stated = new RegExp(`(?:on or before|not later than|latest by|by|reply (?:by|date)|due date(?: (?:of|for|to) (?:response|reply|file reply))?|respond by)\\s*[:-]?\\s*(${DATE})`, "i").exec(t), statedIso = stated ? parseDate(stated[1]) : null;
  const within = /within\s+(?:a period of\s+)?(\d{1,3}|seven|fifteen|thirty)\s*(?:\([a-z0-9 -]+\)\s*)?(working\s+)?days/i.exec(t), wn = within ? { seven: 7, fifteen: 15, thirty: 30 }[within[1].toLowerCase()] ?? Number(within[1]) : 0;
  if (kind?.id === "DRC-07") { if (served) set(months(served, 3), "usual", `Section 107 gives three months from the day the order was communicated, counted from ${longDate(served)}${from}. The appellate authority may allow one month more for good cause, and no longer.`); }
  else if (statedIso && (!noticeDate || statedIso >= noticeDate)) set(statedIso, "stated", `The notice says "${stated![0].trim()}".`);
  else if (within && served) set(within[2] ? addWorkingDays(served, wn) : addDays(served, wn), "period", `The notice says "${within[0].trim()}", counted from ${longDate(served)}${from}.${within[2] ? " Public holidays are not counted here, so the true date can only be later." : ""}`);
  else if (kind?.days && served) set(kind.working ? addWorkingDays(served, kind.days) : addDays(served, kind.days), "usual", `${kind.daysBasis} Counted from ${longDate(served)}${from}.${kind.working ? " Public holidays are not counted here, so the true date can only be later." : ""}`);

  /* What the notice shows on its face */
  const checks: NoticeCheck[] = [], add = (title: string, status: CheckStatus, detail: string, basis: string) => checks.push({ title, status, detail, basis });
  if (din) add("Reference number", "ask", `${din} is printed on it. Check it on the GST portal, or at verifydocument.cbic.gov.in for a letter from a central office, before you do anything else.`, "CBIC Circular 252/09/2025-GST");
  else add("Reference number", "problem", "No DIN, RFN or office issue number could be read. A central GST officer's letter needs one that can be verified: a portal reference, the eOffice issue number, or a DIN. Look for the same notice in your portal login first. State officers follow their own instructions.", "CBIC Circulars 122/41/2019-GST and 252/09/2025-GST");
  if ((kind?.id === "DRC-01" || kind?.id === "DRC-01A" || kind?.id === "DRC-07") && y0) {
    if (section === "74A" && y0 < 2024) add("The right section", "problem", `Section 74A applies from FY 2024-25. ${year!.label} is governed by section 73, or section 74 where fraud is alleged.`, "CGST Act, s.74A(12)");
    else if ((section === "73" || section === "74") && y0 >= 2024) add("The right section", "problem", `${year!.label} is governed by section 74A. Section ${section} covers years up to FY 2023-24.`, "CGST Act, ss.73(12), 74(12) and 74A");
    else if (section) add("The right section", "ok", `Section ${section} is the one for ${year!.label}.`, "CGST Act, ss.73, 74 and 74A");
    const lim = section ? gstLimits(y0, section) : null;
    if (lim && noticeDate) {
      const isOrder = kind.id === "DRC-07", last = isOrder ? lim.order : lim.notice, over = between(last, noticeDate), what = isOrder ? "order" : "notice";
      const tail = lim.disputed ? " This year's date was extended by notifications that are under challenge in the courts, so take advice on whether the extension holds." : "";
      if (isOrder && section === "74A") add("Time limit", "ask", "The order has to come within 12 months of the show-cause notice, or 18 where a senior officer extended it in writing. Compare the two dates.", "CGST Act, s.74A(7)");
      else if (kind.id === "DRC-01A") { if (noticeDate > lim.notice) add("Time limit", "problem", `The last day for a show-cause notice under section ${section} for ${year!.label} was ${longDate(lim.notice)}, before this intimation was issued.${tail}`, `CGST Act, s.${section}`); }
      else if (over > 3) add("Time limit", "problem", `The last day for the ${what} for ${year!.label} was ${longDate(last)}; this one is dated ${longDate(noticeDate)}. This goes first in the reply.${tail}`, `CGST Act, s.${section}(${isOrder ? (section === "74A" ? "7" : "10") : "2"})`);
      else if (over > 0) add("Time limit", "ask", `The last day for the ${what} was about ${longDate(last)}, and this one is dated ${longDate(noticeDate)}. Courts have counted these months in more than one way, so have it checked.${tail}`, `CGST Act, s.${section}`);
      else add("Time limit", lim.disputed ? "ask" : "ok", `Within the limit for ${year!.label}, which was ${longDate(last)}.${tail}`, `CGST Act, s.${section}`);
    }
  } else if ((kind?.id === "DRC-01" || kind?.id === "DRC-01A") && !y0) add("The year", "problem", "No financial year could be read. Which section applies, and whether the notice is in time, both depend on it.", "Read from the notice");
  if (section === "74" && !/fraud|wil+ful|mis-?statement|suppress/i.test(t)) add("The ground for section 74", "problem", "Section 74 needs fraud, wilful misstatement or suppression of facts, and the notice does not say which, or how. Without it only section 73 can apply, with its shorter time limit.", "CGST Act, s.74(1)");
  if (kind?.id === "DRC-01") {
    if (!/annex|enclos|relied|attach/i.test(t)) add("The documents relied on", "ask", "The notice does not mention any document relied on. Ask for them, and keep the right to add to your reply after you receive them.", "Natural justice; rule 142, CGST Rules");
    add("Personal hearing", "ask", "Ask for a hearing in writing, in the reply itself. An adverse order without one can be set aside.", "CGST Act, s.75(4)");
  }
  if (/16\s*\(4\)/.test(t) && y0 && y0 >= 2017 && y0 <= 2020) add("Credit refused as late", "ask", `Credit for ${year!.label} cannot be refused under section 16(4) if it was taken in a return filed by ${longDate("2021-11-30")}. Check the filing date of the return in which you took it.`, "CGST Act, s.16(5)");
  if (kind?.id === "DRC-01" && section) add("If you accept the tax", "ask", section === "74A" ? "Pay the tax and interest within 60 days of the notice and there is no penalty, unless fraud is alleged; then the penalty is 25%." : section === "73" ? "Pay the tax and interest within 30 days of the notice and there is no penalty." : "Pay the tax, interest and a 25% penalty within 30 days of the notice and the matter ends.", section === "74A" ? "CGST Act, s.74A(8) and (9)" : `CGST Act, s.${section}(8)`);
  if (kind?.id === "DRC-07") add("What an appeal costs", "ask", "Admitted tax in full, and 10% of the tax in dispute up to the cap in the Act. Where the order is only for a penalty, 10% of the penalty applies if the show-cause notice was issued on or after 1 October 2025.", "CGST Act, s.107(6)");
  if (reply.dueOn && reply.daysLeft !== null) {
    if (reply.daysLeft < 0) add("The reply date", "problem", `It passed ${-reply.daysLeft} day(s) ago. ${kind?.id === "DRC-07" ? "If it is within one month more, file the appeal with a request to condone the delay." : "Reply now, and ask that it be taken on record."}`, "Read from the notice");
    else if (reply.daysLeft <= 5) add("The reply date", "ask", `${reply.daysLeft} day(s) left. If the papers are not ready, ask for time in writing before the date, not after it.`, "CGST Act, s.75(5)");
  }

  const extracts = t.split(/\n|(?<=[a-z]{4}[.;]|[a-z]{4}\))\s+(?=[A-Z(])/).map((l) => l.trim()).filter((l) => l.length > 25 && l.length < 420 && (new RegExp(AMOUNT, "i").test(l) || /mismatch|short[- ]paid|not (?:paid|filed|furnished|reversed)|excess|ineligible|availed|discrepan|difference|suppress|cancel|refus/i.test(l))).slice(0, 8);
  const cited = section ?? kind?.s61 ?? null;
  return { tax: "gst", kind, citedSection: cited, citedAct: null, year, governingAct: null, din, noticeDate, amounts, demand, reply, checks, evidence: kind ? EVIDENCE[kind.id] ?? [] : [], extracts, gstin, section };
}
