/**
 * TaxSense AI — Adaptive Question-Driven Tool Recommender
 * Asks role-conditional questions and ranks/filters the entire statutory suite
 * so every customer sees ONLY what matters to them FIRST.
 */
import type { FeatureDefinition, UserPersona } from "./types";

export interface IntentOption {
  id: string;
  label: string;
  boostFeatures: string[];
}

export const ROLE_INTENTS: Record<UserPersona, IntentOption[]> = {
  ca_practitioner: [
    {
      id: "ca_notices",
      label: "Defend 143(1) / 148A Notices & Scrutiny",
      boostFeatures: ["notice_defense_studio", "act_2025_crosswalk", "sec_234_interest", "tds_26as_recon", "client_workbook"],
    },
    {
      id: "ca_clients_bulk",
      label: "Manage Multi-Client Book & Bulk Filings",
      boostFeatures: ["client_workbook", "bulk_compute_audit", "itr_forms_navigator", "deadline_calendar_sync", "sec_44ab_audit"],
    },
    {
      id: "ca_act2025",
      label: "1961 → 2025 Act Transition & Corporate MAT",
      boostFeatures: ["act_2025_crosswalk", "corporate_mat_simulator", "enterprise_tds_desk", "tds_rates_desk", "sec_44ab_audit"],
    },
    {
      id: "ca_mcp_ai",
      label: "Connect MCP Server & API Keys to AI Agents",
      boostFeatures: ["api_platform", "bulk_compute_audit", "client_workbook", "notice_defense_studio", "tax_engine"],
    },
  ],
  salaried: [
    {
      id: "salaried_regime",
      label: "Compare Old vs New & Maximize Take-Home",
      boostFeatures: ["tax_engine", "regime_breakeven", "take_home_salary", "scenario_studio", "slab_cliff_explorer"],
    },
    {
      id: "salaried_form16_hra",
      label: "Import Form 16 & Generate HRA Rent Receipts",
      boostFeatures: ["import_doc", "hra_calculator", "rent_receipt_generator", "tds_26as_recon", "itr_filing_kit"],
    },
    {
      id: "salaried_ctc",
      label: "Restructure CTC (Employer NPS u/s 80CCD(2))",
      boostFeatures: ["ctc_designer", "scenario_studio", "regime_breakeven", "tax_playbook", "tax_engine"],
    },
  ],
  trader_investor: [
    {
      id: "trader_crypto",
      label: "Crypto / VDA (115BBH) & 1% TDS (194S)",
      boostFeatures: ["crypto_tax_shield", "tds_26as_recon", "notice_defense_studio", "tax_engine", "itr_forms_navigator"],
    },
    {
      id: "trader_equity_harvest",
      label: "LTCG ₹1.25L Harvesting & Equity/F&O Filing",
      boostFeatures: ["ltcg_harvesting", "advance_tax_planner", "sec_234_interest", "slab_cliff_explorer", "tax_engine"],
    },
  ],
  freelancer_consultant: [
    {
      id: "freelance_44ada",
      label: "Apply 50% Presumptive (44ADA / Sec. 58) & Advance Tax",
      boostFeatures: ["sec_44ab_audit", "advance_tax_planner", "tax_engine", "sec_234_interest", "act_2025_crosswalk"],
    },
    {
      id: "freelance_gst_tds",
      label: "Reconcile 194J TDS, 80GG Rent & GST Compliance",
      boostFeatures: ["tds_26as_recon", "sec_80gg", "gst_toolkit", "deadline_calendar_sync", "tax_playbook"],
    },
  ],
  corporate_cfo: [
    {
      id: "cfo_mat_115baa",
      label: "115BAA (Sec. 200) vs MAT 115JB Strategy",
      boostFeatures: ["corporate_mat_simulator", "act_2025_crosswalk", "sec_234_interest", "itr_forms_navigator", "advance_tax_planner"],
    },
    {
      id: "cfo_tds_api",
      label: "Form 24Q/26Q/194T Compliance & Payroll Batch API/MCP",
      boostFeatures: ["enterprise_tds_desk", "api_platform", "bulk_compute_audit", "tds_rates_desk", "tds_26as_recon"],
    },
  ],
  hni_real_estate: [
    {
      id: "hni_property",
      label: "Property Sale Capital Gains (12.5% vs 20% Indexed & Sec. 54)",
      boostFeatures: ["property_capital_gains", "ltcg_harvesting", "act_2025_crosswalk", "notice_defense_studio", "advance_tax_planner"],
    },
    {
      id: "hni_nri_gifts",
      label: "NRI / RNOR Residential Status & High-Value LRS/Gifts",
      boostFeatures: ["residency_desk", "act_2025_crosswalk", "notice_defense_studio", "tax_playbook", "tax_engine"],
    },
  ],
};

export interface SituationFlag {
  id: string;
  label: string;
  boostFeatures: string[];
}

export const SITUATION_FLAGS: SituationFlag[] = [
  { id: "has_notices", label: "Received / Expecting IT Notice", boostFeatures: ["notice_defense_studio", "sec_234_interest", "tds_26as_recon"] },
  { id: "has_crypto", label: "Crypto / NFT / VDA Trades", boostFeatures: ["crypto_tax_shield", "tds_26as_recon"] },
  { id: "manages_clients", label: "Manage Multiple Clients", boostFeatures: ["client_workbook", "bulk_compute_audit", "sec_44ab_audit"] },
  { id: "needs_mcp_api", label: "AI Agent (MCP) / Payroll API", boostFeatures: ["api_platform", "bulk_compute_audit"] },
  { id: "act_2025_transition", label: "Income-tax Act, 2025 Citations", boostFeatures: ["act_2025_crosswalk", "tds_rates_desk"] },
  { id: "has_property_cg", label: "Property Sale / Heavy LTCG", boostFeatures: ["property_capital_gains", "ltcg_harvesting"] },
];

export interface DiscoveryAnswers {
  persona: UserPersona;
  intentId: string;
  situations: string[];
}

export interface RankedFeature {
  feature: FeatureDefinition;
  score: number;
  reasons: string[];
  isTopMatch: boolean;
}

export function rankFeaturesForCustomer(
  features: FeatureDefinition[],
  answers: DiscoveryAnswers,
  favoriteIds: string[] = []
): { topMatches: RankedFeature[]; otherTools: RankedFeature[] } {
  const personaIntents = ROLE_INTENTS[answers.persona] ?? [];
  const activeIntent = personaIntents.find((x) => x.id === answers.intentId) ?? personaIntents[0];
  const activeFlags = SITUATION_FLAGS.filter((f) => answers.situations.includes(f.id));

  const ranked: RankedFeature[] = features.map((feat) => {
    let score = 0;
    const reasons: string[] = [];

    // 1. Primary Goal Match (strongest weight)
    if (activeIntent) {
      const idx = activeIntent.boostFeatures.indexOf(feat.id);
      if (idx !== -1) {
        score += 65 - idx * 6;
        reasons.push(`Primary goal match`);
      }
    }

    // 2. Role / Persona relevance
    const pIdx = feat.targetPersonas.indexOf(answers.persona);
    if (pIdx !== -1) {
      score += pIdx === 0 ? 30 : 20;
      reasons.push(`Built for your role`);
    }

    // 3. Situation modifiers
    for (const flag of activeFlags) {
      if (flag.boostFeatures.includes(feat.id)) {
        score += 25;
        reasons.push(flag.label);
      }
    }

    // 4. User Favorites slight lift
    if (favoriteIds.includes(feat.id)) {
      score += 8;
    }

    const cappedScore = Math.min(99, score);
    return {
      feature: feat,
      score: cappedScore,
      reasons: [...new Set(reasons)],
      isTopMatch: cappedScore >= 40,
    };
  });

  ranked.sort((a, b) => b.score - a.score || a.feature.name.localeCompare(b.feature.name));

  // Ensure top 6 always highlights cleanly if any exist >= 30 score
  const topMatches = ranked.filter((r) => r.score >= 30).slice(0, 8);
  const topIds = new Set(topMatches.map((r) => r.feature.id));
  const otherTools = ranked.filter((r) => !topIds.has(r.feature.id));

  return { topMatches, otherTools };
}
