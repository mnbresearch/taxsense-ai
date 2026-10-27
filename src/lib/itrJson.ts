/**
 * Multi-Form ITR Draft JSON Engine (AY 2026-27).
 *
 * Produces structured CBDT-aligned schema drafts for:
 *  - ITR-1 (Sahaj - Salaried individuals ≤ ₹50L)
 *  - ITR-2 (Capital gains, multiple properties, foreign income)
 *  - ITR-3 (Individuals / HUFs with Business or Profession)
 *  - ITR-4 (Sugam - Presumptive 44AD / 44ADA / 44AE)
 *  - ITR-5 (Partnership Firms, LLPs & AOPs)
 *  - ITR-6 (Domestic & Foreign Corporate Enterprises)
 *
 * All generated JSON files are marked with loud DRAFT metadata and are
 * formatted for import into the income-tax portal's offline utilities.
 */
import type { RegimeComputation, TaxProfile } from "./tax-engine/types";
import type { ItrRecommendation, ItrFormType } from "./tax-engine/itrForm";

export interface ItrDraftResult {
  form: ItrFormType;
  eligible: boolean;
  reason?: string;
  json?: Record<string, unknown>;
  status: string;
}

const R = (n: number) => Math.round(n || 0);

const DRAFT_DISCLAIMER = (form: string) =>
  `DRAFT — ${form} layout, generated from TaxSense AI's computation. Open in the ` +
  `income-tax portal's offline utility to validate against the official CBDT schema, ` +
  `complete statutory entity/PAN/bank details, and verify every figure before filing. ` +
  `This is not a portal-guaranteed submission.`;

function buildChapVIA(ded: Record<string, number>): { map: Record<string, number>; total: number } {
  const chapVIA: Record<string, number> = {};
  const nameMap: Record<string, string> = {
    "80C": "Section80C",
    "80CCD(1B)": "Section80CCDEmployee",
    "80D": "Section80D",
    "80E": "Section80E",
    "80G": "Section80G",
    "80TTA": "Section80TTA",
    "80TTB": "Section80TTB",
    "80JJAA": "Section80JJAA",
  };
  let total = 0;
  for (const [k, v] of Object.entries(ded)) {
    if (v) {
      chapVIA[nameMap[k] ?? k] = R(v);
      total += R(v);
    }
  }
  return { map: chapVIA, total };
}

/* ------------------------------- ITR-1 -------------------------------- */

export function buildItr1Json(
  profile: TaxProfile,
  comp: RegimeComputation,
  itr: ItrRecommendation,
  opts: { ay?: string; personal?: Partial<Record<string, string>> } = {}
): ItrDraftResult {
  const status = DRAFT_DISCLAIMER("ITR-1 (Sahaj)");

  if (itr.form !== "ITR-1") {
    return {
      form: "ITR-1",
      eligible: false,
      status,
      reason: `This return maps to ${itr.form}, not ITR-1. Draft JSON is generated only for ITR-1 (Sahaj) to avoid producing a wrong-shaped file.`,
    };
  }

  const ay = opts.ay ?? "2026";
  const p = opts.personal ?? {};
  const h = comp.heads;
  const optOutNewRegime = comp.regime === "old" ? "Y" : "N";
  const { map: chapVIA, total: totalChapVIA } = buildChapVIA(comp.deductionsAllowed);

  const json = {
    ITR: {
      ITR1: {
        CreationInfo: {
          SWVersionNo: "1.0",
          SWCreatedBy: "SW20000000",
          JSONCreatedBy: "TaxSenseAI",
          JSONCreationDate: new Date().toISOString().slice(0, 10),
          IntermediaryCity: "NA",
          Digest: "-",
        },
        Form_ITR1: {
          FormName: "ITR1",
          Description: "For Individuals having Income from Salaries, One House Property, Other Sources (Interest etc.) and having total income upto Rs.50 lakh",
          AssessmentYear: ay,
          SchemaVer: "Ver1.0",
          FormVer: "Ver1.0",
        },
        PersonalInfo: {
          AssesseeName: { FirstName: p.firstName ?? "", SurNameOrOrgName: p.lastName ?? "" },
          PAN: p.pan ?? "",
          Address: {
            ResidenceNo: p.residenceNo ?? "",
            LocalityOrArea: p.locality ?? "",
            CityOrTownOrDistrict: p.city ?? "",
            StateCode: p.stateCode ?? "",
            PinCode: p.pinCode ?? "",
            CountryCode: "91",
            EmailAddress: p.email ?? "",
            MobileNo: p.mobile ?? "",
          },
          DOB: p.dob ?? "",
          EmployerCategory: p.employerCategory ?? "OTH",
          Status: "I",
        },
        FilingStatus: {
          ReturnFileSec: 11, // 139(1) - on or before due date
          NewTaxRegime: optOutNewRegime === "N" ? "Y" : "N",
          SeventhProvisio139: "N",
        },
        ITR1_IncomeDeductions: {
          GrossSalary: R(profile.salary?.grossSalary ?? h.salary + comp.salaryExemptions.standardDeduction + comp.salaryExemptions.professionalTax),
          Salary: R(profile.salary?.grossSalary ?? 0),
          NatureOfEmployment: p.employerCategory ?? "OTH",
          DeductionUS16: R(comp.salaryExemptions.standardDeduction + comp.salaryExemptions.professionalTax),
          DeductionUS16ia: R(comp.salaryExemptions.standardDeduction),
          ProfessionalTaxUS16iii: R(comp.salaryExemptions.professionalTax),
          IncomeFromSal: R(h.salary),
          TypeOfHP: h.houseProperty ? (h.houseProperty < 0 ? "L" : "S") : undefined,
          TotalIncomeOfHP: R(h.houseProperty),
          IncomeOthSrc: R(h.otherSources),
          GrossTotIncome: R(comp.grossTotalIncome),
          DeductUndChapVIA: chapVIA,
          TotalChapVIADeductions: R(totalChapVIA),
          TotalIncome: R(comp.totalIncome),
        },
        ITR1_TaxComputation: {
          TotalTaxPayable: R(comp.taxBeforeRebate),
          Rebate87A: R(comp.rebate87A + comp.rebateMarginalRelief),
          TaxPayableOnRebate: R(Math.max(0, comp.taxBeforeRebate - comp.rebate87A - comp.rebateMarginalRelief)),
          Surcharge: R(Math.max(0, comp.surcharge - comp.surchargeMarginalRelief)),
          EducationCess: R(comp.cess),
          GrossTaxLiability: R(comp.totalTaxLiability),
          NetTaxLiability: R(comp.totalTaxLiability),
          TotalTaxPlusInterstPayable: R(comp.totalTaxLiability),
        },
        TaxPaid: {
          TaxesPaid: {
            TDS: R(comp.taxesPaid),
            TCS: 0,
            AdvanceTax: 0,
            SelfAssessmentTax: 0,
            TotalTaxesPaid: R(comp.taxesPaid),
          },
          BalTaxPayable: R(Math.max(0, comp.netPayable)),
        },
        Refund: {
          RefundDue: R(Math.max(0, -comp.netPayable)),
          BankAccountDtls: { BankDtlsFlag: "Y", AddtnlBankDetails: [] },
        },
      },
    },
  };

  return { form: "ITR-1", eligible: true, json, status };
}

/* ------------------------------- ITR-2 -------------------------------- */

export function buildItr2Json(
  profile: TaxProfile,
  comp: RegimeComputation,
  opts: { ay?: string; personal?: Partial<Record<string, string>> } = {}
): ItrDraftResult {
  const ay = opts.ay ?? "2026";
  const p = opts.personal ?? {};
  const cg = profile.capitalGains;
  const { map: chapVIA, total: totalChapVIA } = buildChapVIA(comp.deductionsAllowed);

  const json = {
    ITR: {
      ITR2: {
        CreationInfo: {
          SWVersionNo: "1.0",
          SWCreatedBy: "SW20000000",
          JSONCreatedBy: "TaxSenseAI",
          JSONCreationDate: new Date().toISOString().slice(0, 10),
        },
        Form_ITR2: {
          FormName: "ITR2",
          AssessmentYear: ay,
          SchemaVer: "Ver1.0",
        },
        PartA_GEN: {
          PersonalInfo: {
            AssesseeName: { FirstName: p.firstName ?? "", SurNameOrOrgName: p.lastName ?? "" },
            PAN: p.pan ?? "",
            Status: "I",
          },
          FilingStatus: {
            ReturnFileSec: 11,
            OptOutNewRegime: comp.regime === "old" ? "Y" : "N",
          },
        },
        ScheduleS: {
          GrossSalary: R(profile.salary?.grossSalary ?? 0),
          NetSalary: R(comp.heads.salary),
        },
        ScheduleHP: {
          PropertyDetails: profile.houseProperties.map((hp, idx) => ({
            PropertyNo: idx + 1,
            TypeOfProperty: hp.use === "self-occupied" ? "S" : "L",
            GrossRentReceived: R(hp.annualRent),
            TaxesPaidLocalAuth: R(hp.municipalTaxes),
            AnnualValue: R(Math.max(0, hp.annualRent - hp.municipalTaxes)),
            InterestPayable: R(hp.homeLoanInterest),
          })),
          TotalIncomeHP: R(comp.heads.houseProperty),
        },
        ScheduleCG: {
          ShortTermCapGain: {
            STCG111A: R(cg?.stcg111A ?? 0),
            STCGOther: R(cg?.stcgOther ?? 0),
            TotalSTCG: R((cg?.stcg111A ?? 0) + (cg?.stcgOther ?? 0)),
          },
          LongTermCapGain: {
            LTCG112A: R(cg?.ltcg112A ?? 0),
            LTCGExemption112A: R(Math.min(cg?.ltcg112A ?? 0, 125000)),
            TaxableLTCG112A: R(Math.max(0, (cg?.ltcg112A ?? 0) - 125000)),
            LTCGOther: R(cg?.ltcgOther ?? 0),
            TotalLTCG: R(comp.heads.capitalGains - ((cg?.stcg111A ?? 0) + (cg?.stcgOther ?? 0))),
          },
          TotalCapGains: R(comp.heads.capitalGains),
        },
        ScheduleOS: {
          TotalIncomeOS: R(comp.heads.otherSources),
        },
        ScheduleVIA: {
          Deductions: chapVIA,
          TotalChapVIADeductions: R(totalChapVIA),
        },
        PartB_TI: {
          GrossTotalIncome: R(comp.grossTotalIncome),
          TotalIncome: R(comp.totalIncome),
        },
        PartB_TTI: {
          GrossTaxLiability: R(comp.totalTaxLiability),
          TaxesPaid: R(comp.taxesPaid),
          BalTaxPayable: R(Math.max(0, comp.netPayable)),
          RefundDue: R(Math.max(0, -comp.netPayable)),
        },
      },
    },
  };

  return { form: "ITR-2", eligible: true, json, status: DRAFT_DISCLAIMER("ITR-2") };
}

/* ------------------------------- ITR-3 -------------------------------- */

export function buildItr3Json(
  profile: TaxProfile,
  comp: RegimeComputation,
  opts: { ay?: string; personal?: Partial<Record<string, string>> } = {}
): ItrDraftResult {
  const ay = opts.ay ?? "2026";
  const p = opts.personal ?? {};
  const { map: chapVIA, total: totalChapVIA } = buildChapVIA(comp.deductionsAllowed);

  const json = {
    ITR: {
      ITR3: {
        Form_ITR3: { FormName: "ITR3", AssessmentYear: ay, SchemaVer: "Ver1.0" },
        PartA_GEN: {
          PersonalInfo: { PAN: p.pan ?? "", AssesseeName: { SurNameOrOrgName: p.name ?? "" } },
          FilingStatus: { ReturnFileSec: 11, OptOutNewRegime: comp.regime === "old" ? "Y" : "N" },
        },
        ScheduleBP: {
          BusinessIncome: R(profile.business?.netIncome ?? comp.heads.business),
          PresumptiveFiling: profile.business?.presumptive ? "Y" : "N",
          NetPGBPIncome: R(comp.heads.business),
        },
        ScheduleVIA: { Deductions: chapVIA, TotalDeductions: R(totalChapVIA) },
        PartB_TI: { GrossTotalIncome: R(comp.grossTotalIncome), TotalIncome: R(comp.totalIncome) },
        PartB_TTI: { GrossTaxLiability: R(comp.totalTaxLiability), NetPayable: R(comp.netPayable) },
      },
    },
  };

  return { form: "ITR-3", eligible: true, json, status: DRAFT_DISCLAIMER("ITR-3") };
}

/* ------------------------------- ITR-4 -------------------------------- */

export function buildItr4Json(
  profile: TaxProfile,
  comp: RegimeComputation,
  opts: { ay?: string; personal?: Partial<Record<string, string>> } = {}
): ItrDraftResult {
  const ay = opts.ay ?? "2026";
  const p = opts.personal ?? {};
  const b = profile.business;
  const { map: chapVIA, total: totalChapVIA } = buildChapVIA(comp.deductionsAllowed);

  const json = {
    ITR: {
      ITR4: {
        Form_ITR4: { FormName: "ITR4", AssessmentYear: ay, Description: "Sugam - Presumptive Business & Profession" },
        PersonalInfo: { PAN: p.pan ?? "", AssesseeName: { SurNameOrOrgName: p.name ?? "" } },
        FilingStatus: { ReturnFileSec: 11, OptOutNewRegime: comp.regime === "old" ? "Y" : "N" },
        ScheduleBP_Presumptive: {
          Section44AD: {
            GrossReceiptsDigital: R(b?.netIncome ? b.netIncome * 1.5 : 0),
            PresumptiveProfit6Pct: R(b?.netIncome ?? 0),
          },
          Section44ADA: {
            GrossReceiptsProfessional: R(b?.netIncome ? b.netIncome * 2 : 0),
            PresumptiveProfit50Pct: R(b?.netIncome ?? 0),
          },
          TotalPresumptiveIncome: R(comp.heads.business),
        },
        ScheduleVIA: { Deductions: chapVIA, TotalChapVIADeductions: R(totalChapVIA) },
        PartB_TI: { GrossTotalIncome: R(comp.grossTotalIncome), TotalIncome: R(comp.totalIncome) },
        PartB_TTI: { GrossTaxLiability: R(comp.totalTaxLiability), BalTaxPayable: R(Math.max(0, comp.netPayable)) },
      },
    },
  };

  return { form: "ITR-4", eligible: true, json, status: DRAFT_DISCLAIMER("ITR-4 (Sugam)") };
}

/* ------------------------------- ITR-5 -------------------------------- */

export function buildItr5Json(
  firmDetails: {
    firmName: string;
    pan: string;
    isLlp: boolean;
    totalIncome: number;
    bookProfit: number;
    partnerRemunerationPaid: number;
    taxesPaid: number;
  },
  opts: { ay?: string } = {}
): ItrDraftResult {
  const ay = opts.ay ?? "2026";
  const tax = Math.round(firmDetails.totalIncome * 0.30);
  const surcharge = firmDetails.totalIncome > 10_000_000 ? Math.round(tax * 0.12) : 0;
  const cess = Math.round((tax + surcharge) * 0.04);
  const totalTax = tax + surcharge + cess;
  const netPayable = totalTax - firmDetails.taxesPaid;

  const json = {
    ITR: {
      ITR5: {
        Form_ITR5: { FormName: "ITR5", AssessmentYear: ay, Description: "For Partnership Firms, LLPs & AOPs" },
        PartA_GEN: {
          EntityInfo: { FirmName: firmDetails.firmName, PAN: firmDetails.pan, EntityType: firmDetails.isLlp ? "LLP" : "FIRM" },
          AuditApplicable: firmDetails.totalIncome > 10_000_000 ? "Y" : "N",
        },
        ScheduleBP: {
          BookProfit: R(firmDetails.bookProfit),
          PartnerRemunerationAllowed: R(firmDetails.partnerRemunerationPaid),
          NetTaxableProfit: R(firmDetails.totalIncome),
        },
        ScheduleAMT: {
          AdjustedTotalIncome: R(firmDetails.totalIncome),
          TaxPayableUnder115JC: R(Math.round(firmDetails.totalIncome * 0.185 * 1.04)),
        },
        PartB_TI: { TotalIncome: R(firmDetails.totalIncome) },
        PartB_TTI: {
          GrossTax: R(totalTax),
          TaxesPaid: R(firmDetails.taxesPaid),
          BalTaxPayable: R(Math.max(0, netPayable)),
          RefundDue: R(Math.max(0, -netPayable)),
        },
      },
    },
  };

  return { form: "ITR-5", eligible: true, json, status: DRAFT_DISCLAIMER("ITR-5 (Firms & LLPs)") };
}

/* ------------------------------- ITR-6 -------------------------------- */

export function buildItr6Json(
  corp: {
    companyName: string;
    cin: string;
    pan: string;
    regime: "115BAA" | "115BAB" | "normal";
    taxableIncome: number;
    bookProfit: number;
    matTax?: number;
    totalTaxLiability: number;
    taxesPaid: number;
  },
  opts: { ay?: string } = {}
): ItrDraftResult {
  const ay = opts.ay ?? "2026";
  const netPayable = corp.totalTaxLiability - corp.taxesPaid;

  const json = {
    ITR: {
      ITR6: {
        Form_ITR6: { FormName: "ITR6", AssessmentYear: ay, Description: "For Companies other than claiming exemption u/s 11" },
        PartA_GEN: {
          CorporateIdentity: { CompanyName: corp.companyName, CIN: corp.cin, PAN: corp.pan },
          TaxRegimeSelected: corp.regime === "115BAA" ? "Section 115BAA" : corp.regime === "115BAB" ? "Section 115BAB" : "Normal",
        },
        Schedule115BAA: {
          Opted115BAA: corp.regime === "115BAA" ? "Y" : "N",
          TaxRate: "22% + 10% Surcharge + 4% Cess",
        },
        ScheduleMAT: {
          Applicable: corp.regime === "normal" ? "Y" : "N",
          BookProfitUnder115JB: R(corp.bookProfit),
          MATLiability: R(corp.matTax ?? 0),
        },
        PartB_TI: { TotalIncome: R(corp.taxableIncome) },
        PartB_TTI: {
          GrossTaxLiability: R(corp.totalTaxLiability),
          TaxesPaid: R(corp.taxesPaid),
          BalTaxPayable: R(Math.max(0, netPayable)),
          RefundDue: R(Math.max(0, -netPayable)),
        },
      },
    },
  };

  return { form: "ITR-6", eligible: true, json, status: DRAFT_DISCLAIMER("ITR-6 (Corporate Enterprises)") };
}

/* --------------------------- Universal Router -------------------------- */

export function buildAnyItrJson(
  form: ItrFormType,
  profile: TaxProfile,
  comp: RegimeComputation,
  itr: ItrRecommendation,
  opts: { ay?: string; personal?: Partial<Record<string, string>> } = {}
): ItrDraftResult {
  switch (form) {
    case "ITR-1":
      return buildItr1Json(profile, comp, itr, opts);
    case "ITR-2":
      return buildItr2Json(profile, comp, opts);
    case "ITR-3":
      return buildItr3Json(profile, comp, opts);
    case "ITR-4":
      return buildItr4Json(profile, comp, opts);
    case "ITR-5":
      return buildItr5Json(
        {
          firmName: profile.name ?? "Firm Entity",
          pan: opts.personal?.pan ?? "",
          isLlp: false,
          totalIncome: comp.totalIncome,
          bookProfit: profile.business?.netIncome ?? comp.heads.business,
          partnerRemunerationPaid: 0,
          taxesPaid: comp.taxesPaid,
        },
        opts
      );
    case "ITR-6":
      return buildItr6Json(
        {
          companyName: profile.name ?? "Domestic Company",
          cin: opts.personal?.cin ?? "U72900DL2026PTC000000",
          pan: opts.personal?.pan ?? "",
          regime: "115BAA",
          taxableIncome: comp.totalIncome,
          bookProfit: profile.business?.netIncome ?? comp.heads.business,
          totalTaxLiability: comp.totalTaxLiability,
          taxesPaid: comp.taxesPaid,
        },
        opts
      );
    default:
      return {
        form,
        eligible: false,
        status: DRAFT_DISCLAIMER(form),
        reason: `${form} draft export is not automated in v1. Please file via official e-filing portal.`,
      };
  }
}
