import { NextRequest, NextResponse } from "next/server";
import { supabaseServer, supabaseConfigured } from "@/lib/supabase/server";
import { createInitialPreferences } from "@/lib/personalization/storage";

export const runtime = "nodejs";

export async function GET() {
  if (!supabaseConfigured()) {
    return NextResponse.json({
      preferences: createInitialPreferences("salaried"),
      mode: "demo",
    });
  }

  const sb = await supabaseServer();
  if (!sb) {
    return NextResponse.json({
      preferences: createInitialPreferences("salaried"),
      mode: "guest",
    });
  }

  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({
      preferences: createInitialPreferences("salaried"),
      mode: "anonymous",
    });
  }

  try {
    const { data, error } = await sb
      .from("user_preferences")
      .select("preferences")
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (error || !data?.preferences) {
      return NextResponse.json({
        preferences: createInitialPreferences("salaried"),
        source: "default",
      });
    }

    return NextResponse.json({
      preferences: data.preferences,
      source: "cloud",
    });
  } catch {
    return NextResponse.json({
      preferences: createInitialPreferences("salaried"),
      source: "fallback",
    });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!supabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: "demo_ack" });
  }

  const sb = await supabaseServer();
  if (!sb) {
    return NextResponse.json({ ok: true, mode: "guest_ack" });
  }

  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ ok: true, mode: "anonymous_ack" });
  }

  try {
    await sb
      .from("user_preferences")
      .upsert({
        user_id: auth.user.id,
        preferences: body,
        updated_at: new Date().toISOString(),
      });

    return NextResponse.json({ ok: true, synced: true });
  } catch (err) {
    return NextResponse.json({ ok: true, synced: false, error: String(err) });
  }
}
