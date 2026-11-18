"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "magiclink" | "forgot";

export default function LoginClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [next, setNext] = useState("/app");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP state for magiclink
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const nextParam = searchParams.get("next");
    if (nextParam) setNext(nextParam);

    const errorParam = searchParams.get("error");
    if (errorParam) setErrorMsg(decodeURIComponent(errorParam));
  }, [searchParams]);

  // Google OAuth Handler
  async function handleGoogleSignIn() {
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const sb = getSupabaseBrowserClient();
      if (sb) {
        const origin = window.location.origin;
        const { data, error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
            queryParams: {
              access_type: "offline",
              prompt: "select_account",
            },
          },
        });
        if (error) {
          setErrorMsg(error.message);
          setBusy(false);
          return;
        }
        if (data?.url) {
          window.location.href = data.url;
          return;
        }
      }
      // Direct server fallback
      window.location.href = `/api/auth/google?next=${encodeURIComponent(next)}`;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to initiate Google sign-in";
      setErrorMsg(message);
      setBusy(false);
    }
  }

  // Password / Signup / Reset Handler
  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || busy) return;

    if (mode === "forgot") {
      setBusy(true);
      setErrorMsg("");
      setSuccessMsg("");
      try {
        const res = await fetch("/api/auth/password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "reset", email: email.trim() }),
        });
        const data = await res.json();
        if (res.ok) {
          setSuccessMsg(data.message || "Password reset instructions sent.");
        } else {
          setErrorMsg(data.error || "Failed to send reset link.");
        }
      } catch {
        setErrorMsg("Network error. Please try again.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg("Please enter your password.");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: mode === "signup" ? "signup" : "signin",
          email: email.trim(),
          password,
          name: mode === "signup" ? name.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Authentication failed. Please verify your details.");
        setBusy(false);
        return;
      }

      if (data.requiresConfirmation) {
        setSuccessMsg(data.message);
        setBusy(false);
      } else {
        setSuccessMsg(data.message || "Signed in! Redirecting...");
        setTimeout(() => {
          router.push(next);
          router.refresh();
        }, 300);
      }
    } catch {
      setErrorMsg("Network error while connecting. Please try again.");
      setBusy(false);
    }
  }

  // Magic Link Request
  async function handleSendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(data.message || "Code sent to your email!");
        setOtpSent(true);
      } else {
        setErrorMsg(data.error || "Failed to send code. Please try again.");
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  // OTP Verification
  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otpCode.trim()) || busy) return;
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: otpCode.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg("Code verified! Redirecting...");
        setTimeout(() => {
          router.push(next);
          router.refresh();
        }, 300);
      } else {
        setErrorMsg(data.error || "Invalid or expired code. Please try again.");
        setBusy(false);
      }
    } catch {
      setErrorMsg("Verification network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 selection:bg-emerald-500/30 selection:text-emerald-200">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Header */}
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-full border border-stone-800 bg-stone-900/80 px-4 py-1.5 text-xs text-stone-300 hover:border-emerald-500/50 transition"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-stone-200">TaxSense AI</span>
            <span className="text-stone-500">·</span>
            <span className="text-stone-400">AY 2026-27</span>
          </Link>

          <h2 className="mt-5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {mode === "signin" && "Welcome back"}
            {mode === "signup" && "Create your TaxSense account"}
            {mode === "forgot" && "Reset your password"}
            {mode === "magiclink" && "Sign in with one-time code"}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-stone-400 max-w-sm mx-auto">
            {mode === "signin" && "Sign in to access your tax computations, 26AS tools & AI defense."}
            {mode === "signup" && "Get started with zero notice risk and AI tax optimization."}
            {mode === "forgot" && "Enter your email and we'll send you a password reset link."}
            {mode === "magiclink" && "Enter your email to receive a passwordless sign-in code."}
          </p>
        </div>

        {/* Auth Box */}
        <div className="mt-7 rounded-2xl border border-stone-800 bg-stone-900/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {/* Alerts */}
          {errorMsg && (
            <div className="mb-5 rounded-lg border border-red-500/30 bg-red-950/40 p-3.5 text-xs text-red-200 flex items-start gap-2.5">
              <span className="text-red-400 font-bold">✕</span>
              <div className="flex-1">{errorMsg}</div>
            </div>
          )}
          {successMsg && (
            <div className="mb-5 rounded-lg border border-emerald-500/30 bg-emerald-950/40 p-3.5 text-xs text-emerald-200 flex items-start gap-2.5">
              <span className="text-emerald-400 font-bold">✓</span>
              <div className="flex-1">{successMsg}</div>
            </div>
          )}

          {/* Google Sign In Button */}
          {mode !== "forgot" && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full flex items-center justify-center gap-3 rounded-xl border border-stone-700 bg-stone-800/90 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-stone-700/90 hover:border-stone-600 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 transition"
              >
                {/* Official Google G Logo */}
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-stone-800" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-stone-900 px-3 text-stone-500 uppercase tracking-wider font-medium">
                    Or with email & password
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Navigation Tabs between modes */}
          {mode !== "forgot" && (
            <div className="mb-5 flex rounded-lg bg-stone-950/70 p-1 border border-stone-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className={`flex-1 rounded-md py-1.5 font-medium transition ${
                  mode === "signin"
                    ? "bg-stone-800 text-white shadow-xs"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className={`flex-1 rounded-md py-1.5 font-medium transition ${
                  mode === "signup"
                    ? "bg-stone-800 text-white shadow-xs"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("magiclink");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className={`flex-1 rounded-md py-1.5 font-medium transition ${
                  mode === "magiclink"
                    ? "bg-stone-800 text-white shadow-xs"
                    : "text-stone-400 hover:text-stone-200"
                }`}
              >
                OTP Code
              </button>
            </div>
          )}

          {/* FORM: Sign In or Sign Up */}
          {(mode === "signin" || mode === "signup") && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-medium text-stone-300">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aditya Verma"
                    autoComplete="name"
                    className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-stone-100 placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-stone-100 placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-stone-300">Password</label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setErrorMsg("");
                        setSuccessMsg("");
                      }}
                      className="text-xs text-emerald-400 hover:text-emerald-300"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative mt-1">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    className="w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 pr-10 text-sm text-stone-100 placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-400 hover:text-stone-200 text-xs"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {mode === "signup" && (
                  <p className="mt-1 text-[11px] text-stone-500">Minimum 6 characters.</p>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 transition"
              >
                {busy
                  ? "Processing..."
                  : mode === "signup"
                  ? "Create Account →"
                  : "Sign In with Password →"}
              </button>
            </form>
          )}

          {/* FORM: Forgot Password */}
          {mode === "forgot" && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1 w-full rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-stone-100 placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-stone-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 disabled:opacity-50 transition"
              >
                {busy ? "Sending..." : "Send Password Reset Link →"}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="text-xs text-stone-400 hover:text-stone-200"
                >
                  ← Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* FORM: Magic Link / OTP */}
          {mode === "magiclink" && (
            <div className="space-y-4">
              <form onSubmit={handleSendMagicLink}>
                <label className="block text-xs font-medium text-stone-300">Email Address</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="flex-1 rounded-xl border border-stone-700 bg-stone-950 px-3.5 py-2.5 text-sm text-stone-100 placeholder-stone-500 focus:border-emerald-500 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-stone-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-700 disabled:opacity-50"
                  >
                    {busy ? "Sending..." : "Send Code"}
                  </button>
                </div>
              </form>

              {otpSent && (
                <form onSubmit={handleVerifyOtp} className="pt-2 border-t border-stone-800">
                  <label className="block text-xs font-medium text-stone-300">
                    Enter the 6-digit code
                  </label>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Check your inbox (or use demo code 123456 in demo mode).
                  </p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="123456"
                      className="w-32 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2.5 text-center text-lg font-mono tracking-widest text-emerald-400 placeholder-stone-600 focus:border-emerald-500 focus:outline-hidden"
                    />
                    <button
                      type="submit"
                      disabled={busy || otpCode.length !== 6}
                      className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-stone-950 hover:bg-emerald-400 disabled:opacity-50 transition"
                    >
                      Verify Code →
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Privacy Footnote */}
          <div className="mt-6 border-t border-stone-800/80 pt-4 text-center">
            <p className="text-[11px] text-stone-500">
              By signing in, you agree to our{" "}
              <Link href="/terms" className="text-stone-400 underline hover:text-stone-300">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-stone-400 underline hover:text-stone-300">
                Privacy Policy
              </Link>
              . Data is protected by Supabase RLS.
            </p>
          </div>
        </div>

        {/* Back to App Link */}
        <div className="mt-6 text-center">
          <Link
            href="/app"
            className="text-xs text-stone-400 hover:text-emerald-400 transition"
          >
            ← Skip sign-in and continue in free workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
