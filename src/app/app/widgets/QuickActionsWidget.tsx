"use client";

import Link from "next/link";

interface QuickActionItem {
  id: string;
  title: string;
  desc: string;
  icon: string;
  href?: string;
  onClick?: () => void;
  badge?: string;
}

export default function QuickActionsWidget({
  onOpenPlanner,
  onGeneratePdf,
}: {
  onOpenPlanner?: () => void;
  onGeneratePdf?: () => void;
}) {
  const ACTIONS: QuickActionItem[] = [
    {
      id: "import",
      title: "Parse Form 16 / AIS",
      desc: "Instant client-side salary & deduction extraction",
      icon: "📥",
      href: "/tools/import",
      badge: "Zero-Typing",
    },
    {
      id: "rent_receipts",
      title: "12 Monthly Rent Receipts",
      desc: "Generate print-ready PDFs with landlord PAN",
      icon: "🧾",
      href: "/tools/rent-receipts",
    },
    {
      id: "take_home",
      title: "In-Hand Salary Calculator",
      desc: "CTC to net bank credit reconciliation",
      icon: "💸",
      href: "/tools/take-home",
    },
    {
      id: "what_if",
      title: "What-If Levers & Sliders",
      desc: "Simulate 80C, HRA, and NPS adjustments live",
      icon: "⚡",
      onClick: onOpenPlanner,
      badge: "Real-Time",
    },
    {
      id: "harvest",
      title: "LTCG ₹1.25L Harvesting",
      desc: "Eliminate 12.5% capital gains tax before 31 Mar",
      icon: "🌾",
      href: "/tools/harvest",
    },
    {
      id: "pdf_summary",
      title: "Download Filing Summary",
      desc: "Branded both-regime computation PDF",
      icon: "📄",
      onClick: onGeneratePdf,
    },
  ];

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-stone-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
            ⚡
          </span>
          <div>
            <h3 className="text-sm font-bold text-white">Quick Statutory Shortcuts</h3>
            <p className="text-[11px] text-stone-400">High-frequency statutory tools and generators</p>
          </div>
        </div>
        <Link href="/tools" className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold">
          All 30+ Tools Directory →
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACTIONS.map((action) => {
          const content = (
            <div className="flex items-start gap-3 rounded-xl border border-stone-800 bg-stone-950 p-3.5 hover:border-emerald-500/50 hover:bg-stone-900/90 transition text-left h-full">
              <span className="text-2xl shrink-0">{action.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="text-xs font-bold text-white truncate">{action.title}</h4>
                  {action.badge && (
                    <span className="rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold px-1.5 py-0.2 shrink-0">
                      {action.badge}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-400 mt-0.5 line-clamp-1">{action.desc}</p>
              </div>
            </div>
          );

          if (action.href) {
            return (
              <Link key={action.id} href={action.href} className="block">
                {content}
              </Link>
            );
          }

          return (
            <button key={action.id} type="button" onClick={action.onClick} className="w-full">
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
