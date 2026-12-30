/**
 * THE LETTERS A NOTICE CAN CALL FOR, not only the reply: more time, a correction,
 * a stay of the demand, an appeal. Offered only where the law gives that step for
 * that notice, under the Act that governs the year.
 *
 * Same rule as the reply: what is known is filled in, what is not is left in
 * [BRACKETS], and no case is ever cited.
 *
 * Section numbers checked 30 December 2026: appeal 246A/249 is 357/358 of the
 * 2025 Act and Form 35 is Form 99; stay 220(6) is 411(12); correction 154 is 287.
 * The 20% that usually brings a stay is a CBDT instruction, not a section.
 */
import { draftReply, longDate, type NoticeAnalysis, type NoticeIssue } from "./noticeRoom";

export type LetterId = "reply" | "time" | "rectify" | "stay" | "appeal";
export interface Letter { id: LetterId; label: string; when: string }
export interface Facts { name?: string; pan?: string; gstin?: string; explanation?: string }

export function lettersFor(a: NoticeAnalysis): Letter[] {
  const id = a.kind?.id; if (!id) return [];
  const out: Letter[] = [];
  if (a.tax === "gst") {
    if (id !== "DRC-07" && id !== "GSTR-3A") out.push({ id: "reply", label: `Reply (${a.kind!.replyForm})`, when: "Answers each point, with your objections first." });
    if (["DRC-01", "DRC-01A", "ASMT-10", "ADT-01", "RFD-08", "REG-17"].includes(id)) out.push({ id: "time", label: "Ask for more time", when: "Send it before the date, not after." });
    if (id === "DRC-07") out.push({ id: "appeal", label: "Appeal: facts and grounds", when: "Within three months of the order." }, { id: "rectify", label: "Correct an error in the order", when: "Where the mistake shows on the record itself." });
    return out;
  }
  out.push({ id: "reply", label: "Reply", when: "Answers each point, with your objections first." });
  if (!["156", "143(1)", "154"].includes(id)) out.push({ id: "time", label: "Ask for more time", when: "Send it before the date, not after." });
  if (["143(1)", "156", "154"].includes(id)) out.push({ id: "rectify", label: "Correct a mistake", when: "Where the mistake shows on the record itself, such as TDS not credited." });
  if (["156", "143(1)"].includes(id)) out.push({ id: "appeal", label: "Appeal: facts and grounds", when: "Within 30 days of the demand or order." }, { id: "stay", label: "Stay the demand", when: "Once the appeal is filed, so recovery waits." });
  return out;
}

const act = (a: NoticeAnalysis) => a.governingAct ?? a.citedAct ?? "1961";
const by = (a: NoticeAnalysis, old: string, now: string) => (act(a) === "2025" ? now : old);
const rs = (n: number | null) => (n ? `Rs. ${n.toLocaleString("en-IN")}` : "Rs. [AMOUNT]");
const dated = (a: NoticeAnalysis) => (a.noticeDate ? longDate(a.noticeDate) : "[DATE]");
const sign = ["", "Yours faithfully,", "", "[SIGNATURE]", "[NAME AND CAPACITY]", "[DATE]"];

function top(a: NoticeAnalysis, f: Facts, subject: string): string[] {
  const g = (a as { gstin?: string | null }).gstin;
  return ["To", a.tax === "gst" ? "The Proper Officer" : "The Assessing Officer", "[OFFICE AND ADDRESS]", "", `Subject: ${subject}`, "", `Name: ${f.name?.trim() || "[NAME]"}`,
    a.tax === "gst" ? `GSTIN: ${f.gstin?.trim().toUpperCase() || g || "[GSTIN]"}` : `PAN: ${f.pan?.trim().toUpperCase() || "[PAN]"}`,
    `${a.tax === "gst" ? "Period" : "Year"}: ${a.year?.label ?? "[YEAR]"}`, `Reference: ${a.din ?? "[REFERENCE NUMBER]"}, dated ${dated(a)}`, "", "Sir/Madam,", ""];
}
const objections = (a: NoticeAnalysis) => a.checks.filter((c) => c.status === "problem" && !["The reply date", "The year", "Reference number"].includes(c.title));
const say = (d: string) => d.replace(" This goes first in the reply.", " It is therefore barred by limitation.").replace(/ (?:This year's date was extended|Look for the same notice).*$/, "");

function gstReply(a: NoticeAnalysis, issues: NoticeIssue[], f: Facts): string {
  const k = a.kind!, L = top(a, f, `Reply in ${k.replyForm} to ${k.form}${a.citedSection ? ` under section ${a.citedSection.replace(/^rule /, "rule ")}` : ""}`.replace("section rule", "rule")), ob = objections(a), pts = issues.length ? issues.map((i) => i.quote) : a.extracts; let n = 1;
  L.push(`${n++}. This reply is filed within the time allowed, without prejudice to the contentions below.`, "");
  if (ob.length) { L.push(`${n}. Preliminary objections:`); ob.forEach((o, i) => L.push(`   (${String.fromCharCode(97 + i)}) ${o.title}: ${say(o.detail)} [${o.basis}]`)); L.push(""); n++; }
  L.push(`${n}. On the points raised:`);
  if (pts.length) pts.forEach((p, i) => L.push(`   ${n}.${i + 1} The notice states: "${p}"`, "        Reply: [STATE THE FACTS, AND NAME THE DOCUMENT THAT PROVES THEM]"));
  else L.push(`   ${n}.1 [STATE EACH POINT THE NOTICE RAISES, AND YOUR ANSWER TO IT]`);
  L.push(""); n++;
  if (f.explanation?.trim()) L.push(`${n++}. ${f.explanation.trim()}`, "");
  if (["DRC-01", "DRC-01A", "DRC-01B", "ASMT-10"].includes(k.id)) L.push(`${n++}. [IF ANY PART IS ACCEPTED: Rs. ____ with interest has been paid by DRC-03 dated ____ . OTHERWISE DELETE THIS LINE]`, "");
  const pray: Record<string, string> = { "REG-17": "the proposal to cancel the registration be dropped and any suspension be lifted.", "REG-03": "the registration be granted.", "RFD-08": "the refund be sanctioned with interest where due.", "ADT-01": "the records listed below be taken on record." };
  L.push(`${n}. It is prayed that ${pray[k.id] ?? "the proceedings be dropped."}${["DRC-01", "RFD-08", "REG-17"].includes(k.id) ? " A personal hearing is requested before any adverse order is passed, as section 75(4) or the relevant rule provides." : ""}`, "", "Enclosures:", ...a.evidence.map((e, i) => `${i + 1}. ${e}`), "", "[AUTHORITIES: add only decisions you have opened and read. Verify each one before filing.]", ...sign);
  return L.join("\n");
}

function time(a: NoticeAnalysis, f: Facts): string {
  return [...top(a, f, `Request for more time to reply to ${a.tax === "gst" ? a.kind!.form : `the notice under section ${a.citedSection}`}`),
    `1. The notice above asks for a reply by ${a.reply.dueOn ? longDate(a.reply.dueOn) : "[DATE]"}.`, "",
    "2. The reply needs papers that are still being collected: [NAME THE PAPERS, AND WHO HOLDS THEM]. [ANY OTHER REASON, SUCH AS ILLNESS OR AN AUDIT IN PROGRESS]", "",
    "3. Time until [NEW DATE] is requested. This is the [FIRST / SECOND / THIRD] such request.", "",
    a.tax === "gst" ? "4. Section 75(5) of the CGST Act allows time on sufficient cause, up to three times in one proceeding. If the request cannot be granted, a hearing is asked for before any order is passed." : "4. The delay causes no loss to the revenue. If the request cannot be granted, a hearing by video conference is asked for before any order is passed.", ...sign].join("\n");
}

function rectify(a: NoticeAnalysis, f: Facts): string {
  const law = a.tax === "gst" ? "section 161 of the CGST Act, 2017" : `section ${by(a, "154", "287")} of the Income-tax Act, ${act(a)}`;
  return [...top(a, f, `Application under ${law} to correct a mistake apparent from the record`),
    `1. The ${a.tax === "gst" ? "order" : "order or intimation"} above ${a.demand ? `raises a demand of ${rs(a.demand)}` : "contains the mistake set out below"}.`, "",
    "2. The mistake is: [SAY WHAT IS WRONG IN ONE SENTENCE. EXAMPLE: TDS of Rs. ____ shown in Form 26AS for this year was not credited]", "",
    "3. It is apparent from the record because: [NAME THE DOCUMENT ALREADY WITH THE DEPARTMENT, AND THE PAGE OR ROW]", "",
    "4. The correct figures are:", "   As per the order: [FIGURE]", "   As per the record: [FIGURE]", "   Difference: [FIGURE]", "",
    `5. It is prayed that the mistake be corrected, the demand be revised, and any refund be released.${a.tax === "gst" ? " Section 161 allows three months from the order to bring the error to notice." : " The law gives six months from the end of the month of this application to decide it."}`, "",
    "Enclosures:", "1. The order or intimation", "2. The record that shows the mistake", ...sign].join("\n");
}

function stay(a: NoticeAnalysis, f: Facts): string {
  const sec = by(a, "220(6)", "411(12)");
  return [...top(a, f, `Application under section ${sec} of the Income-tax Act, ${act(a)} not to be treated as in default`),
    `1. A demand of ${rs(a.demand)} was raised by the notice above.`, "", `2. An appeal was filed on [DATE], acknowledgement [NUMBER], in ${by(a, "Form 35", "Form 99")}. The amount in dispute is Rs. [AMOUNT].`, "",
    "3. The demand should be stayed because:", "   (a) Merits: [THE STRONGEST GROUND OF APPEAL, IN TWO SENTENCES]", "   (b) Hardship: [WHAT PAYMENT NOW WOULD DO, WITH THE BANK BALANCE OR ACCOUNTS THAT SHOW IT]", "   (c) No risk to recovery: [ASSETS, REGULAR FILING RECORD]", "",
    "4. [CHOOSE ONE] 20% of the disputed demand, Rs. ____, was paid on ____ , and a stay of the balance until the appeal is decided is requested. / A stay without payment is requested, for the reasons above. The usual 20% is an administrative instruction (CBDT memoranda of 29 February 2016 and 31 July 2017), and the officer may refer the matter to the Principal Commissioner for a lower amount.", "",
    "5. It is prayed that recovery be held until the appeal is decided, and that no refund be adjusted meanwhile.", "", "Enclosures:", "1. Notice of demand and the order", "2. Appeal and its acknowledgement", "3. Bank statements or accounts that show hardship", "4. Challan, if any part was paid", ...sign].join("\n");
}

function appeal(a: NoticeAnalysis, issues: NoticeIssue[], f: Facts): string {
  const g = a.tax === "gst", ob = objections(a), pts = issues.length ? issues.map((i) => i.quote) : a.extracts; let n = 1;
  const L = [g ? "STATEMENT OF FACTS AND GROUNDS OF APPEAL, FORM APL-01" : `STATEMENT OF FACTS AND GROUNDS OF APPEAL, ${by(a, "FORM 35", "FORM 99")}`, "",
    g ? "Before the Appellate Authority, under section 107 of the CGST Act, 2017" : `Before the Commissioner of Income-tax (Appeals), under section ${by(a, "246A", "357")} of the Income-tax Act, ${act(a)}`, "",
    `Appellant: ${f.name?.trim() || "[NAME]"}`, g ? `GSTIN: ${f.gstin?.trim().toUpperCase() || (a as { gstin?: string | null }).gstin || "[GSTIN]"}` : `PAN: ${f.pan?.trim().toUpperCase() || "[PAN]"}`, `${g ? "Period" : "Year"}: ${a.year?.label ?? "[YEAR]"}`, `Order appealed: ${a.din ?? "[REFERENCE NUMBER]"}, dated ${dated(a)}, served on [DATE OF SERVICE]`, `Demand: ${rs(a.demand)}`, "",
    "STATEMENT OF FACTS", "", "1. [WHO THE APPELLANT IS AND WHAT THEY DO, IN TWO SENTENCES]", "2. [WHAT WAS FILED FOR THE YEAR, AND WHEN]", `3. The proceedings: [NOTICE, REPLY, HEARING, ORDER, EACH WITH ITS DATE]`, "4. The order: [WHAT WAS ADDED, REFUSED OR DEMANDED, AND THE REASON IT GIVES]", ...(f.explanation?.trim() ? [`5. ${f.explanation.trim()}`] : []), "", "GROUNDS OF APPEAL", ""];
  ob.forEach((o) => L.push(`${n++}. ${o.title}: ${say(o.detail)} [${o.basis}]`));
  if (pts.length) pts.forEach((p) => L.push(`${n++}. The order erred in stating: "${p}" [SAY WHY, AND NAME THE DOCUMENT THAT SHOWS IT]`)); else L.push(`${n++}. [ONE GROUND FOR EACH ADDITION OR DEMAND, WITH THE DOCUMENT THAT ANSWERS IT]`);
  L.push(`${n++}. The order was passed without considering [REPLY OR DOCUMENT IGNORED]. [DELETE IF NOT SO]`, `${n++}. The appellant asks to add, amend or withdraw any ground at or before the hearing.`, "", "PRAYER", "", `The ${g ? "demand of tax, interest and penalty" : "addition and the demand"} be deleted, and any other relief that is just be granted.`, "",
    "BEFORE YOU FILE", "", ...(g ? ["Pay the admitted tax in full, and 10% of the disputed tax up to the cap in section 107(6).", "Time: three months from communication. The authority can allow one month more, and no longer."] : ["Pay the tax on the income you returned yourself: the appeal is not heard without it.", `Time: 30 days from service of the demand or order. If it has passed, attach a request to condone the delay with the reason and proof.`]),
    "", "[AUTHORITIES: add only decisions you have opened and read. Verify each one before filing.]", "", "[SIGNATURE]", "[DATE]");
  return L.join("\n");
}

export function writeLetter(id: LetterId, a: NoticeAnalysis, issues: NoticeIssue[], f: Facts = {}): string | null {
  if (!lettersFor(a).some((l) => l.id === id)) return null;
  if (id === "reply") return a.tax === "gst" ? gstReply(a, issues, f) : draftReply(a, issues, f);
  return id === "time" ? time(a, f) : id === "rectify" ? rectify(a, f) : id === "stay" ? stay(a, f) : appeal(a, issues, f);
}
