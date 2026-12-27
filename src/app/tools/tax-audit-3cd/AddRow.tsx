"use client";

import { useState } from "react";

export type RowField = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "select" | "check";
  options?: readonly [value: string, label: string][];
  start?: string;
  optional?: boolean;
};

/** One line of inputs that adds a row to a table. Numbers arrive as numbers, ticks as true or false. */
export default function AddRow<T>({ fields, what, onAdd }: { fields: readonly RowField[]; what: string; onAdd: (row: T & { id: string }) => void }) {
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.type === "check" ? false : f.start ?? f.options?.[0]?.[0] ?? ""])) as Record<string, string | boolean>;
  const [row, setRow] = useState(blank);
  const box = "mt-1 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-900 focus:border-brand-600";

  return (
    <form
      className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const typed = Object.fromEntries(fields.map((f) => [f.key, f.type === "number" ? Number(row[f.key]) || 0 : f.type === "check" ? Boolean(row[f.key]) : String(row[f.key]).trim() || undefined]));
        onAdd({ ...typed, id: `r${Date.now()}${Math.round(Math.random() * 1e6)}` } as T & { id: string });
        setRow(blank());
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((f) => f.type === "check" ? (
          <label key={f.key} className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-stone-700">
            <input type="checkbox" checked={Boolean(row[f.key])} onChange={(e) => setRow({ ...row, [f.key]: e.target.checked })} /> {f.label}
          </label>
        ) : (
          <label key={f.key} className="text-xs font-semibold text-stone-700">{f.label}
            {f.type === "select"
              ? <select value={String(row[f.key])} onChange={(e) => setRow({ ...row, [f.key]: e.target.value })} className={box}>{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              : <input type={f.type ?? "text"} min={f.type === "number" ? 0 : undefined} step={f.type === "number" ? "any" : undefined} required={!f.optional} value={String(row[f.key])} onChange={(e) => setRow({ ...row, [f.key]: e.target.value })} className={box} />}
          </label>
        ))}
      </div>
      <button type="submit" className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700">{what}</button>
    </form>
  );
}
