import { NextResponse } from "next/server";
import { serverError } from "@/lib/http";
import { supabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Batch 30 — the signed-in user's past filing summaries (latest 20). */
export async function GET() {
  const sb = await supabaseServer();
  if (!sb) return NextResponse.json({ items: [], mode: "demo" });
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ items: [], mode: "anonymous" });
  const { data, error } = await sb
    .from("pdf_history")
    .select("id, profile, estimates, regime, total_tax, created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return serverError("pdf/history", error);
  return NextResponse.json({ items: data ?? [], mode: "supabase" });
}
