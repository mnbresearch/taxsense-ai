"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ALL_FEATURES, MODULE_CATEGORIES } from "@/lib/personalization/featureCatalog";
import { PERSONA_PROFILES } from "@/lib/personalization/presets";
import { getLocalPreferences, toggleFavoriteFeature, recordFeatureUsage } from "@/lib/personalization/storage";
import type { ModuleCategory, UserPersona, UserPreferences } from "@/lib/personalization/types";

export default function ToolsDirectoryClient() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory | "all">("all");
  const [selectedPersona, setSelectedPersona] = useState<UserPersona | "all">("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [prefs, setPrefs] = useState<UserPreferences>(() => getLocalPreferences());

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

  // Filter features
  const filteredFeatures = useMemo(() => {
    return ALL_FEATURES.filter((f) => {
      // Search filter
      const matchesSearch =
        !search.trim() ||
        f.name.toLowerCase().includes(search.toLowerCase()) ||
        f.description.toLowerCase().includes(search.toLowerCase()) ||
        (f.statutoryRef && f.statutoryRef.toLowerCase().includes(search.toLowerCase()));

      // Category filter
      const matchesCategory = selectedCategory === "all" || f.category === selectedCategory;

      // Persona filter
      const matchesPersona = selectedPersona === "all" || f.targetPersonas.includes(selectedPersona);

      // Favorites filter
      const matchesFavorite = !onlyFavorites || prefs.favoriteFeatures.includes(f.id);

      return matchesSearch && matchesCategory && matchesPersona && matchesFavorite;
    });
  }, [search, selectedCategory, selectedPersona, onlyFavorites, prefs.favoriteFeatures]);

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
              Central Statutory Tools &amp; Engines Directory
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-600 max-w-3xl leading-relaxed">
              Every engine is grounded in the Income-tax Act, 1961 (Finance Act 2025), section-cited, verified by 380+ tests, and deterministic to the single rupee.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-emerald-700 transition"
            >
              Open Personal Workspace →
            </Link>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-6 flex flex-col md:flex-row gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by tool name, section (e.g. 115BBH, 112A, 44ADA, 234C, 148A), or capability..."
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

          {/* Persona Filter Dropdown */}
          <div className="flex items-center gap-2">
            <select
              value={selectedPersona}
              onChange={(e) => setSelectedPersona(e.target.value as any)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 focus:border-brand-600 focus:outline-hidden"
            >
              <option value="all">All Personas &amp; Roles</option>
              {(Object.keys(PERSONA_PROFILES) as UserPersona[]).map((key) => (
                <option key={key} value={key}>
                  {PERSONA_PROFILES[key].icon} {PERSONA_PROFILES[key].title}
                </option>
              ))}
            </select>

            {/* Favorites Toggle */}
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
            All Modules ({ALL_FEATURES.length})
          </button>
          {MODULE_CATEGORIES.map((cat) => {
            const count = ALL_FEATURES.filter((f) => f.category === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition flex items-center gap-1 ${
                  active
                    ? "bg-brand-600 text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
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

      {/* Feature Count & Active State Indicators */}
      <div className="mt-4 flex items-center justify-between text-xs text-stone-500">
        <span>Showing {filteredFeatures.length} statutory tools</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available &amp; Free
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-brand-500" /> Pro Practitioner
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-500" /> Enterprise
          </span>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredFeatures.map((feat) => {
          const isFav = prefs.favoriteFeatures.includes(feat.id);
          const isPro = feat.subscriptionTier === "pro";
          const isEnt = feat.subscriptionTier === "business" || feat.subscriptionTier === "enterprise";

          return (
            <Link
              key={feat.id}
              href={feat.route}
              onClick={() => handleFeatureClick(feat.id)}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-brand-600 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-2xl">{feat.icon}</span>
                  <div className="flex items-center gap-1.5">
                    {/* Star Favorite Button */}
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

                    {/* Tier badge */}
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
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-brand-700 group-hover:translate-x-1 transition inline-flex items-center gap-1">
                  Launch tool →
                </span>
                {feat.badge && (
                  <span className="text-[10px] text-stone-400 font-medium">{feat.badge}</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {filteredFeatures.length === 0 && (
        <div className="mt-12 rounded-2xl border border-stone-200 bg-stone-50 p-12 text-center">
          <span className="text-3xl mb-2 block">🔍</span>
          <h3 className="text-base font-bold text-stone-800">No matching statutory tools found</h3>
          <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search query, clearing the persona filter, or unchecking the favorites filter.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
              setSelectedPersona("all");
              setOnlyFavorites(false);
            }}
            className="mt-4 rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 transition"
          >
            Reset All Filters
          </button>
        </div>
      )}
    </div>
  );
}
