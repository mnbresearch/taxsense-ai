"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { searchActCrosswalk } from "@/lib/act2025";

const QUICK_TAGS = ["87A", "115BAC", "143(1)", "148A", "44ADA", "194J", "115BAA", "234C"];

export default function DualActCrosswalkWidget() {
  const [query, setQuery] = useState("148A");
  const matches = useMemo(() => searchActCrosswalk(query, "all").slice(0, 3), [query]);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400 font-bold text-sm">
              📘
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">1961 ↔ 2025 Act Section Translator</h3>
              <p className="text-[11px] text-stone-400">Live Dual-Act Lookup · Effective Apr 1, 2026</p>
            </div>
          </div>
          <span className="rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30 px-2 py-0.5 text-[10px] font-bold">
            TY 2026-27
          </span>
        </div>

        <div className="mt-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 1961 or 2025 section (e.g. 87A, 148A, 393)..."
            className="w-full rounded-xl border border-stone-800 bg-stone-950 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-sky-500 focus:outline-hidden"
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-mono font-bold transition ${
                  query.toLowerCase() === tag.toLowerCase()
                    ? "bg-sky-500 text-stone-950"
                    : "bg-stone-950 border border-stone-800 text-stone-400 hover:text-white"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {matches.map((m) => (
            <div key={m.id} className="rounded-xl border border-stone-800 bg-stone-950 p-3">
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-stone-400">{m.section1961}</span>
                <span className="text-sky-400 font-bold">→ {m.section2025}</span>
              </div>
              <p className="mt-1 text-xs font-bold text-white">{m.topic}</p>
              <p className="mt-0.5 text-[11px] text-stone-400 line-clamp-2">{m.caPracticeNote}</p>
            </div>
          ))}
          {matches.length === 0 && (
            <p className="text-xs text-stone-500 py-3 text-center">No matching provision found. Try &ldquo;87A&rdquo; or clear input.</p>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <span className="text-[11px] text-stone-500">Sec. 536 continuity rules included</span>
        <Link
          href="/tools/act-2025"
          className="rounded-lg bg-sky-500/10 border border-sky-500/30 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/20 transition"
        >
          Full 2025 Act Hub + LRS TCS →
        </Link>
      </div>
    </div>
  );
}
