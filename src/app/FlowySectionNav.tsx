"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { trackEvent } from "./track";

const SECTIONS = [
  { id: "overview", num: "01", label: "Start here" },
  { id: "teams", num: "02", label: "For your team" },
  { id: "screens", num: "03", label: "AI Studio" },
  { id: "notice-room", num: "04", label: "Notice Room" },
  { id: "world", num: "05", label: "Tax by Country" },
  { id: "integrations", num: "06", label: "APIs & Connectors" },
  { id: "simulator", num: "07", label: "Live Sandbox" },
  { id: "capabilities", num: "08", label: "Architecture" },
  { id: "compare", num: "09", label: "Comparison" },
  { id: "mnb", num: "10", label: "MNB Research" },
  { id: "pricing", num: "11", label: "Pricing" },
];

export default function FlowySectionNav() {
  const [cur, setCur] = useState(0);
  const [seen, setSeen] = useState<Record<number, boolean>>({ 0: true });
  const [handleVisible, setHandleVisible] = useState(false);
  const [dockVisible, setDockVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [tipText, setTipText] = useState<{ num: string; label: string } | null>(null);
  const [tipOn, setTipOn] = useState(false);

  const curRef = useRef(0);
  const openRef = useRef(false);
  const quietUntilRef = useRef(0);
  const tipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenEventsRef = useRef<Set<string>>(new Set());
  const scrollMilestonesRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    let tick = false;

    function updateOnScroll() {
      tick = false;
      const y = window.pageYOffset || document.documentElement.scrollTop;
      const vh = window.innerHeight || 844;

      setHandleVisible(y >= vh * 0.4);
      setDockVisible(y > vh * 0.6);

      // Scroll depth analytics (25 / 50 / 75 / 90%)
      const docH = Math.max(1, document.documentElement.scrollHeight - vh);
      const pctDepth = Math.round((y / docH) * 100);
      for (const m of [25, 50, 75, 90]) {
        if (pctDepth >= m && !scrollMilestonesRef.current.has(m)) {
          scrollMilestonesRef.current.add(m);
          trackEvent("scroll_depth", { percent: m });
        }
      }

      // Active section detection
      const mid = vh * 0.38;
      let best = 0;
      for (let i = 0; i < SECTIONS.length; i++) {
        const el = document.getElementById(SECTIONS[i].id);
        if (!el) continue;
        if (el.getBoundingClientRect().top - mid > 0) break;
        best = i;
      }

      if (best !== curRef.current) {
        curRef.current = best;
        setCur(best);
        setSeen((prev) => ({ ...prev, [best]: true }));

        const sec = SECTIONS[best];
        if (!seenEventsRef.current.has(sec.id)) {
          seenEventsRef.current.add(sec.id);
          trackEvent("section_view", { section: sec.id, index: best + 1 });
        }

        if (best > 0 && !openRef.current && Date.now() > quietUntilRef.current) {
          setTipText({ num: sec.num, label: sec.label });
          setTipOn(true);
          if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
          tipTimerRef.current = setTimeout(() => setTipOn(false), 1700);
        }
      }
    }

    function onScroll() {
      if (tick) return;
      tick = true;
      requestAnimationFrame(updateOnScroll);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    updateOnScroll();

    // Esc key + left-edge swipe gestures
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    let sx: number | null = null;
    let sy = 0;
    function onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      sx = t.clientX;
      sy = t.clientY;
    }
    function onTouchEnd(e: TouchEvent) {
      if (sx === null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = Math.abs(t.clientY - sy);
      if (sx < 22 && dx > 50 && dy < 60) {
        setOpen(true);
        trackEvent("nav_open", { method: "swipe" });
      } else if (openRef.current && dx < -50 && dy < 60) {
        setOpen(false);
      }
      sx = null;
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchend", onTouchEnd);
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
    };
  }, []);

  function jumpTo(idx: number) {
    const sec = SECTIONS[idx];
    const el = document.getElementById(sec.id);
    setOpen(false);
    quietUntilRef.current = Date.now() + 1400;
    trackEvent("nav_jump", { section: sec.id });
    if (el) {
      const top = Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - 68);
      window.scrollTo({ top, behavior: "smooth" });
    }
  }

  const progressPct = ((cur + 1) / SECTIONS.length) * 100;

  return (
    <>
      {/* 1. Left-Edge Glass Handle (28px x 92px) */}
      <button
        type="button"
        aria-label="Open the list of sections on this page"
        aria-controls="snav-panel"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) trackEvent("nav_open", { method: "tap" });
        }}
        className={`fixed left-0 top-1/2 z-40 flex h-[92px] w-[28px] -translate-y-1/2 items-center justify-center rounded-r-2xl bg-[#111110]/85 backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.25),inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-all duration-500 ease-[cubic-bezier(.19,1,.22,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
          handleVisible ? "translate-x-0 opacity-100" : "-translate-x-full opacity-0 pointer-events-none"
        }`}
      >
        <span className="relative h-[58px] w-[3px] overflow-hidden rounded-full bg-white/20">
          <span
            className="absolute left-0 top-0 w-full rounded-full bg-emerald-400 transition-all duration-500 ease-[cubic-bezier(.19,1,.22,1)]"
            style={{ height: `${progressPct}%` }}
          />
        </span>
      </button>

      {/* 2. Current-Section Toast Tip */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-[38px] top-1/2 z-40 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/10 bg-[#111110]/90 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md shadow-xl transition-all duration-500 ease-[cubic-bezier(.19,1,.22,1)] ${
          tipOn ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
        }`}
      >
        {tipText && (
          <>
            <span className="mr-2 font-mono text-emerald-400">{tipText.num}</span>
            <span>{tipText.label}</span>
          </>
        )}
      </div>

      {/* 3. Backdrop */}
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-[3px] transition-opacity duration-400 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* 4. Slide-In Glass Drawer Panel */}
      <nav
        id="snav-panel"
        aria-label="Sections on this page"
        className={`fixed left-0 top-1/2 z-50 flex max-h-[80vh] w-[min(310px,84vw)] -translate-y-1/2 flex-col overflow-hidden rounded-r-3xl bg-[#111110] text-white shadow-[0_20px_60px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.08)] transition-transform duration-500 ease-[cubic-bezier(.19,1,.22,1)] ${
          open ? "translate-x-0" : "-translate-x-[104%]"
        }`}
      >
        <div className="flex items-baseline justify-between border-b border-white/10 px-5 pt-4 pb-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">
            On this page
          </span>
          <em className="font-mono text-xs not-italic font-bold text-emerald-400">
            {cur + 1} of {SECTIONS.length}
          </em>
        </div>

        {/* Top Progress Line */}
        <div className="h-[2px] w-full bg-white/10">
          <div
            className="h-full bg-emerald-400 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Numbered Section List */}
        <ul className="flex-1 overflow-y-auto py-2">
          {SECTIONS.map((s, i) => {
            const isCur = i === cur;
            const isSeen = !!seen[i] && !isCur;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={isCur ? "true" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpTo(i);
                  }}
                  style={{ transitionDelay: open ? `${i * 30}ms` : "0ms" }}
                  className={`flex items-center gap-3 px-5 py-2.5 text-sm font-semibold transition-all duration-300 ${
                    open ? "translate-x-0 opacity-100" : "-translate-x-2.5 opacity-0"
                  } ${
                    isCur
                      ? "bg-gradient-to-r from-emerald-500/20 to-transparent text-white"
                      : isSeen
                      ? "text-white/85 hover:bg-white/5 hover:text-white"
                      : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className={`w-6 font-mono text-xs ${isCur ? "text-emerald-400" : "text-white/40"}`}>
                    {s.num}
                  </span>
                  <span>{s.label}</span>
                  {isCur && (
                    <span className="ml-auto text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                      You are here
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>

        {/* Panel Bottom CTAs */}
        <div className="flex gap-2.5 border-t border-white/10 px-5 py-4">
          <Link
            href="/app"
            onClick={() => {
              setOpen(false);
              trackEvent("cta_click", { label: "Start free", location: "nav_panel" });
            }}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-emerald-500 px-3 text-xs font-bold text-stone-950 hover:bg-emerald-400 transition"
          >
            Start free
          </Link>
          <Link
            href="/developers"
            onClick={() => {
              setOpen(false);
              trackEvent("cta_click", { label: "APIs & MCP", location: "nav_panel" });
            }}
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-white/20 px-3 text-xs font-bold text-white hover:bg-white/10 transition"
          >
            APIs &amp; MCP
          </Link>
        </div>
      </nav>

      {/* 5. Mobile Quick-Action Bottom Dock (slides up after 60% scroll) */}
      <div
        role="region"
        aria-label="Quick actions"
        className={`fixed inset-x-3 bottom-3 z-40 flex items-center gap-2 rounded-full bg-[#111110]/90 p-2 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.35),inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-transform duration-500 ease-[cubic-bezier(.19,1,.22,1)] md:hidden ${
          dockVisible ? "translate-y-0" : "translate-y-[150%]"
        }`}
      >
        <Link
          href="/app"
          onClick={() => trackEvent("cta_click", { label: "Start free", location: "dock" })}
          className="flex min-h-[44px] flex-[1.4] items-center justify-center rounded-full bg-emerald-500 px-3 text-xs font-bold text-stone-950"
        >
          Start free
        </Link>
        <Link
          href="/developers"
          onClick={() => trackEvent("cta_click", { label: "APIs & MCP", location: "dock" })}
          className="flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-white/15 px-3 text-xs font-semibold text-white"
        >
          APIs
        </Link>
        <Link
          href="/pricing"
          onClick={() => trackEvent("cta_click", { label: "Pricing", location: "dock" })}
          className="flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-white/15 px-3 text-xs font-semibold text-white"
        >
          Pricing
        </Link>
      </div>
    </>
  );
}
