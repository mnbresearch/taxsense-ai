"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { computeVdaTax } from "@/lib/cryptoTax";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function CryptoVdaWidget() {
  const [coinGain, setCoinGain] = useState<number>(3_50_000);
  const [coinLoss, setCoinLoss] = useState<number>(1_20_000);
  const [saleVol, setSaleVol] = useState<number>(8_00_000);

  const report = useMemo(() => {
    const trades = [
      {
        id: "w1",
        assetName: "BTC / SOL",
        assetType: "crypto" as const,
        saleDate: "2026-11-10",
        saleConsideration: Math.max(coinGain, saleVol * 0.7),
        costOfAcquisition: Math.max(0, Math.max(coinGain, saleVol * 0.7) - coinGain),
        tdsDeducted194S: Math.round(Math.max(coinGain, saleVol * 0.7) * 0.01),
      },
    ];
    if (coinLoss > 0) {
      const lossProceeds = Math.max(50_000, saleVol * 0.3);
      trades.push({
        id: "w2",
        assetName: "ETH / Altcoins",
        assetType: "crypto" as const,
        saleDate: "2026-11-12",
        saleConsideration: lossProceeds,
        costOfAcquisition: lossProceeds + coinLoss,
        tdsDeducted194S: Math.round(lossProceeds * 0.01),
      });
    }
    return computeVdaTax(trades);
  }, [coinGain, coinLoss, saleVol]);

  return (
    <div className="rounded-2xl border border-stone-800 bg-stone-900/90 p-5 shadow-lg backdrop-blur-md flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-yellow-500/10 text-yellow-400 font-bold text-sm">
              🪙
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">Crypto &amp; VDA (115BBH / Sec. 194) Shield</h3>
              <p className="text-[11px] text-stone-400">Interactive flat 31.2% tax &amp; 1% TDS (194S / 393) check</p>
            </div>
          </div>
          <span className="rounded-full bg-yellow-500/10 text-yellow-300 border border-yellow-500/30 px-2 py-0.5 text-[10px] font-bold">
            Live Engine
          </span>
        </div>

        {/* Inline Inputs */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <label className="text-[10px] font-semibold text-stone-400">
            Winning Gains ₹
            <input
              type="number"
              min={0}
              step={25000}
              value={coinGain}
              onChange={(e) => setCoinGain(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded-lg border border-stone-800 bg-stone-950 px-2 py-1.5 text-xs font-mono text-white"
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-400">
            Loss Trades ₹
            <input
              type="number"
              min={0}
              step={25000}
              value={coinLoss}
              onChange={(e) => setCoinLoss(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded-lg border border-stone-800 bg-stone-950 px-2 py-1.5 text-xs font-mono text-red-300"
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-400">
            Total Sell Vol ₹
            <input
              type="number"
              min={0}
              step={50000}
              value={saleVol}
              onChange={(e) => setSaleVol(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded-lg border border-stone-800 bg-stone-950 px-2 py-1.5 text-xs font-mono text-stone-300"
            />
          </label>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Statutory 115BBH Tax
            </span>
            <span className="text-xl font-black text-white mt-0.5 block">{inr(report.totalTaxLiability)}</span>
            <span className="text-[10px] text-stone-400 block mt-0.5">
              194S 1% TDS credit: {inr(report.totalTdsDeducted194S)}
            </span>
          </div>

          <div className="rounded-xl border border-stone-800 bg-stone-950 p-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 block">
              Quarantined Loss Trap
            </span>
            <span className="text-xl font-black text-red-400 mt-0.5 block">
              {inr(report.totalDisallowedLosses)}
            </span>
            <span className="text-[10px] text-red-300/80 block mt-0.5">
              +{inr(report.penaltyVsNominalNetting)} extra tax due to zero set-off
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
        <Link href="/tools/crypto" className="text-stone-400 hover:text-emerald-400 transition font-medium">
          Full CSV Trade Ledger →
        </Link>
        <Link
          href="/tools/crypto"
          className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition"
        >
          Export Schedule VDA
        </Link>
      </div>
    </div>
  );
}
