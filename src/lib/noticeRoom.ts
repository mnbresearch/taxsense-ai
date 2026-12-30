/**
 * THE NOTICE ROOM — reads a notice the way a careful practitioner does on day one.
 *
 * Paste the text; it works out which notice it is, which Act governs it, when the
 * reply is due and how sure it is of that date, what is wrong or missing on the
 * face of the notice, and which papers answer it. Every finding is a rule over the
 * text, with the words it was read from. Nothing is guessed: a date or a section
 * the notice does not state is reported as not found.
 *
 * It never writes a case citation. Since Pooja Ramesh Singh v. J&K Bank (2026
 * INSC 668) an unverified precedent in a filing is the signatory's problem, so
 * authorities are left for the person who signs to add and verify.
 */
import { NOTICES } from "./notices";
import { actForIncomeYear, istDate } from "./taxYear";

export type CheckStatus = "ok" | "problem" | "ask";
export interface NoticeCheck { title: string; status: CheckStatus; detail: string; basis: string }
export interface NoticeKind { id: string; name: string; s61: string; s25: string; days: number | null; daysBasis: string; guideId: string | null; form?: string; replyForm?: string }

/** `days` is the usual reply window when the notice states none; null means only the notice can say. */
export const KINDS: NoticeKind[] = [
  { id: "148A", name: "Show-cause before reopening", s61: "148A", s25: "281", days: null, daysBasis: "The reply period is whatever the notice states.", guideId: "148a" },
  { id: "148", name: "Reopening of assessment", s61: "148", s25: "280", days: null, daysBasis: "The return period is stated in the notice (up to three months).", guideId: null },
  { id: "139(9)", name: "Defective return", s61: "139(9)", s25: "263", days: 15, daysBasis: "15 days from intimation of the defect, unless extended on request.", guideId: "139-9" },
  { id: "143(2)", name: "Scrutiny selection", s61: "143(2)", s25: "270(8)", days: null, daysBasis: "Each questionnaire carries its own date.", guideId: "143-2" },
  { id: "142(1)", name: "Inquiry before assessment", s61: "142(1)", s25: "268", days: null, daysBasis: "The date is fixed in the notice.", guideId: null },
  { id: "245", name: "Refund to be set off against an old demand", s61: "245", s25: "438", days: 21, daysBasis: "21 days is the usual portal window for a s.245 response.", guideId: "245" },
  { id: "143(1)(a)", name: "Proposed adjustment to the return", s61: "143(1)(a)", s25: "270(1)", days: 30, daysBasis: "30 days from the intimation of the proposed adjustment.", guideId: "143-1" },
  { id: "143(1)", name: "Intimation after processing", s61: "143(1)", s25: "270(1)", days: 30, daysBasis: "30 days to pay a demand; a rectification can be filed later.", guideId: "143-1" },
  { id: "156", name: "Notice of demand", s61: "156", s25: "289", days: 30, daysBasis: "30 days from service of the demand, which is also the time to appeal the order.", guideId: null },
  { id: "270A", name: "Penalty for under-reporting", s61: "270A", s25: "439", days: null, daysBasis: "The hearing date is fixed in the notice.", guideId: null },
  { id: "133(6)", name: "Call for information", s61: "133(6)", s25: "252", days: null, daysBasis: "The date is fixed in the notice.", guideId: null },
  { id: "154", name: "Rectification", s61: "154", s25: "287", days: null, daysBasis: "The date is fixed in the notice.", guideId: null },
];

export interface NoticeAnalysis {
  tax: "income" | "gst";
  kind: NoticeKind | null;
  citedSection: string | null;
  citedAct: "1961" | "2025" | null;
  year: { label: string; incomeStartYear: number } | null;
  governingAct: "1961" | "2025" | null;
  din: string | null;
  noticeDate: string | null;
  amounts: number[];
  demand: number | null;
  reply: { dueOn: string | null; daysLeft: number | null; from: "stated" | "period" | "usual" | "none"; basis: string };
  checks: NoticeCheck[];
  evidence: string[];
  extracts: string[];
}

export const norm = (s: string) => s.replace(/\u00a0/g, " ").replace(/[\u2013\u2014]/g, "-").replace(/[ \t]+/g, " ");
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
export const DATE = `(?:\\d{1,2}[./-]\\d{1,2}[./-]\\d{4}|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}(?:st|nd|rd|th)?[ -]+(?:${MONTH})[ ,-]+\\d{4})`;

/** Day first, as every Indian notice writes it. An impossible date is null, never rolled over. */
export function parseDate(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  let y = 0, m = 0, d = 0;
  let x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (x) [y, m, d] = [+x[1], +x[2], +x[3]];
  else if ((x = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(s))) [d, m, y] = [+x[1], +x[2], +x[3]];
  else if ((x = new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?[ -]+(${MONTH})[ ,-]+(\\d{4})$`).exec(s))) {
    d = +x[1]; y = +x[3];
    m = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(x[2].slice(0, 3)) + 1;
  }
  const t = new Date(Date.UTC(y, m - 1, d));
  return y > 1990 && y < 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}
/** "4 January 2027": every date a person reads is written out, so day and month cannot be swapped. */
export const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const between = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

function findKind(t: string): { kind: NoticeKind; act: "1961" | "2025"; cited: string } | null {
  const says25 = /income[- ]tax act,? 2025/i.test(t);
  const lead = "(?:u\\/s\\.?|under section|section|sec\\.?|s\\.)\\s*";
  let best: { kind: NoticeKind; act: "1961" | "2025"; cited: string; at: number } | null = null;
  const consider = (kind: NoticeKind, sec: string, act: "1961" | "2025") => {
    const m = new RegExp(`${lead}${esc(sec).replace(/\\\(/g, "\\s*\\(")}(?![0-9A-Za-z])`, "i").exec(t);
    // The first section a notice names is the one it is issued under; later ones are recitals.
    if (m && (!best || m.index < best.at)) best = { kind, act, cited: sec, at: m.index };
  };
  for (const k of KINDS) consider(k, k.s61, "1961");
  // A bare 2025 number ("section 280") means something else in the 1961 Act, so it counts only when the notice names the 2025 Act.
  if (says25) for (const k of KINDS) if (k.id !== "143(1)(a)") consider(k, k.s25, "2025");
  return best;
}

function findYear(t: string) {
  const ay = /(?:assessment year|a\.?\s?y\.?)\s*[:-]?\s*(20\d{2})\s*-\s*(?:20)?(\d{2})\b/i.exec(t);
  if (ay && (Number(ay[1]) + 1) % 100 === Number(ay[2])) return { label: `AY ${ay[1]}-${ay[2]}`, incomeStartYear: Number(ay[1]) - 1 };
  const ty = /(?:tax year|t\.?\s?y\.?)\s*[:-]?\s*(20\d{2})\s*-\s*(?:20)?(\d{2})\b/i.exec(t);
  if (ty && (Number(ty[1]) + 1) % 100 === Number(ty[2])) return { label: `Tax Year ${ty[1]}-${ty[2]}`, incomeStartYear: Number(ty[1]) };
  return null;
}

export const money = (s: string) => Math.round(Number(s.replace(/,/g, "")));
export const AMOUNT = "(?:rs\\.?|inr|₹)\\s*([\\d,]+(?:\\.\\d{1,2})?)";

const EVIDENCE: Record<string, string[]> = {
  "143(1)(a)": ["The return as filed, with its computation", "Form 26AS and AIS for the year", "Proof of the item CPC proposes to change"],
  "143(1)": ["The intimation's two-column comparison", "Form 26AS and AIS for the year", "TDS certificates and challans for any credit not given"],
  "139(9)": ["The defect code and its description", "The corrected return in the right form", "Challan for any unpaid self-assessment tax"],
  "143(2)": ["Computation of income and financial statements", "Bank statements for all accounts", "Confirmations for loans, gifts and deposits", "AIS reconciliation, item by item"],
  "142(1)": ["Each document asked for, numbered to match the questionnaire", "Bank statements for all accounts", "Books and ledger extracts for the items raised"],
  "148A": ["The information the officer relied on (ask for it if it is not annexed)", "The original return and acknowledgement for that year", "Source of the transaction: sale deed, bank trail, broker statement or gift deed"],
  "148": ["The s.148A order and its annexures", "The original return for that year", "The return in response to the notice"],
  "245": ["The old demand order", "Proof it was paid, rectified, stayed or appealed", "Response already given on the portal's Outstanding Demand page"],
  "156": ["The assessment order the demand comes from", "Challans already paid", "Appeal or stay application, if filed"],
  "270A": ["The assessment order", "Explanation for each addition, with the disclosure already made in the return"],
  "133(6)": ["Exactly the information asked for, and nothing beyond it"],
  "154": ["The order or intimation to be corrected", "The record that shows the mistake"],
};

export function analyseNotice(raw: string, opts: { now?: Date; receivedOn?: string | null; returnFiledOn?: string | null } = {}): NoticeAnalysis {
  const t = norm(raw);
  const today = istDate(opts.now ?? new Date());
  const hit = findKind(t);
  const kind = hit?.kind ?? null;
  const year = findYear(t);
  const governingAct = year ? actForIncomeYear(year.incomeStartYear) : null;

  const rawDin = /\b(?:din|document identification (?:no\.?|number))\b[^A-Z0-9]{0,40}(?:notice no\.?\s*[:-]?\s*)?((?=[A-Z0-9/()\-]*\d)[A-Z0-9][A-Z0-9/()\-]{9,59})/i.exec(t)?.[1]?.replace(/[-/]+$/, "") ?? /\bITBA\/[A-Z0-9/()\-]{12,60}/i.exec(t)?.[0] ?? null;
  // "(…4411(1))" picks up the sentence's own bracket; "…4411(1)" does not. Keep brackets only while they pair.
  const din = rawDin && (rawDin.match(/\)/g)?.length ?? 0) > (rawDin.match(/\(/g)?.length ?? 0) ? rawDin.replace(/\)$/, "") : rawDin;
  const dm = new RegExp(`\\b(?:dated?|date of (?:notice|order|issue)|issued on)\\b\\s*[:-]?\\s*(${DATE})`, "i").exec(t);
  const noticeDate = dm ? parseDate(dm[1]) : null;

  const amounts = [...new Set([...t.matchAll(new RegExp(AMOUNT, "gi"))].map((m) => money(m[1])).filter((n) => n > 0))].slice(0, 20);
  const dem = new RegExp(`(?:demand|payable|escaped|proposed adjustment|outstanding)[^.\\n]{0,80}?${AMOUNT}`, "i").exec(t);
  const demand = dem ? money(dem[1]) : null;

  // ── The clock ──
  const served = opts.receivedOn && parseDate(opts.receivedOn) ? opts.receivedOn : noticeDate;
  let reply: NoticeAnalysis["reply"] = { dueOn: null, daysLeft: null, from: "none", basis: kind?.daysBasis ?? "The notice states no date that could be read." };
  const stated = new RegExp(`(?:on or before|not later than|latest by|by|due date(?: of (?:response|compliance))?|respond by|compliance date|hearing (?:on|date))\\s*[:-]?\\s*(${DATE})`, "i").exec(t);
  const span = /within\s+(?:a period of\s+)?(\d{1,3})\s*(?:\([a-z -]+\)\s*)?days/i.exec(t);
  const statedIso = stated ? parseDate(stated[1]) : null;
  const set = (dueOn: string, from: "stated" | "period" | "usual", basis: string) => { reply = { dueOn, daysLeft: between(today, dueOn), from, basis }; };
  if (statedIso && (!noticeDate || statedIso >= noticeDate)) set(statedIso, "stated", `The notice says "${stated![0].trim()}".`);
  else if (span && served) set(addDays(served, Number(span[1])), "period", `The notice says "${span[0].trim()}", counted from ${longDate(served)}${opts.receivedOn ? " (the date you received it)" : " (the notice date; enter the date you received it if later)"}.`);
  else if (kind?.days && served) set(addDays(served, kind.days), "usual", `${kind.daysBasis} Counted from ${longDate(served)}. The notice itself states no date that could be read, so confirm this in e-Proceedings.`);

  // ── What is on, or missing from, the face of the notice ──
  const checks: NoticeCheck[] = [];
  const add = (title: string, status: CheckStatus, detail: string, basis: string) => checks.push({ title, status, detail, basis });

  if (din) add("Document Identification Number", "ask", `${din} is printed on it. Confirm it on the portal under "Authenticate Notice/Order issued by ITD" before you do anything else; a genuine notice authenticates in seconds.`, "CBDT Circular 19/2019");
  else add("Document Identification Number", "problem", "No DIN could be read. First rule out a fake: check e-Proceedings and \"Authenticate Notice/Order\". If it is genuine and carries no DIN anywhere, record the objection. A mere mistake in quoting a DIN no longer invalidates an assessment: s.292BA, inserted by the Finance Act 2026 with effect from 1 October 2019.", "CBDT Circular 19/2019; s.292BA");

  if (governingAct && hit && year) {
    const wrong = hit.act !== governingAct;
    add("The right Act", wrong ? "problem" : "ok", wrong
      ? `${year.label} is governed by the Income-tax Act, ${governingAct}, but the notice is issued under a ${hit.act} Act section (${hit.cited}). Raise it as a preliminary objection and reply on merits as well.`
      : `${year.label} is governed by the Income-tax Act, ${governingAct}, and the notice cites it correctly.`, "Income-tax Act, 2025, s.536");
  } else if (!year) add("The year", "problem", "No assessment year or tax year could be read. Every limitation and every rate depends on it, so find it before replying.", "Read from the notice");

  if (year && noticeDate && (kind?.id === "148A" || kind?.id === "148") && governingAct === "1961") {
    const extra = kind.id === "148" ? 3 : 0; // s.149: three years for the show-cause, three years and three months for the notice
    const rule = kind.id === "148" ? "s.149(1)" : "s.149(2)";
    const end = (yrs: number) => { const y = year.incomeStartYear + 2 + yrs; return extra ? `${y}-06-30` : `${y}-03-31`; };
    if (noticeDate > end(5)) add("Time limit for reopening", "problem", `The outer limit for ${year.label} was ${longDate(end(5))}; the notice is dated ${longDate(noticeDate)}. This goes first in the reply.`, `${rule}, as amended from 1 September 2024`);
    else if (noticeDate > end(3)) add("Time limit for reopening", "ask", `The ordinary limit for ${year.label} was ${longDate(end(3))}. After that it needs material showing escaped income of ₹50 lakh or more.${demand ? ` The figure read from the notice is ₹${demand.toLocaleString("en-IN")}.` : ""} Check that the notice says so, and whose approval it carries.`, `${rule}(b); s.151`);
    else add("Time limit for reopening", "ok", `Within the ordinary limit for ${year.label} (${longDate(end(3))}).`, `${rule}(a)`);
    if (kind.id === "148A" && !/annex|enclos|attach|as (?:under|below|follows)|following information|details? (?:is|are) (?:given|as)/i.test(t) && amounts.length === 0) add("The information relied on", "problem", "The notice does not appear to set out or annex the information it relies on. The show-cause must be accompanied by it, so ask for it in writing and reserve your reply on merits.", "s.148A(1)");
  }
  if (kind?.id === "143(2)" && noticeDate) {
    const filed = opts.returnFiledOn && parseDate(opts.returnFiledOn);
    if (filed) {
      const fy = Number(filed.slice(0, 4)) + (filed.slice(5) >= "04-01" ? 1 : 0);
      const limit = `${fy}-06-30`;
      const served143 = opts.receivedOn || noticeDate;
      add("Time limit for scrutiny", served143 > limit ? "problem" : "ok", served143 > limit
        ? `The return was filed on ${longDate(filed)}, so the notice had to be served by ${longDate(limit)}. It came on ${longDate(served143)}.`
        : `Served by ${longDate(limit)}, three months after the end of the financial year in which the return was filed.`, "Proviso to s.143(2)");
    } else add("Time limit for scrutiny", "ask", "Enter the date you filed the return: a scrutiny notice must be served within three months of the end of the financial year in which it was filed.", "Proviso to s.143(2)");
  }
  if (reply.dueOn && reply.daysLeft !== null) {
    if (reply.daysLeft < 0) add("The reply date", "problem", `It passed ${-reply.daysLeft} day(s) ago. Reply now with a request to condone the delay; for an unanswered notice the officer can decide on the material available.`, "s.144");
    else if (reply.daysLeft <= 5) add("The reply date", "ask", `${reply.daysLeft} day(s) left. If the papers are not ready, ask for time through e-Proceedings before the date, not after it.`, "e-Proceedings");
  }

  const extracts = t.split(/\n|(?<=[a-z]{4}[.;]|[a-z]{4}\))\s+(?=[A-Z(])/).map((l) => l.trim())
    .filter((l) => l.length > 25 && l.length < 420 && (new RegExp(AMOUNT, "i").test(l) || /mismatch|not offered|undisclosed|unexplained|disallow|defect|not furnished|explain|high value|sft|cash deposit|escaped/i.test(l))).slice(0, 8);

  return { tax: "income", kind, citedSection: hit?.cited ?? null, citedAct: hit?.act ?? null, year, governingAct, din, noticeDate, amounts, demand, reply, checks, evidence: kind ? EVIDENCE[kind.id] ?? [] : [], extracts };
}

export interface NoticeIssue { point: string; quote: string }

/** Keep only model output that quotes the notice word for word. A point with no real quote behind it is dropped. */
export function groundedIssues(raw: unknown, sourceText: string): NoticeIssue[] {
  const flat = (s: string) => norm(s).replace(/\s+/g, " ").trim().toLowerCase();
  const hay = flat(sourceText);
  const list = raw && typeof raw === "object" && Array.isArray((raw as { issues?: unknown }).issues) ? (raw as { issues: unknown[] }).issues : [];
  const out: NoticeIssue[] = [];
  for (const it of list) {
    const o = it as { point?: unknown; quote?: unknown };
    const quote = typeof o?.quote === "string" ? o.quote.trim() : "";
    const point = typeof o?.point === "string" ? o.point.trim() : "";
    if (point && quote.length >= 12 && hay.includes(flat(quote))) out.push({ point: point.slice(0, 300), quote: quote.slice(0, 400) });
    if (out.length === 8) break;
  }
  return out;
}

/** The reply, with every known fact filled in and every unknown left in [BRACKETS] for the signatory. */
export function draftReply(a: NoticeAnalysis, issues: NoticeIssue[], facts: { name?: string; pan?: string; explanation?: string } = {}): string | null {
  if (!a.kind) return null;
  const sec = a.citedSection ?? a.kind.s61;
  const act = a.governingAct ?? a.citedAct ?? "1961";
  const yr = a.year?.label ?? "[ASSESSMENT / TAX YEAR]";
  const objections = a.checks.filter((c) => c.status === "problem" && c.title !== "The reply date" && c.title !== "The year");
  const points = issues.length ? issues.map((i) => i.quote) : a.extracts;
  const L: string[] = [];
  L.push(`Subject: Reply to notice under section ${sec} of the Income-tax Act, ${act} — ${yr}${a.din ? `, DIN ${a.din}` : ""}`, "");
  L.push(`Name: ${facts.name?.trim() || "[NAME]"}`, `PAN: ${facts.pan?.trim().toUpperCase() || "[PAN]"}`, `Notice dated: ${a.noticeDate ? longDate(a.noticeDate) : "[DATE OF NOTICE]"}`, "");
  L.push("Sir/Madam,", "", "1. This reply is filed within the time allowed, without prejudice to the contentions below.", "");
  let n = 2;
  if (objections.length) {
    L.push(`${n}. Preliminary objections:`);
    objections.forEach((o, i) => L.push(`   (${String.fromCharCode(97 + i)}) ${o.title}: ${objectionText(o, a)} [${o.basis}]`));
    L.push("");
    n++;
  }
  L.push(`${n}. On the points raised:`);
  if (points.length) points.forEach((p, i) => L.push(`   ${n}.${i + 1} The notice states: "${p}"`, "        Reply: [STATE THE FACTS, AND NAME THE DOCUMENT THAT PROVES THEM]"));
  else L.push(`   ${n}.1 [STATE EACH POINT THE NOTICE RAISES, AND YOUR ANSWER TO IT]`);
  L.push("");
  n++;
  if (facts.explanation?.trim()) { L.push(`${n}. ${facts.explanation.trim()}`, ""); n++; }
  L.push(`${n}. It is prayed that ${prayer(a.kind.id)} If any adverse view is proposed, an opportunity of hearing by video conference is requested before any order is passed.`, "");
  L.push("Enclosures:", ...a.evidence.map((e, i) => `${i + 1}. ${e}`), "", "[AUTHORITIES: add only decisions you have opened and read. Verify each one before filing.]", "", "[SIGNATURE]", "[DATE]");
  return L.join("\n");
}

function objectionText(c: NoticeCheck, a: NoticeAnalysis): string {
  if (c.title === "Document Identification Number") return "the notice as served carries no Document Identification Number. A copy bearing the DIN is requested.";
  if (c.title === "The right Act") return `the notice is issued under section ${a.citedSection} of the ${a.citedAct} Act, whereas ${a.year?.label} is governed by the Income-tax Act, ${a.governingAct}.`;
  if (c.title === "The information relied on") return "the information relied upon has not been supplied with the notice. It is requested, and the right to reply on merits after receiving it is reserved.";
  if (c.title.startsWith("Time limit")) return c.detail.replace(" This goes first in the reply.", " The notice is therefore barred by limitation.");
  return c.detail;
}

function prayer(id: string): string {
  switch (id) {
    case "139(9)": return "the defect be treated as cured and the return as valid from its original date.";
    case "148A": return "the proposal to reopen the assessment be dropped.";
    case "245": return "the proposed set-off not be made and the refund be released.";
    case "143(1)":
    case "143(1)(a)": return "the adjustment be dropped and the return processed as filed.";
    case "156": return "recovery of the demand be kept in abeyance until the matter is decided.";
    case "270A": return "the penalty proceedings be dropped.";
    default: return "this reply be taken on record and the proceedings closed on the material furnished.";
  }
}

export const guideFor = (a: NoticeAnalysis) => NOTICES.find((n) => n.id === a.kind?.guideId) ?? null;
