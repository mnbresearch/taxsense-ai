import { NextRequest, NextResponse } from "next/server";
import { supabaseServer, supabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

async function performSignOut(req: NextRequest) {
  if (supabaseConfigured()) {
    const sb = await supabaseServer();
    if (sb) {
      try {
        await sb.auth.signOut();
      } catch (err) {
        console.error("Signout error:", err);
      }
    }
  }

  // If request wants HTML or is a redirect navigation
  const acceptsHtml = req.headers.get("accept")?.includes("text/html");
  const res = acceptsHtml
    ? NextResponse.redirect(new URL("/login", req.nextUrl.origin))
    : NextResponse.json({ ok: true, message: "Signed out successfully." });

  res.cookies.delete("taxsense_demo_user");
  return res;
}

export async function POST(req: NextRequest) {
  return performSignOut(req);
}

export async function GET(req: NextRequest) {
  return performSignOut(req);
}
