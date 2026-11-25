import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getProfileList } from "@/app/api/profile/list/route";
import { POST as saveProfile, GET as getProfile, DELETE as deleteProfile } from "@/app/api/profile/route";
import {
  GET as getTeam,
  POST as inviteTeamMember,
  PATCH as updateMemberRoleRoute,
  DELETE as removeTeamMemberRoute,
} from "@/app/api/workspace/team/route";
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

describe("Team Workspace & Permissions Suite", () => {
  it("fetches team members and pending invitations", async () => {
    const res = await getTeam();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.members).toBeDefined();
    expect(data.members.length).toBeGreaterThanOrEqual(2);
    expect(data.invites).toBeDefined();
  });

  it("rejects invitation with invalid email address", async () => {
    const req = new NextRequest("http://localhost:3000/api/workspace/team", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "invalid-email-address", role: "associate" }),
    });
    const res = await inviteTeamMember(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toMatch(/valid email/i);
  });

  it("successfully invites a new associate to the practice", async () => {
    const req = new NextRequest("http://localhost:3000/api/workspace/team", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "newassociate.ca@taxfirm.in", role: "associate" }),
    });
    const res = await inviteTeamMember(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.invite).toBeDefined();
    expect(data.invite.email).toBe("newassociate.ca@taxfirm.in");
    expect(data.invite.role).toBe("associate");
  });

  it("updates an existing member role", async () => {
    const req = new NextRequest("http://localhost:3000/api/workspace/team", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ memberId: "mem_2", role: "partner" }),
    });
    const res = await updateMemberRoleRoute(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.member.role).toBe("partner");
  });

  it("cancels a pending invitation", async () => {
    const req = new NextRequest("http://localhost:3000/api/workspace/team?inviteId=inv_1", {
      method: "DELETE",
    });
    const res = await removeTeamMemberRoute(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });
});
