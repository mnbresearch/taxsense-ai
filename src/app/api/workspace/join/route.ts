import { NextRequest, NextResponse } from "next/server";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";
import { acceptInvite } from "@/lib/workspace/team";
import { teamFailure, teamRequest } from "@/lib/workspace/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const who = await teamRequest();
  if (who instanceof NextResponse) return who;
  const rl = await rateLimitShared(`join:${clientKey(req)}`, 10, 60, { capacity: 10, refillPerMinute: 10 });
  if (!rl.allowed) return NextResponse.json({ error: "Too many tries. Wait a minute." }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { token?: unknown } | null;
  try {
    return NextResponse.json({ ok: true, ...(await acceptInvite(who.db, who.user, typeof b?.token === "string" ? b.token : "")) });
  } catch (e) { return teamFailure(e); }
}
