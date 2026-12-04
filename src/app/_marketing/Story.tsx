"use client";

/**
 * A sticky scroll story: steps on the left, one illustrative window on the
 * right that follows the step in view. On small screens every window sits
 * inline under its step. Windows are labelled "Illustration" — they show the
 * shape of a screen, not anybody's figures.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export type StoryRow = { k: string; v: string; tone?: "ok" | "warn" };
export type StoryStep = { id: string; n: string; title: string; body: string; screen: string; href: string; window: { title: string; rows: StoryRow[]; foot: string } };

function Window({ s }: { s: StoryStep }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-2 shadow-lg">
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-200" />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Illustration</span>
      </div>
      <div className="rounded-xl bg-stone-50 p-5">
        <div className="text-[11px] font-bold uppercase tracking-wide text-brand-600">{s.screen}</div>
        <div className="mt-1.5 text-lg font-semibold text-stone-800">{s.window.title}</div>
        <div className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
          {s.window.rows.map((r) => (
            <div key={r.k} className="flex flex-col gap-0.5 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span className="text-stone-500">{r.k}</span>
              <span className={`font-semibold sm:text-right ${r.tone === "ok" ? "text-emerald-700" : r.tone === "warn" ? "text-amber-700" : "text-stone-800"}`}>{r.v}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 text-xs text-stone-500">{s.window.foot}</div>
      </div>
    </div>
  );
}

export default function Story({ steps }: { steps: StoryStep[] }) {
  const [active, setActive] = useState<string | undefined>(steps[0]?.id);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActive((hit.target as HTMLElement).dataset.step);
      },
      { rootMargin: "-40% 0px -45% 0px", threshold: [0, 0.25, 0.5, 1] },
    );
    Object.values(refs.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  const current = steps.find((s) => s.id === active) ?? steps[0];
  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
      <ol className="space-y-10 lg:space-y-[26vh] lg:pb-[18vh]">
        {steps.map((s) => (
          <li
            key={s.id}
            data-step={s.id}
            ref={(el) => { refs.current[s.id] = el; }}
            className={`transition-opacity duration-500 ${active === s.id ? "lg:opacity-100" : "lg:opacity-40"}`}
          >
            <div className="text-xs font-bold text-brand-600">Step {s.n}</div>
            <h3 className="mt-1.5 text-2xl font-bold text-stone-800">{s.title}</h3>
            <p className="mt-2 text-stone-600">{s.body}</p>
            <Link href={s.href} className="mt-2 inline-block text-xs font-semibold uppercase tracking-wide text-brand-700 hover:underline">
              In the app: {s.screen} →
            </Link>
            <div className="mt-5 lg:hidden"><Window s={s} /></div>
          </li>
        ))}
      </ol>
      <div className="hidden lg:block">
        <div className="sticky top-24">{current && <Window s={current} />}</div>
      </div>
    </div>
  );
}
