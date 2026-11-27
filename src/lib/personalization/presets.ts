/**
 * MNB Research Personalization Presets — TaxSense AI
 * Tailored persona profiles and default dashboard layouts.
 */
import type { DashboardLayout, UserPersona } from "./types";

export interface PersonaMetadata {
  id: UserPersona;
  title: string;
  tagline: string;
  description: string;
  icon: string;
  focusAreas: string[];
  defaultObjectives: string[];
  recommendedModules: string[];
}

export const PERSONA_PROFILES: Record<UserPersona, PersonaMetadata> = {
  salaried: {
    id: "salaried",
    title: "Salaried Tech & Corporate Professional",
    tagline: "Maximize take-home salary, HRA Rule 2A & New vs Old Regime breakeven",
    description: "Designed for individuals earning salary income looking to verify Form 16 against 26AS, optimize rent receipts, claim 80C/80D/NPS, and pick the best tax regime without confusion.",
    icon: "💼",
    focusAreas: ["Form 16 Import", "HRA Exemption", "CTC Designer", "Take-Home Salary", "Regime Breakeven"],
    defaultObjectives: [
      "Eliminate manual Form 16 entry",
      "Calculate optimal HRA exemption & generate rent receipts",
      "Determine exact New vs Old regime breakeven point",
      "Restructure CTC to minimize tax liability legally",
    ],
    recommendedModules: ["tax_engine", "scenario_studio", "import_doc", "hra_calculator", "rent_receipt_generator", "take_home_salary", "regime_breakeven"],
  },
  trader_investor: {
    id: "trader_investor",
    title: "Stock, F&O & Crypto Trader / Investor",
    tagline: "LTCG harvesting, 115BBH VDA shield & 194S TDS matching",
    description: "Tailored for active equity, derivatives (F&O), and digital asset investors navigating flat 30% crypto tax, strict loss quarantining, ₹1.25L 112A harvesting, and turnover calculations.",
    icon: "📈",
    focusAreas: ["Crypto 115BBH Shield", "LTCG Harvesting", "Advance Tax", "26AS Reconciliation", "AIS Mismatch Check"],
    defaultObjectives: [
      "Quarantine VDA/crypto gains and compute Section 115BBH 30% tax",
      "Reconcile Section 194S 1% crypto TDS deducted by exchanges",
      "Harvest ₹1.25L LTCG tax-free exemption before 31 March",
      "Avoid Section 234C interest penalties on quarterly capital gains",
    ],
    recommendedModules: ["tax_engine", "crypto_tax_shield", "ltcg_harvesting", "advance_tax_planner", "tds_26as_recon", "notice_defense_studio"],
  },
  freelancer_consultant: {
    id: "freelancer_consultant",
    title: "Independent Consultant / Freelancer (44ADA)",
    tagline: "50% presumptive income, 15 March one-shot advance tax & 80GG",
    description: "Tailored for software consultants, designers, legal/medical professionals, and freelancers seeking Section 44ADA presumptive benefits, zero book-keeping, and quarterly tax safe harbours.",
    icon: "💻",
    focusAreas: ["Section 44ADA", "One-Shot Advance Tax", "80GG Rent Deduction", "TDS 194J Credit Match", "GST Thresholds"],
    defaultObjectives: [
      "Apply 50% presumptive income u/s 44ADA safely without audit",
      "Track one-shot 15 March advance tax deadline to avoid Section 234B/C interest",
      "Reconcile client 194J (10%/2%) TDS credits against 26AS",
      "Claim Section 80GG rent deductions with Form 10BA compliance",
    ],
    recommendedModules: ["tax_engine", "advance_tax_planner", "sec_80gg", "sec_234_interest", "tds_26as_recon", "gst_toolkit"],
  },
  ca_practitioner: {
    id: "ca_practitioner",
    title: "Chartered Accountant & Tax Practitioner",
    tagline: "Multi-client workbook, Section 234 interest & AI notice defense studio",
    description: "Built for CAs, tax advocates, and filing firms managing dozens of individual and business clients. Features client workbooks, Rule 119A interest calculations, and automated High Court notice reply drafting.",
    icon: "⚖️",
    focusAreas: ["Client Workbook", "Section 234 Engine", "Notice Defense Studio", "44AB Audit Desk", "Corporate MAT Simulator"],
    defaultObjectives: [
      "Manage client roster with fast workspace switching and saved profiles",
      "Compute Section 234A/B/C interest with statutory Rule 119A rounding",
      "Draft formal High Court-cited legal petitions for 143(1), 148A, and 245 notices",
      "Reconcile bulk Form 26AS and AIS statements with zero data leaks",
    ],
    recommendedModules: ["client_workbook", "sec_234_interest", "notice_defense_studio", "tds_26as_recon", "regime_breakeven", "corporate_mat_simulator", "sec_44ab_audit", "tax_audit_3cd", "turnover_recon"],
  },
  corporate_cfo: {
    id: "corporate_cfo",
    title: "Corporate CFO & Enterprise Finance Head",
    tagline: "Section 115BAA vs MAT 115JB, Section 194T partner TDS & API platform",
    description: "Engineered for mid-market and enterprise finance heads balancing corporate income tax (115BAA 22%), MAT 15% credits, quarterly 24Q/26Q filings, and ERP payroll integration via secure REST APIs.",
    icon: "🏢",
    focusAreas: ["115BAA vs MAT 115JB", "Enterprise TDS 194T", "Developer APIs", "Advance Tax", "Notice Defense"],
    defaultObjectives: [
      "Simulate 115BAA (22%) vs Normal 25%/30% with 15% MAT u/s 115JB and credit carry-forward",
      "Manage quarterly Form 24Q/26Q TDS compliance and Section 194T partner deductions",
      "Integrate automated tax computations into payroll software using REST APIs & webhooks",
      "Defend against corporate scrutiny notices and transfer pricing adjustments",
    ],
    recommendedModules: ["corporate_mat_simulator", "enterprise_tds_desk", "advance_tax_planner", "notice_defense_studio", "api_platform", "tds_rates_desk"],
  },
  hni_real_estate: {
    id: "hni_real_estate",
    title: "High Net-Worth Individual / Real Estate Owner",
    tagline: "Property sale indexation vs 12.5%, Section 54 CGAS & multi-asset planning",
    description: "Designed for individuals with multiple residential/commercial properties, large capital investments, and inheritance considerations. Computes Section 54/54F exemptions and indexed grandfathering.",
    icon: "🏡",
    focusAreas: ["Property Capital Gains", "Section 54/54EC CGAS", "Residency Status", "LTCG Harvesting", "Notice Defense"],
    defaultObjectives: [
      "Compare 12.5% unindexed vs 20% indexed grandfathered property capital gains",
      "Plan Section 54/54F reinvestment timelines and Capital Gains Account Scheme (CGAS)",
      "Verify Section 6 residential status (ROR/RNOR) for global vs Indian income",
      "Protect against Section 148A reassessment notices on high-value asset transfers",
    ],
    recommendedModules: ["tax_engine", "property_capital_gains", "ltcg_harvesting", "residency_desk", "notice_defense_studio", "advance_tax_planner"],
  },
};

export function getDefaultLayoutForPersona(persona: UserPersona): DashboardLayout {
  switch (persona) {
    case "salaried":
      return {
        id: "layout_salaried_default",
        name: "Salaried Professional Command Center",
        persona: "salaried",
        widgets: [
          { widgetId: "tax_overview", order: 1, visible: true, size: "half" },
          { widgetId: "regime_breakeven", order: 2, visible: true, size: "half" },
          { widgetId: "quick_actions", order: 3, visible: true, size: "full" },
          { widgetId: "deadline_tracker", order: 4, visible: true, size: "half" },
          { widgetId: "tds_radar", order: 5, visible: true, size: "half" },
          { widgetId: "notice_radar", order: 6, visible: true, size: "half" },
          { widgetId: "ai_assistant", order: 7, visible: true, size: "full" },
        ],
      };

    case "trader_investor":
      return {
        id: "layout_trader_default",
        name: "Trader & Capital Gains Terminal",
        persona: "trader_investor",
        widgets: [
          { widgetId: "crypto_shield", order: 1, visible: true, size: "half" },
          { widgetId: "tax_overview", order: 2, visible: true, size: "half" },
          { widgetId: "deadline_tracker", order: 3, visible: true, size: "half" },
          { widgetId: "tds_radar", order: 4, visible: true, size: "half" },
          { widgetId: "quick_actions", order: 5, visible: true, size: "full" },
          { widgetId: "notice_radar", order: 6, visible: true, size: "half" },
          { widgetId: "ai_assistant", order: 7, visible: true, size: "full" },
        ],
      };

    case "freelancer_consultant":
      return {
        id: "layout_freelancer_default",
        name: "44ADA Professional Studio",
        persona: "freelancer_consultant",
        widgets: [
          { widgetId: "tax_overview", order: 1, visible: true, size: "half" },
          { widgetId: "deadline_tracker", order: 2, visible: true, size: "half" },
          { widgetId: "act_crosswalk", order: 3, visible: true, size: "half" },
          { widgetId: "tds_radar", order: 4, visible: true, size: "half" },
          { widgetId: "notice_radar", order: 5, visible: true, size: "half" },
          { widgetId: "quick_actions", order: 6, visible: true, size: "full" },
          { widgetId: "ai_assistant", order: 7, visible: true, size: "full" },
        ],
      };

    case "ca_practitioner":
      return {
        id: "layout_practitioner_default",
        name: "Chartered Accountant Practice Hub",
        persona: "ca_practitioner",
        widgets: [
          { widgetId: "client_roster", order: 1, visible: true, size: "full" },
          { widgetId: "tax_audit_suite", order: 2, visible: true, size: "half" },
          { widgetId: "practice_analytics", order: 3, visible: true, size: "half" },
          { widgetId: "act_crosswalk", order: 4, visible: true, size: "half" },
          { widgetId: "notice_radar", order: 5, visible: true, size: "half" },
          { widgetId: "mcp_api_bridge", order: 6, visible: true, size: "half" },
          { widgetId: "tds_radar", order: 7, visible: true, size: "half" },
          { widgetId: "deadline_tracker", order: 8, visible: true, size: "half" },
          { widgetId: "regime_breakeven", order: 9, visible: true, size: "half" },
          { widgetId: "corporate_mat", order: 10, visible: true, size: "half" },
          { widgetId: "tax_overview", order: 11, visible: true, size: "full" },
          { widgetId: "quick_actions", order: 12, visible: true, size: "full" },
          { widgetId: "ai_assistant", order: 13, visible: true, size: "full" },
        ],
      };

    case "corporate_cfo":
      return {
        id: "layout_cfo_default",
        name: "Enterprise Corporate Tax Command",
        persona: "corporate_cfo",
        widgets: [
          { widgetId: "corporate_mat", order: 1, visible: true, size: "half" },
          { widgetId: "mcp_api_bridge", order: 2, visible: true, size: "half" },
          { widgetId: "practice_analytics", order: 3, visible: true, size: "half" },
          { widgetId: "act_crosswalk", order: 4, visible: true, size: "half" },
          { widgetId: "deadline_tracker", order: 5, visible: true, size: "half" },
          { widgetId: "tds_radar", order: 6, visible: true, size: "half" },
          { widgetId: "notice_radar", order: 7, visible: true, size: "half" },
          { widgetId: "quick_actions", order: 8, visible: true, size: "full" },
          { widgetId: "ai_assistant", order: 9, visible: true, size: "full" },
        ],
      };

    case "hni_real_estate":
    default:
      return {
        id: "layout_hni_default",
        name: "HNI & Multi-Asset Tax Command",
        persona: "hni_real_estate",
        widgets: [
          { widgetId: "tax_overview", order: 1, visible: true, size: "half" },
          { widgetId: "deadline_tracker", order: 2, visible: true, size: "half" },
          { widgetId: "notice_radar", order: 3, visible: true, size: "half" },
          { widgetId: "tds_radar", order: 4, visible: true, size: "half" },
          { widgetId: "quick_actions", order: 5, visible: true, size: "full" },
          { widgetId: "ai_assistant", order: 6, visible: true, size: "full" },
        ],
      };
  }
}
