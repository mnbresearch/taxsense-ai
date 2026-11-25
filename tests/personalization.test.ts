import { describe, it, expect } from "vitest";
import {
  ALL_FEATURES,
  MODULE_CATEGORIES,
  getFeatureById,
  getFeaturesByCategory,
  getFeaturesForPersona,
} from "@/lib/personalization/featureCatalog";
import { ALL_WIDGETS, getWidgetById } from "@/lib/personalization/widgetRegistry";
import { PERSONA_PROFILES, getDefaultLayoutForPersona } from "@/lib/personalization/presets";
import {
  createInitialPreferences,
  setPersona,
  updateWidgetOrder,
  toggleWidgetVisibility,
  toggleFavoriteFeature,
  recordFeatureUsage,
  completeOnboarding,
  resolveFeatureState,
} from "@/lib/personalization/storage";
import type { PersonalizationState, UserPersona } from "@/lib/personalization/types";

describe("Personalization Engine — Central Feature Catalogue", () => {
  it("registers all essential statutory categories", () => {
    const categoryIds = MODULE_CATEGORIES.map((c) => c.id);
    expect(categoryIds).toContain("core_engine");
    expect(categoryIds).toContain("salary_deductions");
    expect(categoryIds).toContain("investments_capital_gains");
    expect(categoryIds).toContain("practice_compliance");
    expect(categoryIds).toContain("corporate_mat");
    expect(categoryIds).toContain("ai_notice_defense");
  });

  it("contains rich statutory metadata for flagship engines", () => {
    const crypto = getFeatureById("crypto_tax_shield");
    expect(crypto).toBeDefined();
    expect(crypto?.statutoryRef).toContain("115BBH");
    expect(crypto?.targetPersonas).toContain("trader_investor");

    const notices = getFeatureById("notice_defense_studio");
    expect(notices).toBeDefined();
    expect(notices?.statutoryRef).toContain("143(1)");

    const corporate = getFeatureById("corporate_mat_simulator");
    expect(corporate).toBeDefined();
    expect(corporate?.statutoryRef).toContain("115BAA");

    const interest = getFeatureById("sec_234_interest");
    expect(interest).toBeDefined();
    expect(interest?.statutoryRef).toContain("Rule 119A");
  });

  it("filters features correctly by category", () => {
    const salaryFeatures = getFeaturesByCategory("salary_deductions");
    expect(salaryFeatures.length).toBeGreaterThan(0);
    salaryFeatures.forEach((f) => expect(f.category).toBe("salary_deductions"));
  });

  it("filters features correctly by user persona", () => {
    const caFeatures = getFeaturesForPersona("ca_practitioner");
    const caFeatureIds = caFeatures.map((f) => f.id);
    expect(caFeatureIds).toContain("client_workbook");
    expect(caFeatureIds).toContain("sec_234_interest");
    expect(caFeatureIds).toContain("notice_defense_studio");
  });
});

describe("Personalization Engine — Widget Registry & Presets", () => {
  it("registers all 10 core command center widgets", () => {
    expect(ALL_WIDGETS.length).toBeGreaterThanOrEqual(10);
    const widgetIds = ALL_WIDGETS.map((w) => w.id);
    expect(widgetIds).toContain("tax_overview");
    expect(widgetIds).toContain("deadline_tracker");
    expect(widgetIds).toContain("crypto_shield");
    expect(widgetIds).toContain("tds_radar");
    expect(widgetIds).toContain("notice_radar");
    expect(widgetIds).toContain("regime_breakeven");
    expect(widgetIds).toContain("client_roster");
    expect(widgetIds).toContain("corporate_mat");
    expect(widgetIds).toContain("quick_actions");
    expect(widgetIds).toContain("ai_assistant");
  });

  it("has tailored default layouts for all 6 personas", () => {
    const personas: UserPersona[] = [
      "salaried",
      "trader_investor",
      "freelancer_consultant",
      "ca_practitioner",
      "corporate_cfo",
      "hni_real_estate",
    ];

    personas.forEach((p) => {
      const profile = PERSONA_PROFILES[p];
      expect(profile).toBeDefined();
      expect(profile.defaultObjectives.length).toBeGreaterThan(0);

      const layout = getDefaultLayoutForPersona(p);
      expect(layout.persona).toBe(p);
      expect(layout.widgets.length).toBeGreaterThan(0);
      expect(layout.widgets[0].order).toBe(1);
    });
  });

  it("prioritizes crypto_shield for trader_investor persona", () => {
    const layout = getDefaultLayoutForPersona("trader_investor");
    expect(layout.widgets[0].widgetId).toBe("crypto_shield");
  });

  it("prioritizes client_roster for ca_practitioner persona", () => {
    const layout = getDefaultLayoutForPersona("ca_practitioner");
    expect(layout.widgets[0].widgetId).toBe("client_roster");
  });
});

describe("Personalization Engine — Storage & Preferences Management", () => {
  it("creates valid initial preferences", () => {
    const prefs = createInitialPreferences("salaried");
    expect(prefs.persona).toBe("salaried");
    expect(prefs.activeLayout.widgets.length).toBeGreaterThan(0);
    expect(prefs.onboardingCompleted).toBe(false);
  });

  it("updates persona and resets layout cleanly", () => {
    const prefs = createInitialPreferences("salaried");
    const updated = setPersona(prefs, "corporate_cfo");
    expect(updated.persona).toBe("corporate_cfo");
    expect(updated.activeLayout.persona).toBe("corporate_cfo");
    expect(updated.activeLayout.widgets[0].widgetId).toBe("corporate_mat");
  });

  it("reorders widgets and maintains sequential order numbers", () => {
    const prefs = createInitialPreferences("salaried");
    const reversed = [...prefs.activeLayout.widgets].reverse();
    const updated = updateWidgetOrder(prefs, reversed);
    expect(updated.activeLayout.widgets[0].order).toBe(1);
    expect(updated.activeLayout.widgets[1].order).toBe(2);
    expect(updated.activeLayout.widgets[0].widgetId).toBe(reversed[0].widgetId);
  });

  it("toggles widget visibility", () => {
    const prefs = createInitialPreferences("salaried");
    const target = prefs.activeLayout.widgets[0].widgetId;
    const initialVisibility = prefs.activeLayout.widgets[0].visible;

    const toggled = toggleWidgetVisibility(prefs, target);
    const updatedWidget = toggled.activeLayout.widgets.find((w) => w.widgetId === target);
    expect(updatedWidget?.visible).toBe(!initialVisibility);
  });

  it("manages favorite features without duplicates", () => {
    const prefs = createInitialPreferences("salaried");
    const updated = toggleFavoriteFeature(prefs, "new_feature_test");
    expect(updated.favoriteFeatures).toContain("new_feature_test");

    const removed = toggleFavoriteFeature(updated, "new_feature_test");
    expect(removed.favoriteFeatures).not.toContain("new_feature_test");
  });

  it("records recent feature usage in MRU order", () => {
    const prefs = createInitialPreferences("salaried");
    const updated = recordFeatureUsage(prefs, "crypto_tax_shield");
    expect(updated.recentlyUsedFeatures[0]).toBe("crypto_tax_shield");
  });

  it("completes onboarding and marks essential widgets visible", () => {
    const prefs = createInitialPreferences("salaried");
    const completed = completeOnboarding(prefs, {
      persona: "ca_practitioner",
      primaryResponsibilities: ["Client audit & advisory"],
      primaryObjectives: ["Manage client returns"],
      selectedCategories: ["practice_compliance"],
      selectedFeatures: ["client_workbook", "sec_234_interest"],
      featurePriorities: {
        client_workbook: "essential",
      },
      completedAt: new Date().toISOString(),
    });

    expect(completed.onboardingCompleted).toBe(true);
    expect(completed.persona).toBe("ca_practitioner");
    const rosterWidget = completed.activeLayout.widgets.find((w) => w.widgetId === "client_roster");
    expect(rosterWidget?.visible).toBe(true);
  });
});

describe("Personalization Engine — 4-Level State Resolution", () => {
  it("correctly evaluates Available, Enabled, Visible, and Permitted states", () => {
    const mockState: PersonalizationState = {
      org: {
        orgId: "org-1",
        name: "Test Tax Firm",
        enabledModules: ["tax_engine", "crypto_tax_shield", "notice_defense_studio", "client_workbook"],
      },
      workspace: {
        workspaceId: "ws-1",
        orgId: "org-1",
        name: "Audit Department",
        enabledModules: ["tax_engine", "crypto_tax_shield", "notice_defense_studio"], // client_workbook disabled in ws
      },
      user: {
        ...createInitialPreferences("trader_investor"),
        favoriteFeatures: ["crypto_tax_shield"],
      },
      entitlements: {
        plan: "pro",
        active: true,
        features: { proTools: true, clientWorkbook: false },
      },
    };

    // Free feature (tax_engine)
    const s1 = resolveFeatureState("tax_engine", mockState);
    expect(s1.available).toBe(true);
    expect(s1.enabled).toBe(true);
    expect(s1.permitted).toBe(true);

    // Feature disabled at workspace level (client_workbook)
    const s2 = resolveFeatureState("client_workbook", mockState);
    expect(s2.available).toBe(true);
    expect(s2.enabled).toBe(false); // blocked by workspace
    expect(s2.permitted).toBe(false); // requires business plan

    // Feature visible via favorite (crypto_tax_shield)
    const s3 = resolveFeatureState("crypto_tax_shield", mockState);
    expect(s3.available).toBe(true);
    expect(s3.enabled).toBe(true);
    expect(s3.visible).toBe(true);
    expect(s3.permitted).toBe(true);
  });
});
