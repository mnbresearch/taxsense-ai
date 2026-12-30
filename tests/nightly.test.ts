import { describe, expect, it } from "vitest";
import { failedSteps } from "@/lib/nightly";
import { reminderEmail, reminderSubject } from "@/lib/reminders";
import { backOnToken, verifyBackOn } from "@/lib/email";
import { dues } from "@/lib/dueDates";
import { GET } from "@/app/api/calendar/route";
import { GET as cron } from "@/app/api/cron/keepalive/route";
import { MCP_TOOLS, executeMcpTool } from "@/lib/mcp/server";
import { NextRequest } from "next/server";

describe("the nightly job", () => {
  it("names what failed and nothing else", () => {
    expect(failedSteps({ time: "x", engine: "pass", dbTouch: "ok (3 leads)", execute_pending_deletions: "error: no function", reminders: { people: 2, sent: 1, failed: 1, left: 0, error: "resend 500" }, clientReminders: { people: 9, sent: 5, failed: 0, left: 4 }, firmWeek: { status: "not Monday" }, checkoutFollowups: { status: "disabled", sent: 0 }, webhookRetries: "TypeError: x", weekly: "not Monday — skipped", digest: "no activity in 24h — skipped", alreadyRanToday: false }).map((f) => f.step)).toEqual(["Account erasure", "Deadline reminders", "Reminders to firms' clients", "Webhooks"]);
    expect(failedSteps({ needsMigration: "0018_due_dates.sql" })[0].why).toMatch(/SQL editor/);
  });
  it("refuses anybody without the secret", async () => { expect((await cron(new NextRequest("http://x/api/cron/keepalive"))).status).toBe(401); });
  it("puts several dates in one email, names the firm, and escapes what people typed", () => {
    const d = dues(["tds"], "2027-01-07", "2027-01-31"), items = d.map((due, i) => ({ due, stage: "week" as const, days: 1 + i }));
    expect(reminderSubject(items)).toBe("Deposit TDS for December 2026: due tomorrow, and 1 more");
    const m = reminderEmail(items, "a@b.co", { firm: "Shah & <Co>", client: "Asha \"T\"" }); expect(m.html).toContain("Shah &amp; &lt;Co&gt;"); expect(m.html).not.toContain("<Co>"); expect(m.html).toContain("Stop these emails"); expect(m.html).not.toMatch(/you signed up|\/pricing/); expect(reminderEmail(items, "a@b.co").html).toMatch(/you signed up/);
  });
  it("lets only the inbox undo a stop", () => { process.env.UNSUBSCRIBE_SECRET = "s"; const t = backOnToken("A@b.co"); expect(verifyBackOn("a@b.co", t)).toBe(true); expect(verifyBackOn("c@b.co", t)).toBe(false); expect(verifyBackOn("a@b.co", "")).toBe(false); });
});
describe("the calendar feed", () => {
  it("serves what was asked, and explains itself otherwise", async () => {
    const r = GET(new NextRequest("http://x/api/calendar?for=gst-quarterly&state=07")); expect(r.headers.get("content-type")).toMatch(/text\/calendar/); expect((await r.text()).match(/BEGIN:VEVENT/g)!.length).toBeGreaterThan(15);
    const bad = GET(new NextRequest("http://x/api/calendar")); expect(bad.status).toBe(400); expect((await bad.json()).choices).toContain("tds");
  });
  it("is in the MCP tool too", () => {
    expect(MCP_TOOLS.some((t) => t.name === "list_tax_deadlines")).toBe(true);
    const r = executeMcpTool("list_tax_deadlines", { fromDate: "2027-01-01", applies: ["payroll"], limit: 2 }) as { data: { upcoming: { date: string }[] } }; expect(r.data.upcoming.map((x) => x.date)).toEqual(["2027-01-15", "2027-02-15"]);
  });
});
