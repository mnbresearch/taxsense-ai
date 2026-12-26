import { NextRequest, NextResponse } from "next/server";
import { keysFor } from "@/lib/proof/key";
import { PROOF_ISSUERS, fetchIssuerWithdrawn, unpackProof, verifyProof } from "@/lib/proof/mnb-proof";
import { recomputeAgainst } from "@/lib/proof/compute-proof";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";

export const runtime = "nodejs";

/** Checks one proof from any MNB product. Nothing sent here is stored. */
export async function POST(req: NextRequest) {
  const rl = await rateLimitShared(`proofverify:${clientKey(req)}`, 30, 60, { capacity: 30, refillPerMinute: 30 });
  if (!rl.allowed) return NextResponse.json({ error: "Too many checks. Try again in a minute." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { proof?: unknown; inputs?: unknown } | null;
  const verdict = await verifyProof(unpackProof(body?.proof), keysFor, new Date(), async (i) => (i === "taxsense" ? [] : fetchIssuerWithdrawn(i)));
  const recomputed = verdict.ok && typeof body?.inputs === "string" ? recomputeAgainst(verdict.proof, body.inputs) : null;
  return NextResponse.json({ verdict, issuer: verdict.proof ? PROOF_ISSUERS[verdict.proof.issuer] ?? null : null, recomputed }, { headers: { "cache-control": "no-store" } });
}
