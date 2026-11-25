"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface ClientRow {
  label: string;
  panMask: string;
  status: string;
  regime: string;
  totalTax: number;
}

export default function ClientWorkbookWidget() {
  const [clients, setClients] = useState<ClientRow[]>([
    { label: "Mridul Verma (Tech Consultant)", panMask: "ABCDE****F", status: "Computed", regime: "New", totalTax: 142000 },
    { label: "Apex Retail Pvt Ltd", panMask: "AAACA****K", status: "115BAA Selected", regime: "22% Flat", totalTax: 485000 },
    { label: "Dr. Ananya Rao (Clinic)", panMask: "BQZPR****M", status: "44ADA Eligible", regime: "New", totalTax: 88500 },
  ]);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 font-bold text-sm">
              🗂️
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Practice Client Roster</h3>
              <p className="text-[11px] text-stone-400">Multi-client workbook &amp; quick workspace load</p>
            </div>
          </div>
          <Link
            href="/pro/clients"
            className="rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 text-[10px] font-bold"
          >
            Manage Roster ({clients.length})
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-800 text-stone-500 text-[10px] uppercase font-bold tracking-wider">
                <th className="pb-2">Client / Entity</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Regime</th>
                <th className="pb-2 text-right">Computed Tax</th>
                <th className="pb-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/60">
              {clients.map((c) => (
                <tr key={c.label} className="hover:bg-stone-800/30">
                  <td className="py-2.5 pr-2 font-medium text-stone-200">
                    <div>{c.label}</div>
                    <span className="text-[10px] text-stone-500 font-mono">{c.panMask}</span>
                  </td>
                  <td className="py-2.5 pr-2">
                    <span className="rounded-md bg-stone-800 px-2 py-0.5 text-[10px] text-stone-300">
                      {c.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-2 text-emerald-400 font-medium">{c.regime}</td>
                  <td className="py-2.5 pr-2 text-right font-mono text-stone-200">
                    ₹{c.totalTax.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2.5 text-right">
                    <Link
                      href={`/app?client=${encodeURIComponent(c.label)}`}
                      className="rounded-md bg-brand-600/30 border border-brand-500/40 px-2 py-1 text-[11px] font-bold text-brand-300 hover:bg-brand-600/50 transition"
                    >
                      Open ↗
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <span className="text-[11px] text-stone-500">All client computations remain strictly isolated u/s RLS.</span>
        <Link
          href="/pro/clients"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Add Client Profile +
        </Link>
      </div>
    </div>
  );
}
