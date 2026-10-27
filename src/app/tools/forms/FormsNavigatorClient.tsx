"use client";

import { useState } from "react";
import { ALL_ITR_FORMS, ItrFormType, EntityType } from "@/lib/tax-engine/itrForm";

export default function FormsNavigatorClient() {
  const [selectedForm, setSelectedForm] = useState<ItrFormType>("ITR-1");
  const [entityFilter, setEntityFilter] = useState<EntityType | "all">("all");

  const formList = Object.values(ALL_ITR_FORMS);
  const current = ALL_ITR_FORMS[selectedForm];

  const filteredForms = entityFilter === "all"
    ? formList
    : formList.filter((f) => f.eligibleEntities.includes(entityFilter));

  return (
    <div className="space-y-8">
      {/* Entity filter pill buttons */}
      <div>
        <label className="block text-xs font-semibold uppercase text-stone-500 mb-2">
          Filter by Entity Classification
        </label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All Entities"],
              ["individual", "Individuals & Salaried"],
              ["huf", "HUF (Hindu Undivided Family)"],
              ["firm", "Partnership Firms"],
              ["llp", "LLPs"],
              ["company_domestic", "Domestic Companies"],
              ["trust_ngo", "Trusts & Institutions"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => {
                setEntityFilter(val);
                const first = val === "all" ? formList[0] : formList.find((f) => f.eligibleEntities.includes(val as EntityType));
                if (first) setSelectedForm(first.id);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                entityFilter === val
                  ? "bg-brand-600 text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Form cards selector */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
        {filteredForms.map((f) => (
          <button
            key={f.id}
            onClick={() => setSelectedForm(f.id)}
            className={`flex flex-col items-center justify-center rounded-xl border p-4 transition text-center ${
              selectedForm === f.id
                ? "border-brand-600 bg-brand-50 shadow-xs ring-1 ring-brand-600"
                : "border-stone-200 bg-white hover:border-brand-300"
            }`}
          >
            <span className="text-xl font-black text-brand-700">{f.id}</span>
            <span className="mt-1 text-xs font-bold text-stone-800 line-clamp-1">{f.name}</span>
            <span className="mt-0.5 text-[10px] text-stone-500 uppercase">{f.eligibleEntities[0]}</span>
          </button>
        ))}
      </div>

      {/* Selected Form Detail Card */}
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-extrabold text-brand-700">{current.id}</span>
              <span className="rounded-full bg-brand-100 px-3 py-0.5 text-xs font-bold text-brand-800">
                {current.name}
              </span>
              {current.supportsDraftJson && (
                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                  ✓ CBDT Draft JSON Supported
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg font-bold text-stone-900">{current.title}</h2>
          </div>
          {current.turnoverLimit && (
            <div className="rounded-lg bg-stone-50 px-3 py-2 text-right">
              <div className="text-[10px] uppercase font-bold text-stone-400">Statutory Limits</div>
              <div className="text-xs font-semibold text-stone-800">{current.turnoverLimit}</div>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Mandatory Schedules */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Mandatory Schedules Required in {current.id}
            </h3>
            <ul className="mt-3 space-y-2">
              {current.mandatorySchedules.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-stone-700">
                  <span className="text-brand-600 font-bold">✓</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>

            <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-stone-500">
              Governing Legal Provisions
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {current.governingSections.map((sec, idx) => (
                <span
                  key={idx}
                  className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 font-mono"
                >
                  {sec}
                </span>
              ))}
            </div>
          </div>

          {/* Scrutiny Radar */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600">
              Scrutiny Red-Flag Radar
            </h3>
            <ul className="mt-3 space-y-2">
              {current.scrutinyRadar.map((r, idx) => (
                <li key={idx} className="rounded-lg border border-rose-100 bg-rose-50/50 p-2.5 text-xs text-rose-900 flex gap-2">
                  <span className="text-rose-500 font-bold">⚠</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
