import { NextRequest, NextResponse } from "next/server";
import { supabaseServer, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/server";
import { clientKey, rateLimitShared } from "@/lib/rateLimit";
import { cancelPendingDeletionOnSignIn } from "@/lib/deletion";
import { track, trackLogin } from "@/lib/analytics";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const ip = clientKey(req);
  const body = (await req.json().catch(() => ({}))) as {
    action?: unknown;
    email?: unknown;
    password?: unknown;
    name?: unknown;
  };

  const action = typeof body.action === "string" ? body.action.trim().toLowerCase() : "signin";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }

  // 1. Forgot / Reset Password
  if (action === "reset") {
    const rl = await rateLimitShared(`pwd-reset:${ip}`, 4, 300, { capacity: 4, refillPerMinute: 0.8 });
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many reset attempts — please wait a few minutes." }, { status: 429 });
    }

    if (!supabaseConfigured()) {
      return NextResponse.json({
        ok: true,
        message: "Demo mode: Password reset email simulated for " + email,
      });
    }

    const sb = await supabaseServer();
    if (!sb) {
      return NextResponse.json({ error: "Auth service currently unavailable." }, { status: 503 });
    }

    const origin = req.nextUrl.origin;
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/app`,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      message: `Password reset instructions sent to ${email}. Please check your inbox.`,
    });
  }

  // Password length validation for signin and signup
  if (!password || password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters long." }, { status: 400 });
  }

  // 2. Sign Up (Create Account)
  if (action === "signup") {
    const rl = await rateLimitShared(`pwd-signup:${ip}`, 6, 300, { capacity: 6, refillPerMinute: 1.2 });
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many account creation attempts — please wait a few minutes." }, { status: 429 });
    }

    if (!supabaseConfigured()) {
      const demoUser = {
        id: "demo-user-" + Math.random().toString(36).slice(2, 8),
        email,
        name: name || email.split("@")[0],
      };
      const res = NextResponse.json({
        ok: true,
        demo: true,
        user: demoUser,
        message: "Account created successfully (demo mode).",
      });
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
      return NextResponse.json({ error: "Auth service currently unavailable." }, { status: 503 });
    }

    const origin = req.nextUrl.origin;
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/app`,
        data: {
          full_name: name || undefined,
        },
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Record user in access_requests if admin is available
    const admin = supabaseAdmin();
    if (admin) {
      try {
        await admin.from("access_requests").insert({
          email,
          name: name || null,
          source: "signup",
        });
      } catch {
        /* best effort */
      }
    }

    if (data.session) {
      if (data.user) {
        await trackLogin(data.user.id);
      }
      return NextResponse.json({
        ok: true,
        user: { id: data.user?.id, email: data.user?.email },
        message: "Account created and signed in successfully!",
      });
    }

    return NextResponse.json({
      ok: true,
      requiresConfirmation: true,
      message: `Account created! We sent a confirmation link to ${email}. Please verify your email to log in.`,
    });
  }

  // 3. Sign In (Login with Password)
  const rl = await rateLimitShared(`pwd-signin:${ip}`, 10, 60, { capacity: 10, refillPerMinute: 2 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many sign-in attempts — please wait a minute." }, { status: 429 });
  }

  if (!supabaseConfigured()) {
    const demoUser = {
      id: "demo-user",
      email,
      name: email.split("@")[0],
    };
    const res = NextResponse.json({
      ok: true,
      demo: true,
      user: demoUser,
      message: "Signed in successfully (demo mode).",
    });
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
    return NextResponse.json({ error: "Auth service currently unavailable." }, { status: 503 });
  }

  const { data, error } = await sb.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    await track("login_failed");
    let friendlyMessage = error.message;
    if (/invalid login credentials/i.test(error.message)) {
      friendlyMessage = "Incorrect email or password. Please try again or reset your password.";
    } else if (/email not confirmed/i.test(error.message)) {
      friendlyMessage = "Email not verified yet. Please check your inbox for the confirmation link.";
    }
    return NextResponse.json({ error: friendlyMessage }, { status: 401 });
  }

  if (data.user) {
    await cancelPendingDeletionOnSignIn(sb, data.user.id);
    await trackLogin(data.user.id);
  }

  return NextResponse.json({
    ok: true,
    user: { id: data.user?.id, email: data.user?.email },
    message: "Signed in successfully!",
  });
}
