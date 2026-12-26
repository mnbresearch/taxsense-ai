import { NextResponse } from "next/server";
import { taxsensePublicKeys } from "@/lib/proof/key";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The public keys that check a TaxSense proof. Readable from anywhere: a verifier that is not ours needs it. */
export async function GET() {
  return NextResponse.json({ issuer: "taxsense", algorithm: "Ed25519", schema: "mnb.proof.v1", keys: taxsensePublicKeys() }, {
    headers: { "access-control-allow-origin": "*", "cache-control": "public, max-age=600" },
  });
}
