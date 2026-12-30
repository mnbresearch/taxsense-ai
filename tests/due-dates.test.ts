import { describe, expect, it } from "vitest";
import { addDays, APPLIES, cleanApplies, dues, EXTENDED, toIcs, toRemind, type Applies } from "@/lib/dueDates";
import { DEADLINES } from "@/lib/deadlines";

const all = Object.keys(APPLIES) as Applies[];
const on = (applies: Applies[], from: string, to = from, state?: string) => dues(applies, from, to, { state }).map((d) => `${d.date} ${d.title}`);

describe("due dates from the rules", () => {
  it("gives a month's TDS and GST, with the right period named", () => {
    expect(on(["tds", "gst-monthly"], "2027-01-01", "2027-01-31")).toEqual([
      "2027-01-07 Deposit TDS for December 2026", "2027-01-11 GSTR-1 for December 2026", "2027-01-20 GSTR-3B for December 2026", "2027-01-31 TDS statement for October to December 2026"]);
  });
  it("lets March's TDS run to 30 April", () => {
    expect(on(["tds"], "2027-04-01", "2027-04-30")).toEqual(["2027-04-30 Deposit TDS for March 2027"]);
    expect(on(["tcs"], "2027-04-01", "2027-04-30")).toEqual(["2027-04-07 Deposit TCS for March 2027"]);
  });
  it("uses the TDS calendar for TCS under the 2026 Rules and the old one before", () => {
    expect(dues(["tcs"], "2026-01-01", "2026-12-31").filter((d) => /statement/.test(d.title)).map((d) => d.date)).toEqual(["2026-01-15", "2026-05-15", "2026-07-31", "2026-10-31"]);
  });
  it("splits quarterly GST by state, and pays monthly in between", () => {
    const q = (s: string) => dues(["gst-quarterly"], "2027-01-01", "2027-01-31", { state: s }).find((d) => /3B/.test(d.title))!.date;
    expect([q("27"), q("33AAAPL1234C1ZV"), q("07"), q("09"), q("19")]).toEqual(["2027-01-22", "2027-01-22", "2027-01-24", "2027-01-24", "2027-01-24"]);
    expect(on(["gst-quarterly"], "2027-02-01", "2027-02-28")).toEqual(["2027-02-13 Invoices for January 2027 (IFF)", "2027-02-25 Pay GST for January 2027 (PMT-06)"]);
  });
  it("counts 30 and 60 days from the annual general meeting", () => {
    const d = Object.fromEntries(dues(["company"], "2027-04-01", "2028-03-31").map((x) => [x.key, x.date]));
    expect(d["aoc4-2026"]).toBe(addDays(d["agm-2026"], 30)); expect(d["mgt7-2026"]).toBe(addDays(d["agm-2026"], 60));
    expect(d).not.toHaveProperty("dir3-2027"); expect(dues(["company"], "2028-06-30", "2028-06-30").some((x) => x.key === "dir3-2028")).toBe(true);
  });
  it("carries an extension everywhere, and says so", () => {
    const a = dues(["audit"], "2026-09-01", "2026-11-30"); expect(a.map((d) => d.date)).toEqual(["2026-10-21", "2026-11-21"]);
    expect(a[0]).toMatchObject({ was: "2026-09-30" }); expect(a[0].detail).toMatch(/extended by CBDT/);
    for (const k of Object.keys(EXTENDED)) expect(dues(all, "2024-04-01", "2030-03-31").some((d) => d.key === k)).toBe(true);
  });
  it("agrees with every date on the public deadlines list", () => {
    const got = new Set(dues(all, "2026-04-01", "2028-03-31").map((d) => d.date));
    for (const d of DEADLINES) expect(got.has(d.date), `${d.date} ${d.label}`).toBe(true);
  });
  it("does not run out, and gives each filing one key", () => {
    const x = dues(all, "2035-04-01", "2036-03-31"); expect(x.length).toBeGreaterThan(80); expect(new Set(x.map((d) => d.key)).size).toBe(x.length);
    for (const d of x) { expect(d.date).toMatch(/^\d{4}-\d\d-\d\d$/); expect(d.law.length).toBeGreaterThan(5); }
  });
  it("lists a filing once when two things call for it", () => { expect(dues(["business", "presumptive"], "2027-08-31", "2027-08-31")).toHaveLength(1); });
  it("takes only what it knows", () => { expect(cleanApplies("tds, gst-monthly,__proto__,x")).toEqual(["tds", "gst-monthly"]); expect(cleanApplies(["tds", "tds", 4])).toEqual(["tds"]); expect(cleanApplies(null)).toEqual([]); });
});

describe("reminders", () => {
  const list = dues(["tds"], "2027-01-07", "2027-01-07");
  const run = (days: string[]) => { const sent = new Set<string>(), log: string[] = []; for (const d of days) for (const r of toRemind(list, d, sent)) { sent.add(`${r.due.key}|${r.stage}`); log.push(`${d} ${r.stage}`); } return log; };
  const span = (a: string, n: number) => Array.from({ length: n }, (_, i) => addDays(a, i));
  it("goes out twice, a week before and the day before", () => { expect(run(span("2026-12-20", 30))).toEqual(["2026-12-31 week", "2027-01-06 day"]); });
  it("is made good the next morning when a day was missed", () => { const d = span("2026-12-20", 30); expect(run(d.filter((x) => x !== "2026-12-31" && x !== "2027-01-06"))).toEqual(["2027-01-01 week", "2027-01-07 day"]); });
  it("never goes out after the date", () => { expect(run(span("2027-01-08", 10))).toEqual([]); });
});

describe("calendar file", () => {
  const ics = toIcs(dues(all, "2027-01-01", "2027-12-31"), { stamp: "20270101T000000Z" });
  it("is a valid file: folded lines, paired blocks, unique ids", () => {
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(ics.match(/BEGIN:VEVENT/g)!.length).toBe(ics.match(/END:VEVENT/g)!.length);
    const ids = ics.replace(/\r\n /g, "").match(/^UID:.*$/gm)!; expect(new Set(ids).size).toBe(ids.length); expect(ics).not.toMatch(/[^\r]\n/);
  });
  it("keeps the same id when a date is extended, so a calendar moves the entry", () => { const a = dues(["audit"], "2026-10-21", "2026-10-21")[0]; expect(toIcs([a])).toContain("UID:audit-report-2025@"); });
});
