import { describe, expect, it } from "vitest";
import { addWorkingDays, analyseGstNotice, gstLimits, isGstNotice } from "@/lib/gstNotice";
import { analyseNotice } from "@/lib/noticeRoom";
import { lettersFor, writeLetter } from "@/lib/noticeLetters";

const now = new Date("2026-12-30T06:00:00Z");
const SCN = `GOVERNMENT OF INDIA, CENTRAL GOODS AND SERVICES TAX
FORM GST DRC-01
Reference No: ZD0912260012345   Date of issue: 15/12/2026
GSTIN: 27AAPFU0939F1ZV
Show cause notice under section 73 of the CGST Act, 2017
Financial Year: 2022-23
1. Input tax credit of Rs. 4,20,000 availed in GSTR-3B is in excess of GSTR-2B and is ineligible.
2. Outward supply of Rs. 11,00,000 declared in GSTR-1 was not paid in GSTR-3B.
You are directed to file your reply by 14/01/2027.`;
const title = (a: { checks: { title: string; status: string; detail: string }[] }, t: string) => a.checks.find((c) => c.title === t);

describe("reading a GST notice", () => {
  const a = analyseGstNotice(SCN, { now });
  it("knows which form it is, for which year, and when to reply", () => {
    expect(isGstNotice(SCN)).toBe(true); expect(a.kind?.id).toBe("DRC-01"); expect(a.section).toBe("73"); expect(a.year?.label).toBe("FY 2022-23"); expect(a.gstin).toBe("27AAPFU0939F1ZV");
    expect(a.din).toBe("ZD0912260012345"); expect(a.noticeDate).toBe("2026-12-15"); expect(a.reply).toMatchObject({ dueOn: "2027-01-14", daysLeft: 15, from: "stated" });
  });
  it("finds a notice sent after its last day", () => { expect(title(a, "Time limit")?.status).toBe("problem"); expect(title(a, "Time limit")?.detail).toContain("30 September 2026"); expect(title(a, "The right section")?.status).toBe("ok"); });
  it("does not call an income-tax notice a GST one", () => { expect(isGstNotice("INCOME TAX DEPARTMENT Notice under section 142(1) of the Income-tax Act, 1961, Assessment Year 2024-25. PAN ABCDE1234F. Explain the GST turnover of Rs. 5,00,000 in GSTR-1.")).toBe(false); });

  it("counts limits from the annual return dates", () => {
    expect(gstLimits(2020, "73")).toEqual({ notice: "2024-11-30", order: "2025-02-28", disputed: false });
    expect(gstLimits(2022, "73")).toEqual({ notice: "2026-09-30", order: "2026-12-31", disputed: false });
    expect(gstLimits(2019, "73")).toMatchObject({ order: "2024-08-31", disputed: true });
    expect(gstLimits(2021, "74")).toEqual({ notice: "2027-06-30", order: "2027-12-31", disputed: false });
    expect(gstLimits(2025, "74A")).toEqual({ notice: "2030-06-30", order: "2031-06-30", disputed: false });
    expect(gstLimits(2024, "73")).toBeNull(); expect(gstLimits(2023, "74A")).toBeNull();
  });
  it("catches the wrong section, and section 74 without its ground", () => {
    expect(title(analyseGstNotice(SCN.replace("2022-23", "2024-25"), { now }), "The right section")?.status).toBe("problem");
    const s74 = analyseGstNotice(SCN.replace("section 73", "section 74"), { now }); expect(title(s74, "The ground for section 74")?.status).toBe("problem"); expect(title(s74, "Time limit")?.status).toBe("ok");
    expect(title(analyseGstNotice(SCN.replace("section 73", "section 74").replace("ineligible", "ineligible, by suppression of facts"), { now }), "The ground for section 74")).toBeUndefined();
  });
  it("points out the credit relief for the early years", () => { expect(title(analyseGstNotice(SCN.replace("2022-23", "2019-20").replace("ineligible", "time barred under section 16(4)"), { now }), "Credit refused as late")?.detail).toContain("30 November 2021"); });

  it("reads each form and its reply time", () => {
    const n = (body: string) => analyseGstNotice(`FORM GST ${body}\nGSTIN 27AAPFU0939F1ZV dated 11/12/2026 under the CGST Act.`, { now });
    expect(n("ASMT-10")).toMatchObject({ kind: { id: "ASMT-10", replyForm: "ASMT-11" }, reply: { dueOn: "2027-01-10", from: "usual" } });
    expect(n("DRC-01B Part A").reply.dueOn).toBe("2026-12-18"); expect(n("DRC-01C").kind?.id).toBe("DRC-01C"); expect(n("DRC-01A").kind?.id).toBe("DRC-01A"); expect(n("DRC - 01").kind?.id).toBe("DRC-01");
    expect(n("REG-17").reply.dueOn).toBe("2026-12-22"); expect(n("RFD-08").reply.dueOn).toBe("2026-12-26"); expect(n("DRC-07").reply.dueOn).toBe("2027-03-11");
    expect(addWorkingDays("2026-12-25", 1)).toBe("2026-12-28");
  });
  it("never guesses: words that are not a notice give no form and no date", () => { const x = analyseGstNotice("Please see the attached GST statement for your records. Thank you for your business with us.", { now }); expect(x.kind).toBeNull(); expect(x.reply.dueOn).toBeNull(); expect(lettersFor(x)).toEqual([]); });
});

describe("the letters", () => {
  it("offers only the steps the law gives for that notice", () => {
    const ids = (t: string) => lettersFor(isGstNotice(t) ? analyseGstNotice(t, { now }) : analyseNotice(t, { now })).map((l) => l.id);
    expect(ids(SCN)).toEqual(["reply", "time"]); expect(ids(SCN.replace("DRC-01", "DRC-07").replace("Show cause notice", "Order"))).toEqual(["appeal", "rectify"]);
    expect(ids("Income Tax Department. Notice of demand under section 156 of the Income-tax Act, 1961, Assessment Year 2023-24, dated 10/12/2026. Demand of Rs. 3,40,000 is payable.")).toEqual(["reply", "rectify", "appeal", "stay"]);
    expect(ids("Income Tax Department. Notice under section 142(1) of the Income-tax Act, 1961, Assessment Year 2023-24, dated 10/12/2026.")).toEqual(["reply", "time"]);
  });
  it("writes each under the Act of the year, with no case cited and nothing made up", () => {
    const old = analyseNotice("Notice of demand under section 156 of the Income-tax Act, 1961, Assessment Year 2023-24, dated 10/12/2026. Demand of Rs. 3,40,000 is payable.", { now }), nw = analyseNotice("Notice of demand under section 289 of the Income-tax Act, 2025, Tax Year 2026-27, dated 10/12/2027. Demand of Rs. 3,40,000 is payable.", { now: new Date("2027-12-20T00:00:00Z") });
    expect(writeLetter("stay", old, [])).toContain("section 220(6) of the Income-tax Act, 1961"); expect(writeLetter("stay", nw, [])).toContain("section 411(12) of the Income-tax Act, 2025");
    expect(writeLetter("appeal", old, [])).toContain("FORM 35"); expect(writeLetter("appeal", nw, [])).toContain("FORM 99"); expect(writeLetter("rectify", nw, [])).toContain("section 287"); expect(writeLetter("stay", old, [])).toContain("Rs. 3,40,000");
    const g = analyseGstNotice(SCN, { now });
    for (const l of [...lettersFor(old), ...lettersFor(nw)]) for (const x of [old, nw]) { const t = writeLetter(l.id, x, []); if (t) { expect(t).not.toMatch(/\bv(?:s|\.)?\.? [A-Z]|ITR \d|SCC|INSC|taxmann/); expect(t).toMatch(/\[SIGNATURE\]/); } }
    const r = writeLetter("reply", g, [], { name: "Umbrella Traders" })!; expect(r).toContain("Reply in DRC-06 to DRC-01"); expect(r).toContain("barred by limitation"); expect(r).toContain('"1. Input tax credit of Rs. 4,20,000'); expect(r).toContain("27AAPFU0939F1ZV");
    expect(writeLetter("stay", g, [])).toBeNull();
  });
});
