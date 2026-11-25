/**
 * Multi-User CA Practice & Enterprise Workspace Types
 */

export type WorkspaceRole = "partner" | "senior_associate" | "associate" | "reviewer";

export interface WorkspaceMember {
  id: string;
  userId?: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  avatarUrl?: string;
  assignedClientsCount: number;
  joinedAt: string;
  status: "active" | "invited" | "suspended";
}

export interface WorkspaceInvite {
  id: string;
  email: string;
  role: WorkspaceRole;
  invitedBy: string;
  invitedAt: string;
  expiresAt: string;
  status: "pending" | "accepted" | "revoked";
}

export interface WorkspaceTeamData {
  workspaceId: string;
  workspaceName: string;
  plan: string;
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
}
