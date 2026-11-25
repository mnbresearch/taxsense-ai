"use client";

import { ALL_WIDGETS, getWidgetById } from "@/lib/personalization/widgetRegistry";
import { PERSONA_PROFILES, getDefaultLayoutForPersona } from "@/lib/personalization/presets";
import type { DashboardWidgetConfig, UserPersona, UserPreferences } from "@/lib/personalization/types";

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
  if (!isOpen) return null;

  const currentWidgets = prefs.activeLayout.widgets;
  const activeWidgetIds = currentWidgets.map((w) => w.widgetId);

  // Available widgets not yet in active layout
  const unaddedWidgets = ALL_WIDGETS.filter((w) => !activeWidgetIds.includes(w.id));

  // Handle reorder
  function moveWidget(index: number, direction: "up" | "down") {
    const newIdx = direction === "up" ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= currentWidgets.length) return;

    const copy = [...currentWidgets];
    const temp = copy[index];
    copy[index] = copy[newIdx];
    copy[newIdx] = temp;

    const reordered = copy.map((w, i) => ({ ...w, order: i + 1 }));

    onUpdatePreferences({
      ...prefs,
      activeLayout: {
        ...prefs.activeLayout,
        widgets: reordered,
      },
      updatedAt: new Date().toISOString(),
    });
  }

  // Handle visibility toggle
  function toggleVisibility(widgetId: string) {
    const updated = currentWidgets.map((w) =>
      w.widgetId === widgetId ? { ...w, visible: !w.visible } : w
    );
    onUpdatePreferences({
      ...prefs,
      activeLayout: {
        ...prefs.activeLayout,
        widgets: updated,
      },
      updatedAt: new Date().toISOString(),
    });
  }

  // Handle size change
  function changeSize(widgetId: string, size: "full" | "half") {
    const updated = currentWidgets.map((w) =>
      w.widgetId === widgetId ? { ...w, size } : w
    );
    onUpdatePreferences({
      ...prefs,
      activeLayout: {
        ...prefs.activeLayout,
        widgets: updated,
      },
      updatedAt: new Date().toISOString(),
    });
  }

  // Add new widget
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
      activeLayout: {
        ...prefs.activeLayout,
        widgets: [...currentWidgets, newWidget],
      },
      updatedAt: new Date().toISOString(),
    });
  }

  // Reset to default
  function handleResetDefault() {
    const defaultLayout = getDefaultLayoutForPersona(prefs.persona);
    onUpdatePreferences({
      ...prefs,
      activeLayout: defaultLayout,
      updatedAt: new Date().toISOString(),
    });
  }

  // Switch Persona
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
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-stone-800 bg-stone-900 p-6 shadow-2xl text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>⚙️</span> Customize Personal Command Center
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Personalize which statutory cards, radars, and tools appear on your workspace.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-stone-800 px-2.5 py-1 text-xs font-semibold text-stone-400 hover:text-white"
          >
            ✕ Close
          </button>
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
            <button
              onClick={handleResetDefault}
              className="text-[11px] text-emerald-400 hover:underline"
            >
              Reset to Persona Defaults
            </button>
          </div>

          <div className="space-y-2">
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
                    {/* Size toggle */}
                    <button
                      type="button"
                      onClick={() => changeSize(item.widgetId, item.size === "full" ? "half" : "full")}
                      className="rounded bg-stone-900 border border-stone-800 px-2 py-1 text-[10px] text-stone-400 hover:text-white"
                      title="Toggle between Half width and Full width"
                    >
                      {item.size === "full" ? "↔ Full" : "◫ Half"}
                    </button>

                    {/* Move up */}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveWidget(idx, "up")}
                      className="rounded bg-stone-900 border border-stone-800 px-2 py-1 text-xs text-stone-400 hover:text-white disabled:opacity-20"
                    >
                      ↑
                    </button>

                    {/* Move down */}
                    <button
                      type="button"
                      disabled={idx === currentWidgets.length - 1}
                      onClick={() => moveWidget(idx, "down")}
                      className="rounded bg-stone-900 border border-stone-800 px-2 py-1 text-xs text-stone-400 hover:text-white disabled:opacity-20"
                    >
                      ↓
                    </button>

                    {/* Visibility Toggle */}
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
        {unaddedWidgets.length > 0 && (
          <div className="mt-6 pt-4 border-t border-stone-800">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
              Available Add-on Widgets
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {unaddedWidgets.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950 p-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-base">{w.icon}</span>
                    <span className="font-semibold text-stone-300 truncate">{w.title}</span>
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
          </div>
        )}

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
