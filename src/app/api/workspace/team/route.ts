import { NextRequest, NextResponse } from "next/server";
import {
  getTeamMembers,
  getTeamInvites,
  inviteMember,
  updateMemberRole,
  removeMember,
  cancelInvite,
} from "@/lib/workspace/teamStore";
import type { WorkspaceRole } from "@/lib/workspace/types";

export const runtime = "nodejs";

export async function GET() {
  const members = getTeamMembers();
  const invites = getTeamInvites();

  return NextResponse.json({
    workspaceName: "Verma & Associates Chartered Accountants",
    plan: "Business Practice Suite",
    members,
    invites,
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    role?: WorkspaceRole;
    invitedBy?: string;
  };

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = body.role ?? "associate";
  const invitedBy = body.invitedBy || "Managing Partner";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }

  const validRoles: WorkspaceRole[] = ["partner", "senior_associate", "associate", "reviewer"];
  if (!validRoles.includes(role)) {
    return NextResponse.json({ error: "Invalid team role specified." }, { status: 400 });
  }

  try {
    const invite = inviteMember(email, role, invitedBy);
    return NextResponse.json({ ok: true, invite, message: `Invitation sent to ${email}.` });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send invitation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    memberId?: string;
    role?: WorkspaceRole;
  };

  const memberId = typeof body.memberId === "string" ? body.memberId.trim() : "";
  const role = body.role;

  if (!memberId || !role) {
    return NextResponse.json({ error: "memberId and role are required." }, { status: 400 });
  }

  try {
    const updated = updateMemberRole(memberId, role);
    return NextResponse.json({ ok: true, member: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update member role.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const memberId = req.nextUrl.searchParams.get("memberId");
  const inviteId = req.nextUrl.searchParams.get("inviteId");

  if (memberId) {
    const ok = removeMember(memberId);
    return NextResponse.json({ ok, message: ok ? "Member removed." : "Member not found." });
  }

  if (inviteId) {
    const ok = cancelInvite(inviteId);
    return NextResponse.json({ ok, message: ok ? "Invitation cancelled." : "Invite not found." });
  }

  return NextResponse.json({ error: "memberId or inviteId query parameter required." }, { status: 400 });
}
