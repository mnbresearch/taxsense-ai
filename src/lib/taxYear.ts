/**
 * Which tax year is it, and which Act governs it?
 *
 * Two different years are live at once and mixing them up is the commonest
 * mistake of 2026-27: RETURNS now being filed or revised are for FY 2025-26
 * (AY 2026-27, Income-tax Act 1961); TAX now being deducted or paid in advance
 * is for tax year 2026-27 (Income-tax Act 2025, in force from 1 April 2026).
 */
export interface TaxYear {
  startYear: number;
  /** "2026-27" */
  short: string;
  /** "Tax Year 2026-27", or "FY 2025-26" before the 2025 Act. */
  label: string;
  act: "1961" | "2025";
  /** Today in India, YYYY-MM-DD. */
  today: string;
}

export const istDate = (d: Date) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);

export function taxYearOn(d: Date): TaxYear {
  const today = istDate(d);
  const y = Number(today.slice(0, 4));
  const startYear = today.slice(5) >= "04-01" ? y : y - 1;
  const short = `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
  const act = startYear >= 2026 ? "2025" : "1961";
  return { startYear, short, label: act === "2025" ? `Tax Year ${short}` : `FY ${short}`, act, today };
}

/** The Act that governs a return or notice for the income year starting on 1 April of `startYear`. */
export const actForIncomeYear = (startYear: number): "1961" | "2025" => (startYear >= 2026 ? "2025" : "1961");
