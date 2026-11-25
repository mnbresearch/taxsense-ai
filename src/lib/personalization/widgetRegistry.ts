/**
 * MNB Research Reusable Widget Registry — TaxSense AI
 * Metadata and default configurations for dynamic dashboard widgets.
 */
import type { WidgetDefinition } from "./types";

export const ALL_WIDGETS: WidgetDefinition[] = [
  {
    id: "tax_overview",
    title: "Tax Liability & Regime Call",
    description: "Live real-time dual-regime tax computation, optimal regime recommendation, and net tax savings.",
    category: "core_engine",
    defaultSize: "half",
    requiredFeatureId: "tax_engine",
    targetPersonas: ["salaried", "trader_investor", "freelancer_consultant", "ca_practitioner", "corporate_cfo", "hni_real_estate"],
    icon: "🧮",
  },
  {
    id: "deadline_tracker",
    title: "Advance Tax & Statutory Deadlines",
    description: "Upcoming quarterly installment countdown, 15 March safe-harbour indicators, and calendar sync.",
    category: "practice_compliance",
    defaultSize: "half",
    requiredFeatureId: "advance_tax_planner",
    targetPersonas: ["freelancer_consultant", "trader_investor", "ca_practitioner", "corporate_cfo", "salaried"],
    icon: "🗓️",
  },
  {
    id: "crypto_shield",
    title: "Crypto & VDA (115BBH) Tax Shield",
    description: "Flat 30% tax ledger, strict loss quarantine status, and Section 194S 1% TDS reconciliation.",
    category: "investments_capital_gains",
    defaultSize: "half",
    requiredFeatureId: "crypto_tax_shield",
    targetPersonas: ["trader_investor"],
    icon: "🪙",
  },
  {
    id: "tds_radar",
    title: "26AS & AIS Credit Radar",
    description: "Cross-matching of employer and broker TDS credits, missing credits warning, and mismatch alerts.",
    category: "practice_compliance",
    defaultSize: "half",
    requiredFeatureId: "tds_26as_recon",
    targetPersonas: ["ca_practitioner", "freelancer_consultant", "salaried", "corporate_cfo"],
    icon: "🧾",
  },
  {
    id: "notice_radar",
    title: "AI Notice Defense & Scrutiny Radar",
    description: "Automated analysis of 143(1), 148A, and 245 demand notices with instant legal reply drafting.",
    category: "ai_notice_defense",
    defaultSize: "half",
    requiredFeatureId: "notice_defense_studio",
    targetPersonas: ["ca_practitioner", "salaried", "trader_investor", "corporate_cfo", "freelancer_consultant", "hni_real_estate"],
    icon: "🛡️",
  },
  {
    id: "regime_breakeven",
    title: "Regime Breakeven Curve",
    description: "Exact deductions required to beat the New Regime, highlighting the marginal relief cliff.",
    category: "salary_deductions",
    defaultSize: "half",
    requiredFeatureId: "regime_breakeven",
    targetPersonas: ["salaried", "ca_practitioner"],
    icon: "🎯",
  },
  {
    id: "client_roster",
    title: "Practice Client Roster",
    description: "Live roster of client returns, regime decisions, computation status, and one-click workspace load.",
    category: "practice_compliance",
    defaultSize: "full",
    requiredFeatureId: "client_workbook",
    targetPersonas: ["ca_practitioner"],
    icon: "🗂️",
  },
  {
    id: "corporate_mat",
    title: "Corporate Tax & MAT 115JB Snapshot",
    description: "Section 115BAA 22% vs Normal 25%/30% with MAT 15% credit carry-forward monitoring.",
    category: "corporate_mat",
    defaultSize: "half",
    requiredFeatureId: "corporate_mat_simulator",
    targetPersonas: ["corporate_cfo", "ca_practitioner"],
    icon: "🏢",
  },
  {
    id: "quick_actions",
    title: "Quick Statutory Actions",
    description: "One-click access to Form 16 parser, Rent Receipts, Take-Home calculator, and What-if Studio.",
    category: "core_engine",
    defaultSize: "full",
    requiredFeatureId: "tax_engine",
    targetPersonas: ["salaried", "freelancer_consultant", "trader_investor", "ca_practitioner", "corporate_cfo", "hni_real_estate"],
    icon: "⚡",
  },
  {
    id: "ai_assistant",
    title: "Conversational Tax Copilot",
    description: "Interactive AI advisor that computes taxes on the fly, answers section queries, and suggests strategies.",
    category: "core_engine",
    defaultSize: "full",
    requiredFeatureId: "tax_engine",
    targetPersonas: ["salaried", "freelancer_consultant", "trader_investor", "ca_practitioner", "corporate_cfo", "hni_real_estate"],
    icon: "🤖",
  },
];

export function getWidgetById(id: string): WidgetDefinition | undefined {
  return ALL_WIDGETS.find((w) => w.id === id);
}
