"use client";

import { useState } from "react";
import { emptyProfile, computeBoth } from "@/lib/tax-engine";

export interface NewClientPayload {
  label: string;
  panMask?: string;
  entityType: string;
  grossIncome: number;
  assignedTo?: string;
  checklist?: {
    aisDownloaded: boolean;
    form16Collected: boolean;
    advanceTaxReviewed: boolean;
  };
}

export default function AddClientModal({
  isOpen,
  onClose,
  onClientAdded,
}: {
  isOpen: boolean;
  onClose: () => void;
  onClientAdded: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [pan, setPan] = useState("");
  const [entityType, setEntityType] = useState("Individual (Salaried)");
  const [incomeStr, setIncomeStr] = useState("1500000");
  const [assignedTo, setAssignedTo] = useState("Pooja Nair, ACA");

  const [aisDownloaded, setAisDownloaded] = useState(false);
  const [form16Collected, setForm16Collected] = useState(false);
  const [advanceTaxReviewed, setAdvanceTaxReviewed] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const label = name.trim().slice(0, 80);
    if (!label || busy) return;

    setBusy(true);
    setErrorMsg("");

    try {
      const gross = parseFloat(incomeStr) || 0;
      const profile = emptyProfile();

      if (entityType.includes("Salaried")) {
        profile.salary = {
          grossSalary: gross,
          basicPlusDA: gross * 0.5,
          hraReceived: 0,
          rentPaid: 0,
          isMetroCity: true,
          employerNpsContribution: 0,
          professionalTax: 2400,
        };
      } else if (entityType.includes("44ADA")) {
        profile.business = {
          netIncome: gross * 0.5,
          presumptive: true,
        };
      } else if (entityType.includes("44AD")) {
        profile.business = {
          netIncome: gross * 0.06,
          presumptive: true,
        };
      } else {
        profile.salary = {
          grossSalary: gross,
          basicPlusDA: gross * 0.5,
          hraReceived: 0,
          rentPaid: 0,
          isMetroCity: true,
          employerNpsContribution: 0,
          professionalTax: 2400,
        };
      }

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          label,
          profile,
          intakeState: {
            profile,
            panMask: pan ? pan.slice(0, 5).toUpperCase() + "****" + pan.slice(-1).toUpperCase() : undefined,
            entityType,
            assignedTo,
            checklist: { aisDownloaded, form16Collected, advanceTaxReviewed },
            complete: true,
          },
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setErrorMsg(d.error || "Failed to add client profile.");
        setBusy(false);
        return;
      }

      await onClientAdded();
      onClose();
    } catch {
      setErrorMsg("Network error while creating client profile.");
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <span>👤</span> Add Client to Practice Roster
          </h2>
          <button onClick={onClose} className="text-xs text-stone-400 hover:text-stone-600 font-bold">
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-stone-700">Client / Business Entity Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sharma, Rakesh (Tech Director)"
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs outline-hidden focus:border-brand-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700">Entity Category</label>
              <select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-stone-800 focus:border-brand-600 focus:outline-hidden"
              >
                <option value="Individual (Salaried)">Individual (Salaried)</option>
                <option value="Professional (Sec 44ADA)">Professional (Sec 44ADA)</option>
                <option value="Proprietorship (Sec 44AD)">Proprietorship (Sec 44AD)</option>
                <option value="Partnership / LLP">Partnership / LLP</option>
                <option value="Private Limited Company">Private Limited Company</option>
                <option value="HUF">HUF</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-stone-700">Permanent Account Number (PAN)</label>
              <input
                type="text"
                maxLength={10}
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono uppercase outline-hidden focus:border-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700">Estimated Annual Income (₹)</label>
              <input
                type="number"
                step="50000"
                value={incomeStr}
                onChange={(e) => setIncomeStr(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono outline-hidden focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700">Assigned Associate / CA</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-stone-800 focus:border-brand-600 focus:outline-hidden"
              >
                <option value="CA Aditya Verma, FCA">CA Aditya Verma, FCA</option>
                <option value="Pooja Nair, ACA">Pooja Nair, ACA</option>
                <option value="Rohit Mehta">Rohit Mehta</option>
              </select>
            </div>
          </div>

          {/* Compliance Checklist */}
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2">
              Initial Intake Checklist
            </span>
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aisDownloaded}
                  onChange={(e) => setAisDownloaded(e.target.checked)}
                  className="rounded border-stone-300 text-brand-600"
                />
                <span className="text-stone-700 text-xs">Form 26AS &amp; AIS statements downloaded</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form16Collected}
                  onChange={(e) => setForm16Collected(e.target.checked)}
                  className="rounded border-stone-300 text-brand-600"
                />
                <span className="text-stone-700 text-xs">Form 16 / Tax audit reports collected</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={advanceTaxReviewed}
                  onChange={(e) => setAdvanceTaxReviewed(e.target.checked)}
                  className="rounded border-stone-300 text-brand-600"
                />
                <span className="text-stone-700 text-xs">Quarterly Advance Tax safe harbour reviewed</span>
              </label>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="rounded-xl bg-brand-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-700 disabled:opacity-50 transition"
            >
              {busy ? "Creating…" : "Add Client Profile →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
