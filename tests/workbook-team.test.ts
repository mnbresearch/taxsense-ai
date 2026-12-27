import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getProfileList } from "@/app/api/profile/list/route";
import { POST as saveProfile, GET as getProfile, DELETE as deleteProfile } from "@/app/api/profile/route";
import { GET as getTeam, POST as inviteTeamMember, PATCH as changeTeam } from "@/app/api/workspace/team/route";
import { clientsFor, may, ROLES, type WorkspaceRole } from "@/lib/workspace/types";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { emptyProfile } from "@/lib/tax-engine";

describe("CA Practice Client Workbook Suite", () => {
  it("loads client roster list with seed data in demo mode", async () => {
    const res = await getProfileList();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.items).toBeDefined();
    expect(Array.isArray(data.items)).toBe(true);
    expect(data.items.length).toBeGreaterThan(0);
  });

  it("adds a new client profile with label and computation", async () => {
    const profile = emptyProfile();
    profile.salary = {
      grossSalary: 2400000,
      basicPlusDA: 1200000,
      hraReceived: 0,
      rentPaid: 0,
      isMetroCity: true,
      employerNpsContribution: 0,
      professionalTax: 2400,
    };

    const req = new NextRequest("http://localhost:3000/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        label: "Malhotra, Vikram (Senior Director)",
        profile,
        intakeState: { profile, complete: true },
      }),
    });

    const res = await saveProfile(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.saved).toBe(true);
  });

  it("fetches the specific client profile by label", async () => {
    const req = new NextRequest("http://localhost:3000/api/profile?label=Malhotra%2C%20Vikram%20(Senior%20Director)");
    const res = await getProfile(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.record).toBeDefined();
    expect(data.record.profile).toBeDefined();
    expect(data.record.profile.salary.grossSalary).toBe(2400000);
  });

  it("deletes a client profile by label", async () => {
    const req = new NextRequest("http://localhost:3000/api/profile?label=Malhotra%2C%20Vikram%20(Senior%20Director)", {
      method: "DELETE",
    });
    const res = await deleteProfile(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.deleted).toBe(true);
  });
});

describe("a firm's team", () => {
  it("each role may do what its description says", () => {
    const can = (r: WorkspaceRole) => (["read", "save", "delete", "team"] as const).filter((a) => may(r, a)).join(" ");
    expect(ROLES.map(can)).toEqual(["read save delete team", "read save delete", "read save", "read"]);
  });

  it("a partner sees every client; for others an empty list means every client", () => {
    expect(clientsFor("partner", ["A"])).toBeNull();
    expect(clientsFor("associate", [])).toBeNull();
    expect(clientsFor("associate", null)).toBeNull();
    expect(clientsFor("reviewer", ["A"])).toEqual(["A"]);
  });

  it("without a database there is no team, not an invented one", async () => {
    const at = (method: string, body?: unknown) => new NextRequest("http://localhost:3000/api/workspace/team", { method, body: body ? JSON.stringify(body) : undefined });
    for (const res of [await getTeam(at("GET")), await inviteTeamMember(at("POST", { email: "a@b.in", role: "partner" })), await changeTeam(at("PATCH", { name: "X" }))]) {
      expect(res.status).toBe(503);
      expect(JSON.stringify(await res.json())).not.toMatch(/Verma|members/);
    }
  });

  it("no made-up colleagues or firms are left in the app", () => {
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));
    for (const f of walk("src")) expect(readFileSync(f, "utf8"), f).not.toMatch(/Pooja Nair|Rohit Mehta|Verma & Associates|taxsensepractice/);
  });

  it("the roster policy asks a function, never its own table", () => {
    const sql = readFileSync("supabase/migrations/0017_firm_teams.sql", "utf8");
    expect(sql).toMatch(/security definer set search_path = public, pg_temp/);
    expect(sql).toMatch(/for select using \(public\.is_workspace_member\(workspace_id\)\)/);
    expect(sql).toMatch(/revoke insert, update, delete on public\.workspace_configs, public\.workspace_members, public\.workspace_invites from anon, authenticated/);
  });
});
