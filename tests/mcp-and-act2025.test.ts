import { describe, it, expect, beforeEach } from "vitest";
import { searchActCrosswalk, FINANCE_ACT_2026_MARKS, getDualActCitation } from "@/lib/act2025";
import { analyzeAndDraftNoticeDefense } from "@/lib/noticeDefense";
import { rankFeaturesForCustomer } from "@/lib/personalization/recommender";
import { ALL_FEATURES } from "@/lib/personalization/featureCatalog";
import { memoryStore, resetMemoryStore, setMemoryUserEmail } from "@/lib/api/store";
import { createKey, type Actor } from "@/lib/api/keyService";
import { GET as mcpManifest, POST as mcpPost } from "@/app/api/v1/mcp/route";

const ACTOR: Actor = { userId: "11111111-1111-4111-8111-111111111111", isAdmin: false };

function rpcReq(body: unknown, key?: string) {
  const headers = new Headers({ "content-type": "application/json" });
  if (key) headers.set("authorization", `Bearer ${key}`);
  return new Request("https://taxsense.test/api/v1/mcp", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("Income-tax Act 2025 Crosswalk & Finance Act 2026 Marks", () => {
  it("maps core 1961 Act sections accurately to 2025 Act sections", () => {
    expect(searchActCrosswalk("87A")[0].section2025).toContain("Section 156");
    expect(searchActCrosswalk("115BAC")[0].section2025).toContain("Section 202");
    expect(searchActCrosswalk("148A")[0].section2025).toContain("281");
    expect(searchActCrosswalk("194J")[0].section2025).toContain("Section 393");
    expect(searchActCrosswalk("44ADA")[0].section2025).toContain("Section 58");
    expect(getDualActCitation("115BAA")).toContain("Section 200");
  });

  it("includes key Finance Act 2026 marks", () => {
    const joined = JSON.stringify(FINANCE_ACT_2026_MARKS);
    expect(joined).toContain("March 31");
    expect(joined).toContain("Flat 2%");
    expect(joined).toContain("0.05%");
    expect(joined).toContain("0.15%");
  });

  it("uses ₹12L/₹60k rebate mark for AY 2026-27 & TY 2026-27 in 87A notice defense, and ₹7L for legacy AY 2024-25", () => {
    const modern = analyzeAndDraftNoticeDefense({
      noticeSection: "143(1)",
      discrepancyType: "section87a_rebate_denial",
      assessmentYear: "TY 2026-27",
      pan: "ABCDE1234F",
      assesseeName: "Test User",
    });
    expect(modern.legalGrounds[0]).toContain("₹12,00,000");
    expect(modern.legalGrounds[0]).toContain("Section 156");

    const legacy = analyzeAndDraftNoticeDefense({
      noticeSection: "143(1)",
      discrepancyType: "section87a_rebate_denial",
      assessmentYear: "AY 2024-25",
      pan: "ABCDE1234F",
      assesseeName: "Test User",
    });
    expect(legacy.legalGrounds[0]).toContain("₹7,00,000");
  });
});

describe("Question-Driven Customer-First Tool Recommender", () => {
  it("places notice defense & 2025 Act crosswalk first for CA Practitioner focused on notices", () => {
    const { topMatches } = rankFeaturesForCustomer(ALL_FEATURES, {
      persona: "ca_practitioner",
      intentId: "ca_notices",
      situations: ["has_notices", "act_2025_transition"],
    });
    expect(topMatches.length).toBeGreaterThan(0);
    const topIds = topMatches.slice(0, 3).map((m) => m.feature.id);
    expect(topIds).toContain("notice_defense_studio");
    expect(topIds).toContain("act_2025_crosswalk");
  });

  it("puts Crypto 115BBH Shield #1 for trader focused on crypto", () => {
    const { topMatches } = rankFeaturesForCustomer(ALL_FEATURES, {
      persona: "trader_investor",
      intentId: "trader_crypto",
      situations: ["has_crypto"],
    });
    expect(topMatches[0].feature.id).toBe("crypto_tax_shield");
  });

  it("puts Corporate MAT simulator #1 for CFO focused on 115BAA strategy", () => {
    const { topMatches } = rankFeaturesForCustomer(ALL_FEATURES, {
      persona: "corporate_cfo",
      intentId: "cfo_mat_115baa",
      situations: [],
    });
    expect(topMatches[0].feature.id).toBe("corporate_mat_simulator");
  });
});

describe("Model Context Protocol (MCP) Server /api/v1/mcp", () => {
  beforeEach(() => {
    resetMemoryStore();
    setMemoryUserEmail(ACTOR.userId, "ca@firm.in");
  });

  it("serves public MCP manifest and discovery JSON-RPC calls", async () => {
    const mRes = await mcpManifest();
    expect(mRes.status).toBe(200);
    const mData = await mRes.json();
    expect(mData.tools.length).toBe(12);
    expect(mData.resources.length).toBe(4);

    const initRes = await mcpPost(rpcReq({ jsonrpc: "2.0", id: 1, method: "initialize" }));
    expect(initRes.status).toBe(200);
    expect((await initRes.json()).result.serverInfo.name).toBe("taxsense-ai-mcp");

    const listRes = await mcpPost(rpcReq({ jsonrpc: "2.0", id: 2, method: "tools/list" }));
    expect(listRes.status).toBe(200);
    expect((await listRes.json()).result.tools).toHaveLength(12);
  });

  it("enforces authentication and mcp:tools scope on tools/call", async () => {
    const noAuth = await mcpPost(
      rpcReq({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "lookup_act_2025_crosswalk", arguments: { query: "87A" } } })
    );
    expect(noAuth.status).toBe(401);

    const wrongScopeKey = await createKey(memoryStore, ACTOR, { name: "no-mcp", scopes: ["compute"] });
    if (!wrongScopeKey.ok) throw new Error("key failed");
    const forbidden = await mcpPost(
      rpcReq(
        { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "lookup_act_2025_crosswalk", arguments: { query: "87A" } } },
        wrongScopeKey.secret
      )
    );
    expect(forbidden.status).toBe(403);
  });

  it("executes deterministic CA tax tools, resources, and prompts with valid mcp:tools API key", async () => {
    const created = await createKey(memoryStore, ACTOR, {
      name: "ca-agent",
      scopes: ["mcp:tools", "compute"],
    });
    if (!created.ok) throw new Error("key failed");
    const key = created.secret;

    // 1. compute_tax
    const taxRes = await mcpPost(
      rpcReq(
        {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: "compute_tax",
            arguments: {
              profile: {
                age: 32,
                residentialStatus: "resident",
                houseProperties: [],
                salary: {
                  grossSalary: 1_800_000,
                  basicPlusDA: 900_000,
                  hraReceived: 360_000,
                  rentPaid: 420_000,
                  isMetroCity: true,
                  employerNpsContribution: 0,
                  professionalTax: 2500,
                },
                deductions: { section80C: 150_000, section80D_selfFamily: 25_000 },
                taxesPaid: 0,
              },
            },
          },
        },
        key
      )
    );
    expect(taxRes.status).toBe(200);
    const taxBody = await taxRes.json();
    expect(taxBody.result.isError).toBe(false);
    expect(taxBody.result.structuredContent.regimes.new.totalTax).toBe(150_800);

    // 2. compute_crypto_vda (no loss setoff)
    const vdaRes = await mcpPost(
      rpcReq(
        {
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "compute_crypto_vda",
            arguments: {
              trades: [
                { assetName: "BTC", saleConsideration: 200_000, costOfAcquisition: 100_000 },
                { assetName: "ETH", saleConsideration: 50_000, costOfAcquisition: 150_000 },
              ],
            },
          },
        },
        key
      )
    );
    const vdaBody = await vdaRes.json();
    expect(vdaBody.result.structuredContent.totalTaxableGains).toBe(100_000);
    expect(vdaBody.result.structuredContent.totalDisallowedLosses).toBe(100_000);
    expect(vdaBody.result.structuredContent.totalTaxLiability).toBe(31_200);

    // 3. lookup_act_2025_crosswalk & resources/read & prompts/get
    const walkRes = await mcpPost(
      rpcReq(
        {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: { name: "lookup_act_2025_crosswalk", arguments: { query: "148A" } },
        },
        key
      )
    );
    expect((await walkRes.json()).result.structuredContent.matches[0].section2025).toContain("281");

    // 4. check_tax_audit_3cd_clause
    const audit3cdRes = await mcpPost(
      rpcReq(
        {
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "check_tax_audit_3cd_clause",
            arguments: {
              grossTurnover: 40_000_000,
              netProfitPerProfitLoss: 3_000_000,
              msmeInvoices: [
                {
                  id: "m1",
                  supplierName: "Micro Tools",
                  supplierType: "micro",
                  invoiceAmount: 200_000,
                  invoiceDate: "2026-01-10",
                  hasWrittenAgreement: true,
                  agreedDays: 45,
                  actualPaymentDate: "2026-05-15",
                },
              ],
            },
          },
        },
        key
      )
    );
    expect(audit3cdRes.status).toBe(200);
    const audit3cdBody = await audit3cdRes.json();
    expect(audit3cdBody.result.structuredContent.msmeClause43BhDisallowance).toBe(200_000);
    expect(audit3cdBody.result.structuredContent.auditQualifications.length).toBeGreaterThanOrEqual(1);

    const resRead = await mcpPost(
      rpcReq({ jsonrpc: "2.0", id: 5, method: "resources/read", params: { uri: "taxsense://statutes/finance-act-2026" } }, key)
    );
    expect(resRead.status).toBe(200);
    expect((await resRead.json()).result.contents[0].text).toContain("March 31");

    const prGet = await mcpPost(
      rpcReq(
        { jsonrpc: "2.0", id: 6, method: "prompts/get", params: { name: "ca_client_regime_audit", arguments: { clientName: "Apex", grossIncome: "2400000" } } },
        key
      )
    );
    expect(prGet.status).toBe(200);
    expect((await prGet.json()).result.messages[0].content.text).toContain("Apex");
  });
});
