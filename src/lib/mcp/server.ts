/**
 * TaxSense AI — Model Context Protocol (MCP) Server Engine
 * Protocol: JSON-RPC 2.0 (MCP 2024-11-05 / 2025-03-26 Streamable HTTP compatible)
 *
 * Exposes 20 deterministic tax tools, 4 statutory resources, and 3 CA prompt workflows
 * backed directly by the verified TaxSense tax-engine modules.
 */
import { safeParseProfile } from "@/lib/tax-engine/validate";
import { computeV1 } from "@/lib/api/report";
import { batchComputeProfiles, parseCsvBatch } from "@/lib/batchCompute";
import { searchActCrosswalk, ACT_CROSSWALK, FINANCE_ACT_2026_MARKS } from "@/lib/act2025";
import { analyzeAndDraftNoticeDefense, type NoticeSection, type DiscrepancyReason } from "@/lib/noticeDefense";
import { computeInterest234 } from "@/lib/tax-engine/interest";
import { computeCorporateTax } from "@/lib/corporateTax";
import type { TaxProfile } from "@/lib/tax-engine/types";
import { computeVdaTax, type VdaTransaction } from "@/lib/cryptoTax";
import { importDocument, fieldsToPartialProfile } from "@/lib/intake/docImport";
import { upcomingDeadlines, DEADLINES } from "@/lib/deadlines";
import { addDays, APPLIES, cleanApplies, dues, todayIn } from "@/lib/dueDates";
import { auditApplicability, partnerRemuneration } from "@/lib/audit44ab";
import { TDS_SECTIONS } from "@/lib/tdsRates";
import { NEW_REGIME_SLABS, REBATE_87A, STANDARD_DEDUCTION } from "@/lib/tax-engine/constants";
import { calculateTaxAudit3Cd, type TaxAuditInput } from "@/lib/taxAudit3cd";
import { COUNTRY_TAX, checkTaxNumber, countryTaxCard, findTaxCountry, nexusFor, personalTax, sellingInto, PERSONAL_COUNTRIES, type StateSales } from "@/lib/world";
import { analyseNotice } from "@/lib/noticeRoom";
import { analyseGstNotice, isGstNotice } from "@/lib/gstNotice";
import { lettersFor, writeLetter, type LetterId } from "@/lib/noticeLetters";
import { checkReturn, readReturnJson, readStatement, ASK, type Figures } from "@/lib/returnCheck";
import { checkTds, readRows } from "@/lib/tdsCheck";
import { computeTurnoverReconciliation, type TurnoverReconInput } from "@/lib/turnoverRecon";

export const MCP_SERVER_INFO = {
  name: "taxsense-ai-mcp",
  version: "2.0.0",
  protocolVersion: "2024-11-05",
  description:
    "Indian Income-tax and CA practice (Income-tax Act 1961 ↔ Income-tax Act 2025 & Finance Act 2026), and tax by country for the rest of the world.",
};

export interface McpToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const MCP_TOOLS: McpToolDef[] = [
  {
    name: "compute_tax",
    description:
      "Compute Indian Income-tax under both Old and New Regimes (Sec. 115BAC / 2025 Act Sec. 202) with HRA Rule 2A, 87A/156 rebate, marginal relief, surcharge, cess, recommended ITR form, and ranked optimization moves.",
    inputSchema: {
      type: "object",
      required: ["profile"],
      properties: {
        profile: {
          type: "object",
          description:
            "TaxProfile object: age, residentialStatus, salary ({ grossSalary, basicPlusDA, hraReceived, rentPaid, isMetroCity, employerNpsContribution, professionalTax }), business ({ netIncome, presumptive }), capitalGains, deductions, taxesPaid.",
        },
      },
    },
  },
  {
    name: "batch_compute_clients",
    description:
      "Bulk-compute both regimes, savings, optimal regime, and ITR form for up to 500 client profiles using either a JSON array (`profiles`) or raw `csv` text.",
    inputSchema: {
      type: "object",
      properties: {
        profiles: { type: "array", items: { type: "object" } },
        csv: { type: "string", description: "CSV string with client rows" },
      },
    },
  },
  {
    name: "lookup_act_2025_crosswalk",
    description:
      "Translate sections between Income-tax Act, 1961 and Income-tax Act, 2025 (effective April 1, 2026 / Tax Year 2026-27) plus Finance Act 2026 changes.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Section number or topic, e.g. '87A', '115BAC', '148A', '194J', '44ADA'" },
        category: { type: "string", description: "Optional filter category or 'all'" },
      },
    },
  },
  {
    name: "analyze_and_draft_notice",
    description:
      "Analyze an Income-tax notice (143(1)/270(1), 139(9), 148A/281, 142(1), 245, 154), check the DIN is present, evaluate jurisdiction, list authorities to verify before filing, and draft a reply.",
    inputSchema: {
      type: "object",
      required: ["noticeSection", "discrepancyType"],
      properties: {
        noticeSection: { type: "string", enum: ["143(1)", "139(9)", "148A", "142(1)", "245", "154"] },
        discrepancyType: {
          type: "string",
          enum: [
            "tds_26as_mismatch",
            "ais_unreported_interest",
            "deduction_80c_disallowed",
            "deduction_80d_disallowed",
            "hra_rule2a_adjustment",
            "section87a_rebate_denial",
            "sft_high_value_transaction",
            "unpaid_self_assessment_tax",
            "wrong_itr_form_used",
            "time_barred_reassessment",
          ],
        },
        assessmentYear: { type: "string", description: "e.g. 'TY 2026-27' or 'AY 2026-27'" },
        din: { type: "string" },
        pan: { type: "string" },
        assesseeName: { type: "string" },
        demandAmount: { type: "number" },
        assesseeExplanation: { type: "string" },
      },
    },
  },
  {
    name: "compute_234_interest",
    description:
      "Compute Section 234A, 234B, and 234C interest (2025 Act Sec. 424/425) with statutory Rule 119A ₹100 rounding down and 12%/36% Q1/Q2 safe harbour tests.",
    inputSchema: {
      type: "object",
      required: ["assessedTax", "tdsCredits", "advanceByQuarter"],
      properties: {
        assessedTax: { type: "number" },
        tdsCredits: { type: "number" },
        advanceByQuarter: {
          type: "array",
          items: { type: "number" },
          description: "Cumulative advance tax paid at [15 Jun, 15 Sep, 15 Dec, 15 Mar]",
        },
        monthsLateFiling: { type: "number", default: 0 },
        monthsTo234BSettlement: { type: "number", default: 0 },
        presumptive: { type: "boolean", default: false },
      },
    },
  },
  {
    name: "compute_corporate_mat",
    description:
      "Compare Section 115BAA (22% / 2025 Act Sec. 200), Section 115BAB (15%), and Normal Corporate Regime (25%/30%) alongside 15% MAT u/s 115JB and MAT credit u/s 115JAA.",
    inputSchema: {
      type: "object",
      required: ["taxableIncome", "bookProfitPnl", "turnoverBaseYear"],
      properties: {
        companyName: { type: "string" },
        turnoverBaseYear: { type: "number", description: "Base year gross turnover in INR (e.g. 2500000000)" },
        taxableIncome: { type: "number" },
        bookProfitPnl: { type: "number" },
        isNewManufacturing: { type: "boolean" },
        broughtForwardMatCredit: { type: "number" },
      },
    },
  },
  {
    name: "compute_crypto_vda",
    description:
      "Compute Virtual Digital Asset (Crypto/NFT) tax u/s 115BBH (2025 Act Sec. 194) at flat 30% + 4% cess with strict loss-quarantine and Section 194S 1% TDS reconciliation + Schedule VDA.",
    inputSchema: {
      type: "object",
      required: ["trades"],
      properties: {
        trades: {
          type: "array",
          items: {
            type: "object",
            required: ["assetName", "saleConsideration", "costOfAcquisition"],
            properties: {
              id: { type: "string" },
              assetName: { type: "string" },
              assetType: { type: "string", enum: ["crypto", "nft", "token", "airdrop", "mining", "staking"] },
              saleDate: { type: "string" },
              saleConsideration: { type: "number" },
              costOfAcquisition: { type: "number" },
              tdsDeducted194S: { type: "number" },
            },
          },
        },
      },
    },
  },
  {
    name: "parse_form16_or_ais",
    description:
      "Deterministically parse Form 16 Part B or AIS/TIS pasted text into structured salary, deduction, and TDS fields with zero PII persistence.",
    inputSchema: {
      type: "object",
      required: ["text"],
      properties: {
        text: { type: "string" },
        kind: { type: "string", enum: ["form16", "ais"] },
      },
    },
  },
  {
    name: "list_tax_deadlines",
    description:
      `Upcoming due dates in India: income tax, TDS, TCS, GST, PF and ESI, company and LLP forms, with the rule behind each and any extension. Give \`applies\` for one person or business: ${Object.keys(APPLIES).join(", ")}.`,
    inputSchema: {
      type: "object",
      properties: {
        fromDate: { type: "string", description: "YYYY-MM-DD (defaults to today)" },
        limit: { type: "number", default: 6 },
        applies: { type: "array", items: { type: "string", enum: Object.keys(APPLIES) }, description: "What applies. Left out: income-tax dates only" },
        state: { type: "string", description: "First two digits of the GSTIN, for a quarterly filer's GSTR-3B" },
      },
    },
  },
  {
    name: "check_44ab_tax_audit",
    description:
      "Evaluate Section 44AB tax audit triggers, Section 44AD/44ADA (2025 Act Sec. 58) presumptive thresholds (₹3Cr/₹75L digital limits), and Section 40(b) partner remuneration ceiling.",
    inputSchema: {
      type: "object",
      required: ["kind", "turnover"],
      properties: {
        kind: { type: "string", enum: ["business", "profession"] },
        turnover: { type: "number" },
        cashWithin5pct: { type: "boolean", default: true },
        presumptive: { type: "boolean", default: true },
        belowPresumptiveFloor: { type: "boolean", default: false },
        incomeAboveExemption: { type: "boolean", default: true },
        optedOut44ADRecently: { type: "boolean", default: false },
        partnershipBookProfit: { type: "number", description: "Optional book profit to compute s.40(b) partner salary cap" },
      },
    },
  },
  {
    name: "check_tax_audit_3cd_clause",
    description:
      "Analyze Form 3CD tax audit disallowances under Section 44AB (Income-tax Act 1961) and Sections 58/59 (Income-tax Act 2025). Computes Clause 43B(h) MSME overdue payments with 15/45-day thresholds and Section 16 MSMED compound interest disallowance u/s 23, Clause 40A(3) cash expenditure limits (>₹10,000 / >₹35,000), Clause 40(a)(ia) 30% TDS defaults, and produces ICAI-compliant audit report qualifications.",
    inputSchema: {
      type: "object",
      required: ["grossTurnover", "netProfitPerProfitLoss"],
      properties: {
        financialYear: { type: "string", default: "2025-26" },
        assessmentYear: { type: "string", default: "2026-27" },
        entityName: { type: "string", default: "Assessee" },
        pan: { type: "string", default: "ABCDE1234F" },
        entityType: { type: "string", enum: ["proprietorship", "partnership", "llp", "private_limited", "public_limited"], default: "llp" },
        grossTurnover: { type: "number" },
        netProfitPerProfitLoss: { type: "number" },
        msmeInvoices: { type: "array", items: { type: "object" } },
        cashExpenditures: { type: "array", items: { type: "object" } },
        tdsDefaults: { type: "array", items: { type: "object" } },
        statutoryLiabilities: { type: "array", items: { type: "object" } },
        personalExpensesChargedToPl: { type: "number" },
        penaltiesAndFinesChargedToPl: { type: "number" },
        csrExpenditureChargedToPl: { type: "number" },
      },
    },
  },
  {
    name: "check_turnover_reconciliation",
    description:
      "Reconcile audited P&L turnover with GSTR-1, GSTR-3B & AIS. Returns the bridging schedule and a letter explaining the difference.",
    inputSchema: {
      type: "object",
      required: ["turnoverPerProfitLoss", "turnoverPerGstr1"],
      properties: {
        financialYear: { type: "string", default: "2025-26" },
        pan: { type: "string", default: "ABCDE1234F" },
        entityName: { type: "string", default: "Assessee" },
        turnoverPerProfitLoss: { type: "number" },
        turnoverPerGstr1: { type: "number" },
        turnoverPerGstr3b: { type: "number" },
        turnoverPerAis: { type: "number" },
        advancesReceivedForServices: { type: "number" },
        interStateBranchTransfers: { type: "number" },
        capitalAssetsGrossSaleValue: { type: "number" },
        recoveryOfExpensesNotChargedToPl: { type: "number" },
        exemptNonGstSuppliesInPl: { type: "number" },
        unbilledRevenueRecognizedInPl: { type: "number" },
        financialCreditNotesIssued: { type: "number" },
        pureAgentReimbursements: { type: "number" },
      },
    },
  },
  {
    name: "country_tax",
    description: "Headline VAT or GST, company tax, withholding, top personal rate, company return dates and e-invoicing for one of 146 countries, with source and review date.",
    inputSchema: { type: "object", required: ["country"], properties: { country: { type: "string", description: "Name or two-letter code, e.g. 'Germany' or 'DE'" } } },
  },
  {
    name: "selling_abroad",
    description: "Who accounts for VAT when a business in one country sells into another, what the invoice should say, and what is still to check.",
    inputSchema: { type: "object", required: ["from", "to"], properties: { from: { type: "string" }, to: { type: "string" }, what: { type: "string", enum: ["goods", "services"] }, buyer: { type: "string", enum: ["business", "consumer"] }, taxNumber: { type: "string", description: "The buyer's VAT or tax number, if given" } } },
  },
  {
    name: "personal_tax_abroad",
    description: `National income tax and employee contributions on a year's income, line by line, with what is left out. Countries: ${PERSONAL_COUNTRIES.map((p) => p.cc).join(", ")}. For India use compute_tax.`,
    inputSchema: { type: "object", required: ["country", "income"], properties: { country: { type: "string" }, income: { type: "number", description: "A year, in the country's currency" }, year: { type: "string" }, options: { type: "object", description: "e.g. { status: 'joint' }, { where: 'scot' }, { parts: '2' }, { age: '65' }" } } },
  },
  {
    name: "us_sales_tax_registration",
    description: "Compare sales into US states with each state's economic nexus line and say where a seller must register, where it is close, and where it is not.",
    inputSchema: { type: "object", required: ["states"], properties: { states: { type: "array", items: { type: "object", properties: { state: { type: "string" }, sales: { type: "number" }, orders: { type: "number" }, presence: { type: "boolean", description: "Staff, stock or an office there" } } } } } },
  },
  {
    name: "check_tax_number",
    description: "Check the shape and check digit of a VAT, GST or business number from 45 countries. Says nothing about whose it is; links the official register.",
    inputSchema: { type: "object", required: ["number"], properties: { number: { type: "string" }, country: { type: "string" } } },
  },
  {
    name: "read_notice",
    description: "Read the text of an Indian income-tax or GST notice: the section or form, the governing Act, when the reply is due, what is wrong on its face (time limit, wrong section, missing reference), and the papers to collect. Give `letter` to draft one: reply, time, rectify, stay or appeal. Facts not known are left in [BRACKETS]. It never cites a case.",
    inputSchema: { type: "object", required: ["text"], properties: { text: { type: "string", description: "The notice, at least 40 characters" }, receivedOn: { type: "string", description: "YYYY-MM-DD" }, returnFiledOn: { type: "string", description: "YYYY-MM-DD, income tax only" }, letter: { type: "string", enum: ["reply", "time", "rectify", "stay", "appeal"] }, name: { type: "string" }, explanation: { type: "string" } } },
  },
  {
    name: "check_tds",
    description: "Check a list of payments with the TDS cut on each, before the quarterly statement (tax year 2026-27, resident payees). Finds tax cut short, yearly and monthly limits crossed, missing or malformed PANs, late deposits with interest, and old section numbers with the payment code that replaces them. Bring every payment from April: the limits run through the year.",
    inputSchema: { type: "object", required: ["payments"], properties: { payments: { type: "array", maxItems: 2000, items: { type: "object", required: ["party", "section", "date", "amount", "tds"], properties: { party: { type: "string" }, pan: { type: "string" }, section: { type: "string", description: "Payment code such as 1027, or old section such as 194J(b)" }, date: { type: "string", description: "YYYY-MM-DD, paid or credited, whichever is earlier" }, amount: { type: "number", description: "Before GST" }, tds: { type: "number" }, deposited: { type: "string", description: "YYYY-MM-DD" } } } } } },
  },
  {
    name: "check_return",
    description: "Compare the figures in an Indian income-tax return with the text of the AIS, Form 26AS and Form 16. Says what was reported and is missing, what each gap leads to, and TDS not claimed. Income reported by two routes is counted once. Every total carries the lines it came from.",
    inputSchema: { type: "object", required: ["statements"], properties: { statements: { type: "array", items: { type: "string" }, description: "The text of each statement" }, figures: { type: "object", description: `What the return says, in rupees. Keys: ${ASK.join(", ")}` }, returnJson: { type: "string", description: "Or the return's JSON file as text" } } },
  },
];

export const MCP_RESOURCES = [
  {
    uri: "taxsense://statutes/act-2025-crosswalk",
    name: "Income-tax Act 1961 to Act 2025 Section Crosswalk",
    mimeType: "application/json",
    description: "Complete CA reference mapping old 1961 sections to Income-tax Act 2025 sections.",
  },
  {
    uri: "taxsense://statutes/finance-act-2026",
    name: "Finance Act 2026 & Tax Year 2026-27 Key Marks",
    mimeType: "application/json",
    description: "Updated LRS 2% TCS, derivatives STT rates, extended March 31 return window, and slab thresholds.",
  },
  {
    uri: "taxsense://statutes/tds-rates-2026",
    name: "TDS Rates & Consolidated Section 393 Reference",
    mimeType: "application/json",
    description: "Threshold & rate schedule across 192, 194A, 194C, 194H, 194I, 194J, 194S, 194T.",
  },
  {
    uri: "taxsense://statutes/slabs-ty26-27",
    name: "Statutory Slabs, 87A/156 Rebate & Standard Deduction",
    mimeType: "application/json",
    description: "Direct Tax brackets for Old & New regimes.",
  },
];

export const MCP_PROMPTS = [
  {
    name: "ca_client_regime_audit",
    description: "Run an end-to-end Old vs New regime & 80CCD(2)/HRA tax optimization memo for a CA client.",
    arguments: [
      { name: "clientName", description: "Name or reference label", required: true },
      { name: "grossIncome", description: "Annual gross income in INR", required: true },
    ],
  },
  {
    name: "notice_rebuttal_brief",
    description: "Analyze a CPC 143(1)/270(1) or 148A/281 notice and draft a reply.",
    arguments: [
      { name: "noticeSection", description: "Notice section (e.g. 143(1), 148A)", required: true },
      { name: "discrepancy", description: "Core issue (e.g. tds_26as_mismatch)", required: true },
    ],
  },
  {
    name: "corporate_115baa_memo",
    description: "Evaluate domestic company transition from Normal Tax + MAT 115JB to Section 115BAA (Sec. 200).",
    arguments: [
      { name: "companyName", description: "Corporate entity name", required: true },
      { name: "taxableIncome", description: "Taxable income in INR", required: true },
    ],
  },
];

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export function isDiscoveryMethod(method: string): boolean {
  return (
    method === "initialize" ||
    method === "notifications/initialized" ||
    method === "ping" ||
    method === "tools/list" ||
    method === "resources/list" ||
    method === "prompts/list"
  );
}

export function executeMcpTool(name: string, args: Record<string, unknown> = {}) {
  switch (name) {
    case "compute_tax": {
      const parsed = safeParseProfile(args.profile);
      if (!parsed.ok) {
        return { isError: true, data: { error: `Invalid tax profile: ${parsed.error}` } };
      }
      return { isError: false, data: computeV1(parsed.profile) };
    }

    case "batch_compute_clients": {
      if (Array.isArray(args.profiles)) {
        if (args.profiles.length > 500) {
          return { isError: true, data: { error: "Batch size cannot exceed 500 profiles." } };
        }
        return { isError: false, data: batchComputeProfiles(args.profiles as Array<Partial<TaxProfile> & { id?: string }>) };
      }
      if (typeof args.csv === "string" && args.csv.trim()) {
        const parsed = parseCsvBatch(args.csv);
        return { isError: false, data: batchComputeProfiles(parsed) };
      }
      return { isError: true, data: { error: "Provide either `profiles` array or `csv` string." } };
    }

    case "lookup_act_2025_crosswalk": {
      const q = typeof args.query === "string" ? args.query : "";
      const cat = typeof args.category === "string" ? args.category : "all";
      const matches = searchActCrosswalk(q, cat);
      return {
        isError: false,
        data: {
          query: q,
          count: matches.length,
          matches,
          financeAct2026Marks: FINANCE_ACT_2026_MARKS,
        },
      };
    }

    case "analyze_and_draft_notice": {
      const noticeSection = (args.noticeSection as NoticeSection) || "143(1)";
      const discrepancyType = (args.discrepancyType as DiscrepancyReason) || "tds_26as_mismatch";
      const result = analyzeAndDraftNoticeDefense({
        noticeSection,
        discrepancyType,
        assessmentYear: typeof args.assessmentYear === "string" ? args.assessmentYear : "TY 2026-27",
        din: typeof args.din === "string" ? args.din : "DIN202611048291048",
        pan: typeof args.pan === "string" ? args.pan : "ABCDE1234F",
        assesseeName: typeof args.assesseeName === "string" ? args.assesseeName : "Client Assessee",
        demandAmount: typeof args.demandAmount === "number" ? args.demandAmount : 0,
        assesseeExplanation: typeof args.assesseeExplanation === "string" ? args.assesseeExplanation : undefined,
      });
      return { isError: false, data: result };
    }

    case "compute_234_interest": {
      const q = Array.isArray(args.advanceByQuarter) ? args.advanceByQuarter.map(Number) : [0, 0, 0, 0];
      const adv: [number, number, number, number] = [q[0] ?? 0, q[1] ?? 0, q[2] ?? 0, q[3] ?? 0];
      const result = computeInterest234({
        assessedTax: Number(args.assessedTax ?? 0),
        tdsCredits: Number(args.tdsCredits ?? 0),
        advanceByQuarter: adv,
        monthsLateFiling: Number(args.monthsLateFiling ?? 0),
        monthsTo234BSettlement: Number(args.monthsTo234BSettlement ?? 0),
        presumptive: Boolean(args.presumptive),
      });
      return { isError: false, data: result };
    }

    case "compute_corporate_mat": {
      const result = computeCorporateTax({
        companyName: typeof args.companyName === "string" ? args.companyName : undefined,
        turnoverBaseYear: Number(args.turnoverBaseYear ?? 500_000_000),
        taxableIncome: Number(args.taxableIncome ?? 0),
        bookProfitPnl: Number(args.bookProfitPnl ?? 0),
        isNewManufacturing: Boolean(args.isNewManufacturing),
        broughtForwardMatCredit: Number(args.broughtForwardMatCredit ?? 0),
      });
      return { isError: false, data: result };
    }

    case "compute_crypto_vda": {
      const rawTrades = Array.isArray(args.trades) ? args.trades : [];
      const trades: VdaTransaction[] = rawTrades.map((item, idx) => {
        const t = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
        return {
          id: String(t.id ?? `vda_${idx + 1}`),
          assetName: String(t.assetName ?? "BTC"),
          assetType: (t.assetType as VdaTransaction["assetType"]) ?? "crypto",
          saleDate: String(t.saleDate ?? "2026-11-15"),
          saleConsideration: Number(t.saleConsideration ?? 0),
          costOfAcquisition: Number(t.costOfAcquisition ?? 0),
          tdsDeducted194S: t.tdsDeducted194S !== undefined ? Number(t.tdsDeducted194S) : undefined,
        };
      });
      return { isError: false, data: computeVdaTax(trades) };
    }

    case "parse_form16_or_ais": {
      const text = typeof args.text === "string" ? args.text : "";
      if (!text.trim()) return { isError: true, data: { error: "text is required" } };
      const kind = args.kind === "form16" || args.kind === "ais" ? args.kind : undefined;
      const r = importDocument(text, kind);
      return {
        isError: false,
        data: {
          recognised: r.recognised,
          kind: r.kind,
          fields: r.fields.map((f) => ({ path: f.path, label: f.label, value: f.value })),
          partialProfile: fieldsToPartialProfile(r.fields),
          notes: r.notes,
        },
      };
    }

    case "list_tax_deadlines": {
      const from = typeof args.fromDate === "string" ? new Date(args.fromDate + "T00:00:00+05:30") : new Date();
      const limit = Math.min(50, Math.max(1, Number(args.limit ?? 6) || 6)), applies = cleanApplies(args.applies);
      if (applies.length) {
        const day = Number.isNaN(from.getTime()) ? todayIn() : todayIn("Asia/Kolkata", from), list = dues(applies, day, addDays(day, 430), { state: typeof args.state === "string" ? args.state : null });
        return { isError: false, data: { upcoming: list.slice(0, limit), totalScheduled: list.length, calendar: `https://taxsense.mnbresearch.com/api/calendar?for=${applies.join(",")}` } };
      }
      return {
        isError: false,
        data: {
          upcoming: upcomingDeadlines(Number.isNaN(from.getTime()) ? new Date() : from, limit),
          totalScheduled: DEADLINES.length,
        },
      };
    }

    case "country_tax": {
      const c = findTaxCountry(args.country);
      if (!c) return { isError: true, data: { error: `We hold no rates for that place. ${COUNTRY_TAX.length} countries are held; give a name or a two-letter code.` } };
      return { isError: false, data: countryTaxCard(c.cc) };
    }

    case "selling_abroad": {
      const r = sellingInto({ from: String(args.from ?? ""), to: String(args.to ?? ""), what: args.what === "goods" ? "goods" : "services", buyer: args.buyer === "consumer" ? "consumer" : "business", taxNumber: typeof args.taxNumber === "string" ? args.taxNumber : undefined });
      return { isError: "error" in r, data: r };
    }

    case "personal_tax_abroad": {
      const c = findTaxCountry(args.country);
      const o = args.options && typeof args.options === "object" && !Array.isArray(args.options) ? Object.fromEntries(Object.entries(args.options).map(([k, v]) => [k, String(v)])) : {};
      const r = personalTax(c?.cc ?? "", Number(args.income), typeof args.year === "string" ? args.year : undefined, o);
      return { isError: "error" in r, data: r };
    }

    case "us_sales_tax_registration": {
      const rows = (Array.isArray(args.states) ? args.states : []).slice(0, 60).map((x): StateSales => ({ state: String(x?.state ?? ""), sales: Number(x?.sales) || 0, orders: x?.orders === undefined ? undefined : Number(x.orders) || 0, presence: x?.presence === true }));
      if (!rows.length) return { isError: true, data: { error: "Give `states`: [{ state, sales, orders?, presence? }]." } };
      return { isError: false, data: { states: nexusFor(rows) } };
    }

    case "check_tax_number": {
      const c = findTaxCountry(args.country), r = checkTaxNumber(String(args.number ?? ""), c?.cc ?? null);
      return r ? { isError: false, data: r } : { isError: true, data: { error: "Name the country: the number does not start with a code we know." } };
    }

    case "read_notice": {
      const text = String(args.text ?? "").slice(0, 40_000), s = (k: string, n = 200) => (typeof args[k] === "string" ? (args[k] as string).slice(0, n) : "");
      if (text.trim().length < 40) return { isError: true, data: { error: "Give `text`: the notice itself, at least 40 characters." } };
      const a = isGstNotice(text) ? analyseGstNotice(text, { receivedOn: s("receivedOn", 10) || null }) : analyseNotice(text, { receivedOn: s("receivedOn", 10) || null, returnFiledOn: s("returnFiledOn", 10) || null });
      const letters = lettersFor(a), want = s("letter", 10) as LetterId;
      if (want && !letters.some((l) => l.id === want)) return { isError: true, data: { error: letters.length ? `For this notice the letters are: ${letters.map((l) => l.id).join(", ")}.` : "The kind of notice could not be read, so no letter can be drafted.", analysis: a } };
      return { isError: false, data: { analysis: a, lettersAvailable: letters, ...(want ? { letter: writeLetter(want, a, [], { name: s("name"), explanation: s("explanation", 3000) }) } : {}) } };
    }

    case "check_tds": {
      const list = (Array.isArray(args.payments) ? args.payments : []).slice(0, 2000) as Record<string, unknown>[], v = (x: Record<string, unknown>, k: string) => (x && (typeof x[k] === "string" || typeof x[k] === "number") ? String(x[k]).slice(0, 200) : "");
      const t = readRows([["Party", "PAN", "Section or code", "Date paid or credited", "Amount before GST", "TDS cut", "Date deposited"], ...list.map((x) => ["party", "pan", "section", "date", "amount", "tds", "deposited"].map((k) => v(x, k)))]);
      if (!t.ok) return { isError: true, data: { error: t.error } }; if (!list.some((x) => v(x, "deposited"))) t.missing.push("deposited"); if (!list.some((x) => v(x, "pan"))) t.missing.push("pan");
      const c = checkTds(t, todayIn()); return { isError: false, data: { rows_are: "counted from 2, because the headings are row 1", ...c.totals, findings: c.findings, lines: c.lines.map((l) => ({ party: l.party, pan: l.pan, kind: l.rule.name, code: l.code, paid: l.paid, taxable: l.liable, rate: l.rate, due: l.due, cut: l.cut })), notes: c.notes, statement: c.statement } };
    }

    case "check_return": {
      const st = (Array.isArray(args.statements) ? args.statements : []).slice(0, 6).map((t) => readStatement(String(t).slice(0, 400_000)));
      const items = st.flatMap((x) => x.items); if (!items.length) return { isError: true, data: { error: "No income or tax lines were found. Give `statements`: the text of the AIS, Form 26AS or Form 16." } };
      const given = args.figures && typeof args.figures === "object" ? (args.figures as Record<string, unknown>) : {}, j = typeof args.returnJson === "string" ? readReturnJson(args.returnJson) : null;
      const figures: Figures = { ...j?.figures }; for (const k of ASK) { const v = Number(given[k]); if (given[k] !== undefined && given[k] !== null && Number.isFinite(v)) figures[k] = v; }
      return { isError: false, data: { read: st.map((x) => ({ statement: x.kind, lines: x.items.length })), ...checkReturn(items, figures) } };
    }

    case "check_44ab_tax_audit": {
      const audit = auditApplicability({
        kind: args.kind === "profession" ? "profession" : "business",
        turnover: Number(args.turnover ?? 0),
        cashWithin5pct: args.cashWithin5pct !== undefined ? Boolean(args.cashWithin5pct) : true,
        presumptive: args.presumptive !== undefined ? Boolean(args.presumptive) : true,
        belowPresumptiveFloor: Boolean(args.belowPresumptiveFloor),
        incomeAboveExemption: args.incomeAboveExemption !== undefined ? Boolean(args.incomeAboveExemption) : true,
        optedOut44ADRecently: Boolean(args.optedOut44ADRecently),
      });
      const partnerCap =
        args.partnershipBookProfit !== undefined
          ? partnerRemuneration(Number(args.partnershipBookProfit))
          : null;
      return { isError: false, data: { audit, partnerRemunerationCap: partnerCap } };
    }

    case "check_tax_audit_3cd_clause": {
      const input: TaxAuditInput = {
        financialYear: String(args.financialYear || "2025-26"),
        assessmentYear: String(args.assessmentYear || "2026-27"),
        entityName: String(args.entityName || "Assessee"),
        pan: String(args.pan || "ABCDE1234F"),
        entityType: (args.entityType as TaxAuditInput["entityType"]) || "llp",
        grossTurnover: Number(args.grossTurnover || 0),
        netProfitPerProfitLoss: Number(args.netProfitPerProfitLoss || 0),
        msmeInvoices: Array.isArray(args.msmeInvoices) ? (args.msmeInvoices as TaxAuditInput["msmeInvoices"]) : [],
        cashExpenditures: Array.isArray(args.cashExpenditures) ? (args.cashExpenditures as TaxAuditInput["cashExpenditures"]) : [],
        tdsDefaults: Array.isArray(args.tdsDefaults) ? (args.tdsDefaults as TaxAuditInput["tdsDefaults"]) : [],
        statutoryLiabilities: Array.isArray(args.statutoryLiabilities) ? (args.statutoryLiabilities as TaxAuditInput["statutoryLiabilities"]) : [],
        personalExpensesChargedToPl: Number(args.personalExpensesChargedToPl || 0),
        penaltiesAndFinesChargedToPl: Number(args.penaltiesAndFinesChargedToPl || 0),
        csrExpenditureChargedToPl: Number(args.csrExpenditureChargedToPl || 0),
      };
      const res = calculateTaxAudit3Cd(input);
      return { isError: false, data: res };
    }

    case "check_turnover_reconciliation": {
      const input: TurnoverReconInput = {
        financialYear: String(args.financialYear || "2025-26"),
        pan: String(args.pan || "ABCDE1234F"),
        entityName: String(args.entityName || "Assessee"),
        turnoverPerProfitLoss: Number(args.turnoverPerProfitLoss || 0),
        turnoverPerGstr1: Number(args.turnoverPerGstr1 || 0),
        turnoverPerGstr3b: Number(args.turnoverPerGstr3b || args.turnoverPerGstr1 || 0),
        turnoverPerAis: Number(args.turnoverPerAis || args.turnoverPerGstr1 || 0),
        advancesReceivedForServices: Number(args.advancesReceivedForServices || 0),
        interStateBranchTransfers: Number(args.interStateBranchTransfers || 0),
        capitalAssetsGrossSaleValue: Number(args.capitalAssetsGrossSaleValue || 0),
        recoveryOfExpensesNotChargedToPl: Number(args.recoveryOfExpensesNotChargedToPl || 0),
        exemptNonGstSuppliesInPl: Number(args.exemptNonGstSuppliesInPl || 0),
        unbilledRevenueRecognizedInPl: Number(args.unbilledRevenueRecognizedInPl || 0),
        financialCreditNotesIssued: Number(args.financialCreditNotesIssued || 0),
        pureAgentReimbursements: Number(args.pureAgentReimbursements || 0),
      };
      const res = computeTurnoverReconciliation(input);
      return { isError: false, data: res };
    }

    default:
      return { isError: true, data: { error: `Unknown MCP tool: ${name}` } };
  }
}

export function readMcpResource(uri: string): { contents: Array<{ uri: string; mimeType: string; text: string }> } | null {
  switch (uri) {
    case "taxsense://statutes/act-2025-crosswalk":
      return {
        contents: [{ uri, mimeType: "application/json", text: JSON.stringify(ACT_CROSSWALK, null, 2) }],
      };
    case "taxsense://statutes/finance-act-2026":
      return {
        contents: [{ uri, mimeType: "application/json", text: JSON.stringify(FINANCE_ACT_2026_MARKS, null, 2) }],
      };
    case "taxsense://statutes/tds-rates-2026":
      return {
        contents: [{ uri, mimeType: "application/json", text: JSON.stringify(TDS_SECTIONS, null, 2) }],
      };
    case "taxsense://statutes/slabs-ty26-27":
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify({ NEW_REGIME_SLABS, REBATE_87A, STANDARD_DEDUCTION }, null, 2),
          },
        ],
      };
    default:
      return null;
  }
}

export function getMcpPrompt(name: string, args: Record<string, string> = {}) {
  switch (name) {
    case "ca_client_regime_audit":
      return {
        description: "Client dual-regime & optimization workflow",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Evaluate Old vs New Regime (Sec. 115BAC / 2025 Act Sec. 202) for client ${args.clientName ?? "Client"} with annual income ₹${args.grossIncome ?? "2400000"}. Call \`compute_tax\` first, then \`lookup_act_2025_crosswalk\` for dual-act citations, and summarize rupee-exact saving levers.`,
            },
          },
        ],
      };
    case "notice_rebuttal_brief":
      return {
        description: "Notice defense & petition workflow",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Analyze notice u/s ${args.noticeSection ?? "143(1)"} regarding ${args.discrepancy ?? "tds_26as_mismatch"}. Call \`analyze_and_draft_notice\`, verify DIN validity and High Court authorities, and prepare a formal e-Proceedings petition.`,
            },
          },
        ],
      };
    case "corporate_115baa_memo":
      return {
        description: "Corporate MAT vs 115BAA evaluation",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `Run \`compute_corporate_mat\` for ${args.companyName ?? "Domestic Co"} on taxable income ₹${args.taxableIncome ?? "50000000"}. Advise whether exercising Form 10-IC u/s 115BAA / 2025 Act Sec. 200 outperforms MAT 115JB.`,
            },
          },
        ],
      };
    default:
      return null;
  }
}
