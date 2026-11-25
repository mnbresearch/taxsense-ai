/**
 * MNB Research Reusable Personalisation Engine — Type Definitions
 * Built for enterprise multi-tenancy, dynamic module discovery,
 * 4-level configuration hierarchy, and role-aware personal workspaces.
 */

export type UserPersona =
  | "salaried"
  | "trader_investor"
  | "freelancer_consultant"
  | "ca_practitioner"
  | "corporate_cfo"
  | "hni_real_estate";

export type ModuleCategory =
  | "core_engine"
  | "salary_deductions"
  | "investments_capital_gains"
  | "practice_compliance"
  | "corporate_mat"
  | "ai_notice_defense";

export type FeaturePriority = "essential" | "important" | "useful" | "optional" | "hidden";

export type SubscriptionTier = "free" | "pro" | "business" | "enterprise";

export type UserRole =
  | "owner"
  | "super_admin"
  | "org_admin"
  | "workspace_admin"
  | "practitioner"
  | "analyst"
  | "standard_user"
  | "viewer"
  | "external_collaborator";

/**
 * The four distinct states of any capability:
 * 1. Available: The app / organisation has purchased/licensed the feature.
 * 2. Enabled: Workspace administrator has enabled it for this team.
 * 3. Visible: The user has chosen to display it on their personal workspace.
 * 4. Permitted: The user's role and entitlements permit execution.
 */
export interface FeatureRuntimeState {
  available: boolean;
  enabled: boolean;
  visible: boolean;
  permitted: boolean;
}

export interface FeatureDefinition {
  id: string;
  name: string;
  description: string;
  category: ModuleCategory;
  product: string; // e.g. "taxsense"
  targetPersonas: UserPersona[];
  requiredRole?: UserRole;
  subscriptionTier: SubscriptionTier;
  dependencies?: string[];
  route: string;
  associatedWidgets?: string[];
  icon: string;
  badge?: string;
  statutoryRef?: string; // Income-tax Act section / rule reference
}

export interface WidgetDefinition {
  id: string;
  title: string;
  description: string;
  category: ModuleCategory;
  defaultSize: "full" | "half" | "third";
  requiredFeatureId: string;
  targetPersonas: UserPersona[];
  icon: string;
}

export interface DashboardWidgetConfig {
  widgetId: string;
  order: number;
  visible: boolean;
  size: "full" | "half" | "third";
}

export interface DashboardLayout {
  id: string;
  name: string;
  persona: UserPersona;
  widgets: DashboardWidgetConfig[];
}

export interface OnboardingResponse {
  persona: UserPersona;
  industry?: string;
  primaryResponsibilities: string[];
  primaryObjectives: string[];
  selectedCategories: ModuleCategory[];
  selectedFeatures: string[];
  featurePriorities: Record<string, FeaturePriority>;
  completedAt: string;
}

/**
 * Level 1 — Organisation Configuration
 */
export interface OrgConfig {
  orgId: string;
  name: string;
  enabledModules: string[];
  defaultPersona?: UserPersona;
  customBranding?: {
    logoUrl?: string;
    companyName?: string;
  };
}

/**
 * Level 2 — Workspace Configuration
 */
export interface WorkspaceConfig {
  workspaceId: string;
  orgId: string;
  name: string;
  department?: string;
  enabledModules: string[];
  defaultLayoutId?: string;
}

/**
 * Level 3 — Individual User Preferences
 */
export interface UserPreferences {
  userId: string;
  persona: UserPersona;
  activeLayout: DashboardLayout;
  favoriteFeatures: string[];
  recentlyUsedFeatures: string[];
  onboardingCompleted: boolean;
  onboardingData?: OnboardingResponse;
  themeDensity: "compact" | "comfortable";
  preferredViewMode: "personalized" | "classic"; // personalized command center or classic split chat
  updatedAt: string;
}

/**
 * Complete 4-Level Personalisation State
 */
export interface PersonalizationState {
  org: OrgConfig | null;
  workspace: WorkspaceConfig | null;
  user: UserPreferences;
  entitlements: {
    plan: string;
    active: boolean;
    features: Record<string, boolean>;
  };
}
