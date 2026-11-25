/**
 * In-Memory & Cloud Workspace Team Store
 * Manages team rosters, invites, and role assignments for CA practice firms.
 */
import type { WorkspaceInvite, WorkspaceMember, WorkspaceRole, WorkspaceTeamData } from "./types";

const INITIAL_MEMBERS: WorkspaceMember[] = [
  {
    id: "mem_1",
    name: "CA Aditya Verma, FCA",
    email: "aditya.verma@taxsensepractice.in",
    role: "partner",
    assignedClientsCount: 14,
    joinedAt: "2026-04-01T09:00:00.000Z",
    status: "active",
  },
  {
    id: "mem_2",
    name: "Pooja Nair, ACA",
    email: "pooja.nair@taxsensepractice.in",
    role: "senior_associate",
    assignedClientsCount: 9,
    joinedAt: "2026-06-15T10:30:00.000Z",
    status: "active",
  },
  {
    id: "mem_3",
    name: "Rohit Mehta",
    email: "rohit.mehta@taxsensepractice.in",
    role: "associate",
    assignedClientsCount: 5,
    joinedAt: "2026-08-01T11:00:00.000Z",
    status: "active",
  },
];

const INITIAL_INVITES: WorkspaceInvite[] = [
  {
    id: "inv_1",
    email: "neha.kulkarni@taxconsult.com",
    role: "reviewer",
    invitedBy: "CA Aditya Verma",
    invitedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    expiresAt: new Date(Date.now() + 86400000 * 5).toISOString(),
    status: "pending",
  },
];

const g = globalThis as typeof globalThis & {
  __taxsenseTeamMembers?: WorkspaceMember[];
  __taxsenseTeamInvites?: WorkspaceInvite[];
};

g.__taxsenseTeamMembers ??= [...INITIAL_MEMBERS];
g.__taxsenseTeamInvites ??= [...INITIAL_INVITES];

export function getTeamMembers(): WorkspaceMember[] {
  return g.__taxsenseTeamMembers!;
}

export function getTeamInvites(): WorkspaceInvite[] {
  return g.__taxsenseTeamInvites!;
}

export function inviteMember(email: string, role: WorkspaceRole, invitedBy: string = "Admin"): WorkspaceInvite {
  const existing = g.__taxsenseTeamMembers!.find((m) => m.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    throw new Error(`A team member with email ${email} already exists in this workspace.`);
  }

  const newInvite: WorkspaceInvite = {
    id: "inv_" + Math.random().toString(36).slice(2, 9),
    email: email.trim().toLowerCase(),
    role,
    invitedBy,
    invitedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(), // 7 days expiry
    status: "pending",
  };

  g.__taxsenseTeamInvites!.unshift(newInvite);
  return newInvite;
}

export function updateMemberRole(memberId: string, newRole: WorkspaceRole): WorkspaceMember {
  const member = g.__taxsenseTeamMembers!.find((m) => m.id === memberId);
  if (!member) {
    throw new Error("Team member not found.");
  }
  member.role = newRole;
  return member;
}

export function removeMember(memberId: string): boolean {
  const index = g.__taxsenseTeamMembers!.findIndex((m) => m.id === memberId);
  if (index !== -1) {
    g.__taxsenseTeamMembers!.splice(index, 1);
    return true;
  }
  return false;
}

export function cancelInvite(inviteId: string): boolean {
  const index = g.__taxsenseTeamInvites!.findIndex((i) => i.id === inviteId);
  if (index !== -1) {
    g.__taxsenseTeamInvites!.splice(index, 1);
    return true;
  }
  return false;
}
