"use client";

import { useState } from "react";

const SAMPLE_CALLS: Record<string, { label: string; desc: string; args: string }> = {
  lookup_act_2025_crosswalk: {
    label: "Income-tax Act 1961 ↔ 2025 Crosswalk",
    desc: "Translate sections & retrieve Finance Act 2026 updates",
    args: JSON.stringify({ query: "148A", category: "all" }, null, 2),
  },
  compute_tax: {
    label: "Dual-Regime Tax Compute (24 LPA)",
    desc: "Compare Old vs New (2025 Act Sec. 202 / 115BAC) with saving moves",
    args: JSON.stringify(
      {
        profile: {
          age: 34,
          residentialStatus: "resident",
          houseProperties: [],
          salary: {
            grossSalary: 2400000,
            basicPlusDA: 1200000,
            hraReceived: 480000,
            rentPaid: 480000,
            isMetroCity: true,
            employerNpsContribution: 120000,
            professionalTax: 2500,
          },
          deductions: { section80C: 150000, section80D_selfFamily: 25000 },
          taxesPaid: 0,
        },
      },
      null,
      2
    ),
  },
  analyze_and_draft_notice: {
    label: "Analyze 143(1) Notice & Draft Petition",
    desc: "DIN verification + High Court citations + e-Proceedings draft",
    args: JSON.stringify(
      {
        noticeSection: "143(1)",
        discrepancyType: "tds_26as_mismatch",
        assessmentYear: "AY 2026-27",
        din: "DIN202611048291048",
        pan: "ABCDE1234F",
        assesseeName: "Vikram Malhotra",
        demandAmount: 45000,
      },
      null,
      2
    ),
  },
  compute_234_interest: {
    label: "Section 234A/B/C Interest (Rule 119A)",
    desc: "Compute late filing & advance tax shortfall with 12%/36% safe harbour",
    args: JSON.stringify(
      {
        assessedTax: 480000,
        tdsCredits: 120000,
        advanceByQuarter: [40000, 110000, 260000, 360000],
        monthsLateFiling: 0,
        monthsTo234BSettlement: 0,
        presumptive: false,
      },
      null,
      2
    ),
  },
  compute_corporate_mat: {
    label: "Corporate 115BAA vs Normal + MAT 115JB",
    desc: "Compare 22% concessional rate (Sec. 200) against MAT credit",
    args: JSON.stringify(
      {
        companyName: "Apex Precision Pvt Ltd",
        turnoverBaseYear: 450000000,
        taxableIncome: 18000000,
        bookProfitPnl: 22000000,
        isNewManufacturing: false,
        broughtForwardMatCredit: 450000,
      },
      null,
      2
    ),
  },
  compute_crypto_vda: {
    label: "Crypto / VDA (115BBH + 194S)",
    desc: "Verify flat 31.2% tax with zero coin-loss set-off",
    args: JSON.stringify(
      {
        trades: [
          {
            id: "1",
            assetName: "BTC",
            assetType: "crypto",
            saleConsideration: 900000,
            costOfAcquisition: 500000,
            tdsDeducted194S: 9000,
          },
          {
            id: "2",
            assetName: "ETH",
            assetType: "crypto",
            saleConsideration: 250000,
            costOfAcquisition: 400000,
            tdsDeducted194S: 2500,
          },
        ],
      },
      null,
      2
    ),
  },
  check_tax_audit_3cd_clause: {
    label: "Form 3CD Clause 43B(h) & 40A(3) Audit",
    desc: "Audit MSME 15/45 day limits, cash ceilings & produce ICAI notes",
    args: JSON.stringify(
      {
        entityName: "Apex Forge LLP",
        grossTurnover: 42000000,
        netProfitPerProfitLoss: 3500000,
        msmeInvoices: [
          {
            id: "1",
            supplierName: "Micro Tools",
            supplierType: "micro",
            invoiceAmount: 250000,
            invoiceDate: "2026-01-10",
            hasWrittenAgreement: true,
            agreedDays: 45,
            actualPaymentDate: "2026-05-15",
          },
        ],
        cashExpenditures: [
          {
            id: "c1",
            payeeName: "Vendor Express",
            natureOfPayment: "Factory repairs",
            amount: 25000,
            paymentDate: "2025-11-12",
            isGoodsCarriage: false,
            coveredByRule6DD: false,
          },
        ],
      },
      null,
      2
    ),
  },
  check_turnover_reconciliation: {
    label: "GSTR vs ITR Turnover Reconciliation",
    desc: "Reconcile P&L vs GSTR-1, AIS & draft s.143(1)(a)(vi) objection",
    args: JSON.stringify(
      {
        entityName: "Nexus Logistics Pvt Ltd",
        turnoverPerProfitLoss: 50000000,
        turnoverPerGstr1: 58500000,
        turnoverPerGstr3b: 58500000,
        turnoverPerAis: 58500000,
        advancesReceivedForServices: 4000000,
        interStateBranchTransfers: 6000000,
        exemptNonGstSuppliesInPl: 1500000,
      },
      null,
      2
    ),
  },
};

export default function McpPlayground({ activeSecret }: { activeSecret?: string }) {
  const [selectedTool, setSelectedTool] = useState<string>("lookup_act_2025_crosswalk");
  const [argsText, setArgsText] = useState<string>(SAMPLE_CALLS.lookup_act_2025_crosswalk.args);
  const [token, setToken] = useState<string>(activeSecret ?? "");
  const [rpcOut, setRpcOut] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const effectiveToken = token.trim() || activeSecret || "";

  function selectTool(tool: string) {
    setSelectedTool(tool);
    setArgsText(SAMPLE_CALLS[tool]?.args ?? "{}");
    setRpcOut("");
  }

  async function runRpcCall() {
    setBusy(true);
    setRpcOut("");
    try {
      const parsedArgs = JSON.parse(argsText);
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (effectiveToken) {
        headers["authorization"] = `Bearer ${effectiveToken}`;
      }
      const res = await fetch("/api/v1/mcp", {
        method: "POST",
        headers,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: selectedTool,
            arguments: parsedArgs,
          },
        }),
      });
      const json = await res.json();
      setRpcOut(JSON.stringify(json, null, 2));
    } catch (e) {
      setRpcOut(JSON.stringify({ error: (e as Error).message }, null, 2));
    } finally {
      setBusy(false);
    }
  }

  async function runDiscovery() {
    setBusy(true);
    try {
      const res = await fetch("/api/v1/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      const json = await res.json();
      setRpcOut(JSON.stringify(json, null, 2));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-stone-900">
            ⚡ Live MCP Server Playground (<code className="text-brand-700">/api/v1/mcp</code>)
          </h3>
          <p className="text-xs text-stone-500">
            Test JSON-RPC 2.0 MCP tool calls directly with your <code>tsk_…</code> Bearer API key (requires <code>mcp:tools</code> scope).
          </p>
        </div>
        <button
          type="button"
          onClick={runDiscovery}
          disabled={busy}
          className="rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
        >
          Discover tools/list (Public)
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-stone-700">
          MCP Tool
          <select
            value={selectedTool}
            onChange={(e) => selectTool(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-xs font-semibold text-stone-800"
          >
            {Object.entries(SAMPLE_CALLS).map(([k, v]) => (
              <option key={k} value={k}>
                {k} — {v.label}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-semibold text-stone-700">
          API Key (`Authorization: Bearer tsk_…`)
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={activeSecret ? "Using newly created key automatically ✓" : "Paste your tsk_... key (or create one below)"}
            className="mt-1 w-full rounded-lg border border-stone-300 p-2 text-xs font-mono text-stone-800"
          />
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
            JSON-RPC Arguments
          </span>
          <textarea
            rows={10}
            value={argsText}
            onChange={(e) => setArgsText(e.target.value)}
            className="w-full rounded-xl border border-stone-300 bg-stone-950 p-3 font-mono text-xs text-emerald-300 focus:border-brand-600 focus:outline-hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={runRpcCall}
            className="mt-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? "Calling MCP Server…" : "Execute tools/call →"}
          </button>
        </div>

        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
            MCP JSON-RPC 2.0 Response
          </span>
          <pre className="h-[245px] overflow-auto rounded-xl border border-stone-800 bg-stone-950 p-3 font-mono text-[11px] text-stone-200 leading-relaxed">
            {rpcOut || "// Click 'Execute tools/call →' or 'Discover tools/list' to inspect live output."}
          </pre>
        </div>
      </div>
    </section>
  );
}
