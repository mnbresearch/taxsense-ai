"use client";

import { useState } from "react";

export default function AiCopilotWidget({
  onSendMessage,
  onOpenSplitChat,
  busy,
}: {
  onSendMessage?: (msg: string) => void;
  onOpenSplitChat?: () => void;
  busy?: boolean;
}) {
  const [query, setQuery] = useState("");

  const QUICK_PROMPTS = [
    "Salary ₹18L with ₹3L rent in Bengaluru — which regime saves more?",
    "Map old Section 143(1), 148A, and 80C to Income-tax Act, 2025 equivalents",
    "Freelance developer with ₹32L receipts — can I claim 44ADA / Sec. 58?",
    "Crypto trading: ₹4L gain on Bitcoin, ₹2L loss on Ethereum — what is tax u/s 115BBH?",
  ];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || busy) return;
    if (onSendMessage) {
      onSendMessage(query.trim());
      setQuery("");
    }
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-stone-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold text-sm">
            🤖
          </span>
          <div>
            <h3 className="text-sm font-bold text-white">Conversational Tax Intelligence Copilot</h3>
            <p className="text-[11px] text-stone-400">Section-cited advisor grounded in Income-tax Act 1961 &amp; 2025 + Finance Act 2026</p>
          </div>
        </div>
        {onOpenSplitChat && (
          <button
            onClick={onOpenSplitChat}
            className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
          >
            Open Full Chat Workspace ↗
          </button>
        )}
      </div>

      {/* Input box */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask anything (e.g. 'Can I claim both HRA and 80GG?' or 'What are the 234C safe harbours?')..."
          className="flex-1 rounded-xl border border-stone-800 bg-stone-950 px-4 py-2.5 text-xs text-white placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden"
        />
        <button
          type="submit"
          disabled={busy || !query.trim()}
          className="rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-stone-950 shadow-md shadow-emerald-500/20 hover:bg-emerald-400 disabled:opacity-50 transition"
        >
          {busy ? "Analyzing…" : "Ask Copilot →"}
        </button>
      </form>

      {/* Suggested Chips */}
      <div className="mt-3 flex flex-wrap gap-1.5 items-center">
        <span className="text-[10px] font-semibold uppercase text-stone-500 tracking-wider mr-1">
          Suggested Scenarios:
        </span>
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => {
              if (onSendMessage) onSendMessage(prompt);
            }}
            className="rounded-lg bg-stone-950 border border-stone-800 px-2.5 py-1 text-[11px] text-stone-300 hover:border-emerald-500/50 hover:text-emerald-300 transition text-left"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
