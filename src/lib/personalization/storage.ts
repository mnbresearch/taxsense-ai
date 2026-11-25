/**
 * MNB Research Personalization Persistence Engine
 * Seamless multi-level state resolution with server sync and local fallback.
 */
import type {
  DashboardLayout,
  DashboardWidgetConfig,
  FeatureRuntimeState,
  OnboardingResponse,
  PersonalizationState,
  UserPersona,
  UserPreferences,
} from "./types";
import { ALL_FEATURES, getFeatureById } from "./featureCatalog";
import { getDefaultLayoutForPersona } from "./presets";

const LOCAL_STORAGE_KEY = "ts_personalization_prefs_v1";

export function createInitialPreferences(persona: UserPersona = "salaried"): UserPreferences {
  return {
    userId: "guest",
    persona,
    activeLayout: getDefaultLayoutForPersona(persona),
    favoriteFeatures: ["tax_engine", "import_doc", "notice_defense_studio", "crypto_tax_shield"],
    recentlyUsedFeatures: ["tax_engine"],
    onboardingCompleted: false,
    themeDensity: "comfortable",
    preferredViewMode: "personalized",
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Loads user preferences: tries localStorage first (for instant render),
 * then fetches from server API if signed in.
 */
export function getLocalPreferences(): UserPreferences {
  if (typeof window === "undefined") {
    return createInitialPreferences("salaried");
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.persona && parsed.activeLayout) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn("Could not read local preferences:", err);
  }

  return createInitialPreferences("salaried");
}

export function saveLocalPreferences(prefs: UserPreferences): void {
  if (typeof window === "undefined") return;
  try {
    prefs.updatedAt = new Date().toISOString();
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn("Could not write local preferences:", err);
  }
}

/**
 * Sync preferences with server. Non-blocking.
 */
export async function syncPreferencesToServer(prefs: UserPreferences): Promise<boolean> {
  saveLocalPreferences(prefs);
  if (typeof window === "undefined") return true;

  try {
    const res = await fetch("/api/personalization/preferences", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(prefs),
    });
    return res.ok;
  } catch {
    // offline or demo mode
    return false;
  }
}

/**
 * Switch persona and reset to its default layout.
 */
export function setPersona(current: UserPreferences, newPersona: UserPersona): UserPreferences {
  const updated: UserPreferences = {
    ...current,
    persona: newPersona,
    activeLayout: getDefaultLayoutForPersona(newPersona),
    updatedAt: new Date().toISOString(),
  };
  saveLocalPreferences(updated);
  syncPreferencesToServer(updated);
  return updated;
}

/**
 * Reorder widgets in the active dashboard layout.
 */
export function updateWidgetOrder(
  current: UserPreferences,
  newWidgets: DashboardWidgetConfig[]
): UserPreferences {
  const updated: UserPreferences = {
    ...current,
    activeLayout: {
      ...current.activeLayout,
      widgets: newWidgets.map((w, idx) => ({ ...w, order: idx + 1 })),
    },
    updatedAt: new Date().toISOString(),
  };
  saveLocalPreferences(updated);
  syncPreferencesToServer(updated);
  return updated;
}

/**
 * Toggle a widget's visibility on the dashboard.
 */
export function toggleWidgetVisibility(
  current: UserPreferences,
  widgetId: string,
  visible?: boolean
): UserPreferences {
  const existing = current.activeLayout.widgets.find((w) => w.widgetId === widgetId);
  let updatedWidgets: DashboardWidgetConfig[];

  if (existing) {
    updatedWidgets = current.activeLayout.widgets.map((w) =>
      w.widgetId === widgetId ? { ...w, visible: visible !== undefined ? visible : !w.visible } : w
    );
  } else {
    updatedWidgets = [
      ...current.activeLayout.widgets,
      {
        widgetId,
        order: current.activeLayout.widgets.length + 1,
        visible: visible !== undefined ? visible : true,
        size: "half",
      },
    ];
  }

  const updated: UserPreferences = {
    ...current,
    activeLayout: {
      ...current.activeLayout,
      widgets: updatedWidgets,
    },
    updatedAt: new Date().toISOString(),
  };
  saveLocalPreferences(updated);
  syncPreferencesToServer(updated);
  return updated;
}

/**
 * Toggle a feature in the user's favorites.
 */
export function toggleFavoriteFeature(current: UserPreferences, featureId: string): UserPreferences {
  const exists = current.favoriteFeatures.includes(featureId);
  const updatedList = exists
    ? current.favoriteFeatures.filter((id) => id !== featureId)
    : [...current.favoriteFeatures, featureId];

  const updated: UserPreferences = {
    ...current,
    favoriteFeatures: updatedList,
    updatedAt: new Date().toISOString(),
  };
  saveLocalPreferences(updated);
  syncPreferencesToServer(updated);
  return updated;
}

/**
 * Record a feature access event to maintain the recently used list.
 */
export function recordFeatureUsage(current: UserPreferences, featureId: string): UserPreferences {
  const filtered = current.recentlyUsedFeatures.filter((id) => id !== featureId);
  const updatedList = [featureId, ...filtered].slice(0, 8);

  const updated: UserPreferences = {
    ...current,
    recentlyUsedFeatures: updatedList,
    updatedAt: new Date().toISOString(),
  };
  saveLocalPreferences(updated);
  syncPreferencesToServer(updated);
  return updated;
}

/**
 * Save completed onboarding responses and generate personalized dashboard.
 */
export function completeOnboarding(
  current: UserPreferences,
  onboardingData: OnboardingResponse
): UserPreferences {
  const baseLayout = getDefaultLayoutForPersona(onboardingData.persona);

  // If user marked specific modules as essential or important, ensure their widgets are prioritized
  const essentialFeatureIds = Object.entries(onboardingData.featurePriorities)
    .filter(([_, priority]) => priority === "essential" || priority === "important")
    .map(([id]) => id);

  const prioritizedWidgets = baseLayout.widgets.map((widget) => {
    // If the widget's required feature was marked essential/important, make sure it's visible
    const isEssential = ALL_FEATURES.some(
      (f) => essentialFeatureIds.includes(f.id) && f.associatedWidgets?.includes(widget.widgetId)
    );
    return isEssential ? { ...widget, visible: true } : widget;
  });

  const updated: UserPreferences = {
    ...current,
    persona: onboardingData.persona,
    onboardingCompleted: true,
    onboardingData,
    activeLayout: {
      ...baseLayout,
      widgets: prioritizedWidgets,
    },
    updatedAt: new Date().toISOString(),
  };

  saveLocalPreferences(updated);
  syncPreferencesToServer(updated);
  return updated;
}

/**
 * 4-Level State Resolution: Evaluates the exact state of any feature.
 * 1. Available: Licensed/present in the app.
 * 2. Enabled: Allowed by organization & workspace.
 * 3. Visible: Displayed in the user's dashboard/navigation.
 * 4. Permitted: Allowed by user's subscription entitlements and roles.
 */
export function resolveFeatureState(
  featureId: string,
  state: PersonalizationState
): FeatureRuntimeState {
  const feature = getFeatureById(featureId);
  if (!feature) {
    return { available: false, enabled: false, visible: false, permitted: false };
  }

  // Level 1 & 2: Organization and Workspace checks
  const orgEnabled = !state.org || state.org.enabledModules.includes(feature.id);
  const wsEnabled = !state.workspace || state.workspace.enabledModules.includes(feature.id);
  const isEnabled = orgEnabled && wsEnabled;

  // Level 3: User visibility
  const hasAssociatedWidgetVisible = feature.associatedWidgets?.some((wId) =>
    state.user.activeLayout.widgets.some((w) => w.widgetId === wId && w.visible)
  );
  const isVisible = !!hasAssociatedWidgetVisible || state.user.favoriteFeatures.includes(feature.id);

  // Level 4: Subscription & Permission
  let isPermitted = false;
  if (feature.subscriptionTier === "free") {
    isPermitted = true;
  } else if (state.entitlements.active) {
    if (feature.subscriptionTier === "pro") {
      isPermitted = true;
    } else if (feature.subscriptionTier === "business" || feature.subscriptionTier === "enterprise") {
      isPermitted = state.entitlements.plan === "business" || state.entitlements.plan === "enterprise";
    }
  }

  return {
    available: true,
    enabled: isEnabled,
    visible: isVisible,
    permitted: isPermitted,
  };
}
