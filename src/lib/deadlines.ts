/**
 * FY 2025-26 / AY 2026-27 & Tax Year 2026-27 (Income-tax Act, 2025 + Finance Act, 2026) compliance calendar.
 * Used by the reminders cron (D-7 and D-1 nudge emails) and the app UI.
 */

export interface TaxDeadline {
  date: string; // YYYY-MM-DD (IST)
  label: string;
  detail: string;
}

export const DEADLINES: TaxDeadline[] = [
  { date: "2026-06-15", label: "Advance tax — Q1 installment (15%)", detail: "First installment of advance tax for FY/TY 2026-27 u/s 408 (1961 Act s.211)." },
  { date: "2026-07-31", label: "ITR filing due date (ITR-1 / ITR-2)", detail: "Last date to file ITR-1/ITR-2 for FY 2025-26 (AY 2026-27) without late fee u/s 234F." },
  { date: "2026-08-31", label: "ITR due date (ITR-3 / ITR-4, non-audit)", detail: "Business/professional returns not requiring audit, FY 2025-26 (AY 2026-27)." },
  { date: "2026-09-15", label: "Advance tax — Q2 installment (45%)", detail: "Cumulative 45% of estimated advance tax due." },
  { date: "2026-10-21", label: "Tax audit report due (extended)", detail: "Tax audit report u/s 44AB for AY 2026-27 — extended by CBDT from 30 Sep to 21 Oct 2026." },
  { date: "2026-11-21", label: "ITR due date (audit cases, extended)", detail: "ITR for taxpayers requiring audit u/s 44AB — extended by CBDT from 31 Oct to 21 Nov 2026." },
  { date: "2026-11-30", label: "ITR due date (transfer-pricing cases)", detail: "Returns of taxpayers required to furnish a transfer-pricing report (s.92E)." },
  { date: "2026-12-15", label: "Advance tax — Q3 installment (75%)", detail: "Cumulative 75% of estimated TY 2026-27 advance tax due u/s 408 (2025 Act) / s.211 (1961 Act)." },
  { date: "2026-12-31", label: "Belated ITR last date (AY 2026-27)", detail: "Last day for a belated AY 2026-27 return u/s 139(4), with the s.234F fee. After this only an updated return (ITR-U) is possible. Revising a return you already filed is free until 31 December and carries a fee from 1 January to 31 March." },
  { date: "2027-03-15", label: "Advance tax — Q4 installment (100%)", detail: "Full TY 2026-27 advance tax due; also 100% deadline for presumptive (s.58 / 44AD / 44ADA) taxpayers." },
  { date: "2027-03-31", label: "Extended revised ITR cutoff (Finance Act 2026)", detail: "Finance Act 2026 extended window to file revised return (with nominal fee) — Dec 31 → Mar 31 relief." },
  { date: "2027-06-15", label: "Advance tax — TY 2027-28 Q1 (15%)", detail: "First installment (15%) for Tax Year 2027-28 under the Income-tax Act, 2025." },
  { date: "2027-07-31", label: "TY 2026-27 ITR due date (ITR-1 / ITR-2)", detail: "Statutory return deadline for individuals & salaried filers under Tax Year 2026-27 (Income-tax Act, 2025)." },
  { date: "2027-08-31", label: "TY 2026-27 ITR due date (Non-Audit Business / Trusts)", detail: "Staggered August 31 filing deadline for non-audit businesses and trusts (Finance Act 2026)." },
];

/** Deadlines that are exactly `days` days away from `today` (IST date math). */
export function deadlinesInDays(today: Date, days: number): TaxDeadline[] {
  const ist = new Date(today.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  ist.setHours(0, 0, 0, 0);
  const target = new Date(ist);
  target.setDate(target.getDate() + days);
  const key = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;
  return DEADLINES.filter((d) => d.date === key);
}

/** Next upcoming deadlines (for UI display). */
export function upcomingDeadlines(today: Date, count = 3): TaxDeadline[] {
  const key = today.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return DEADLINES.filter((d) => d.date >= key).slice(0, count);
}

/** The single next deadline with whole days remaining (IST), or null if none are listed. */
export function nextDeadline(today: Date = new Date()): (TaxDeadline & { days: number }) | null {
  const d = upcomingDeadlines(today, 1)[0];
  if (!d) return null;
  const days = Math.max(0, Math.ceil((new Date(d.date + "T23:59:59+05:30").getTime() - today.getTime()) / 86_400_000));
  return { ...d, days };
}
