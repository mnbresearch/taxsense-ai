import type { Metadata } from "next";
import Link from "next/link";
import DevConsole from "./DevConsole";

export const metadata: Metadata = {
  title: "Developers, REST API & MCP Server | TaxSense AI",
  description: "TaxSense AI REST API & Model Context Protocol (MCP) Server: compute tax under both regimes (1961 ↔ 2025 Act), draft notice petitions, batch compute CA client rosters, and integrate with Claude, Cursor, and Antigravity.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/developers" },
};

const code = "block overflow-x-auto rounded-lg bg-stone-900 p-3 text-xs leading-relaxed text-stone-100";
const H2 = "mt-10 text-xl font-bold text-stone-900";

export default function Developers() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className="text-sm font-bold text-brand-700">← TaxSense AI</Link>
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
          MCP Server v2.0 + REST API v1.1 · Income-tax Act 2025 Ready
        </span>
      </div>
      <h1 className="mt-6 text-3xl font-bold">Developers, API Keys &amp; MCP Server</h1>
      <p className="mt-2 text-stone-600">
        Connect your CA firm workflows, payroll software, or AI agents (<strong>Claude Desktop, Cursor, Antigravity</strong>) directly to TaxSense&apos;s deterministic engine via REST or the <strong>Model Context Protocol (MCP)</strong>.
        REST Base URL <code>https://taxsense.mnbresearch.com/api/v1</code> ·
        {" "}<a href="/api/v1/openapi.json" className="font-semibold text-brand-700 underline">OpenAPI 3.1 spec</a> ·
        {" "}<a href="/api/v1/mcp" className="font-semibold text-brand-700 underline">MCP Manifest</a>.
      </p>

      <h2 className={H2}>1. Model Context Protocol (MCP) Server for CA AI Agents</h2>
      <p className="mt-2 text-sm text-stone-600">
        Give your AI copilot <strong>20 deterministic tax tools</strong> (reading a notice, checking a return, tax by country, selling abroad, US sales tax, tax number checks, Dual-Regime Compute, 500-client Batch Compute, 1961 ↔ 2025 Act Crosswalk, High-Court Notice Petition Drafting, 234A/B/C Rule 119A Interest, Corporate 115BAA/MAT, Crypto 115BBH, 44AB Audit Check, Form 16 Parsing, and Statutory Deadlines) without hallucinated tax math.
      </p>
      <pre className={code}>{`// Add to claude_desktop_config.json / .cursor/mcp.json / Antigravity MCP config
{
  "mcpServers": {
    "taxsense-ai": {
      "url": "https://taxsense.mnbresearch.com/api/v1/mcp",
      "headers": {
        "Authorization": "Bearer tsk_YOUR_KEY_WITH_MCP_TOOLS_SCOPE"
      }
    }
  }
}`}</pre>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 text-xs text-stone-700">
        {[
          ["compute_tax", "Both-regime tax, 87A/156 relief, HRA & ITR form"],
          ["batch_compute_clients", "Up to 500 JSON/CSV client profiles at once"],
          ["lookup_act_2025_crosswalk", "1961 ↔ Income-tax Act 2025 + FA 2026 marks"],
          ["analyze_and_draft_notice", "DIN check, HC rulings & 143(1)/148A/270 petition"],
          ["compute_234_interest", "234A/B/C (424/425) with Rule 119A rounding"],
          ["compute_corporate_mat", "115BAA (Sec. 200), 115BAB vs Normal + 15% MAT"],
          ["compute_crypto_vda", "Flat 30% + 4% cess & 194S/393 TDS quarantine"],
          ["parse_form16_or_ais", "Deterministic extraction (zero PII stored)"],
          ["check_44ab_tax_audit", "44AB/44AD/44ADA (Sec. 58) & 40(b) partner cap"],
          ["list_tax_deadlines", "AY 2026-27 & TY 2026-27 filing/advance dates"],
        ].map(([t, d]) => (
          <div key={t} className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
            <code className="font-bold text-brand-700">{t}</code>
            <span className="block text-[11px] text-stone-500 mt-0.5">{d}</span>
          </div>
        ))}
      </div>

      <h2 className={H2}>2. Authenticate (Bearer API Key)</h2>
      <p className="mt-2 text-sm text-stone-600">Create a key below (you need to be signed in). Send it as a bearer token from your <strong>server</strong> — never ship keys in browser or mobile apps.</p>
      <pre className={code}>{`curl https://taxsense.mnbresearch.com/api/v1/me \\
  -H "Authorization: Bearer tsk_xxxxxxxxxxxxxxxx_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"`}</pre>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-600">
        <li>Keys carry <strong>scopes</strong>; a request without the needed scope gets <code>403 forbidden</code>.</li>
        <li>Keys expire after 1–365 days (default 90). Rotate with an optional overlap of up to 24 h; revoke instantly.</li>
        <li>Limits per key: free 30/min &amp; 500/day; paid plans 120/min &amp; 10,000/day. <code>429</code> responses include <code>Retry-After</code>.</li>
        <li>Errors: <code>{`{ "error": { "code", "message" }, "requestId" }`}</code>. Success: <code>{`{ "data": … }`}</code>.</li>
      </ul>

      <h2 className={H2}>3. Compute tax</h2>
      <pre className={code}>{`curl -X POST https://taxsense.mnbresearch.com/api/v1/compute \\
  -H "Authorization: Bearer $TAXSENSE_KEY" -H "Content-Type: application/json" \\
  -d '{"profile":{"age":32,"residentialStatus":"resident","houseProperties":[],
       "salary":{"grossSalary":1800000,"basicPlusDA":900000,"hraReceived":360000,
                 "rentPaid":420000,"isMetroCity":true,"professionalTax":2500},
       "deductions":{"section80C":150000,"section80D_selfFamily":25000},"taxesPaid":0}}'`}</pre>
      <p className="mt-2 text-sm text-stone-600">Returns both regimes (taxable income, rebate, surcharge, cess, total tax, net payable), the recommended regime, the right ITR form and ranked saving moves.</p>

      <h2 className={H2}>4. All REST &amp; MCP endpoints</h2>
      <table className="mt-3 w-full text-left text-sm">
        <thead className="text-xs text-stone-500"><tr><th className="py-1">Endpoint</th><th>Scope</th><th>What it does</th></tr></thead>
        <tbody className="text-stone-700">
          {[
            ["POST /v1/mcp", "mcp:tools", "Model Context Protocol JSON-RPC 2.0 server (20 tools + statutory resources & prompts)."],
            ["POST /v1/batch-compute", "compute", "Bulk compute both regimes & ITR forms across up to 500 JSON/CSV client profiles."],
            ["POST /documents/parse", "documents:parse", "Form 16 Part B / AIS text → amounts. Deterministic, no AI, nothing stored."],
            ["GET /deadlines", "deadlines:read", "Income-tax due dates (?from=YYYY-MM-DD&limit=)."],
            ["GET /profiles", "profiles:read", "Your saved profiles, newest first (?limit=&cursor=)."],
            ["GET /profiles/{id}", "profiles:read", "One profile with its full inputs."],
            ["POST /profiles", "profiles:write", "Create/update by label (idempotent per label)."],
            ["DELETE /profiles/{id}", "profiles:write", "Delete a profile."],
            ["GET|POST /webhooks", "webhooks:manage", "List / register endpoints."],
            ["POST /webhooks/{id}/test", "webhooks:manage", "Send a signed test event."],
            ["GET /health", "—", "Integration health check (no auth)."],
          ].map(([e, s, d]) => (
            <tr key={e} className="border-t border-stone-100"><td className="py-1.5"><code className="text-xs">{e}</code></td><td><code className="text-xs">{s}</code></td><td className="text-xs">{d}</td></tr>
          ))}
        </tbody>
      </table>

      <h2 className={H2}>5. Webhooks</h2>
      <p className="mt-2 text-sm text-stone-600">
        Events: <code>profile.saved</code>, <code>profile.deleted</code>, <code>plan.activated</code> (sent only after a verified payment).
        Payloads carry IDs and summaries, not full tax inputs. Retries: 0 s, 2 s, 8 s, then once more within 24 h. Redirects are not followed.
      </p>
      <pre className={code}>{`// Node — verify TaxSense-Signature: t=<unix>,v1=<hex>
import { createHmac, timingSafeEqual } from "crypto";
function verify(secret, rawBody, header) {
  const p = Object.fromEntries(header.split(",").map((x) => x.split("=")));
  if (Math.abs(Date.now() / 1000 - Number(p.t)) > 300) return false;
  const want = createHmac("sha256", secret).update(p.t + "." + rawBody).digest("hex");
  return want.length === p.v1.length && timingSafeEqual(Buffer.from(want), Buffer.from(p.v1));
}
// Use the TaxSense-Delivery header as an idempotency key.`}</pre>

      <h2 className={H2}>6. Your keys, endpoints &amp; live MCP playground</h2>
      <div className="mt-3"><DevConsole /></div>

      <p className="mt-10 text-xs text-stone-400">
        Computations are informational, not tax advice. API use is covered by our <Link href="/terms" className="underline">Terms</Link> and
        {" "}<Link href="/privacy" className="underline">Privacy Policy</Link>. Questions: contact@mnbresearch.com.
      </p>
    </main>
  );
}
