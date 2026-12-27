import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { serverError } from "@/lib/http";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { TeamError } from "./team";

/** The signed-in person and the server's own database client, or the answer to send instead. */
export async function teamRequest(): Promise<{ db: SupabaseClient; user: User } | NextResponse> {
  const sb = await supabaseServer();
  const db = supabaseAdmin();
  if (!sb || !db) return NextResponse.json({ error: "Teams need the TaxSense database, which is not connected here." }, { status: 503 });
  const { data } = await sb.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return { db, user: data.user };
}

export function teamFailure(e: unknown): NextResponse {
  return e instanceof TeamError ? NextResponse.json({ error: e.message, upgrade: e.status === 402 || undefined }, { status: e.status }) : serverError("team", e);
}
