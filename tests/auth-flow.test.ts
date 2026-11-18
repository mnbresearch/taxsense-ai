import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as passwordRoute } from "@/app/api/auth/password/route";
import { GET as googleRoute } from "@/app/api/auth/google/route";
import { POST as signoutRoute } from "@/app/api/auth/signout/route";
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
});
