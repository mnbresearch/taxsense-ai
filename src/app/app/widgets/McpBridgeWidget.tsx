"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function McpBridgeWidget() {
  const [keyCount, setKeyCount] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [pingResult, setPingResult] = useState<string>("");

  useEffect(() => {
    fetch("/api/keys")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.keys) setKeyCount(d.keys.filter((k: any) => k.status === "active").length);
      })
      .catch(() => {});
  }, []);

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        "taxsense-ai": {
          url:
            typeof window !== "undefined"
              ? `${window.location.origin}/api/v1/mcp`
              : "https://taxsense.mnbresearch.com/api/v1/mcp",
          headers: { Authorization: "Bearer tsk_YOUR_KEY" },
        },
      },
    },
    null,
    2
  );

  async function testHandshake() {
    setPingResult("Checking...");
    try {
      const r = await fetch("/api/v1/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      const d = await r.json();
      const count = d?.result?.tools?.length ?? 0;
      setPingResult(`✓ Live · ${count} CA MCP tools online`);
    } catch {
      setPingResult("Offline");
    }
  }

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400 font-bold text-sm">
              🔌
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">MCP Server &amp; AI Agent API Bridge</h3>
              <p className="text-[11px] text-stone-400">Connect Claude, Cursor &amp; Antigravity to TaxSense</p>
            </div>
          </div>
          <span className="rounded-full bg-violet-500/10 text-violet-300 border border-violet-500/30 px-2.5 py-0.5 text-[10px] font-bold">
            {keyCount !== null ? `${keyCount} Active Keys` : "MCP v2.0"}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-950 p-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                MCP JSON-RPC 2.0 Endpoint
              </span>
              <code className="text-xs text-emerald-400">/api/v1/mcp</code>
            </div>
            <button
              type="button"
              onClick={testHandshake}
              className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-stone-200 hover:border-emerald-500/50"
            >
              Test Discovery
            </button>
          </div>

          {pingResult && (
            <div className="rounded-lg bg-emerald-950/30 border border-emerald-500/30 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
              {pingResult}
            </div>
          )}

          <pre className="overflow-x-auto rounded-xl border border-stone-800 bg-stone-950 p-2.5 text-[10px] text-stone-300 font-mono leading-relaxed">
            {mcpSnippet}
          </pre>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(mcpSnippet).then(() => setCopied(true)).catch(() => {});
          }}
          className="text-violet-300 hover:text-violet-200 font-semibold"
        >
          {copied ? "✓ Copied MCP Config" : "Copy MCP JSON Config"}
        </button>
        <Link
          href="/developers"
          className="rounded-lg bg-violet-600/20 border border-violet-500/40 px-3 py-1.5 text-xs font-bold text-violet-300 hover:bg-violet-600/30 transition"
        >
          Manage API Keys &amp; Test →
        </Link>
      </div>
    </div>
  );
}
