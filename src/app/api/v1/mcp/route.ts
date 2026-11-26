import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { authenticate } from "@/lib/api/auth";
import {
  MCP_SERVER_INFO,
  MCP_TOOLS,
  MCP_RESOURCES,
  MCP_PROMPTS,
  isDiscoveryMethod,
  executeMcpTool,
  readMcpResource,
  getMcpPrompt,
  type JsonRpcRequest,
} from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function rpcResult(id: string | number | null | undefined, result: unknown) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, result },
    { status: 200, headers: { "cache-control": "no-store" } }
  );
}

function rpcError(id: string | number | null | undefined, code: number, message: string, status = 200) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status, headers: { "cache-control": "no-store" } }
  );
}

/** Public MCP server discovery manifest. */
export async function GET() {
  return NextResponse.json(
    {
      serverInfo: MCP_SERVER_INFO,
      transport: "streamable-http-jsonrpc",
      endpoint: "/api/v1/mcp",
      capabilities: {
        tools: { listChanged: false },
        resources: { subscribe: false, listChanged: false },
        prompts: { listChanged: false },
      },
      auth: {
        type: "bearer",
        header: "Authorization: Bearer tsk_...",
        requiredScope: "mcp:tools",
        discoveryPublic: true,
      },
      tools: MCP_TOOLS,
      resources: MCP_RESOURCES,
      prompts: MCP_PROMPTS,
    },
    { headers: { "cache-control": "public, max-age=300" } }
  );
}

/** Handle JSON-RPC 2.0 MCP requests. */
export async function POST(req: Request) {
  const rid = req.headers.get("x-request-id")?.slice(0, 64) || randomUUID();

  let raw: string;
  try {
    raw = await req.text();
  } catch {
    return rpcError(null, -32700, "Could not read request body.", 400);
  }
  if (raw.length > 1_000_000) {
    return rpcError(null, -32600, "Payload exceeds 1 MB limit.", 413);
  }

  let body: JsonRpcRequest;
  try {
    body = JSON.parse(raw) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, "Parse error: invalid JSON.", 400);
  }

  if (!body || typeof body !== "object" || typeof body.method !== "string") {
    return rpcError(body?.id, -32600, "Invalid Request: `method` is required.", 400);
  }

  const { id, method, params = {} } = body;

  // Discovery / handshake methods do not touch private user data and run unauthenticated
  if (isDiscoveryMethod(method)) {
    switch (method) {
      case "initialize":
        return rpcResult(id, {
          protocolVersion: MCP_SERVER_INFO.protocolVersion,
          capabilities: { tools: {}, resources: {}, prompts: {} },
          serverInfo: { name: MCP_SERVER_INFO.name, version: MCP_SERVER_INFO.version },
        });
      case "notifications/initialized":
        return new NextResponse(null, { status: 202 });
      case "ping":
        return rpcResult(id, {});
      case "tools/list":
        return rpcResult(id, { tools: MCP_TOOLS });
      case "resources/list":
        return rpcResult(id, { resources: MCP_RESOURCES });
      case "prompts/list":
        return rpcResult(id, { prompts: MCP_PROMPTS });
    }
  }

  // Tool, resource, and prompt execution requires an authenticated API key with `mcp:tools` scope
  const auth = await authenticate(req, "mcp:tools", rid);
  if (!auth.ok) return auth.res;

  if (method === "tools/call") {
    const toolName = typeof params.name === "string" ? params.name : "";
    const toolArgs = (params.arguments && typeof params.arguments === "object"
      ? params.arguments
      : {}) as Record<string, unknown>;

    if (!toolName) {
      return rpcError(id, -32602, "Invalid params: `params.name` is required.", 400);
    }

    const res = executeMcpTool(toolName, toolArgs);
    return rpcResult(id, {
      isError: res.isError,
      content: [
        {
          type: "text",
          text: JSON.stringify(res.data, null, 2),
        },
      ],
      structuredContent: res.data,
    });
  }

  if (method === "resources/read") {
    const uri = typeof params.uri === "string" ? params.uri : "";
    const resource = readMcpResource(uri);
    if (!resource) {
      return rpcError(id, -32002, `Resource not found: ${uri}`, 404);
    }
    return rpcResult(id, resource);
  }

  if (method === "prompts/get") {
    const name = typeof params.name === "string" ? params.name : "";
    const promptArgs = (params.arguments && typeof params.arguments === "object"
      ? params.arguments
      : {}) as Record<string, string>;
    const prompt = getMcpPrompt(name, promptArgs);
    if (!prompt) {
      return rpcError(id, -32602, `Prompt not found: ${name}`, 404);
    }
    return rpcResult(id, prompt);
  }

  return rpcError(id, -32601, `Method not found: ${method}`, 404);
}
