"use client";

import Link from "next/link";

export default function NoticeDefenseWidget() {
  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-500/10 text-red-400 font-bold text-sm">
              🛡️
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">AI Notice Defense Studio</h3>
              <p className="text-[11px] text-stone-400">Jurisdiction &amp; High Court Citations</p>
            </div>
          </div>
          <span className="rounded-full bg-red-500/10 text-red-300 border border-red-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            Audit-Proof
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Supported Statutory Notice Types
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["143(1) Intimation", "148A Reassessment", "139(9) Defective", "245 Refund Adjustment", "142(1) Inquiry"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-stone-900 border border-stone-800 px-2 py-0.5 text-[10px] text-stone-300 font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed">
            Upload or paste any Income Tax Department notice to scan for jurisdictional errors, limitation bar, and auto-draft a formal legal petition citing Supreme Court &amp; High Court authorities.
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/playbook" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Tax-Saving Playbook →
        </Link>
        <Link
          href="/tools/notices"
          className="rounded-lg bg-red-600/20 border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-600/30 transition"
        >
          Draft Notice Reply ⚡
        </Link>
      </div>
    </div>
  );
}
