"use client";

import { useState } from "react";
import { ALL_WIDGETS, getWidgetById } from "@/lib/personalization/widgetRegistry";
import { PERSONA_PROFILES, getDefaultLayoutForPersona } from "@/lib/personalization/presets";
import type { DashboardWidgetConfig, UserPersona, UserPreferences } from "@/lib/personalization/types";

const QUICK_TEMPLATES: Array<{
  id: string;
  label: string;
  desc: string;
  widgetIds: Array<{ id: string; size: "full" | "half" }>;
}> = [
  {
    id: "ca_litigation",
    label: "⚖️ CA Notice & Litigation",
    desc: "2025 Act Crosswalk + Notice Studio + 26AS + Roster",
    widgetIds: [
      { id: "notice_radar", size: "half" },
      { id: "act_crosswalk", size: "half" },
      { id: "client_roster", size: "full" },
      { id: "tds_radar", size: "half" },
      { id: "deadline_tracker", size: "half" },
    ],
  },
  {
    id: "ca_bulk_mcp",
    label: "🤖 AI & MCP Automation Firm",
    desc: "MCP Agent Bridge + Batch Analytics + Roster + 2025 Act",
    widgetIds: [
      { id: "mcp_api_bridge", size: "half" },
      { id: "practice_analytics", size: "half" },
      { id: "client_roster", size: "full" },
      { id: "act_crosswalk", size: "half" },
      { id: "corporate_mat", size: "half" },
    ],
  },
  {
    id: "minimal_focus",
    label: "✨ Essential Clean",
    desc: "Only Core Tax Overview, Quick Actions & AI Copilot",
    widgetIds: [
      { id: "tax_overview", size: "full" },
      { id: "quick_actions", size: "full" },
      { id: "ai_assistant", size: "full" },
    ],
  },
];

export default function CustomizeDashboardModal({
  prefs,
  isOpen,
  onClose,
  onUpdatePreferences,
}: {
  prefs: UserPreferences;
  isOpen: boolean;
  onClose: () => void;
  onUpdatePreferences: (updated: UserPreferences) => void;
}) {
  const [widgetFilter, setWidgetFilter] = useState("");
  if (!isOpen) return null;

  const currentWidgets = prefs.activeLayout.widgets;
  const activeWidgetIds = currentWidgets.map((w) => w.widgetId);

  const unaddedWidgets = ALL_WIDGETS.filter(
    (w) =>
      !activeWidgetIds.includes(w.id) &&
      (!widgetFilter.trim() ||
        w.title.toLowerCase().includes(widgetFilter.toLowerCase()) ||
        w.description.toLowerCase().includes(widgetFilter.toLowerCase()))
  );

  function moveWidget(index: number, direction: "up" | "down") {
    const newIdx = direction === "up" ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= currentWidgets.length) return;

    const copy = [...currentWidgets];
    const temp = copy[index];
    copy[index] = copy[newIdx];
    copy[newIdx] = temp;

    onUpdatePreferences({
      ...prefs,
      activeLayout: {
        ...prefs.activeLayout,
        widgets: copy.map((w, i) => ({ ...w, order: i + 1 })),
      },
      updatedAt: new Date().toISOString(),
    });
  }

  function toggleVisibility(widgetId: string) {
    const updated = currentWidgets.map((w) =>
      w.widgetId === widgetId ? { ...w, visible: !w.visible } : w
    );
    onUpdatePreferences({
      ...prefs,
      activeLayout: { ...prefs.activeLayout, widgets: updated },
      updatedAt: new Date().toISOString(),
    });
  }

  function changeSize(widgetId: string, size: "full" | "half") {
    const updated = currentWidgets.map((w) =>
      w.widgetId === widgetId ? { ...w, size } : w
    );
    onUpdatePreferences({
      ...prefs,
      activeLayout: { ...prefs.activeLayout, widgets: updated },
      updatedAt: new Date().toISOString(),
    });
  }

  function addWidget(widgetId: string) {
    const def = getWidgetById(widgetId);
    if (!def) return;

    const newWidget: DashboardWidgetConfig = {
      widgetId,
      order: currentWidgets.length + 1,
      visible: true,
      size: def.defaultSize === "third" ? "half" : def.defaultSize,
    };

    onUpdatePreferences({
      ...prefs,
      activeLayout: { ...prefs.activeLayout, widgets: [...currentWidgets, newWidget] },
      updatedAt: new Date().toISOString(),
    });
  }

  function applyTemplate(templateId: string) {
    const tpl = QUICK_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const widgets: DashboardWidgetConfig[] = tpl.widgetIds.map((w, idx) => ({
      widgetId: w.id,
      order: idx + 1,
      visible: true,
      size: w.size,
    }));
    onUpdatePreferences({
      ...prefs,
      activeLayout: { ...prefs.activeLayout, name: tpl.label, widgets },
      updatedAt: new Date().toISOString(),
    });
  }

  function toggleDensity(themeDensity: "compact" | "comfortable") {
    onUpdatePreferences({ ...prefs, themeDensity, updatedAt: new Date().toISOString() });
  }

  function handleResetDefault() {
    const defaultLayout = getDefaultLayoutForPersona(prefs.persona);
    onUpdatePreferences({
      ...prefs,
      activeLayout: defaultLayout,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleSwitchPersona(newPersona: UserPersona) {
    const defaultLayout = getDefaultLayoutForPersona(newPersona);
    onUpdatePreferences({
      ...prefs,
      persona: newPersona,
      activeLayout: defaultLayout,
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-stone-800 bg-stone-900 p-6 shadow-2xl text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>⚙️</span> Customize Personal Command Center
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Personalize widgets, apply workflow templates, switch roles, or tune grid density.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Density Switch */}
            <div className="flex rounded-lg border border-stone-700 bg-stone-950 p-0.5 text-[11px]">
              {(["comfortable", "compact"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDensity(d)}
                  className={`rounded-md px-2.5 py-1 capitalize font-semibold transition ${
                    prefs.themeDensity === d ? "bg-emerald-500 text-stone-950" : "text-stone-400 hover:text-white"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              className="rounded-lg bg-stone-800 px-2.5 py-1 text-xs font-semibold text-stone-400 hover:text-white"
            >
              ✕ Close
            </button>
          </div>
        </div>

        {/* One-Click Workflow Templates */}
        <div className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
            1-Click Workflow Templates
          </label>
          <div className="grid gap-2 sm:grid-cols-3">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className="text-left rounded-xl border border-stone-800 bg-stone-950 p-3 hover:border-emerald-500/60 transition"
              >
                <span className="text-xs font-bold text-white block">{tpl.label}</span>
                <span className="text-[10px] text-stone-400 block mt-1">{tpl.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Persona Quick Switcher */}
        <div className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
            Active Professional Persona
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(Object.keys(PERSONA_PROFILES) as UserPersona[]).map((key) => {
              const p = PERSONA_PROFILES[key];
              const isSelected = prefs.persona === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSwitchPersona(key)}
                  className={`text-left rounded-xl border p-2.5 transition flex items-center gap-2 ${
                    isSelected
                      ? "border-emerald-500 bg-emerald-950/30 text-white font-bold"
                      : "border-stone-800 bg-stone-950 text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <span className="text-xl">{p.icon}</span>
                  <div className="min-w-0">
                    <span className="text-xs block truncate">{p.title.split(" ")[0]}</span>
                    <span className="text-[10px] text-stone-500 block truncate">{key}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Widgets Ordering & Visibility */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Active Dashboard Widgets ({currentWidgets.filter((w) => w.visible).length} visible)
            </label>
            <button onClick={handleResetDefault} className="text-[11px] text-emerald-400 hover:underline">
              Reset to Persona Defaults
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {currentWidgets.map((item, idx) => {
              const def = getWidgetById(item.widgetId);
              if (!def) return null;

              return (
                <div
                  key={item.widgetId}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    item.visible
                      ? "border-stone-800 bg-stone-950 text-white"
                      : "border-stone-800/60 bg-stone-950/40 text-stone-500 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="text-xl shrink-0">{def.icon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold truncate">{def.title}</span>
                        <span className="rounded bg-stone-800 px-1.5 py-0.2 text-[9px] text-stone-400 uppercase font-mono">
                          {item.size}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-400 truncate">{def.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => changeSize(item.widgetId, item.size === "full" ? "half" : "full")}
                      className="rounded bg-stone-900 border border-stone-800 px-2 py-1 text-[10px] text-stone-400 hover:text-white"
                      title="Toggle Full / Half width"
                    >
                      {item.size === "full" ? "↔ Full" : "◫ Half"}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWidget(idx, "up")}
                      className="rounded bg-stone-900 border border-stone-800 px-2 py-1 text-xs text-stone-400 hover:text-white disabled:opacity-20"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === currentWidgets.length - 1}
                      onClick={() => moveWidget(idx, "down")}
                      className="rounded bg-stone-900 border border-stone-800 px-2 py-1 text-xs text-stone-400 hover:text-white disabled:opacity-20"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleVisibility(item.widgetId)}
                      className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                        item.visible
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-stone-800 text-stone-400"
                      }`}
                    >
                      {item.visible ? "Visible" : "Hidden"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add Unadded Widgets */}
        <div className="mt-6 pt-4 border-t border-stone-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-400">
              Widget Catalog ({unaddedWidgets.length} available to add)
            </label>
            <input
              type="text"
              value={widgetFilter}
              onChange={(e) => setWidgetFilter(e.target.value)}
              placeholder="Search widgets..."
              className="rounded-lg border border-stone-700 bg-stone-950 px-2.5 py-1 text-xs text-white placeholder-stone-500 w-44 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
          {unaddedWidgets.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {unaddedWidgets.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base">{w.icon}</span>
                    <div className="min-w-0">
                      <span className="font-semibold text-stone-200 block truncate">{w.title}</span>
                      <span className="text-[10px] text-stone-500 block truncate">{w.description}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addWidget(w.id)}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 transition shrink-0"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-stone-500">All matching widgets are already added to your dashboard.</p>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-stone-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-stone-950 shadow-md hover:bg-emerald-400 transition"
          >
            Apply &amp; Return to Workspace
          </button>
        </div>
      </div>
    </div>
  );
}
