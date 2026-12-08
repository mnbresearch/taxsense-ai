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
          className={`rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition ${
            mode === "persona"
              ? "bg-stone-900 text-white shadow-md"
              : "border border-stone-300 bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
          }`}
        >
          Quick Persona Calculator
        </button>
        <button
          type="button"
          onClick={() => setMode("scenario")}
          className={`rounded-full px-5 py-2 text-xs sm:text-sm font-semibold transition ${
            mode === "scenario"
              ? "bg-stone-900 text-white shadow-md"
              : "border border-stone-300 bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
          }`}
        >
          What-If Deduction Studio
        </button>
      </div>

      <div className="rounded-3xl bg-stone-950 p-2 sm:p-4 shadow-2xl border border-stone-800">
        {mode === "persona" ? <HeroSimulator /> : <ScenarioStudio />}
      </div>
    </div>
  );
}
