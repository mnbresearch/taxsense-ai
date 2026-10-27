import { apiRoute } from "@/lib/api/handler";
import { fail, ok, readJson } from "@/lib/api/respond";
import { batchComputeProfiles, parseCsvBatch } from "@/lib/batchCompute";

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

  let inputProfiles: any[] = [];
  if (Array.isArray(body.profiles)) {
    inputProfiles = body.profiles;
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

  if (inputProfiles.length === 0) {
    return fail("invalid_request", "Batch contains 0 valid profiles.", rid, 400);
  }

  if (inputProfiles.length > 500) {
    return fail(
      "invalid_request",
      `Batch size ${inputProfiles.length} exceeds maximum limit of 500 profiles per request. Split into smaller batches or contact Enterprise support.`,
      rid,
      422
    );
  }

  const result = batchComputeProfiles(inputProfiles);
  return ok(result, rid);
});
