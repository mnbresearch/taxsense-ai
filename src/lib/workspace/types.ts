/** A firm's team on TaxSense. */
export type WorkspaceRole = "partner" | "senior_associate" | "associate" | "reviewer";

export const ROLES: readonly WorkspaceRole[] = ["partner", "senior_associate", "associate", "reviewer"];

export const ROLE_LABEL: Record<WorkspaceRole, { name: string; can: string }> = {
  partner: { name: "Partner", can: "every client, and the team" },
  senior_associate: { name: "Senior Associate", can: "add, change and delete clients" },
  associate: { name: "Associate / Intern", can: "add and change clients" },
  reviewer: { name: "Reviewer", can: "read only" },
};

export type ClientAction = "read" | "save" | "delete" | "team";

/** What each role may do. The server asks this before every read and write. */
export function may(role: WorkspaceRole, action: ClientAction): boolean {
  if (action === "read") return true;
  if (action === "save") return role !== "reviewer";
  if (action === "delete") return role === "partner" || role === "senior_associate";
  return role === "partner";
}

/** Null means every client. A partner always sees every client. */
export function clientsFor(role: WorkspaceRole, assigned: readonly string[] | null | undefined): string[] | null {
  return role === "partner" || !assigned?.length ? null : [...assigned];
}

export interface WorkspaceMember {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  /** Empty: every client. */
  assignedClients: string[];
  joinedAt: string;
  isOwner: boolean;
  isYou: boolean;
}

export interface WorkspaceInvite {
  id: string;
  email: string;
  role: WorkspaceRole;
  invitedAt: string;
  expiresAt: string;
}

/** Whose client book a request is about, and what the person may do in it. */
export interface Book {
  ownerId: string;
  firmId: string | null;
  firmName: string | null;
  role: WorkspaceRole;
  clients: string[] | null;
}
