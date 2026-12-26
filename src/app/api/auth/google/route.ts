import { NextRequest, NextResponse } from "next/server";
import { safeNext } from "@/lib/auth/safeNext";
import { supabaseServer, demoAuthAllowed } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const next = safeNext(req.nextUrl.searchParams.get("next"));

  if (demoAuthAllowed()) {
    // Demo mode: Set demo google cookie and redirect
    const demoUser = {
      id: "demo-google-user",
      email: "google.user@example.com",
      name: "Google Demo User",
    };
    const res = NextResponse.redirect(new URL(next, origin));
    res.cookies.set("taxsense_demo_user", JSON.stringify(demoUser), {
      path: "/",
      httpOnly: false,
      maxAge: 86400 * 30,
      sameSite: "lax",
    });
    return res;
  }

  const sb = await supabaseServer();
  if (!sb) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent("Authentication service unavailable.")}`, origin)
    );
  }

  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  if (error || !data.url) {
    const errorMsg = error?.message || "Could not initialize Google sign-in.";
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(errorMsg)}`, origin)
    );
  }

  return NextResponse.redirect(data.url);
}
