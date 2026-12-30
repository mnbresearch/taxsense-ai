import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";
import { verifyBackOn } from "@/lib/email";
import { escHtml } from "@/lib/html";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const page = (title: string, body: string, status = 200) => new NextResponse(`<!DOCTYPE html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} · TaxSense AI</title></head><body style="margin:0;background:#f5f5f4;font-family:system-ui,sans-serif"><main style="max-width:480px;margin:80px auto;padding:32px;background:#fff;border:1px solid #e7e5e4;border-radius:14px;text-align:center"><h1 style="font-size:20px;margin:0 0 10px;color:#1c1917">${title}</h1>${body}</main></body></html>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
const p = (t: string) => `<p style="color:#57534e;font-size:14px;line-height:1.6;margin:0">${t}</p>`;
const read = (req: NextRequest) => ({ e: (req.nextUrl.searchParams.get("e") ?? "").trim().toLowerCase().slice(0, 254), t: (req.nextUrl.searchParams.get("t") ?? "").slice(0, 40) });

/** A button, not an action: mail scanners open links by themselves. */
export function GET(req: NextRequest) {
  const { e, t } = read(req); if (!verifyBackOn(e, t)) return page("That link did not work", p("Use the whole link from the email."), 400);
  return page("Turn reminders back on?", p(`Deadline reminders to <strong>${escHtml(e)}</strong>.`) + `<form method="POST" action="${escHtml(`/api/reminders/on?e=${encodeURIComponent(e)}&t=${t}`)}" style="margin-top:20px"><button style="background:#0d5947;color:#fff;border:0;border-radius:8px;padding:11px 22px;font-size:14px;font-weight:600;cursor:pointer">Turn them on</button></form>`);
}
export async function POST(req: NextRequest) {
  const { e, t } = read(req), sb = supabaseAdmin(); if (!verifyBackOn(e, t)) return page("That link did not work", p("Use the whole link from the email."), 400);
  if (!sb) return page("Not just now", p("Try again in a few minutes."), 503);
  const a = await sb.from("email_suppressions").delete().eq("email", e), b = await sb.from("tax_reminders").update({ active: true }).eq("email", e);
  return a.error || b.error ? page("Not just now", p("Try again in a few minutes."), 500) : page("Reminders are on", p("A week before each date, and the day before."));
}
