"use client";

/** The searchable, filterable connector grid on /connectors. */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CONNECTORS, KIND_LABEL, KIND_ORDER, type ConnectorKind } from "@/lib/connectors";
import { ConnectorTile } from "./Chrome";

export default function ConnectorGrid({ tiers }: { tiers: Record<string, { label: string; href: string } | undefined> }) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<ConnectorKind | "all">("all");
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return CONNECTORS.filter((c) => (kind === "all" || c.kind === kind) && (!n || `${c.name} ${c.what} ${KIND_LABEL[c.kind]}`.toLowerCase().includes(n)));
  }, [q, kind]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <label className="block w-full lg:max-w-sm">
          <span className="sr-only">Search</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search — Form 16, AIS, calendar…"
            className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-600"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by what it does">
          {(["all", ...KIND_ORDER] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => setKind(k)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                kind === k ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300 bg-white text-stone-600 hover:border-brand-600"
              }`}
            >
              {k === "all" ? `All (${CONNECTORS.length})` : KIND_LABEL[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => {
          const tier = c.tool ? tiers[c.tool] : undefined;
          return (
            <article key={c.id} className="flex flex-col rounded-xl border border-stone-200 bg-white p-5 transition hover:border-brand-600">
              <div className="flex items-center gap-3.5">
                <ConnectorTile c={c} />
                <div className="min-w-0">
                  <h2 className="text-base font-semibold leading-tight text-stone-800">{c.name}</h2>
                  <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-stone-400">{KIND_LABEL[c.kind]}</div>
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm text-stone-600">{c.what}</p>
              {tier && (
                <Link href={tier.href} className="mt-4 inline-flex w-fit rounded-full border border-brand-100 bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-700 hover:border-brand-600">
                  {tier.label} · open the tool →
                </Link>
              )}
            </article>
          );
        })}
        {shown.length === 0 && (
          <div className="rounded-xl border border-stone-200 bg-white p-8 text-sm text-stone-600 sm:col-span-2 lg:col-span-3">
            Nothing matches “{q}”. Tell us what you need at contact@mnbresearch.com.
          </div>
        )}
      </div>
    </div>
  );
}
