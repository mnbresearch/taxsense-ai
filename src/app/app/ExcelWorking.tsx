"use client";
import type { TaxProfile } from "@/lib/tax-engine/types";
import { download, XLSX } from "@/lib/files/office";
import { taxWorkbook } from "@/lib/taxWorkbook";

/** Both regimes as a spreadsheet where every figure is a formula, for a reviewer who wants to follow it or change an input. */
export default function ExcelWorking({ profile }: { profile: TaxProfile }) {
  return <button type="button" onClick={() => download("Tax working FY 2025-26.xlsx", taxWorkbook(profile), XLSX)} className="min-h-[40px] w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 transition hover:border-brand-600">Download as Excel, with the formulas</button>;
}
