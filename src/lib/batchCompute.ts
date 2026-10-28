/**
 * Enterprise Batch Tax Computation Engine — FY 2025-26.
 *
 * Designed for enterprise payroll teams, HR systems, and CA firms:
 *  - Computes both regimes for hundreds/thousands of profiles in milliseconds
 *  - Calculates organization-wide regime split and aggregate tax savings
 *  - Assigns statutory ITR forms (ITR-1, 2, 3, 4) per employee
 *  - Supports both structured JSON profiles and CSV imports
 */
import { computeBoth } from "./tax-engine/engine";
import { safeParseProfile } from "./tax-engine/validate";
import { recommendItrForm } from "./tax-engine/itrForm";
import type { TaxProfile } from "./tax-engine/types";

export interface BatchItemResult {
  index: number;
  id: string;
  name: string;
  grossIncome: number;
  oldRegimeTax: number;
  newRegimeTax: number;
  recommendedRegime: "old" | "new";
  savingsRupees: number;
  itrForm: string;
  effectiveRatePct: number;
  valid: boolean;
  error?: string;
}

export interface BatchSummary {
  totalRecords: number;
  validRecords: number;
  totalGrossIncome: number;
  totalOldRegimeTax: number;
  totalNewRegimeTax: number;
  totalOptimalTax: number;
  aggregateSavings: number;
  regimeBreakdown: {
    newRegimeCount: number;
    oldRegimeCount: number;
    newRegimePct: number;
    oldRegimePct: number;
  };
  averageSavingsPerEmployee: number;
  results: BatchItemResult[];
}

export function batchComputeProfiles(items: Array<Partial<TaxProfile> & { id?: string }>): BatchSummary {
  const results: BatchItemResult[] = [];
  let totalGross = 0;
  let totalOld = 0;
  let totalNew = 0;
  let totalOptimal = 0;
  let countNew = 0;
  let countOld = 0;
  let validCount = 0;

  for (let i = 0; i < items.length; i++) {
    const raw = items[i];
    const id = raw.id ?? `emp_${i + 1}`;
    const name = raw.name ?? `Employee ${i + 1}`;

    const parsed = safeParseProfile(raw);
    if (!parsed.ok) {
      results.push({
        index: i,
        id,
        name,
        grossIncome: 0,
        oldRegimeTax: 0,
        newRegimeTax: 0,
        recommendedRegime: "new",
        savingsRupees: 0,
        itrForm: "ITR-1",
        effectiveRatePct: 0,
        valid: false,
        error: parsed.error,
      });
      continue;
    }

    const p = parsed.profile;
    const comp = computeBoth(p);
    const best = comp[comp.recommended];
    const itr = recommendItrForm(p, best.totalIncome);

    const gross = (p.salary?.grossSalary ?? 0) + (p.business?.netIncome ?? 0) + (comp.old.heads.otherSources ?? 0);
    const oldTax = comp.old.totalTaxLiability;
    const newTax = comp.new.totalTaxLiability;
    const savings = comp.savings;

    totalGross += gross;
    totalOld += oldTax;
    totalNew += newTax;
    totalOptimal += best.totalTaxLiability;
    validCount++;

    if (comp.recommended === "new") {
      countNew++;
    } else {
      countOld++;
    }

    results.push({
      index: i,
      id,
      name,
      grossIncome: gross,
      oldRegimeTax: oldTax,
      newRegimeTax: newTax,
      recommendedRegime: comp.recommended,
      savingsRupees: savings,
      itrForm: itr.form,
      effectiveRatePct: best.effectiveRatePct,
      valid: true,
    });
  }

  const aggregateSavings = Math.max(0, totalOld - totalOptimal);
  const newRegimePct = validCount > 0 ? +((countNew / validCount) * 100).toFixed(1) : 0;
  const oldRegimePct = validCount > 0 ? +((countOld / validCount) * 100).toFixed(1) : 0;
  const averageSavingsPerEmployee = validCount > 0 ? Math.round(aggregateSavings / validCount) : 0;

  return {
    totalRecords: items.length,
    validRecords: validCount,
    totalGrossIncome: totalGross,
    totalOldRegimeTax: totalOld,
    totalNewRegimeTax: totalNew,
    totalOptimalTax: totalOptimal,
    aggregateSavings,
    regimeBreakdown: {
      newRegimeCount: countNew,
      oldRegimeCount: countOld,
      newRegimePct,
      oldRegimePct,
    },
    averageSavingsPerEmployee,
    results,
  };
}

/**
 * Parses simple CSV content into TaxProfile objects.
 * Format: Name, GrossSalary, BasicDA, HRA, RentPaid, City(metro/non), 80C, 80D
 */
export function parseCsvBatch(csv: string, maxRows: number = 500): Array<Partial<TaxProfile> & { id?: string }> {
  if (typeof csv !== "string" || !csv.trim()) return [];
  const lines = csv.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return [];

  // Check header
  const header = lines[0].toLowerCase().split(",").map((c) => c.trim());
  const rows = lines.slice(1, maxRows + 1); // Bound to maximum maxRows to prevent unbounded memory/CPU allocation
  const profiles: Array<Partial<TaxProfile> & { id?: string }> = [];

  const colIdx = {
    name: header.findIndex((h) => h.includes("name")),
    gross: header.findIndex((h) => h.includes("gross") || h.includes("salary") || h.includes("ctc")),
    basic: header.findIndex((h) => h.includes("basic")),
    hra: header.findIndex((h) => h.includes("hra")),
    rent: header.findIndex((h) => h.includes("rent")),
    city: header.findIndex((h) => h.includes("city") || h.includes("metro")),
    c80: header.findIndex((h) => h.includes("80c")),
    d80: header.findIndex((h) => h.includes("80d")),
  };

  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i].split(",").map((c) => c.trim().replace(/^["']|["']$/g, ""));
    const name = colIdx.name >= 0 ? cols[colIdx.name] : `Employee ${i + 1}`;
    const gross = colIdx.gross >= 0 ? Number(cols[colIdx.gross]) || 0 : 0;
    const basic = colIdx.basic >= 0 ? Number(cols[colIdx.basic]) || Math.round(gross * 0.5) : Math.round(gross * 0.5);
    const hra = colIdx.hra >= 0 ? Number(cols[colIdx.hra]) || Math.round(basic * 0.4) : 0;
    const rent = colIdx.rent >= 0 ? Number(cols[colIdx.rent]) || 0 : 0;
    const isMetro = colIdx.city >= 0 ? /metro|mumbai|delhi|kolkata|chennai/i.test(cols[colIdx.city]) : false;
    const s80c = colIdx.c80 >= 0 ? Number(cols[colIdx.c80]) || 0 : 0;
    const s80d = colIdx.d80 >= 0 ? Number(cols[colIdx.d80]) || 0 : 0;

    profiles.push({
      id: `emp_${i + 1}`,
      name,
      age: 30,
      residentialStatus: "resident",
      salary: {
        grossSalary: gross,
        basicPlusDA: basic,
        hraReceived: hra,
        rentPaid: rent,
        isMetroCity: isMetro,
        employerNpsContribution: 0,
        professionalTax: 2500,
      },
      houseProperties: [],
      deductions: {
        section80C: s80c,
        section80D_selfFamily: s80d,
        section80CCD1B: 0,
        section80D_parents: 0,
        parentsAreSenior: false,
        section80E: 0,
        section80G: 0,
      },
      taxesPaid: 0,
    });
  }

  return profiles;
}
