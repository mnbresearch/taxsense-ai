"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "screens", label: "AI Screens" },
  { id: "simulator", label: "Live Simulator" },
  { id: "capabilities", label: "Capabilities" },
  { id: "compare", label: "Compare #1" },
  { id: "mnb", label: "MNB Research" },
  { id: "pricing", label: "Pricing" },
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
      { rootMargin: "-35% 0px -55% 0px", threshold: 0.05 }
    );

    for (const sec of SECTIONS) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sticky top-[61px] z-40 border-b border-white/10 bg-stone-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth py-0.5">
          {SECTIONS.map((s) => {
            const isActive = active === s.id;
            return (
              <a
                key={s.id}
                href={`#${s.id}`}
                onClick={() => setActive(s.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ${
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
        <a
          href="/app"
          className="hidden md:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Launch Workspace →
        </a>
      </div>
    </div>
  );
}
