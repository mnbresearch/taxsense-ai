"use client";
import { APPLIES, PRESETS, type Applies } from "@/lib/dueDates";
import { GST_STATES } from "@/lib/gstStates";

const chip = (on: boolean) => `min-h-[40px] rounded-full border px-4 text-sm font-medium transition ${on ? "border-brand-700 bg-brand-700 text-white" : "border-stone-300 bg-white text-stone-800 hover:border-brand-600"}`;
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Who this is for, then the fine print of what applies. */
export default function Pick({ applies, state, onChange, compact = false }: { applies: Applies[]; state: string | null; onChange: (a: Applies[], state: string | null) => void; compact?: boolean }) {
  const flip = (k: Applies) => onChange(applies.includes(k) ? applies.filter((x) => x !== k) : [...applies, k], state);
  return (
    <div>
      <div role="group" aria-label="Start from" className="flex flex-wrap gap-2">
        {PRESETS.map((p) => <button key={p.id} type="button" aria-pressed={same(p.applies, applies)} onClick={() => onChange(p.applies, state)} className={chip(same(p.applies, applies))}>{p.name}</button>)}
      </div>
      <details className="mt-4" open={compact || undefined}>
        <summary className="cursor-pointer text-sm font-semibold text-brand-700">Change what applies ({applies.length})</summary>
        <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {(Object.keys(APPLIES) as Applies[]).map((k) => (
            <label key={k} className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 hover:bg-stone-50">
              <input type="checkbox" checked={applies.includes(k)} onChange={() => flip(k)} className="mt-0.5 h-5 w-5 flex-none accent-brand-700" />
              <span className="text-sm"><span className="font-semibold text-stone-900">{APPLIES[k].name}</span><span className="block text-stone-600">{APPLIES[k].about}</span></span>
            </label>))}
        </div>
      </details>
      {applies.includes("gst-quarterly") && (
        <label className="mt-4 block max-w-xs text-sm font-semibold text-stone-800">State of the GST registration
          <select value={state ?? ""} onChange={(e) => onChange(applies, e.target.value || null)} className="mt-1 h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm font-normal text-stone-900">
            <option value="">Choose, for the right GSTR-3B date</option>
            {GST_STATES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
        </label>)}
    </div>
  );
}
