import { NextRequest, NextResponse } from "next/server";
import { taxsenseKey } from "@/lib/proof/key";
import { issueComputation } from "@/lib/proof/compute-proof";
import { safeParseProfile } from "@/lib/tax-engine/validate";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const rl = await rateLimitShared(`proofcompute:${clientKey(req)}`, 10, 60, { capacity: 10, refillPerMinute: 10 });
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests. Try again in a minute." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { profile?: unknown; subject?: unknown } | null;
  const parsed = safeParseProfile(body?.profile);
  if (!parsed.ok) return NextResponse.json({ error: "Add your income first, then seal the computation." }, { status: 400 });
  const key = taxsenseKey();
  if (!key) return NextResponse.json({ error: "Sealing is not switched on for this site yet. No signing key is configured." }, { status: 503 });
  return NextResponse.json(issueComputation(key, parsed.profile, String(body?.subject ?? "").slice(0, 120)), { headers: { "cache-control": "no-store" } });
}
