"use client";

import { useState } from "react";
import Link from "next/link";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";
import { computeCorporateTax } from "@/lib/corporateTax";

export default function HeroSimulator() {
  const [tab, setTab] = useState<"salary" | "freelance" | "crypto" | "corporate">("salary");

  // Salary state
  const [salaryLpa, setSalaryLpa] = useState<number>(18);
  const [rentPm, setRentPm] = useState<number>(35_000);
  const [metro, setMetro] = useState<boolean>(true);

  // Freelance state
  const [receiptsLakh, setReceiptsLakh] = useState<number>(30);

  // Crypto state
  const [cryptoGainLakh, setCryptoGainLakh] = useState<number>(5);
  const [cryptoLossLakh, setCryptoLossLakh] = useState<number>(2);

  // Corporate state
  const [corpIncomeCr, setCorpIncomeCr] = useState<number>(2.5);

  // 1. Compute Salaried
  const salProfile = emptyProfile();
  const gross = salaryLpa * 100_000;
  const basic = Math.round(gross * 0.5);
  const hraRec = Math.round(basic * 0.4);
  const rentAnn = rentPm * 12;
  salProfile.salary = {
    grossSalary: gross,
    basicPlusDA: basic,
    hraReceived: hraRec,
    rentPaid: rentAnn,
    isMetroCity: metro,
    employerNpsContribution: 0,
    professionalTax: 2500,
  };
  salProfile.deductions.section80C = 150_000;
  salProfile.deductions.section80D_selfFamily = 25_000;
  const salComp = computeBoth(salProfile);

  // 2. Compute Freelance (44ADA)
  const freeProfile = emptyProfile();
  const freeGross = receiptsLakh * 100_000;
  const freeNet = Math.round(freeGross * 0.5); // 50% presumptive floor
  freeProfile.business = { netIncome: freeNet, presumptive: true };
  const freeComp = computeBoth(freeProfile);

  // 3. Compute Crypto (115BBH)
  const cryptoGains = cryptoGainLakh * 100_000;
  const cryptoLosses = cryptoLossLakh * 100_000;
  const cryptoBaseTax = Math.round(cryptoGains * 0.3);
  const cryptoCess = Math.round(cryptoBaseTax * 0.04);
  const cryptoTotalTax = cryptoBaseTax + cryptoCess;
  const cryptoTds194S = Math.round((cryptoGains + cryptoLosses) * 0.01);
  const cryptoNetTax = Math.max(0, cryptoTotalTax - cryptoTds194S);

  // 4. Compute Corporate (115BAA vs Normal+MAT)
  const corpTaxable = Math.round(corpIncomeCr * 10_000_000);
  const corpComp = computeCorporateTax({
    turnoverBaseYear: 200_000_000,
    taxableIncome: corpTaxable,
    bookProfitPnl: Math.round(corpTaxable * 1.1),
    broughtForwardMatCredit: 0,
  });

  return (
    <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-stone-800 bg-stone-900/95 p-5 text-left text-white shadow-2xl backdrop-blur-xs">
      {/* Tab selection */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("salary")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === "salary" ? "bg-brand-600 text-white" : "bg-white/5 text-stone-300 hover:bg-white/10"
            }`}
          >
            💼 Salaried
          </button>
          <button
            type="button"
            onClick={() => setTab("freelance")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === "freelance" ? "bg-brand-600 text-white" : "bg-white/5 text-stone-300 hover:bg-white/10"
            }`}
          >
            🚀 Freelancer (44ADA)
          </button>
          <button
            type="button"
            onClick={() => setTab("crypto")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === "crypto" ? "bg-brand-600 text-white" : "bg-white/5 text-stone-300 hover:bg-white/10"
            }`}
          >
            🪙 Crypto / VDA (115BBH)
          </button>
          <button
            type="button"
            onClick={() => setTab("corporate")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              tab === "corporate" ? "bg-brand-600 text-white" : "bg-white/5 text-stone-300 hover:bg-white/10"
            }`}
          >
            🏢 Enterprise (115BAA vs MAT)
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400"></span>
          Live Deterministic Engine
        </div>
      </div>

      {/* Simulator Content */}
      <div className="mt-4">
        {tab === "salary" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs font-medium text-stone-400">
                  <span>Gross Salary:</span>
                  <span className="font-bold text-white">₹{salaryLpa} LPA</span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="50"
                  step="1"
                  value={salaryLpa}
                  onChange={(e) => setSalaryLpa(Number(e.target.value))}
                  className="mt-1.5 w-full accent-brand-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium text-stone-400">
                  <span>Rent Paid:</span>
                  <span className="font-bold text-white">₹{rentPm.toLocaleString("en-IN")}/mo</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100000"
                  step="5000"
                  value={rentPm}
                  onChange={(e) => setRentPm(Number(e.target.value))}
                  className="mt-1.5 w-full accent-brand-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-stone-400">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={metro}
                  onChange={(e) => setMetro(e.target.checked)}
                  className="rounded border-white/20 bg-stone-800 text-brand-600"
                />
                <span>Metro City (50% HRA limit — Delhi/Mumbai/Kolkata/Chennai)</span>
              </label>
            </div>

            {/* Computation Result */}
            <div className="rounded-xl bg-white/5 p-4 border border-white/10">
              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-3">
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-stone-400">Old Regime</div>
                  <div className="text-base font-bold text-stone-200">
                    ₹{salComp.old.totalTaxLiability.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">HRA ₹{salComp.old.salaryExemptions.hraExempt.toLocaleString("en-IN")}</div>
                </div>
                <div className="border-r border-white/10 pr-2 sm:border-r">
                  <div className="text-[10px] uppercase font-bold text-brand-300">New Regime</div>
                  <div className="text-base font-bold text-brand-300">
                    ₹{salComp.new.totalTaxLiability.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">Std Ded ₹75,000</div>
                </div>
                <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0">
                  <div className="text-[10px] uppercase font-bold text-emerald-400">Optimal Savings</div>
                  <div className="text-lg font-black text-emerald-400">
                    ₹{salComp.savings.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-emerald-300">
                    {salComp.recommended === "new" ? "New Regime wins" : "Old Regime wins"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "freelance" && (
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-stone-400">
                <span>Annual Professional Gross Receipts:</span>
                <span className="font-bold text-white">₹{receiptsLakh} Lakhs</span>
              </div>
              <input
                type="range"
                min="10"
                max="75"
                step="2"
                value={receiptsLakh}
                onChange={(e) => setReceiptsLakh(Number(e.target.value))}
                className="mt-1.5 w-full accent-brand-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-stone-500">
                <span>₹10 Lakhs</span>
                <span>Section 44ADA limit: ₹75 Lakhs (digital)</span>
              </div>
            </div>

            <div className="rounded-xl bg-white/5 p-4 border border-white/10">
              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-3">
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-stone-400">Declared Profit (50%)</div>
                  <div className="text-base font-bold text-stone-200">
                    ₹{(receiptsLakh * 50_000).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">Zero books needed</div>
                </div>
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-brand-300">New Regime Tax</div>
                  <div className="text-base font-bold text-brand-300">
                    ₹{freeComp.new.totalTaxLiability.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">ITR-4 (Sugam)</div>
                </div>
                <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0">
                  <div className="text-[10px] uppercase font-bold text-emerald-400">Effective Tax Rate</div>
                  <div className="text-lg font-black text-emerald-400">
                    {freeComp.new.effectiveRatePct}%
                  </div>
                  <div className="text-[10px] text-emerald-300">Of declared profit</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "crypto" && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-xs font-medium text-stone-400">
                  <span>Gross VDA / Crypto Gains:</span>
                  <span className="font-bold text-white">₹{cryptoGainLakh} Lakhs</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="50"
                  step="1"
                  value={cryptoGainLakh}
                  onChange={(e) => setCryptoGainLakh(Number(e.target.value))}
                  className="mt-1.5 w-full accent-brand-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-medium text-stone-400">
                  <span>Trapped Losses (Losing Trades):</span>
                  <span className="font-bold text-red-400">₹{cryptoLossLakh} Lakhs</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="30"
                  step="1"
                  value={cryptoLossLakh}
                  onChange={(e) => setCryptoLossLakh(Number(e.target.value))}
                  className="mt-1.5 w-full accent-red-500"
                />
              </div>
            </div>

            <div className="rounded-xl bg-white/5 p-4 border border-white/10">
              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-3">
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-stone-400">Flat 30% Base Tax</div>
                  <div className="text-base font-bold text-stone-200">
                    ₹{cryptoBaseTax.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">s.115BBH strictly on gains</div>
                </div>
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-red-400">Trapped Losses</div>
                  <div className="text-base font-bold text-red-400">
                    ₹{cryptoLosses.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">Zero offset allowed</div>
                </div>
                <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0">
                  <div className="text-[10px] uppercase font-bold text-emerald-400">Net Tax (31.2%)</div>
                  <div className="text-lg font-black text-emerald-400">
                    ₹{cryptoNetTax.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-emerald-300">
                    After 1% TDS credit
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "corporate" && (
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-stone-400">
                <span>Corporate Taxable Income (PGBP):</span>
                <span className="font-bold text-white">₹{corpIncomeCr} Crores</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="20"
                step="0.5"
                value={corpIncomeCr}
                onChange={(e) => setCorpIncomeCr(Number(e.target.value))}
                className="mt-1.5 w-full accent-brand-500"
              />
            </div>

            <div className="rounded-xl bg-white/5 p-4 border border-white/10">
              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-3">
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-brand-300">Section 115BAA (22%)</div>
                  <div className="text-base font-bold text-brand-300">
                    ₹{corpComp.regime115BAA.totalTax.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-emerald-400">MAT Exempt (0 MAT)</div>
                </div>
                <div className="border-r border-white/10 pr-2">
                  <div className="text-[10px] uppercase font-bold text-stone-400">Normal Tax + MAT</div>
                  <div className="text-base font-bold text-stone-200">
                    ₹{corpComp.normalRegime.netTaxLiability.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-stone-500">15% MAT u/s 115JB</div>
                </div>
                <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0">
                  <div className="text-[10px] uppercase font-bold text-emerald-400">115BAA Savings</div>
                  <div className="text-lg font-black text-emerald-400">
                    ₹{(corpComp.normalRegime.netTaxLiability - corpComp.regime115BAA.totalTax).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-emerald-300">Zero MAT compliance</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CTA Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
        <span className="text-stone-400">Want the full audit report or draft ITR file?</span>
        <Link
          href="/app"
          className="rounded-lg bg-brand-600 px-3.5 py-1.5 font-bold text-white hover:bg-brand-500"
        >
          Open in TaxSense →
        </Link>
      </div>
    </div>
  );
}
