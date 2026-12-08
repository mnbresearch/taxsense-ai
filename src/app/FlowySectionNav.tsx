"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "overview", num: "01", label: "Overview" },
  { id: "screens", num: "02", label: "AI Screens" },
  { id: "integrations", num: "03", label: "APIs & Connectors" },
  { id: "simulator", num: "04", label: "Live Sandbox" },
  { id: "capabilities", num: "05", label: "Key Factors" },
  { id: "compare", num: "06", label: "Benchmark #1" },
  { id: "mnb", num: "07", label: "MNB Research" },
  { id: "pricing", num: "08", label: "Pricing" },
];

export default function FlowySectionNav() {
  const [active, setActive] = useState("overview");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0.05 }
    );

    for (const sec of SECTIONS) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Desktop Left-Side Flowy Section Indicator (Non-interrupting, touch & click interactive) */}
      <aside
        aria-label="Section navigation"
        className="fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 xl:flex flex-col gap-2.5"
      >
        <div className="rounded-2xl border border-white/10 bg-stone-950/75 p-2.5 backdrop-blur-xl shadow-2xl">
          <div className="flex flex-col gap-1">
            {SECTIONS.map((s) => {
              const isActive = active === s.id;
              return (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={() => setActive(s.id)}
                  className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition-all duration-300 ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-300 font-bold"
                      : "text-stone-500 hover:bg-white/5 hover:text-stone-200"
                  }`}
                >
                  <span
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                        : "w-1.5 bg-stone-700 group-hover:w-3 group-hover:bg-stone-400"
                    }`}
                  />
                  <span className="font-mono text-[10px] opacity-60">{s.num}</span>
                  <span className="whitespace-nowrap tracking-tight">{s.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Mobile & Tablet Flowy Sticky Pill Bar */}
      <div className="sticky top-[57px] z-40 border-b border-white/10 bg-stone-950/85 backdrop-blur-xl xl:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto no-scrollbar px-4 py-2 scroll-smooth">
          {SECTIONS.map((s) => {
            const isActive = active === s.id;
            return (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setActive(s.id)}
                className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-300 ${
                  isActive
                    ? "bg-emerald-500 text-stone-950 shadow-md shadow-emerald-500/20"
                    : "text-stone-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {s.label}
              </a>
            );
          })}
        </div>
      </div>
    </>
  );
}
