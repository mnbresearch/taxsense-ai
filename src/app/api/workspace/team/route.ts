import { NextRequest, NextResponse } from "next/server";
import { brandedShell, sendOne } from "@/lib/email";
import { rateLimitShared } from "@/lib/rateLimit";
import { cancelInvite, changeMember, invite, managedFirm, removeMember, renameFirm, roster } from "@/lib/workspace/team";
import { teamFailure, teamRequest } from "@/lib/workspace/request";
import { ROLE_LABEL } from "@/lib/workspace/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const body = async (req: NextRequest) => ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
const firmOf = (v: unknown) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

/** The team of the firm this person manages. */
export async function GET(req: NextRequest) {
  const who = await teamRequest();
  if (who instanceof NextResponse) return who;
  try {
    const firm = await managedFirm(who.db, who.user, firmOf(req.nextUrl.searchParams.get("firm")));
    return NextResponse.json({ firm: { id: firm.id, name: firm.name }, ...(await roster(who.db, firm, who.user.id)) });
  } catch (e) { return teamFailure(e); }
}

/** Invite somebody. The link comes back too, so a partner can send it themselves. */
export async function POST(req: NextRequest) {
  const who = await teamRequest();
  if (who instanceof NextResponse) return who;
  try {
    const rl = await rateLimitShared(`team:${who.user.id}`, 20, 3600, { capacity: 20, refillPerMinute: 1 });
    if (!rl.allowed) return NextResponse.json({ error: "That is a lot of invitations at once. Try again in an hour." }, { status: 429 });
    const b = await body(req);
    const firm = await managedFirm(who.db, who.user, firmOf(b.firm));
    const inv = await invite(who.db, firm, who.user, b.email, b.role);
    const link = `${req.nextUrl.origin}/team/join?token=${inv.token}`;
    const sent = await sendOne({
      to: inv.email, kind: "custom", subject: `${firm.name} invited you to TaxSense`,
      html: brandedShell(`Join ${esc(firm.name)} on TaxSense`, `
        <p style="color:#44403c;font-size:14px;line-height:1.6;">${esc(who.user.email ?? "A partner")} invited you as ${esc(ROLE_LABEL[inv.role].name)}: ${esc(ROLE_LABEL[inv.role].can)}.</p>
        <p style="margin:20px 0;"><a href="${link}" style="background:#0d5947;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:10px;">Join the team</a></p>
        <p style="color:#78716c;font-size:12px;line-height:1.6;">Sign in with ${esc(inv.email)}. The link works once and for seven days. If you were not expecting it, ignore this email.</p>`),
    });
    return NextResponse.json({ ok: true, emailed: sent.ok, link, message: sent.ok ? `Invitation emailed to ${inv.email}.` : `The invitation is ready, but the email did not go out. Send ${inv.email} the link yourself.` });
  } catch (e) { return teamFailure(e); }
}

/** Change a member's role or clients, or the firm's name. */
export async function PATCH(req: NextRequest) {
  const who = await teamRequest();
  if (who instanceof NextResponse) return who;
  try {
    const b = await body(req);
    const firm = await managedFirm(who.db, who.user, firmOf(b.firm));
    if (b.name !== undefined) return NextResponse.json({ ok: true, name: await renameFirm(who.db, firm, b.name) });
    const id = firmOf(b.memberId);
    if (!id || (b.role === undefined && b.clients === undefined)) return NextResponse.json({ error: "Say who to change, and what." }, { status: 400 });
    await changeMember(who.db, firm, who.user, id, { role: b.role, clients: b.clients });
    return NextResponse.json({ ok: true });
  } catch (e) { return teamFailure(e); }
}

export async function DELETE(req: NextRequest) {
  const who = await teamRequest();
  if (who instanceof NextResponse) return who;
  const q = req.nextUrl.searchParams;
  const [member, inv] = [firmOf(q.get("memberId")), firmOf(q.get("inviteId"))];
  if (!member && !inv) return NextResponse.json({ error: "Say who to remove." }, { status: 400 });
  try {
    const firm = await managedFirm(who.db, who.user, firmOf(q.get("firm")));
    if (member) await removeMember(who.db, firm, who.user, member);
    else await cancelInvite(who.db, firm, who.user, inv!);
    return NextResponse.json({ ok: true });
  } catch (e) { return teamFailure(e); }
}
