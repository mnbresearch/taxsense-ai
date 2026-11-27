"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ALL_FEATURES, MODULE_CATEGORIES } from "@/lib/personalization/featureCatalog";
import { PERSONA_PROFILES } from "@/lib/personalization/presets";
import {
  ROLE_INTENTS,
  SITUATION_FLAGS,
  rankFeaturesForCustomer,
  type RankedFeature,
} from "@/lib/personalization/recommender";
import {
  getLocalPreferences,
  setPersona as persistPersona,
  toggleFavoriteFeature,
  recordFeatureUsage,
  syncPreferencesToServer,
} from "@/lib/personalization/storage";
import type { ModuleCategory, UserPersona, UserPreferences } from "@/lib/personalization/types";

export default function ToolsDirectoryClient() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory | "all">("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [focusedOnly, setFocusedOnly] = useState(false);
  const [prefs, setPrefs] = useState<UserPreferences>(() => getLocalPreferences());

  // Customer Discovery Q&A State (initialized from saved persona)
  const [role, setRole] = useState<UserPersona>(prefs.persona || "ca_practitioner");
  const [intentId, setIntentId] = useState<string>(() => ROLE_INTENTS[prefs.persona || "ca_practitioner"]?.[0]?.id ?? "");
  const [situations, setSituations] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      const p = getLocalPreferences();
      setPrefs(p);
      setRole(p.persona);
      setIntentId(ROLE_INTENTS[p.persona]?.[0]?.id ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleRoleChange(nextRole: UserPersona) {
    setRole(nextRole);
    const defaultIntent = ROLE_INTENTS[nextRole]?.[0]?.id ?? "";
    setIntentId(defaultIntent);
    const updated = persistPersona(prefs, nextRole);
    setPrefs(updated);
    setSavedNotice("");
  }

  function toggleSituation(id: string) {
    setSituations((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setSavedNotice("");
  }

  function handleSyncToWorkspace() {
    const { topMatches } = rankFeaturesForCustomer(
      ALL_FEATURES,
      { persona: role, intentId, situations },
      prefs.favoriteFeatures
    );
    const topIds = topMatches.slice(0, 6).map((r) => r.feature.id);
    const updatedBase = persistPersona(prefs, role);
    const updated: UserPreferences = {
      ...updatedBase,
      favoriteFeatures: Array.from(new Set([...topIds, ...updatedBase.favoriteFeatures])),
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    setPrefs(updated);
    syncPreferencesToServer(updated);
    setSavedNotice("✓ Personalized tools & dashboard widgets synced to your workspace!");
  }

  function handleToggleFavorite(featureId: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const updated = toggleFavoriteFeature(prefs, featureId);
    setPrefs(updated);
  }

  function handleFeatureClick(featureId: string) {
    const updated = recordFeatureUsage(prefs, featureId);
    setPrefs(updated);
  }

  const filteredBase = useMemo(() => {
    return ALL_FEATURES.filter((f) => {
      const matchesSearch =
        !search.trim() ||
        f.name.toLowerCase().includes(search.toLowerCase()) ||
        f.description.toLowerCase().includes(search.toLowerCase()) ||
        (f.statutoryRef && f.statutoryRef.toLowerCase().includes(search.toLowerCase()));
      const matchesCategory = selectedCategory === "all" || f.category === selectedCategory;
      const matchesFavorite = !onlyFavorites || prefs.favoriteFeatures.includes(f.id);
      return matchesSearch && matchesCategory && matchesFavorite;
    });
  }, [search, selectedCategory, onlyFavorites, prefs.favoriteFeatures]);

  const { topMatches, otherTools } = useMemo(
    () =>
      rankFeaturesForCustomer(
        filteredBase,
        { persona: role, intentId, situations },
        prefs.favoriteFeatures
      ),
    [filteredBase, role, intentId, situations, prefs.favoriteFeatures]
  );

  const availableIntents = ROLE_INTENTS[role] ?? [];
  const roleMeta = PERSONA_PROFILES[role];

  function renderCard(ranked: RankedFeature, highlight: boolean) {
    const feat = ranked.feature;
    const isFav = prefs.favoriteFeatures.includes(feat.id);
    const isPro = feat.subscriptionTier === "pro";
    const isEnt = feat.subscriptionTier === "business" || feat.subscriptionTier === "enterprise";

    return (
      <Link
        key={feat.id}
        href={feat.route}
        onClick={() => handleFeatureClick(feat.id)}
        className={`group flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition hover:shadow-md ${
          highlight
            ? "border-emerald-300 bg-emerald-50/40 hover:border-emerald-600"
            : "border-stone-200 bg-white hover:border-brand-600"
        }`}
      >
        <div>
          <div className="flex items-start justify-between">
            <span className="text-2xl">{feat.icon}</span>
            <div className="flex items-center gap-1.5">
              {highlight && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                  {ranked.score}% Match
                </span>
              )}
              <button
                type="button"
                onClick={(e) => handleToggleFavorite(feat.id, e)}
                className={`text-base p-1 transition ${
                  isFav ? "text-amber-500 hover:text-amber-600" : "text-stone-300 hover:text-amber-400"
                }`}
                title={isFav ? "Remove from favorites" : "Add to favorites"}
              >
                ★
              </button>
              {isEnt ? (
                <span className="rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                  Enterprise
                </span>
              ) : isPro ? (
                <span className="rounded-full bg-brand-50 text-brand-700 border border-brand-200 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                  Pro
                </span>
              ) : (
                <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                  Free
                </span>
              )}
            </div>
          </div>

          <div className="mt-3">
            <h3 className="text-sm font-bold text-stone-900 group-hover:text-brand-700 transition">
              {feat.name}
            </h3>
            {feat.statutoryRef && (
              <span className="mt-1 inline-block rounded bg-stone-100 px-1.5 py-0.5 text-[10px] text-stone-600 font-mono font-medium">
                {feat.statutoryRef}
              </span>
            )}
            <p className="mt-2 text-xs leading-relaxed text-stone-600 line-clamp-3">
              {feat.description}
            </p>
            {highlight && ranked.reasons.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {ranked.reasons.slice(0, 2).map((reason) => (
                  <span
                    key={reason}
                    className="rounded bg-white border border-emerald-200 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-800"
                  >
                    ✓ {reason}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-stone-200/70 flex items-center justify-between text-xs">
          <span className="font-semibold text-brand-700 group-hover:translate-x-1 transition inline-flex items-center gap-1">
            Launch tool →
          </span>
          {feat.badge && (
            <span className="text-[10px] text-stone-500 font-medium">{feat.badge}</span>
          )}
        </div>
      </Link>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 text-stone-900">
      {/* Header */}
      <div className="border-b border-stone-200 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline">
              ← TaxSense AI Home
            </Link>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              Customer-First Statutory Tools &amp; CA Engines
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
              Answer 3 quick questions below so TaxSense shows <strong>only the tools tailored to your role &amp; goal first</strong> — grounded in Income-tax Act 1961 &amp; 2025 + Finance Act 2026 (422 automated checks).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition"
            >
              Open My Personalized Dashboard →
            </Link>
          </div>
        </div>

        {/* INTERACTIVE CUSTOMER DISCOVERY PANEL AT TOP OF PAGE */}
        <section className="mt-6 rounded-2xl border-2 border-emerald-500/40 bg-stone-950 p-5 sm:p-6 text-stone-100 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                Smart Intent Discovery · Put Your Exact Tools at the Top
              </span>
              <h2 className="text-base font-bold text-white mt-0.5">
                {roleMeta.icon} Tailored for: {roleMeta.title}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFocusedOnly(!focusedOnly)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                  focusedOnly
                    ? "border-emerald-400 bg-emerald-500 text-stone-950"
                    : "border-stone-700 bg-stone-900 text-stone-200 hover:border-emerald-500/60"
                }`}
              >
                {focusedOnly ? "✓ Showing ONLY My Top Matches" : "Focused Mode: Top Matches Only"}
              </button>
              <button
                type="button"
                onClick={handleSyncToWorkspace}
                className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition"
              >
                Sync to Dashboard ↗
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-300">
              {savedNotice}
            </div>
          )}

          {/* Q1: Who are you? */}
          <div className="mt-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-2">
              1. What best describes your role or practice?
            </span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PERSONA_PROFILES) as UserPersona[]).map((key) => {
                const p = PERSONA_PROFILES[key];
                const active = role === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleRoleChange(key)}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold border transition flex items-center gap-1.5 ${
                      active
                        ? "border-emerald-400 bg-emerald-500 text-stone-950 font-bold"
                        : "border-stone-800 bg-stone-900 text-stone-300 hover:border-stone-600"
                    }`}
                  >
                    <span>{p.icon}</span>
                    <span>{p.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q2: Adaptive Follow-up Goal */}
          <div className="mt-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-2">
              2. What is your #1 priority right now?
            </span>
            <div className="flex flex-wrap gap-2">
              {availableIntents.map((opt) => {
                const active = intentId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIntentId(opt.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                      active
                        ? "border-teal-400 bg-teal-500/20 text-teal-200 font-bold"
                        : "border-stone-800 bg-stone-900 text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Q3: Extra Situations */}
          <div className="mt-4">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-400 mb-2">
              3. Any special triggers / workflows active? (Optional — multi-select)
            </span>
            <div className="flex flex-wrap gap-2">
              {SITUATION_FLAGS.map((flag) => {
                const active = situations.includes(flag.id);
                return (
                  <button
                    key={flag.id}
                    type="button"
                    onClick={() => toggleSituation(flag.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition ${
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-stone-800 bg-stone-900 text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {flag.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Search & Category Controls */}
        <div className="mt-6 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tool name or section (e.g. 115BBH, 112A, 2025 Act, 148A, MCP, Batch)..."
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 pl-10 text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:border-brand-600 focus:outline-hidden"
            />
            <span className="absolute left-3 top-3 text-stone-400">🔍</span>
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-3 text-xs text-stone-400 hover:text-stone-600"
              >
                ✕
              </button>
            )}
          </div>

          <button
            onClick={() => setOnlyFavorites(!onlyFavorites)}
            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition flex items-center gap-1.5 ${
              onlyFavorites
                ? "border-amber-400 bg-amber-50 text-amber-900 font-bold"
                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            <span>★</span> Favorites ({prefs.favoriteFeatures.length})
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              selectedCategory === "all"
                ? "bg-brand-600 text-white"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200"
            }`}
          >
            All Categories ({ALL_FEATURES.length})
          </button>
          {MODULE_CATEGORIES.map((cat) => {
            const count = ALL_FEATURES.filter((f) => f.category === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition flex items-center gap-1 ${
                  active ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
                <span className="text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: TOP MATCHED TOOLS SHOWN FIRST */}
      {topMatches.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-stone-900">
                ⚡ Recommended First for You ({topMatches.length} Matched Tools)
              </h2>
              <p className="text-xs text-stone-500">
                Prioritized automatically from your role, goal, and selected workflows.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-stone-500">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Free
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-brand-500" /> Pro
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Enterprise
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topMatches.map((r) => renderCard(r, true))}
          </div>
        </section>
      )}

      {/* SECTION 2: REMAINING FULL CATALOG (Hidden cleanly in Focused Mode) */}
      {!focusedOnly && otherTools.length > 0 && (
        <section className="mt-12 pt-8 border-t border-stone-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-stone-800">
                Additional Platform Engines ({otherTools.length})
              </h2>
              <p className="text-xs text-stone-500">
                Available anytime across other tax categories — click ★ to pin any tool to your workspace.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFocusedOnly(true)}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800 underline"
            >
              Hide remaining &amp; show ONLY matched →
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otherTools.map((r) => renderCard(r, false))}
          </div>
        </section>
      )}

      {topMatches.length === 0 && otherTools.length === 0 && (
        <div className="mt-10 rounded-2xl border border-stone-200 bg-stone-50 p-10 text-center">
          <p className="text-sm font-bold text-stone-700">No statutory tools match your search criteria</p>
          <p className="mt-1 text-xs text-stone-500">Try clearing search terms or switching back to all categories.</p>
          <button
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
              setOnlyFavorites(false);
            }}
            className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
