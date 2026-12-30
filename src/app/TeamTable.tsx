"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Team } from "@/lib/teams";
import { trackEvent } from "./track";

/** Pick who you are, see the jobs, what happens and what you come away with. /?for=ca opens on one of them, so the link can be sent. */
export default function TeamTable({ teams }: { teams: Team[] }) {
  const [id, setId] = useState(teams[0].id), tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => { const q = new URLSearchParams(window.location.search).get("for"); if (q && teams.some((t) => t.id === q)) { setId(q); document.getElementById("teams")?.scrollIntoView(); } }, [teams]);
  const pick = (x: string) => { setId(x); trackEvent("team_table", { team: x }); try { const u = new URL(window.location.href); u.searchParams.set("for", x); window.history.replaceState(null, "", u); } catch { /* the table still works */ } };
  const key = (e: React.KeyboardEvent, i: number) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const t = teams[(i + d + teams.length) % teams.length]; pick(t.id); tabs.current[t.id]?.focus(); };
  const t = teams.find((x) => x.id === id)!;
  return (
    <div>
      <div role="tablist" aria-label="Who are you?" className="flex flex-wrap gap-2">
        {teams.map((x, i) => <button key={x.id} ref={(el) => { tabs.current[x.id] = el; }} type="button" role="tab" id={`team-${x.id}`} aria-controls="team-panel" aria-selected={x.id === id} tabIndex={x.id === id ? 0 : -1} onClick={() => pick(x.id)} onKeyDown={(e) => key(e, i)} className={`min-h-[44px] rounded-full border px-4 text-sm font-semibold transition ${x.id === id ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-800 hover:border-[#2B32B2]"}`}>{x.name}</button>)}
      </div>
      <div role="tabpanel" id="team-panel" aria-labelledby={`team-${id}`} className="mt-5 overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <p className="border-b border-stone-200 px-5 py-4 text-base font-semibold text-stone-900">{t.line}</p>
        <table className="block w-full text-left text-sm md:table">
          <thead className="hidden md:table-header-group"><tr className="text-stone-500">{["The job", "What TaxSense does", "What you come away with"].map((h) => <th key={h} scope="col" className="px-5 py-3 font-semibold">{h}</th>)}<th scope="col" className="px-5 py-3"><span className="sr-only">Open</span></th></tr></thead>
          <tbody className="block md:table-row-group">
            {t.rows.map((r) => (
              <tr key={r.job} className="block border-t border-stone-200 px-5 py-4 align-top first:border-t-0 md:table-row md:px-0 md:py-0 md:first:border-t">
                <th scope="row" className="block font-bold text-stone-900 md:table-cell md:w-[24%] md:px-5 md:py-4">{r.job}</th>
                <td className="mt-1 block leading-relaxed text-stone-600 md:mt-0 md:table-cell md:w-[36%] md:px-5 md:py-4">{r.does}</td>
                <td className="mt-1 block leading-relaxed text-stone-900 md:mt-0 md:table-cell md:px-5 md:py-4"><span className="font-semibold text-stone-500 md:hidden">You get: </span>{r.get}</td>
                <td className="mt-2 block md:mt-0 md:table-cell md:px-5 md:py-4 md:text-right"><Link href={r.href} aria-label={`Open: ${r.job}`} className="inline-flex min-h-[32px] items-center whitespace-nowrap font-semibold text-[#2B32B2] underline underline-offset-4 hover:text-stone-900">Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
