import { NextRequest, NextResponse } from "next/server";
import { addDays, APPLIES, cleanApplies, dues, toIcs, todayIn } from "@/lib/dueDates";

export const runtime = "nodejs";

/**
 * A calendar to subscribe to, for Google, Apple and Outlook: the last month and
 * the next fourteen. It says only which filings were asked for, so there is
 * nothing private in the address and nothing to sign in to. When a date is
 * extended, the entry in the subscriber's calendar moves.
 */
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, applies = cleanApplies(q.get("for") ?? ""), state = /^\d{2}$/.test(q.get("state") ?? "") ? q.get("state") : null;
  if (!applies.length) return NextResponse.json({ error: "Say what applies, for example /api/calendar?for=tds,gst-monthly", choices: Object.keys(APPLIES) }, { status: 400 });
  const today = todayIn(), list = dues(applies, addDays(today, -31), addDays(today, 430), { state });
  return new NextResponse(toIcs(list, { name: "Tax due dates", stamp: `${today.replace(/-/g, "")}T000000Z` }), {
    headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=21600", "access-control-allow-origin": "*", ...(q.get("download") ? { "content-disposition": 'attachment; filename="tax-due-dates.ics"' } : {}) },
  });
}
