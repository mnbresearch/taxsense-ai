import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as passwordRoute } from "@/app/api/auth/password/route";
import { GET as googleRoute } from "@/app/api/auth/google/route";
import { POST as signoutRoute } from "@/app/api/auth/signout/route";
import { GET as callbackRoute } from "@/app/auth/callback/route";
import { safeNext } from "@/lib/auth/safeNext";
import { GET as entitlementsRoute } from "@/app/api/entitlements/route";

describe("Authentication Suite (Password, Google OAuth, Signout, Entitlements)", () => {
  it("rejects password signin with invalid email", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "signin", email: "not-an-email", password: "secretpassword" }),
    });

    const res = await passwordRoute(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/valid email/i);
  });

  it("rejects password signin with short password", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "signin", email: "aditya@example.com", password: "123" }),
    });

    const res = await passwordRoute(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/at least 6 characters/i);
  });

  it("successfully signs in via demo mode when Supabase is not configured", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "signin", email: "ca.aditya@example.com", password: "securepassword123" }),
    });

    const res = await passwordRoute(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.user.email).toBe("ca.aditya@example.com");
  });

  it("successfully signs up via demo mode when Supabase is not configured", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "signup",
        email: "newuser@example.com",
        password: "securepassword123",
        name: "Test User",
      }),
    });

    const res = await passwordRoute(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.user.email).toBe("newuser@example.com");
  });

  it("handles password reset requests gracefully", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "reset", email: "forgot@example.com" }),
    });

    const res = await passwordRoute(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.message).toBeDefined();
  });

  it("google route returns redirect response", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/google?next=/app");
    const res = await googleRoute(req);
    expect(res.status).toBe(307); // NextResponse.redirect defaults to 307 or 302
    expect(res.headers.get("location")).toBeDefined();
  });

  it("signout route removes session and returns success", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/signout", {
      method: "POST",
    });
    const res = await signoutRoute(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });

  it("only ever sends a signed-in person to a page on this site", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "javascript:alert(1)", "/login?next=/app", "/api/auth/signout", "", null]) expect(safeNext(bad)).toBe("/app");
    expect(safeNext("/tools/notice-room?x=1")).toBe("/tools/notice-room?x=1");
  });

  it("the OAuth callback refuses another site", async () => {
    const res = await callbackRoute(new NextRequest("http://localhost:3000/auth/callback?next=https://evil.example/x"));
    expect(res.headers.get("location")).toBe("http://localhost:3000/app");
  });

  it("a live site that has lost its database refuses sign-in instead of letting everybody in", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    try {
      const res = await passwordRoute(new NextRequest("http://localhost:3000/api/auth/password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "signin", email: "anyone@example.com", password: "whatever1" }) }));
      expect(res.status).toBe(503);
      expect(res.headers.get("set-cookie")).toBeNull();
    } finally { vi.unstubAllEnvs(); }
  });
});
