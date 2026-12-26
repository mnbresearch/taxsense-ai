import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { demoAuthAllowed, supabaseServer } from "@/lib/supabase/server";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";
import { cancelPendingDeletionOnSignIn } from "@/lib/deletion";
import { track, trackLogin } from "@/lib/analytics";

export const runtime = "nodejs";

/**
 * Batch 74 — device-independent sign-in: verify the code (6–10 digits, per the
 * Supabase "Email OTP length" setting; this project sends 8) from the
 * sign-in email. Unlike the magic link, this works from ANY browser or
 * device — no PKCE cookie required.
 */
export async function POST(req: NextRequest) {
  const rl = await rateLimitShared(`verify:${clientKey(req)}`, 8, 60, { capacity: 8, refillPerMinute: 2 });
  if (!rl.allowed) return NextResponse.json({ error: "too many attempts — wait a minute" }, { status: 429 });
  const { email, code } = (await req.json().catch(() => ({}))) as { email?: unknown; code?: unknown };
  const e = typeof email === "string" ? email.trim().toLowerCase() : "";
  const token = typeof code === "string" ? code.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || !/^\d{6,10}$/.test(token))
    return NextResponse.json({ error: "valid email and the code from the email required" }, { status: 400 });
  // Per-account guess cap across ALL IPs — a 6-digit code can't be brute-forced
  // from a botnet (10 guesses / 15 min / email).
  const perEmail = await rateLimitShared(`verify-e:${e}`, 10, 900, { capacity: 10, refillPerMinute: 0.67 });
  if (!perEmail.allowed) return NextResponse.json({ error: "too many wrong codes — request a new one in a few minutes" }, { status: 429 });
  const sb = await supabaseServer();
  if (!sb) {
    if (!demoAuthAllowed()) return NextResponse.json({ error: "Sign-in is not available right now." }, { status: 503 });
    if (token === "123456") {
      const cookieStore = await cookies();
      cookieStore.set(
        "taxsense_demo_user",
        JSON.stringify({ id: "demo-user", email: e, name: e.split("@")[0] }),
        { path: "/", httpOnly: false, maxAge: 86400 * 30, sameSite: "lax" }
      );
      return NextResponse.json({ ok: true, email: e, demo: true });
    }
    return NextResponse.json({ error: "In demo mode, use test code 123456 to verify." }, { status: 400 });
  }
  // Batch 75 — the code may come from signInWithOtp ("email") or from
  // admin.generateLink type "magiclink"; accept both token types.
  let { data, error } = await sb.auth.verifyOtp({ email: e, token, type: "email" });
  if (error || !data.session) {
    const second = await sb.auth.verifyOtp({ email: e, token, type: "magiclink" });
    data = second.data;
    error = second.error;
  }
  if (error || !data.session) {
    await track("login_failed");
    return NextResponse.json({ error: "That code is wrong or has expired — request a new one." }, { status: 401 });
  }
  if (data.user) {
    await cancelPendingDeletionOnSignIn(sb, data.user.id);
    await trackLogin(data.user.id);
  }
  return NextResponse.json({ ok: true, email: e });
}
