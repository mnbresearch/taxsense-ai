/**
 * ── WHAT IS DUE, FOR WHOM, AND WHEN ─────────────────────────────────────────
 *
 * Due dates worked out from the rules instead of kept as a list, so they do not
 * run out and every month and quarter is there. A person or a client says what
 * applies to them, and gets only that.
 *
 * Dates are the ones the law prints. Where a last date is a holiday the
 * income-tax side usually allows the next working day; the GST portal does not
 * wait, so nothing is moved here. An extension goes in EXTENDED, with the
 * notification that made it, and every calendar, email and board follows.
 *
 * Pure: no network, no React.
 */
export const APPLIES = {
  "itr": { name: "Salary or other income", about: "Income tax return, no business" },
  "advance-tax": { name: "Advance tax", about: "Tax left after TDS is ₹10,000 or more" },
  "presumptive": { name: "Presumptive business", about: "Sections 44AD and 44ADA: one instalment, return by 31 August" },
  "business": { name: "Business, no tax audit", about: "Return by 31 August" },
  "audit": { name: "Tax audit", about: "Report, then the return" },
  "transfer-pricing": { name: "Transfer pricing", about: "Dealings with related parties abroad" },
  "tds": { name: "Deducts TDS", about: "Monthly deposit, quarterly statement, certificates" },
  "tcs": { name: "Collects TCS", about: "Monthly deposit, quarterly statement, certificates" },
  "gst-monthly": { name: "GST, monthly", about: "GSTR-1 and GSTR-3B every month" },
  "gst-quarterly": { name: "GST, quarterly (QRMP)", about: "Pay monthly, file quarterly" },
  "gst-composition": { name: "GST composition", about: "CMP-08 and GSTR-4" },
  "exporter": { name: "Exports without paying GST", about: "Letter of undertaking, each year" },
  "payroll": { name: "PF and ESI", about: "By the 15th of the next month" },
  "company": { name: "Company", about: "Registrar of Companies forms" },
  "llp": { name: "LLP", about: "Forms 8 and 11" },
} as const;
export type Applies = keyof typeof APPLIES;
export const isApplies = (x: unknown): x is Applies => typeof x === "string" && Object.prototype.hasOwnProperty.call(APPLIES, x);
export const cleanApplies = (x: unknown): Applies[] => (Array.isArray(x) ? [...new Set(x.filter(isApplies))] : typeof x === "string" ? cleanApplies(x.split(",").map((t) => t.trim())) : []);

/** Usual sets, so nobody has to tick fifteen boxes. */
export const PRESETS: { id: string; name: string; applies: Applies[] }[] = [
  { id: "salaried", name: "Salaried person", applies: ["itr"] },
  { id: "freelancer", name: "Freelancer or doctor", applies: ["presumptive"] },
  { id: "shop", name: "Small business with GST", applies: ["business", "advance-tax", "tds", "gst-quarterly"] },
  { id: "company", name: "Private company", applies: ["audit", "advance-tax", "tds", "gst-monthly", "payroll", "company"] },
  { id: "llp", name: "LLP or firm", applies: ["audit", "advance-tax", "tds", "gst-monthly", "llp"] },
];

export interface Due {
  /** Stable for the same filing and period, whatever the date becomes. */
  key: string;
  /** yyyy-mm-dd, in India. */
  date: string;
  title: string;
  detail: string;
  law: string;
  applies: Applies;
  /** The date the law first gave, when it has been extended. */
  was?: string;
}

/** Dates moved by a notification or circular. */
export const EXTENDED: Record<string, { date: string; by: string }> = {
  "audit-report-2025": { date: "2026-10-21", by: "extended by CBDT from 30 September" },
  "itr-audit-2025": { date: "2026-11-21", by: "extended by CBDT from 31 October" },
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const p2 = (n: number) => String(n).padStart(2, "0");
/** m may run past 11: the year follows. */
const at = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y, m, d)); return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())}`; };
const fyName = (y: number) => `${y}-${p2((y + 1) % 100)}`;
const QUARTERS = ["April to June", "July to September", "October to December", "January to March"];
/** GSTR-3B of a quarterly filer falls on the 22nd in these states, and on the 24th in the rest. */
const GROUP_X = ["22", "23", "24", "25", "26", "27", "29", "30", "31", "32", "33", "34", "35", "36", "37", "28"];
export const quarterlyDay = (state?: string | null) => (state ? (GROUP_X.includes(state.slice(0, 2)) ? 22 : 24) : null);

/** Everything a financial year's work gives rise to. `y` is the April it starts in. */
function yearOf(y: number, state?: string | null): Due[] {
  const out: Due[] = [], fy = fyName(y), newAct = y >= 2026, year = newAct ? `tax year ${fy}` : `FY ${fy}`;
  const add = (applies: Applies, key: string, date: string, title: string, detail: string, law: string) => { const x = EXTENDED[key]; out.push({ key, date: x?.date ?? date, title, detail: x ? `${detail} Date ${x.by}.` : detail, law, applies, ...(x ? { was: date } : {}) }); };

  for (const a of ["advance-tax", "presumptive"] as const) {
    if (a === "advance-tax") [[5, 15, "15%"], [8, 15, "45%"], [11, 15, "75%"]].forEach(([m, d, pc], i) => add(a, `advance-${y}-q${i + 1}`, at(y, m as number, d as number), `Advance tax, ${pc} for ${year}`, `Pay so that ${pc} of the year's estimated tax is in. Interest runs on a shortfall.`, newAct ? "Income-tax Act, 2025, s.408" : "Income-tax Act, 1961, s.211"));
    add(a, a === "presumptive" ? `advance-${y}-one` : `advance-${y}-q4`, at(y, 14, 15), `Advance tax, 100% for ${year}`, a === "presumptive" ? "The whole year's advance tax in one payment." : "The last instalment: all of the year's estimated tax.", newAct ? "Income-tax Act, 2025, s.408" : "Income-tax Act, 1961, s.211");
  }
  const R = newAct ? "Income-tax Act, 2025, s.263" : "Income-tax Act, 1961, s.139", late = (a: Applies) => {
    add(a, `itr-belated-${y}`, at(y + 1, 11, 31), `Last day for a late return, ${year}`, "After this only an updated return is possible. Correcting a return already filed is free until this date and carries a fee from 1 January to 31 March.", R);
    add(a, `itr-revised-${y}`, at(y + 2, 2, 31), `Last day to correct the return, ${year}`, "A revised return filed after 31 December carries a fee.", R);
  };
  add("itr", `itr-${y}`, at(y + 1, 6, 31), `Income tax return, ${year}`, "ITR-1 and ITR-2. A late fee follows, and some losses can no longer be carried forward.", R);
  for (const a of ["business", "presumptive"] as const) add(a, `itr-business-${y}`, at(y + 1, 7, 31), `Income tax return, ${year}`, "ITR-3 and ITR-4 where no tax audit is needed.", R);
  add("audit", `audit-report-${y}`, at(y + 1, 8, 30), `Tax audit report, ${year}`, "The accountant uploads it and you accept it on the portal.", newAct ? "Income-tax Act, 2025, s.63" : "Income-tax Act, 1961, s.44AB");
  add("audit", `itr-audit-${y}`, at(y + 1, 9, 31), `Income tax return, ${year}, audited`, "Companies, and anyone whose accounts are audited.", R);
  add("transfer-pricing", `tp-report-${y}`, at(y + 1, 9, 31), `Transfer pricing report, ${year}`, "The accountant's report on dealings with associated enterprises.", newAct ? "Income-tax Act, 2025, s.172" : "Income-tax Act, 1961, s.92E");
  add("transfer-pricing", `itr-tp-${y}`, at(y + 1, 10, 30), `Income tax return, ${year}, transfer pricing`, "For those who file a transfer pricing report.", R);
  for (const a of ["itr", "business", "presumptive", "audit"] as const) late(a);

  for (let i = 0; i < 12; i++) {
    const m = 3 + i, month = `${MONTHS[m % 12]} ${m > 11 ? y + 1 : y}`, id = at(y, m, 1).slice(0, 7), q = Math.floor(i / 3), lastOfQ = i % 3 === 2, next = (d: number) => at(y, m + 1, d);
    add("tds", `tds-pay-${id}`, i === 11 ? at(y + 1, 3, 30) : next(7), `Deposit TDS for ${month}`, i === 11 ? "Tax deducted in March may be deposited until 30 April." : "Interest of 1.5% a month runs from the day it was deducted.", newAct ? "Income-tax Rules, 2026, r.218" : "Income-tax Rules, 1962, r.30");
    add("tcs", `tcs-pay-${id}`, next(7), `Deposit TCS for ${month}`, i === 11 ? "Tax collected from buyers. The extra time to 30 April is for TDS; do not count on it for TCS." : "Tax collected from buyers.", newAct ? "Income-tax Rules, 2026, r.218" : "Income-tax Rules, 1962, r.37CA");
    add("gst-monthly", `gstr1-${id}`, next(11), `GSTR-1 for ${month}`, "Sales, so that your customers get their credit.", "CGST Act, s.37 and r.59");
    add("gst-monthly", `gstr3b-${id}`, next(20), `GSTR-3B for ${month}`, "The return and the payment. Interest of 18% a year runs on tax paid late.", "CGST Act, s.39 and r.61");
    if (!lastOfQ) {
      add("gst-quarterly", `iff-${id}`, next(13), `Invoices for ${month} (IFF)`, "Optional: puts this month's business sales before your customers now, not at the quarter's end.", "CGST Rules, r.59(2)");
      add("gst-quarterly", `pmt06-${id}`, next(25), `Pay GST for ${month} (PMT-06)`, "By the fixed sum the portal shows, or your own working.", "CGST Rules, r.61A");
    } else {
      const day = quarterlyDay(state), span = `${QUARTERS[q]} ${m > 11 ? y + 1 : y}`;
      add("gst-quarterly", `gstr1q-${y}-q${q + 1}`, next(13), `GSTR-1 for ${span}`, "Sales for the quarter, less what you sent month by month.", "CGST Act, s.37 and r.59");
      add("gst-quarterly", `gstr3bq-${y}-q${q + 1}`, next(day ?? 22), `GSTR-3B for ${span}`, day ? "The quarter's return and the balance of tax." : "The quarter's return. The 22nd in the south and west, with Madhya Pradesh and Chhattisgarh; the 24th in the other states.", "CGST Act, s.39 and r.61");
      add("gst-composition", `cmp08-${y}-q${q + 1}`, next(18), `CMP-08 for ${span}`, "The quarter's composition tax.", "CGST Rules, r.62");
      for (const [a, form, r] of [["tds", newAct ? "Forms 138, 140 and 144" : "Forms 24Q, 26Q and 27Q", newAct ? "Income-tax Rules, 2026, r.219" : "Income-tax Rules, 1962, r.31A"], ["tcs", newAct ? "Form 143" : "Form 27EQ", newAct ? "Income-tax Rules, 2026, r.219" : "Income-tax Rules, 1962, r.31AA"]] as const) {
        const old = a === "tcs" && !newAct, d = [old ? at(y, 6, 15) : at(y, 6, 31), old ? at(y, 9, 15) : at(y, 9, 31), old ? at(y + 1, 0, 15) : at(y + 1, 0, 31), old ? at(y + 1, 4, 15) : at(y + 1, 4, 31)][q];
        add(a, `${a}-return-${y}-q${q + 1}`, d, `${a.toUpperCase()} statement for ${span}`, `${form}. ₹200 a day for a late one, up to the tax in it.`, r);
        const c = [at(y, 7, 15), at(y, 10, 15), at(y + 1, 1, 15), at(y + 1, 5, 15)][q];
        if (!old) add(a, `${a}-cert-${y}-q${q + 1}`, c, `Give ${a.toUpperCase()} certificates for ${span}`, a === "tds" ? (newAct ? "Form 131." : "Form 16A.") : "Form 133.", newAct ? "Income-tax Rules, 2026, r.215" : "Income-tax Rules, 1962, r.31");
      }
    }
    add("payroll", `pf-${id}`, next(15), `PF and ESI for ${month}`, "File the return and pay both shares. An employee's share paid late is taxed as your income.", "EPF Scheme, para 38; ESI Regulations, reg.31");
  }
  add("tds", `form130-${y}`, at(y + 1, 5, 15), `Give Form ${newAct ? "130" : "16"} to employees, ${year}`, "The salary TDS certificate for the year.", newAct ? "Income-tax Rules, 2026, r.215" : "Income-tax Rules, 1962, r.31");
  for (const a of ["gst-monthly", "gst-quarterly"] as const) {
    add(a, `itc-${y}`, at(y + 1, 10, 30), `Last day for missed GST credit, FY ${fy}`, "Credit and credit notes of the year must be in a return by now, or before the annual return if that is filed first.", "CGST Act, s.16(4)");
    add(a, `gstr9-${y}`, at(y + 1, 11, 31), `GSTR-9 and 9C, FY ${fy}`, "The annual return above ₹2 crore turnover, with the reconciliation above ₹5 crore.", "CGST Act, s.44 and r.80");
  }
  add("gst-composition", `gstr4-${y}`, at(y + 1, 5, 30), `GSTR-4, FY ${fy}`, "The composition dealer's annual return.", "CGST Rules, r.62");
  add("exporter", `lut-${y + 1}`, at(y + 1, 2, 31), `Letter of undertaking for FY ${fyName(y + 1)}`, "RFD-11, before the first export of the new year.", "CGST Rules, r.96A");
  add("company", `msme1-${y}-h1`, at(y, 9, 31), "MSME-1, April to September", "Dues to micro and small suppliers older than 45 days.", "Companies Act, s.405");
  add("company", `msme1-${y}-h2`, at(y + 1, 3, 30), "MSME-1, October to March", "Dues to micro and small suppliers older than 45 days.", "Companies Act, s.405");
  add("company", `dpt3-${y}`, at(y + 1, 5, 30), `DPT-3, FY ${fy}`, "Loans and deposits outstanding on 31 March.", "Companies (Acceptance of Deposits) Rules, r.16");
  add("company", `agm-${y}`, at(y + 1, 8, 30), `Annual general meeting, FY ${fy}`, "Six months from the year end. The two dates below follow the meeting, so they are earlier if you hold it earlier.", "Companies Act, s.96");
  add("company", `aoc4-${y}`, at(y + 1, 9, 30), `AOC-4, FY ${fy}`, "Accounts to the Registrar: 30 days from the annual general meeting.", "Companies Act, s.137");
  add("company", `mgt7-${y}`, at(y + 1, 10, 29), `MGT-7 or 7A, FY ${fy}`, "The annual return: 60 days from the annual general meeting.", "Companies Act, s.92");
  if ((y + 1 - 2028) % 3 === 0) add("company", `dir3-${y + 1}`, at(y + 1, 5, 30), "Director KYC (DIR-3 KYC Web)", "Now once in three years. Those numbered later, or who changed their details, have their own date.", "Companies (Appointment of Directors) Rules, r.12A");
  add("llp", `llp11-${y}`, at(y + 1, 4, 30), `LLP Form 11, FY ${fy}`, "The annual return. ₹100 a day for a late one, with no upper limit.", "LLP Act, s.35");
  add("llp", `llp8-${y}`, at(y + 1, 9, 30), `LLP Form 8, FY ${fy}`, "Accounts and solvency.", "LLP Act, s.34");
  return out;
}

export const todayIn = (tz = "Asia/Kolkata", now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: tz });
export const addDays = (iso: string, n: number) => { const t = new Date(`${iso}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Due dates between two days, both included, oldest first. The same filing asked for by two tags comes once. */
export function dues(applies: readonly Applies[], from: string, to: string, opt: { state?: string | null } = {}): Due[] {
  const want = new Set(applies), y0 = Number(from.slice(0, 4)) - 3, y1 = Number(to.slice(0, 4)), seen = new Set<string>(), out: Due[] = [];
  for (let y = y0; y <= y1; y++) for (const d of yearOf(y, opt.state)) { if (!want.has(d.applies) || d.date < from || d.date > to || seen.has(d.key)) continue; seen.add(d.key); out.push(d); }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
export const longDate = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** RFC 5545. Lines are folded at 75 octets, and the stamp is the caller's, so the same list gives the same file. */
export function toIcs(list: readonly Due[], opt: { name?: string; stamp?: string; site?: string } = {}): string {
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1"), stamp = opt.stamp ?? "20260101T000000Z", site = opt.site ?? "taxsense.mnbresearch.com";
  const fold = (line: string) => { const out: string[] = []; let cur = "", size = 0; for (const ch of line) { const n = new TextEncoder().encode(ch).length; if (size + n > 74) { out.push(cur); cur = " "; size = 1; } cur += ch; size += n; } out.push(cur); return out.join("\r\n"); };
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TaxSense AI//Due dates//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${esc(opt.name ?? "Tax due dates")}`, "X-WR-TIMEZONE:Asia/Kolkata", "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D"];
  for (const d of list) lines.push("BEGIN:VEVENT", `UID:${d.key}@${site}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d.date.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(d.date, 1).replace(/-/g, "")}`, "TRANSP:TRANSPARENT", `SUMMARY:${esc(d.title)}`, `DESCRIPTION:${esc(`${d.detail}\n${d.law}`)}`, ...[7, 1].flatMap((n) => ["BEGIN:VALARM", `TRIGGER:-P${n}D`, "ACTION:DISPLAY", `DESCRIPTION:${esc(d.title)}`, "END:VALARM"]), "END:VEVENT");
  return [...lines, "END:VCALENDAR", ""].map((l) => (l ? fold(l) : l)).join("\r\n");
}

/* ── Reminders ────────────────────────────────────────────────────────────── */
export type Stage = "week" | "day";
/**
 * What should go out today: once in the last week, once in the last day. A
 * window and not a single day, so a morning when the job did not run is made
 * good the next day. The caller keeps what was sent and never repeats it.
 */
export function toRemind(list: readonly Due[], today: string, sent: ReadonlySet<string> = new Set()): { due: Due; stage: Stage; days: number }[] {
  return list.flatMap((due) => { const days = daysBetween(today, due.date), stage: Stage | null = days < 0 || days > 7 ? null : days <= 1 ? "day" : "week"; return stage && !sent.has(`${due.key}|${stage}`) ? [{ due, stage, days }] : []; });
}
export const inWords = (days: number) => (days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`);
