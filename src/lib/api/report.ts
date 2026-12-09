/** Stable, versioned public shape of a computation (decoupled from engine internals). */
import { createHash } from "crypto";
import { computeBoth, type TaxProfile, type RegimeComputation } from "@/lib/tax-engine";
import { recommendItrForm } from "@/lib/tax-engine/itrForm";
import { optimize } from "@/lib/optimizer";
import { FY } from "./store";

function regime(r: RegimeComputation) {
  return {
    grossTotalIncome: r.grossTotalIncome,
    deductionsAllowed: r.deductionsAllowed,
    totalDeductions: r.totalDeductions,
    taxableIncome: r.totalIncome,
    taxBeforeRebate: r.taxBeforeRebate,
    rebate87A: r.rebate87A,
    surcharge: r.surcharge,
    cess: r.cess,
    totalTax: r.totalTaxLiability,
    taxesPaid: r.taxesPaid,
    netPayable: r.netPayable,
    effectiveRatePct: r.effectiveRatePct,
  };
}

function collectStatutorySections(profile: TaxProfile, cmp: ReturnType<typeof computeBoth>): string[] {
  const sections = new Set<string>([
    "Sec. 115BAC (1961) / Sec. 202 (2025) — New Tax Regime Slabs",
    "Part I, First Schedule — Old Tax Regime Slabs",
    "Sec. 4% Health & Education Cess",
  ]);
  if (profile.salary) {
    sections.add("Sec. 16(ia) / Sec. 19 — Standard Deduction");
    if (profile.salary.hraReceived > 0 && profile.salary.rentPaid > 0) {
      sections.add("Sec. 10(13A) & Rule 2A — HRA Exemption");
    }
    if (profile.salary.employerNpsContribution > 0) {
      sections.add("Sec. 80CCD(2) — Employer NPS Contribution");
    }
  }
  if (profile.business) {
    sections.add(
      profile.business.presumptive
        ? "Sec. 44AD / 44ADA (1961) / Sec. 58 (2025) — Presumptive Taxation"
        : "Sec. 28–44 — Business & Profession Computation"
    );
  }
  if (cmp.new.rebate87A > 0 || cmp.old.rebate87A > 0) {
    sections.add("Sec. 87A (1961) / Sec. 156 (2025) — Rebate & Marginal Relief");
  }
  if (cmp.new.surcharge > 0 || cmp.old.surcharge > 0) {
    sections.add("Surcharge & Marginal Relief Computation");
  }
  if ((profile.deductions?.section80C ?? 0) > 0) sections.add("Sec. 80C — Specified Investments");
  if ((profile.deductions?.section80D_selfFamily ?? 0) > 0 || (profile.deductions?.section80D_parents ?? 0) > 0) {
    sections.add("Sec. 80D — Health Insurance Premium");
  }
  return [...sections];
}

export function computeV1(profile: TaxProfile) {
  const cmp = computeBoth(profile);
  const best = cmp[cmp.recommended];
  const itr = recommendItrForm(profile, best.totalIncome);
  const opt = optimize(profile);
  const regimes = { old: regime(cmp.old), new: regime(cmp.new) };
  const sectionsApplied = collectStatutorySections(profile, cmp);
  const deterministicDigest = createHash("sha256")
    .update(JSON.stringify({ fy: FY, recommended: cmp.recommended, regimes }))
    .digest("hex")
    .slice(0, 16);

  return {
    financialYear: FY,
    assessmentYear: "AY2026-27",
    recommendedRegime: cmp.recommended,
    savingsVsOtherRegime: cmp.savings,
    regimes,
    itr: { form: itr.form, name: itr.formName, reasons: itr.reasons, cautions: itr.cautions },
    suggestions: opt.suggestions.slice(0, 5).map((s) => ({ id: s.id, label: s.label, cashOutlay: s.cashOutlay, taxSaved: s.taxSaved })),
    veritasProof: {
      engine: "TaxSense Veritas Statutory Engine v2.0",
      acts: ["Income-tax Act, 1961 (AY 2026-27)", "Income-tax Act, 2025 (TY 2026-27)", "Finance Act, 2026"],
      sectionsApplied,
      deterministicDigest: `vts_${deterministicDigest}`,
    },
    disclaimer: "Informational computation, not tax advice. Verify before filing.",
  };
}

export function profileSummary(computation: unknown) {
  const c = computation as { recommended?: string; savings?: number; old?: { totalTaxLiability?: number }; new?: { totalTaxLiability?: number } } | null;
  if (!c || !c.recommended) return null;
  return { recommendedRegime: c.recommended, totalTaxOld: c.old?.totalTaxLiability ?? null, totalTaxNew: c.new?.totalTaxLiability ?? null, savingsVsOtherRegime: c.savings ?? null };
}
