"use client";

import { useState } from "react";
import Link from "next/link";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";

export default function ScenarioStudio() {
  const [incomeLpa, setIncomeLpa] = useState<number>(20); // 20 LPA default
  const [rentMonthly, setRentMonthly] = useState<number>(30_000); // 30k rent
  const [isMetro, setIsMetro] = useState<boolean>(true);

  // Optimization levers
  const [optNps80Ccd1B, setOptNps80Ccd1B] = useState<boolean>(true); // ₹50,000 NPS
  const [optHealth80D, setOptHealth80D] = useState<boolean>(true); // ₹25k self + ₹50k parents = ₹75k
  const [optHomeLoan24B, setOptHomeLoan24B] = useState<boolean>(false); // ₹2,00,000 home loan interest
  const [optEmployerNps, setOptEmployerNps] = useState<boolean>(true); // 10% of basic (works under BOTH regimes!)
  const [optLtcgHarvest, setOptLtcgHarvest] = useState<boolean>(true); // ₹1.25L LTCG tax-free

  // 1. Compute Base (Un-optimized)
  const baseProfile = emptyProfile();
  const gross = incomeLpa * 100_000;
  const basic = Math.round(gross * 0.5);
  const hra = Math.round(basic * 0.4);

  baseProfile.salary = {
    grossSalary: gross,
    basicPlusDA: basic,
    hraReceived: hra,
    rentPaid: rentMonthly * 12,
    isMetroCity: isMetro,
    employerNpsContribution: 0,
    professionalTax: 2500,
  };
  baseProfile.deductions.section80C = 150_000; // Base 80C
  baseProfile.deductions.section80D_selfFamily = 0;
  baseProfile.deductions.section80CCD1B = 0;

  const baseComp = computeBoth(baseProfile);
  const baseBestTax = baseComp[baseComp.recommended].totalTaxLiability;

  // 2. Compute Optimized Profile
  const optProfile = emptyProfile();
  const employerNpsAmt = optEmployerNps ? Math.round(basic * 0.1) : 0;

  optProfile.salary = {
    grossSalary: gross,
    basicPlusDA: basic,
    hraReceived: hra,
    rentPaid: rentMonthly * 12,
    isMetroCity: isMetro,
    employerNpsContribution: employerNpsAmt,
    professionalTax: 2500,
  };
  optProfile.deductions.section80C = 150_000;
  optProfile.deductions.section80CCD1B = optNps80Ccd1B ? 50_000 : 0;
  optProfile.deductions.section80D_selfFamily = optHealth80D ? 25_000 : 0;
  optProfile.deductions.section80D_parents = optHealth80D ? 50_000 : 0;
  optProfile.deductions.parentsAreSenior = optHealth80D ? true : false;

  if (optHomeLoan24B) {
    optProfile.houseProperties = [
      {
        use: "self-occupied",
        annualRent: 0,
        municipalTaxes: 0,
        homeLoanInterest: 200_000,
      },
    ];
  }

  const optComp = computeBoth(optProfile);
  const optBestTax = optComp[optComp.recommended].totalTaxLiability;

  // Calculate LTCG 112A saving: 12.5% on ₹1,25,000 = ₹15,625
  const ltcgSavings = optLtcgHarvest ? Math.round(125_000 * 0.125 * 1.04) : 0;

  const directIncomeTaxSavings = Math.max(0, baseBestTax - optBestTax);
  const totalSavingsUnlocked = directIncomeTaxSavings + ltcgSavings;

  return (
    <div className="rounded-3xl border border-stone-800 bg-stone-950 p-6 md:p-8 text-white shadow-2xl relative overflow-hidden">
      {/* Glow backgrounds */}
      <div className="absolute -top-32 -right-32 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI Optimization Studio
          </span>
          <h3 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Live Tax Optimization Playground
          </h3>
          <p className="mt-1 text-xs text-stone-400 max-w-xl">
            Toggle statutory tax levers before March 31. Watch your tax liability fall in real time with quantified rupee savings.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 px-5 py-3 text-right">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Total Legally Saved
          </span>
          <div className="text-3xl font-black text-emerald-400">
            ₹{totalSavingsUnlocked.toLocaleString("en-IN")}
          </div>
          <span className="text-[10px] text-stone-400">Directly into your bank account</span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Column: Interactive Levers */}
        <div className="space-y-6 lg:col-span-7">
          {/* Income Slider */}
          <div className="rounded-2xl border border-white/5 bg-white/5 p-4">
            <div className="flex justify-between items-center text-sm font-bold">
              <span className="text-stone-300">Annual Gross Compensation:</span>
              <span className="text-xl font-mono text-emerald-400">₹{incomeLpa} LPA (₹{(incomeLpa * 100_000).toLocaleString("en-IN")})</span>
            </div>
            <input
              type="range"
              min={6}
              max={75}
              step={1}
              value={incomeLpa}
              onChange={(e) => setIncomeLpa(Number(e.target.value))}
              className="mt-3 w-full accent-emerald-500 h-2 bg-stone-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-500 mt-1 font-mono">
              <span>₹6 LPA</span>
              <span>₹25 LPA</span>
              <span>₹50 LPA</span>
              <span>₹75 LPA</span>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="flex justify-between text-stone-400">
                  <span>Monthly Rent:</span>
                  <span className="font-bold text-white font-mono">₹{rentMonthly.toLocaleString("en-IN")}/mo</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80000}
                  step={5000}
                  value={rentMonthly}
                  onChange={(e) => setRentMonthly(Number(e.target.value))}
                  className="mt-1.5 w-full accent-emerald-500 h-1.5 bg-stone-800 rounded-lg cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-end">
                <label className="flex items-center gap-1.5 cursor-pointer text-stone-300">
                  <input
                    type="checkbox"
                    checked={isMetro}
                    onChange={(e) => setIsMetro(e.target.checked)}
                    className="rounded border-white/20 bg-stone-800 text-emerald-500"
                  />
                  <span>Metro City (50% HRA)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Toggle Levers */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Statutory Optimization Levers (Click to Toggle)
            </h4>

            {/* Lever 1: Employer NPS */}
            <button
              type="button"
              onClick={() => setOptEmployerNps(!optEmployerNps)}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition ${
                optEmployerNps
                  ? "border-emerald-500/50 bg-emerald-950/20 text-white"
                  : "border-white/10 bg-white/5 text-stone-400 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md font-bold text-xs ${optEmployerNps ? "bg-emerald-500 text-stone-950" : "bg-stone-800 text-stone-400"}`}>
                  {optEmployerNps ? "✓" : "+"}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">Employer NPS Contribution u/s 80CCD(2)</div>
                  <div className="text-xs text-stone-400">Deductible under BOTH Old &amp; New Regimes (10% of Basic: ₹{Math.round(basic * 0.1).toLocaleString("en-IN")})</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                Save ~₹{Math.round(basic * 0.1 * 0.312).toLocaleString("en-IN")}
              </span>
            </button>

            {/* Lever 2: 80CCD(1B) Tier 1 */}
            <button
              type="button"
              onClick={() => setOptNps80Ccd1B(!optNps80Ccd1B)}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition ${
                optNps80Ccd1B
                  ? "border-emerald-500/50 bg-emerald-950/20 text-white"
                  : "border-white/10 bg-white/5 text-stone-400 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md font-bold text-xs ${optNps80Ccd1B ? "bg-emerald-500 text-stone-950" : "bg-stone-800 text-stone-400"}`}>
                  {optNps80Ccd1B ? "✓" : "+"}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">Self NPS Tier-1 Deduction u/s 80CCD(1B)</div>
                  <div className="text-xs text-stone-400">Exclusive ₹50,000 deduction over and above the ₹1.5L 80C limit</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                Save ₹15,600
              </span>
            </button>

            {/* Lever 3: Health Insurance 80D */}
            <button
              type="button"
              onClick={() => setOptHealth80D(!optHealth80D)}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition ${
                optHealth80D
                  ? "border-emerald-500/50 bg-emerald-950/20 text-white"
                  : "border-white/10 bg-white/5 text-stone-400 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md font-bold text-xs ${optHealth80D ? "bg-emerald-500 text-stone-950" : "bg-stone-800 text-stone-400"}`}>
                  {optHealth80D ? "✓" : "+"}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">Section 80D Health Insurance (Family + Senior Parents)</div>
                  <div className="text-xs text-stone-400">Up to ₹75,000 deduction (₹25k family + ₹50k senior citizen parents)</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                Save ₹23,400
              </span>
            </button>

            {/* Lever 4: Section 112A LTCG Harvesting */}
            <button
              type="button"
              onClick={() => setOptLtcgHarvest(!optLtcgHarvest)}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition ${
                optLtcgHarvest
                  ? "border-emerald-500/50 bg-emerald-950/20 text-white"
                  : "border-white/10 bg-white/5 text-stone-400 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md font-bold text-xs ${optLtcgHarvest ? "bg-emerald-500 text-stone-950" : "bg-stone-800 text-stone-400"}`}>
                  {optLtcgHarvest ? "✓" : "+"}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">Section 112A Annual LTCG Harvesting (₹1.25L Free)</div>
                  <div className="text-xs text-stone-400">Book and reinvest mutual fund/equity profits before March 31</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                Save ₹16,250
              </span>
            </button>

            {/* Lever 5: Home Loan Interest */}
            <button
              type="button"
              onClick={() => setOptHomeLoan24B(!optHomeLoan24B)}
              className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition ${
                optHomeLoan24B
                  ? "border-emerald-500/50 bg-emerald-950/20 text-white"
                  : "border-white/10 bg-white/5 text-stone-400 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md font-bold text-xs ${optHomeLoan24B ? "bg-emerald-500 text-stone-950" : "bg-stone-800 text-stone-400"}`}>
                  {optHomeLoan24B ? "✓" : "+"}
                </span>
                <div>
                  <div className="text-sm font-bold text-white">Section 24(b) Home Loan Interest (₹2,00,000)</div>
                  <div className="text-xs text-stone-400">Self-occupied housing loan interest loss setoff against salary</div>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                Save ~₹62,400
              </span>
            </button>
          </div>
        </div>

        {/* Right Column: Comparative Live Impact */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Live Regime Comparison</span>

            <div className="mt-4 space-y-4">
              {/* Unoptimized Baseline */}
              <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                <div className="flex justify-between text-xs text-stone-400">
                  <span>Baseline Tax (Before Optimization):</span>
                  <span className="uppercase font-bold text-stone-300">{baseComp.recommended} regime</span>
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-stone-200">
                  ₹{baseBestTax.toLocaleString("en-IN")}
                </div>
              </div>

              {/* Optimized Outcome */}
              <div className="rounded-xl border-2 border-emerald-500/50 bg-emerald-950/30 p-4">
                <div className="flex justify-between text-xs text-emerald-300 font-bold">
                  <span>Optimized Tax (After Levers):</span>
                  <span className="uppercase font-bold text-emerald-400">{optComp.recommended} regime</span>
                </div>
                <div className="mt-1 text-3xl font-mono font-black text-white">
                  ₹{optBestTax.toLocaleString("en-IN")}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-emerald-300 pt-2 border-t border-emerald-500/20">
                  <span>Effective Tax Reduction:</span>
                  <span className="font-bold">
                    {baseBestTax > 0 ? ((totalSavingsUnlocked / baseBestTax) * 100).toFixed(1) : 0}% drop
                  </span>
                </div>
              </div>
            </div>

            {/* Regime details */}
            <div className="mt-4 rounded-xl bg-black/30 p-4 text-xs space-y-2 border border-white/5">
              <div className="flex justify-between text-stone-400">
                <span>Old Regime Tax:</span>
                <span className="font-mono text-stone-200">₹{optComp.old.totalTaxLiability.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-stone-400">
                <span>New Regime Tax:</span>
                <span className="font-mono text-stone-200">₹{optComp.new.totalTaxLiability.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-white/10">
                <span>Recommended Call:</span>
                <span className="uppercase">{optComp.recommended} Regime (Saves ₹{optComp.savings.toLocaleString("en-IN")})</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10">
            <Link
              href="/app"
              className="flex w-full items-center justify-center rounded-xl bg-emerald-500 py-3 text-center text-sm font-bold text-stone-950 hover:bg-emerald-400 transition"
            >
              Open Full AI Workspace with These Numbers →
            </Link>
            <p className="mt-2 text-center text-[11px] text-stone-400">
              No signup required · Line-by-line working shown · Download certified filing kit
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
