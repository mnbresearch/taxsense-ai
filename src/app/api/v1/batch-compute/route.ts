import { apiRoute } from "@/lib/api/handler";
import { fail, ok, readJson } from "@/lib/api/respond";
import { batchComputeProfiles, parseCsvBatch } from "@/lib/batchCompute";
import type { TaxProfile } from "@/lib/tax-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Enterprise Batch Compute API (v1).
 * Accepts either:
 *  - JSON array of profiles in `profiles`
 *  - Raw CSV string in `csv`
 * Computes both regimes, savings, recommended regime, and statutory ITR form.
 */
export const POST = apiRoute("compute", async (req, _ctx, rid) => {
  const b = await readJson(req, 1_000_000, rid); // up to 1MB payload
  if (!b.ok) return b.res;

  const body = b.body as { profiles?: unknown[]; csv?: string };

  let inputProfiles: Array<Partial<TaxProfile> & { id?: string }> = [];
  if (Array.isArray(body.profiles)) {
    if (body.profiles.length > 500) {
      return fail(
        "invalid_request",
        `Batch size ${body.profiles.length} exceeds maximum limit of 500 profiles per request. Split into smaller batches or contact Enterprise support.`,
        rid,
        422
      );
    }
    inputProfiles = body.profiles as Array<Partial<TaxProfile> & { id?: string }>;
  } else if (typeof body.csv === "string" && body.csv.trim().length > 0) {
    inputProfiles = parseCsvBatch(body.csv);
  } else {
    return fail(
      "invalid_request",
      "Either `profiles` (array of objects) or `csv` (string) must be provided.",
      rid,
      400
    );
  }

  const result = batchComputeProfiles(inputProfiles);
  return ok(result, rid);
});
