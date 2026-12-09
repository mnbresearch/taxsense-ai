"use client";

/**
 * Plan gating client kit & authentication control:
 * useEntitlements() hook, header sign-in control, and upsell modal.
 * Supports: Google OAuth, Email + Password, OTP Code, and Sign Out.
 */
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface Ent {
  signedIn: boolean;
  email: string | null;
  plan: string;
  active: boolean;
  features: {
    ctcDesigner: boolean;
    proTools: boolean;
    clientWorkbook: boolean;
    scenarios: number;
    pdfPerDay: number | null;
    label: string;
  };
}

export function useEntitlements(): Ent | null {
  const [ent, setEnt] = useState<Ent | null>(null);
  useEffect(() => {
    fetch("/api/entitlements")
      .then((r) => r.json())
      .then((d) => d && d.features && setEnt(d))
      .catch(() => {});
  }, []);
  return ent;
}

export function AccountControl({ ent }: { ent: Ent | null }) {
  const [open, setOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"password" | "otp">("password");
  const [isSignUp, setIsSignUp] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [isError, setIsError] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  // Close popup when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  // Google OAuth Handler
  async function handleGoogleSignIn() {
    setBusy(true);
    setMsg("");
    try {
      const sb = getSupabaseBrowserClient();
      if (sb) {
        const origin = window.location.origin;
        const { data, error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${origin}/auth/callback?next=/app`,
            queryParams: {
              access_type: "offline",
              prompt: "select_account",
            },
          },
        });
        if (error) {
          setIsError(true);
          setMsg(error.message);
          setBusy(false);
          return;
        }
        if (data?.url) {
          window.location.href = data.url;
          return;
        }
      }
      window.location.href = "/api/auth/google?next=/app";
    } catch {
      window.location.href = "/api/auth/google?next=/app";
    }
  }

  // Password Sign-In / Sign-Up
  async function handlePasswordAuth(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password || busy) return;
    setBusy(true);
    setMsg("");
    setIsError(false);

    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: isSignUp ? "signup" : "signin",
          email: email.trim(),
          password,
          name: isSignUp ? name.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.requiresConfirmation) {
          setMsg(data.message);
          setBusy(false);
        } else {
          window.location.reload();
        }
      } else {
        setIsError(true);
        setMsg(data.error || "Authentication failed — please check your credentials.");
        setBusy(false);
      }
    } catch {
      setIsError(true);
      setMsg("Connection failed — please try again.");
      setBusy(false);
    }
  }

  // Passwordless Email OTP request
  async function sendLink() {
    if (!email.trim() || busy) return;
    setBusy(true);
    setMsg("");
    setIsError(false);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const d = await res.json();
      if (res.ok) {
        setMsg(d.message);
        setSent(true);
      } else {
        setIsError(true);
        setMsg(d.error || "Failed to send code — try again.");
      }
    } catch {
      setIsError(true);
      setMsg("Request failed — try again.");
    } finally {
      setBusy(false);
    }
  }

  // OTP Verification
  async function verifyCode() {
    if (!/^\d{6}$/.test(code.trim()) || busy) return;
    setBusy(true);
    setMsg("");
    setIsError(false);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const d = await res.json();
      if (res.ok) {
        window.location.reload();
      } else {
        setIsError(true);
        setMsg(d.error || "Code didn't match — try again.");
      }
    } catch {
      setIsError(true);
      setMsg("Verification failed — try again.");
    } finally {
      setBusy(false);
    }
  }

  // Sign Out Handler
  async function handleSignOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      window.location.reload();
    } catch {
      window.location.reload();
    }
  }

  // Signed In View
  if (ent?.signedIn) {
    return (
      <div className="relative inline-block text-left" ref={menuRef}>
        <button
          onClick={() => setOpen(!open)}
          className={
            "flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition border shadow-xs " +
            (ent.active
              ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
              : "bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200")
          }
          title={ent.email ?? undefined}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${ent.active ? "bg-emerald-500" : "bg-stone-400"}`} />
          <span>{ent.active ? `✓ ${ent.features.label}` : `${ent.email?.split("@")[0] || "User"} · free`}</span>
          <svg className="h-3 w-3 text-stone-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div className="absolute right-0 top-8 z-30 w-56 rounded-xl border border-stone-200 bg-white p-2 shadow-xl text-xs animate-in fade-in zoom-in-95 duration-100">
            <div className="px-3 py-2 border-b border-stone-100">
              <p className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Signed in as</p>
              <p className="font-semibold text-stone-800 truncate" title={ent.email ?? ""}>{ent.email}</p>
              <p className="text-[11px] text-emerald-600 font-medium mt-0.5">{ent.features.label}</p>
            </div>

            <div className="py-1">
              {!ent.active && (
                <Link
                  href="/pricing"
                  className="block px-3 py-1.5 text-stone-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-md transition font-medium"
                  onClick={() => setOpen(false)}
                >
                  ⚡ Upgrade to Pro
                </Link>
              )}
              <Link
                href="/login"
                className="block px-3 py-1.5 text-stone-600 hover:bg-stone-50 rounded-md transition"
                onClick={() => setOpen(false)}
              >
                Switch Account
              </Link>
              <a
                href="/api/account"
                target="_blank"
                rel="noreferrer"
                className="block px-3 py-1.5 text-stone-600 hover:bg-stone-50 rounded-md transition"
              >
                Data Rights (Export)
              </a>
            </div>

            <div className="pt-1 border-t border-stone-100">
              <button
                onClick={handleSignOut}
                disabled={busy}
                className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-md font-medium transition"
              >
                {busy ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Signed Out View
  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        onClick={() => setOpen(!open)}
        className="font-semibold text-emerald-700 hover:text-emerald-800 text-xs py-1 px-2.5 rounded-lg hover:bg-emerald-50 transition border border-transparent hover:border-emerald-200"
      >
        Sign in
      </button>

      {open && (
        <div className="absolute right-0 top-8 z-30 w-72 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl text-xs animate-in fade-in zoom-in-95 duration-100">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <span className="font-bold text-stone-800 text-sm">Sign in to TaxSense</span>
            <button onClick={() => setOpen(false)} className="text-stone-400 hover:text-stone-600">✕</button>
          </div>

          {/* Google Sign In Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="mt-3 w-full flex items-center justify-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 py-2.5 px-3 text-xs font-semibold text-stone-800 shadow-xs transition"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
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

          <div className="relative my-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-stone-200" />
            </div>
            <div className="relative flex justify-center text-[10px]">
              <span className="bg-white px-2 text-stone-400 uppercase tracking-wider">or email</span>
            </div>
          </div>

          {/* Mode switch */}
          <div className="flex rounded-lg bg-stone-100 p-0.5 text-[11px] mb-3">
            <button
              type="button"
              onClick={() => { setAuthTab("password"); setMsg(""); }}
              className={`flex-1 py-1 rounded-md font-medium transition ${authTab === "password" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500 hover:text-stone-700"}`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => { setAuthTab("otp"); setMsg(""); }}
              className={`flex-1 py-1 rounded-md font-medium transition ${authTab === "otp" ? "bg-white text-stone-900 shadow-xs" : "text-stone-500 hover:text-stone-700"}`}
            >
              OTP Code
            </button>
          </div>

          {/* Feedback messages */}
          {msg && (
            <div className={`p-2 rounded-lg text-[11px] mb-2.5 ${isError ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-800 border border-emerald-200"}`}>
              {msg}
            </div>
          )}

          {/* Password Form */}
          {authTab === "password" && (
            <form onSubmit={handlePasswordAuth} className="space-y-2.5">
              {isSignUp && (
                <div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs outline-hidden focus:border-emerald-600"
                  />
                </div>
              )}
              <div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs outline-hidden focus:border-emerald-600"
                />
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 pr-10 text-xs outline-hidden focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[10px] text-stone-400 hover:text-stone-600"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition"
              >
                {busy ? "Authenticating..." : isSignUp ? "Create Account" : "Sign In"}
              </button>

              <div className="flex items-center justify-between pt-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => { setIsSignUp(!isSignUp); setMsg(""); }}
                  className="text-emerald-700 hover:underline"
                >
                  {isSignUp ? "Already have an account? Sign in" : "Need an account? Sign up"}
                </button>
              </div>
            </form>
          )}

          {/* OTP Code Form */}
          {authTab === "otp" && (
            <div className="space-y-2.5">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs outline-hidden focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={sendLink}
                disabled={busy}
                className="w-full rounded-lg bg-stone-800 py-2 text-xs font-semibold text-white hover:bg-stone-900 disabled:opacity-50 transition"
              >
                {busy ? "Sending..." : "Send One-Time Code"}
              </button>

              {sent && (
                <div className="pt-2 border-t border-stone-100">
                  <span className="block text-[11px] font-medium text-stone-600">Enter the 6-digit code:</span>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      inputMode="numeric"
                      placeholder="123456"
                      className="w-24 rounded-lg border border-stone-300 px-2 py-1.5 text-center text-sm tracking-widest font-mono outline-hidden focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={verifyCode}
                      disabled={busy || code.length !== 6}
                      className="flex-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Verify
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="mt-3 pt-2 border-t border-stone-100 text-center">
            <Link
              href="/login"
              className="text-[11px] text-stone-500 hover:text-emerald-700 transition"
              onClick={() => setOpen(false)}
            >
              Open full login page →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function UpsellModal({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-stone-200 bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-2xl">🔒</div>
        <h3 className="mt-1 text-base font-bold text-stone-800">That's a Pro feature</h3>
        <p className="mt-1 text-sm text-stone-600">{message}</p>
        <ul className="mt-3 space-y-1 text-xs text-stone-600">
          <li>✓ Full CTC Designer — every restructuring option</li>
          <li>✓ Unlimited filing-summary PDFs</li>
          <li>✓ 3 saved what-if scenarios</li>
        </ul>
        <Link
          href="/pricing"
          className="mt-4 block rounded-lg bg-emerald-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-emerald-700"
        >
          See plans — Pro from ₹1,499/mo
        </Link>
        <button onClick={onClose} className="mt-2 w-full py-1 text-center text-xs text-stone-500 hover:text-stone-700">
          Maybe later
        </button>
        <p className="mt-2 text-center text-[11px] text-stone-400">
          Already paid? Sign in with your plan email (top right).
        </p>
      </div>
    </div>
  );
}

const OTP_RE = /^\d{6,10}$/;

/** Email + code form, shared by /signin and /admin. */
export function SignInForm({ onSignedIn, compact = false }: { onSignedIn: () => void; compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");

  async function verifyCode() {
    if (!OTP_RE.test(code.trim()) || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, code: code.trim() }),
      });
      const d = await res.json();
      if (res.ok) onSignedIn();
      else setMsg(d.error ?? "code didn't match — try again");
    } catch {
      setMsg("verification failed — try again");
    } finally {
      setBusy(false);
    }
  }

  async function sendLink() {
    if (!email.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      setMsg(res.ok ? d.message : d.error ?? "failed — try again");
      if (res.ok) setSent(true);
    } catch {
      setMsg("failed — try again");
    } finally {
      setBusy(false);
    }
  }

  const txt = compact ? "text-xs" : "text-sm";
  return (
    <span className="block">
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && sendLink()}
        placeholder="you@example.com"
        type="email"
        autoComplete="email"
        className={`mt-2 w-full rounded-md border border-stone-300 px-2.5 py-2 ${txt} outline-hidden focus:border-brand-600`}
      />
      <button
        onClick={sendLink}
        disabled={busy}
        className={`mt-2 w-full rounded-md bg-brand-600 py-2 ${txt} font-semibold text-white hover:bg-brand-700 disabled:opacity-50`}
      >
        {busy && !sent ? "Sending..." : sent ? "Send a new code" : "Email me a sign-in code"}
      </button>
      {msg && <span className="mt-1.5 block text-[11px] text-stone-500">{msg}</span>}
      {sent && (
        <span className="mt-2 block border-t border-stone-100 pt-2">
          <span className="block text-[11px] font-semibold text-stone-600">Type the code from the email</span>
          <span className="mt-1 flex gap-1.5">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 10))}
              onKeyDown={(e) => e.key === "Enter" && verifyCode()}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="12345678"
              className="w-32 rounded-md border border-stone-300 px-2 py-1.5 text-center text-sm tracking-widest outline-hidden focus:border-brand-600"
            />
            <button
              onClick={verifyCode}
              disabled={busy || !OTP_RE.test(code)}
              className="flex-1 rounded-md bg-brand-600 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              Verify
            </button>
          </span>
          <span className="mt-1 block text-[10px] text-stone-400">Works on any device — no need to open the link here.</span>
        </span>
      )}
    </span>
  );
}
