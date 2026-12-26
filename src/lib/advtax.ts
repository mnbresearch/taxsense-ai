/**
 * Batch 90 — standalone advance-tax scheduler.
 * Give it the expected net tax (after TDS) and it returns the instalment
 * calendar with cumulative targets — presumptive filers get the one-shot
 * 15 March schedule.
 *
 * The dates follow the CURRENT tax year, from today's date in India. They used
 * to be typed in, and went on showing last year's instalments after 1 April.
 */
import { taxYearOn, type TaxYear } from "./taxYear";

export interface AdvTaxRow { due: string; dueIso: string; pct: number; cumulative: number; instalment: number; passed: boolean }
export interface AdvTaxSchedule { applicable: boolean; year: TaxYear; rows: AdvTaxRow[]; notes: string[]; payNow: { amount: number; by: string; missed: number } | null }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const show = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

export function advanceSchedule(netTaxAfterTds: number, presumptive: boolean, opts: { now?: Date; paid?: number } = {}): AdvTaxSchedule {
  const year = taxYearOn(opts.now ?? new Date());
  const act25 = year.act === "2025";
  const s = (y25: string, y61: string) => (act25 ? `s.${y25} (old s.${y61})` : `s.${y61}`);
  const notes: string[] = [];
  if (netTaxAfterTds < 10_000) {
    return { applicable: false, year, rows: [], payNow: null, notes: [`Net tax after TDS is below ₹10,000 — advance tax does not apply (${s("404", "208")}). Resident seniors with no business income are exempt regardless.`] };
  }
  const r10 = (n: number) => Math.round(n / 10) * 10;
  const y = year.startYear;
  const pts: [string, number][] = presumptive
    ? [[`${y + 1}-03-15`, 100]]
    : [[`${y}-06-15`, 15], [`${y}-09-15`, 45], [`${y}-12-15`, 75], [`${y + 1}-03-15`, 100]];
  let prev = 0;
  const rows = pts.map(([dueIso, pct]) => {
    const cumulative = r10((netTaxAfterTds * pct) / 100);
    const row = { due: show(dueIso), dueIso, pct, cumulative, instalment: cumulative - prev, passed: dueIso < year.today };
    prev = cumulative;
    return row;
  });
  if (presumptive) notes.push(`Presumptive filers (${act25 ? "s.58, the old 44AD/44ADA" : "44AD/44ADA"}) pay the WHOLE liability in one instalment by 15 March; miss it and ${s("425", "234C")} charges 1% for one month.`);
  else {
    notes.push(`Shortfall in any quarter → ${s("425", "234C")} interest at 1%/month for 3 months (1 month for the March leg). Safe harbour: 12%/36% paid by Jun/Sep avoids it for those legs.`);
    notes.push(`Less than 90% paid by 31 March → ${s("424", "234B")} at 1%/month from 1 April until payment.`);
  }
  if (act25) notes.push("Tax year 2026-27 onwards is governed by the Income-tax Act, 2025. AY 2026-27 and earlier stay under the 1961 Act.");

  const paid = Math.max(0, opts.paid ?? 0);
  const next = rows.find((r) => !r.passed);
  const lastPassed = [...rows].reverse().find((r) => r.passed);
  const missed = lastPassed ? Math.max(0, lastPassed.cumulative - paid) : 0;
  const payNow = next ? { amount: Math.max(0, next.cumulative - paid), by: next.due, missed } : missed > 0 ? { amount: missed, by: "as soon as you can", missed } : null;
  return { applicable: true, year, rows, notes, payNow };
}
