"use client";

import { useState } from "react";
import HeroSimulator from "./HeroSimulator";
import ScenarioStudio from "./ScenarioStudio";

export default function InteractiveSimulatorTabs() {
  const [mode, setMode] = useState<"persona" | "scenario">("persona");

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center justify-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => setMode("persona")}
          className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition ${
            mode === "persona"
              ? "bg-emerald-500 text-stone-950 shadow-lg shadow-emerald-500/20"
              : "border border-white/10 bg-stone-900 text-stone-400 hover:text-white"
          }`}
        >
          ⚡ Quick Persona Calculator
        </button>
        <button
          type="button"
          onClick={() => setMode("scenario")}
          className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition ${
            mode === "scenario"
              ? "bg-emerald-500 text-stone-950 shadow-lg shadow-emerald-500/20"
              : "border border-white/10 bg-stone-900 text-stone-400 hover:text-white"
          }`}
        >
          🧪 What-If Deduction Studio
        </button>
      </div>

      {mode === "persona" ? <HeroSimulator /> : <ScenarioStudio />}
    </div>
  );
}
