"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PERSONA_PROFILES } from "@/lib/personalization/presets";
import { MODULE_CATEGORIES, ALL_FEATURES } from "@/lib/personalization/featureCatalog";
import { ALL_WIDGETS } from "@/lib/personalization/widgetRegistry";
import { completeOnboarding, getLocalPreferences } from "@/lib/personalization/storage";
import type { FeaturePriority, ModuleCategory, OnboardingResponse, UserPersona } from "@/lib/personalization/types";

export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State
  const [selectedPersona, setSelectedPersona] = useState<UserPersona>("salaried");
  const [industry, setIndustry] = useState("");
  const [selectedObjectives, setSelectedObjectives] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<ModuleCategory[]>([
    "core_engine",
    "salary_deductions",
  ]);
  const [featurePriorities, setFeaturePriorities] = useState<Record<string, FeaturePriority>>({});

  const personaMeta = PERSONA_PROFILES[selectedPersona];

  // Handle Persona Selection
  function handleSelectPersona(p: UserPersona) {
    setSelectedPersona(p);
    const meta = PERSONA_PROFILES[p];
    setSelectedObjectives(meta.defaultObjectives);

    // Default categories based on persona
    if (p === "salaried") {
      setSelectedCategories(["core_engine", "salary_deductions", "ai_notice_defense"]);
    } else if (p === "trader_investor") {
      setSelectedCategories(["core_engine", "investments_capital_gains", "practice_compliance"]);
    } else if (p === "freelancer_consultant") {
      setSelectedCategories(["core_engine", "practice_compliance", "salary_deductions"]);
    } else if (p === "ca_practitioner") {
      setSelectedCategories(["practice_compliance", "core_engine", "ai_notice_defense", "corporate_mat"]);
    } else if (p === "corporate_cfo") {
      setSelectedCategories(["corporate_mat", "practice_compliance", "core_engine", "ai_notice_defense"]);
    } else {
      setSelectedCategories(["investments_capital_gains", "practice_compliance", "core_engine"]);
    }

    // Default priorities
    const initialPriorities: Record<string, FeaturePriority> = {};
    meta.recommendedModules.forEach((fId) => {
      initialPriorities[fId] = "essential";
    });
    setFeaturePriorities(initialPriorities);
  }

  // Toggle Objective
  function toggleObjective(obj: string) {
    if (selectedObjectives.includes(obj)) {
      setSelectedObjectives(selectedObjectives.filter((o) => o !== obj));
    } else {
      setSelectedObjectives([...selectedObjectives, obj]);
    }
  }

  // Toggle Category
  function toggleCategory(cat: ModuleCategory) {
    if (selectedCategories.includes(cat)) {
      setSelectedCategories(selectedCategories.filter((c) => c !== cat));
    } else {
      setSelectedCategories([...selectedCategories, cat]);
    }
  }

  // Set Feature Priority
  function setPriority(featureId: string, priority: FeaturePriority) {
    setFeaturePriorities((prev) => ({
      ...prev,
      [featureId]: priority,
    }));
  }

  // Finish Onboarding and Launch Workspace
  function handleLaunch() {
    const onboardingData: OnboardingResponse = {
      persona: selectedPersona,
      industry: industry.trim() || undefined,
      primaryResponsibilities: [personaMeta.tagline],
      primaryObjectives: selectedObjectives,
      selectedCategories,
      selectedFeatures: Object.keys(featurePriorities).filter((k) => featurePriorities[k] !== "hidden"),
      featurePriorities,
      completedAt: new Date().toISOString(),
    };

    const currentPrefs = getLocalPreferences();
    completeOnboarding(currentPrefs, onboardingData);

    router.push("/app");
  }

  // Skip Onboarding
  function handleSkip() {
    const defaultData: OnboardingResponse = {
      persona: selectedPersona,
      primaryResponsibilities: [personaMeta.tagline],
      primaryObjectives: personaMeta.defaultObjectives,
      selectedCategories: ["core_engine", "salary_deductions"],
      selectedFeatures: personaMeta.recommendedModules,
      featurePriorities: {},
      completedAt: new Date().toISOString(),
    };

    const currentPrefs = getLocalPreferences();
    completeOnboarding(currentPrefs, defaultData);
    router.push("/app");
  }

  // 1-Click Express Onboarding
  function handleExpressLaunch(p: UserPersona) {
    const meta = PERSONA_PROFILES[p];
    const cats: ModuleCategory[] =
      p === "ca_practitioner"
        ? ["practice_compliance", "core_engine", "ai_notice_defense", "corporate_mat"]
        : p === "corporate_cfo"
        ? ["corporate_mat", "practice_compliance", "core_engine", "ai_notice_defense"]
        : p === "trader_investor"
        ? ["core_engine", "investments_capital_gains", "practice_compliance"]
        : ["core_engine", "salary_deductions", "ai_notice_defense"];
    const prio: Record<string, FeaturePriority> = {};
    meta.recommendedModules.forEach((fId) => {
      prio[fId] = "essential";
    });
    const currentPrefs = getLocalPreferences();
    completeOnboarding(currentPrefs, {
      persona: p,
      primaryResponsibilities: [meta.tagline],
      primaryObjectives: meta.defaultObjectives,
      selectedCategories: cats,
      selectedFeatures: meta.recommendedModules,
      featurePriorities: prio,
      completedAt: new Date().toISOString(),
    });
    router.push("/app");
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8 selection:bg-emerald-500 selection:text-stone-950">
      <div className="max-w-4xl mx-auto w-full">
        {/* Header / Brand */}
        <div className="flex items-center justify-between border-b border-stone-800 pb-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-black text-stone-950 text-sm shadow-md">
              TS
            </span>
            <span className="font-bold text-lg text-white">TaxSense AI</span>
            <span className="text-xs text-stone-500 uppercase tracking-widest font-semibold ml-1">
              Personalization Discovery
            </span>
          </Link>
          <button
            onClick={handleSkip}
            className="text-xs text-stone-400 hover:text-stone-200 underline font-medium"
          >
            Skip to default layout →
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-8">
          <div className="flex justify-between text-xs font-semibold text-stone-400 mb-2">
            <span className={step >= 1 ? "text-emerald-400" : ""}>1. Role Discovery</span>
            <span className={step >= 2 ? "text-emerald-400" : ""}>2. Tax Objectives</span>
            <span className={step >= 3 ? "text-emerald-400" : ""}>3. Modules &amp; Priority</span>
            <span className={step >= 4 ? "text-emerald-400" : ""}>4. Command Center Preview</span>
          </div>
          <div className="h-1.5 w-full bg-stone-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* ================= STEP 1: Persona Selection ================= */}
        {step === 1 && (
          <div className="mt-8 animate-in fade-in duration-200">
            {/* 1-Click Express Launch */}
            <div className="mb-8 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Instant Setup · 1 Click
                  </span>
                  <h2 className="text-base font-bold text-white">
                    Jump straight into a pre-configured workspace for your role:
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["salaried", "ca_practitioner", "freelancer_consultant", "corporate_cfo", "trader_investor"] as UserPersona[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleExpressLaunch(k)}
                      className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-emerald-400 transition"
                    >
                      {PERSONA_PROFILES[k].title.split(" ")[0]} -&gt;
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-center max-w-xl mx-auto">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Step 1 of 4
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                How do you interact with Indian Income Tax?
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-stone-400">
                TaxSense AI adapts its statutory engines, dashboard widgets, and statutory checklists specifically to your professional responsibilities.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(PERSONA_PROFILES) as UserPersona[]).map((key) => {
                const p = PERSONA_PROFILES[key];
                const isSelected = selectedPersona === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectPersona(key)}
                    className={`text-left rounded-2xl border p-5 transition flex flex-col justify-between ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-950/20 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500"
                        : "border-stone-800 bg-stone-900/60 hover:border-stone-700 hover:bg-stone-900"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-3xl">{p.icon}</span>
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                        )}
                      </div>
                      <h3 className="mt-3 text-base font-bold text-white">{p.title}</h3>
                      <p className="mt-1 text-xs text-stone-400 leading-relaxed">{p.tagline}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-800/80">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
                        Key Focus Areas
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {p.focusAreas.slice(0, 3).map((f) => (
                          <span
                            key={f}
                            className="rounded-md bg-stone-800/80 px-2 py-0.5 text-[10px] text-stone-300"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
              >
                Continue to Objectives →
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 2: Tax Objectives ================= */}
        {step === 2 && (
          <div className="mt-8 animate-in fade-in duration-200">
            <div className="text-center max-w-xl mx-auto">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Step 2 of 4 · {personaMeta.title}
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                What are your primary tax objectives for TY 2026-27 / AY 2026-27?
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-stone-400">
                Select what you want TaxSense AI to prioritize on your active dashboard and alerts.
              </p>
            </div>

            <div className="mt-8 max-w-2xl mx-auto space-y-6">
              {/* Optional Industry */}
              <div>
                <label className="block text-xs font-semibold text-stone-300">
                  Your Primary Industry / Profession (Optional)
                </label>
                <input
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. Fintech, SaaS Engineering, Legal Practice, Manufacturing"
                  className="mt-1.5 w-full rounded-xl border border-stone-800 bg-stone-900 px-3.5 py-2.5 text-sm text-white placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Objectives Checkboxes */}
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-2">
                  Select Key Objectives
                </label>
                <div className="space-y-2.5">
                  {personaMeta.defaultObjectives.map((obj) => {
                    const isChecked = selectedObjectives.includes(obj);
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => toggleObjective(obj)}
                        className={`w-full text-left flex items-start gap-3 rounded-xl border p-3.5 transition ${
                          isChecked
                            ? "border-emerald-500/80 bg-emerald-950/20 text-white"
                            : "border-stone-800 bg-stone-900/60 text-stone-300 hover:border-stone-700"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            isChecked
                              ? "border-emerald-500 bg-emerald-500 text-stone-950 text-xs font-bold"
                              : "border-stone-600 bg-stone-800"
                          }`}
                        >
                          {isChecked && "✓"}
                        </span>
                        <span className="text-xs sm:text-sm font-medium">{obj}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-between max-w-2xl mx-auto">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs text-stone-400 hover:text-stone-200"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
              >
                Continue to Module Tuning →
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: Module & Priority Tuning ================= */}
        {step === 3 && (
          <div className="mt-8 animate-in fade-in duration-200">
            <div className="text-center max-w-xl mx-auto">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Step 3 of 4
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                Customize your tool suite &amp; priority
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-stone-400">
                Mark modules as Essential or Important to pin them prominently to your primary command center.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="mt-6 flex flex-wrap gap-2 justify-center">
              {MODULE_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition border ${
                      active
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                        : "bg-stone-900 text-stone-400 border-stone-800 hover:border-stone-700"
                    }`}
                  >
                    <span>{cat.icon}</span> <span className="ml-1">{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Features in selected categories */}
            <div className="mt-6 space-y-3 max-w-3xl mx-auto max-h-[460px] overflow-y-auto pr-2">
              {ALL_FEATURES.filter((f) => selectedCategories.includes(f.category)).map((feat) => {
                const currentPri = featurePriorities[feat.id] || "useful";
                return (
                  <div
                    key={feat.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{feat.icon}</span>
                        <h4 className="text-sm font-bold text-white">{feat.name}</h4>
                        {feat.statutoryRef && (
                          <span className="rounded-sm bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-400 font-mono">
                            {feat.statutoryRef}
                          </span>
                        )}
                        {feat.subscriptionTier !== "free" && (
                          <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.2 text-[9px] font-bold uppercase tracking-wider">
                            {feat.subscriptionTier}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-stone-400">{feat.description}</p>
                    </div>

                    {/* Priority Selector Buttons */}
                    <div className="flex items-center gap-1 bg-stone-950 p-1 rounded-lg border border-stone-800 text-[11px] self-start sm:self-auto">
                      {(["essential", "important", "useful", "hidden"] as FeaturePriority[]).map((pri) => (
                        <button
                          key={pri}
                          type="button"
                          onClick={() => setPriority(feat.id, pri)}
                          className={`rounded px-2.5 py-1 capitalize font-medium transition ${
                            currentPri === pri
                              ? pri === "essential"
                                ? "bg-emerald-500 text-stone-950 font-bold"
                                : pri === "important"
                                ? "bg-brand-600 text-white font-bold"
                                : pri === "useful"
                                ? "bg-stone-800 text-stone-200"
                                : "bg-red-950/50 text-red-300"
                              : "text-stone-500 hover:text-stone-300"
                          }`}
                        >
                          {pri}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex justify-between max-w-3xl mx-auto">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs text-stone-400 hover:text-stone-200"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
              >
                Preview Command Center →
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: Live Preview & Launch ================= */}
        {step === 4 && (
          <div className="mt-8 animate-in fade-in duration-200">
            <div className="text-center max-w-xl mx-auto">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Step 4 of 4 · Final Configuration
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                Your Personal Command Center is Ready
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-stone-400">
                Below is the preview of your workspace layout tailored for{" "}
                <span className="text-emerald-400 font-bold">{personaMeta.title}</span>.
              </p>
            </div>

            {/* Summary Preview Box */}
            <div className="mt-8 rounded-2xl border border-stone-800 bg-stone-900/80 p-6 sm:p-8 max-w-2xl mx-auto shadow-2xl">
              <div className="flex items-center gap-3 border-b border-stone-800 pb-4">
                <span className="text-4xl">{personaMeta.icon}</span>
                <div>
                  <h3 className="text-lg font-bold text-white">{personaMeta.title}</h3>
                  <p className="text-xs text-emerald-400 font-medium">{personaMeta.tagline}</p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    Active Priority Objectives:
                  </span>
                  <ul className="mt-2 space-y-1.5 text-xs text-stone-300">
                    {selectedObjectives.map((o) => (
                      <li key={o} className="flex items-center gap-2">
                        <span className="text-emerald-400">✓</span> {o}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-stone-800">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    Configured Command Center Widgets:
                  </span>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                    {ALL_WIDGETS.filter((w) => w.targetPersonas.includes(selectedPersona)).map((w) => (
                      <div
                        key={w.id}
                        className="rounded-lg border border-stone-800 bg-stone-950 p-2.5 flex items-center gap-2"
                      >
                        <span className="text-base">{w.icon}</span>
                        <div>
                          <p className="font-semibold text-white truncate text-[11px]">{w.title}</p>
                          <p className="text-[10px] text-stone-500 truncate">{w.category}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-stone-500 pt-2 text-center">
                  You can add, remove, and drag-and-drop widgets at any time from the "Customize Dashboard" drawer inside the workspace.
                </p>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={handleLaunch}
                  className="w-full flex-1 rounded-xl bg-emerald-500 py-3.5 text-center text-sm font-bold text-stone-950 shadow-xl shadow-emerald-500/25 hover:bg-emerald-400 transition"
                >
                  Launch My Personal Workspace →
                </button>
              </div>
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs text-stone-400 hover:text-stone-200"
              >
                ← Re-tune Modules &amp; Priorities
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="mt-12 text-center text-xs text-stone-600 border-t border-stone-900 pt-4">
        TaxSense AI Statutory Platform · Income-tax Act 1961 &amp; 2025 + Finance Act 2026 Compliant · Row-Level Security
      </div>
    </div>
  );
}
