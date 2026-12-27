/**
 * MSMED Act s.16 interest at the RBI Bank Rate in force on each day.
 *
 * The Form 3CD tool held the rate as a constant, 6.5%, which has not been the
 * Bank Rate since April 2025, so it overstated the interest that section 23
 * disallows. One table, kept the same in every MNB product.
 *
 * The Bank Rate has stood 0.25 points above the repo rate at every change
 * below. 5.75% and 6.25% are read from RBI circulars RBI/2026-27/283
 * (7 October 2026) and RBI/2026-27/324 (4 December 2026).
 *
 * WHEN THE RBI CHANGES THE RATE: add one line at the end.
 *
 * Pure: safe in the browser, on the server and in a script.
 */
export const BANK_RATES: readonly { from: string; rate: number }[] = Object.freeze([
  { from: "2020-05-22", rate: 4.25 },
  { from: "2022-05-04", rate: 4.65 },
  { from: "2022-06-08", rate: 5.15 },
  { from: "2022-08-05", rate: 5.65 },
  { from: "2022-09-30", rate: 6.15 },
  { from: "2022-12-07", rate: 6.5 },
  { from: "2023-02-08", rate: 6.75 },
  { from: "2025-02-07", rate: 6.5 },
  { from: "2025-04-09", rate: 6.25 },
  { from: "2025-06-06", rate: 5.75 },
  { from: "2025-12-05", rate: 5.5 },
  { from: "2026-10-07", rate: 5.75 },
  { from: "2026-12-04", rate: 6.25 },
]);

/** The rate in force on a day. Days before the first entry use the first. */
export function bankRateOn(day: string): number {
  let rate = BANK_RATES[0].rate;
  for (const r of BANK_RATES) if (r.from <= day) rate = r.rate;
  return rate;
}

/** Today in India. */
export function indiaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

const DAY = 86_400_000;
const at = (day: string) => Date.parse(`${day.slice(0, 10)}T00:00:00Z`);
const between = (from: string, to: string) => Math.round((at(to) - at(from)) / DAY);
export const shiftDays = (day: string, n: number) => new Date(at(day) + Math.round(n) * DAY).toISOString().slice(0, 10);
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** The same day n months later, clamped to the end of a shorter month. */
function addMonths(day: string, n: number): string {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  const last = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

export interface RateStretch { from: string; to: string; days: number; bankRate: number }

/** [from, to) cut wherever the rate changed. */
export function rateStretches(from: string, to: string, fixed?: number): RateStretch[] {
  if (from >= to) return [];
  const cuts = fixed == null ? BANK_RATES.map((r) => r.from).filter((d) => d > from && d < to) : [];
  const edges = [from, ...cuts, to];
  return edges.slice(0, -1).map((f, i) => ({ from: f, to: edges[i + 1], days: between(f, edges[i + 1]), bankRate: fixed ?? bankRateOn(f) }));
}

/** "18.75% p.a.", or each stretch with its dates when the rate moved. */
export function describeRates(periods: readonly RateStretch[]): string {
  const pct = (r: RateStretch) => `${round2(r.bankRate * 3)}%`;
  if (periods.length <= 1) return periods[0] ? `${pct(periods[0])} p.a.` : "";
  return periods.map((r, i) => (i === periods.length - 1 ? `${pct(r)} p.a. from ${r.from}` : `${pct(r)} from ${r.from}`)).join(", ");
}

/**
 * Compound interest with monthly rests on [from, to). A rest is a calendar
 * month from `from`; each day bears three times the Bank Rate in force on it.
 * Pass `fixedBankRate` only to hold one rate throughout.
 */
export function msmedInterest(principal: number, from: string, to: string, fixedBankRate?: number): number {
  if (!(principal > 0)) return 0;
  let balance = principal;
  for (let m = 1, start = from; start < to; m++) {
    const monthEnd = addMonths(from, m);
    const end = monthEnd <= to ? monthEnd : to;
    const length = between(start, end);
    const share = length / between(start, monthEnd);
    const annual = rateStretches(start, end, fixedBankRate).reduce((t, r) => t + (r.bankRate * 3 * r.days) / length, 0);
    balance = round2(balance + balance * (annual / 100 / 12) * share);
    start = end;
  }
  return round2(balance - principal);
}

/** The same when only the number of days is known: the days ending on `asOf`. */
export function msmedInterestForDays(principal: number, days: number, asOf: string = indiaToday(), fixedBankRate?: number): number {
  return days > 0 ? msmedInterest(principal, shiftDays(asOf, -days), asOf, fixedBankRate) : 0;
}
