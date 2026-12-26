import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { analyseNotice, draftReply, groundedIssues, parseDate } from "@/lib/noticeRoom";
import { issueProof, keyFromSeed, packProof, publicKeys, resolveKey, unpackProof, verifyProof, type MnbProof } from "@/lib/proof/mnb-proof";
import { issueComputation, recomputeAgainst } from "@/lib/proof/compute-proof";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";
import { taxYearOn } from "@/lib/taxYear";
import { advanceSchedule } from "@/lib/advtax";
import { ACT_CROSSWALK } from "@/lib/act2025";
import { TDS_SECTIONS } from "@/lib/tdsRates";

const NOW = new Date("2026-12-26T12:00:00+05:30");
const N148A = `Notice under section 148A of the Income-tax Act, 1961
DIN & Notice No: ITBA/AST/F/148A/2026-27/1078204411(1)
Dated: 14/12/2026
Assessment Year: 2021-22
The information is as under:
1. Cash deposits of Rs. 18,40,000 in a savings account, not explained in the return.
You are requested to show cause on or before 04/01/2027 why a notice under section 148 should not be issued.`;
const check = (a: ReturnType<typeof analyseNotice>, title: string) => a.checks.find((c) => c.title === title);

describe("Notice Room", () => {
  it("reads section, year, date, DIN and the stated reply date", () => {
    const a = analyseNotice(N148A, { now: NOW });
    expect(a.kind?.id).toBe("148A");
    expect(a.year).toEqual({ label: "AY 2021-22", incomeStartYear: 2020 });
    expect(a.noticeDate).toBe("2026-12-14");
    expect(a.din).toBe("ITBA/AST/F/148A/2026-27/1078204411(1)");
    expect(analyseNotice("Notice u/s 142(1) (DIN: ITBA/AST/F/142/2026-27/1078204411(1)) dated 1/12/2026", { now: NOW }).din).toBe("ITBA/AST/F/142/2026-27/1078204411(1)");
    expect(a.reply).toMatchObject({ dueOn: "2027-01-04", daysLeft: 9, from: "stated" });
    expect(a.governingAct).toBe("1961");
    expect(check(a, "The right Act")?.status).toBe("ok");
  });
  it("AY 2021-22 show-cause in Dec 2026 is past even the five-year limit's ordinary leg, not the outer one", () => {
    const c = check(analyseNotice(N148A, { now: NOW }), "Time limit for reopening");
    // AY 2021-22 ends 31 March 2022: three years to 31 March 2025, five to 31 March 2027.
    expect(c?.status).toBe("ask");
    expect(c?.detail).toContain("31 March 2025");
    const barred = check(analyseNotice(N148A.replace("2021-22", "2019-20"), { now: NOW }), "Time limit for reopening");
    expect(barred?.status).toBe("problem");
    const fine = check(analyseNotice(N148A.replace("2021-22", "2024-25"), { now: NOW }), "Time limit for reopening");
    expect(fine?.status).toBe("ok");
  });
  it("says the information is missing only when it is", () => {
    expect(check(analyseNotice(N148A, { now: NOW }), "The information relied on")).toBeUndefined();
    expect(check(analyseNotice("Notice under section 148A of the Income-tax Act, 1961 dated 14/12/2026 for A.Y. 2021-22. Show cause why income has not escaped assessment.", { now: NOW }), "The information relied on")?.status).toBe("problem");
  });
  it("quotes whole sentences, not the half after Rs. or A.Y.", () => {
    const a = analyseNotice(N148A, { now: NOW });
    expect(a.extracts[0]).toBe("1. Cash deposits of Rs. 18,40,000 in a savings account, not explained in the return.");
  });
  it("catches a notice issued under the wrong Act, in both directions", () => {
    const a = analyseNotice("Notice under section 280 of the Income-tax Act, 2025. Dated 10/12/2026. Assessment Year 2023-24. DIN: ITBA/AST/S/148/2026-27/1234567890(1)", { now: NOW });
    expect(a.kind?.id).toBe("148"); expect(a.citedAct).toBe("2025"); expect(a.governingAct).toBe("1961");
    expect(check(a, "The right Act")?.status).toBe("problem");
    const b = analyseNotice("Notice u/s 142(1) of the Income-tax Act, 1961. Dated 10/12/2026. Tax Year 2026-27.", { now: NOW });
    expect(check(b, "The right Act")?.status).toBe("problem");
  });
  it("does not read a bare number as a 2025 Act section", () => {
    expect(analyseNotice("Order under section 280 and section 268 of some other enactment, dated 10/12/2026.", { now: NOW }).kind).toBeNull();
  });
  it("counts a stated period from receipt, falls back to the usual window, and admits when there is none", () => {
    const base = "Intimation of defect under section 139(9) of the Income-tax Act, 1961. Dated 10/12/2026. A.Y. 2026-27.";
    expect(analyseNotice(base, { now: NOW }).reply).toMatchObject({ dueOn: "2026-12-25", from: "usual", daysLeft: -1 });
    expect(analyseNotice(`${base} Respond within 15 days.`, { now: NOW, receivedOn: "2026-12-20" }).reply).toMatchObject({ dueOn: "2027-01-04", from: "period" });
    expect(analyseNotice("Notice u/s 142(1) for A.Y. 2025-26", { now: NOW }).reply).toMatchObject({ dueOn: null, from: "none" });
  });
  it("tests the s.143(2) service limit against the filing date", () => {
    const n = "Notice under section 143(2) of the Income-tax Act, 1961. Dated 15/07/2026. A.Y. 2025-26.";
    expect(check(analyseNotice(n, { now: NOW, returnFiledOn: "2025-09-10" }), "Time limit for scrutiny")?.status).toBe("problem");
    expect(check(analyseNotice(n, { now: NOW, returnFiledOn: "2026-04-10" }), "Time limit for scrutiny")?.status).toBe("ok");
    expect(check(analyseNotice(n, { now: NOW }), "Time limit for scrutiny")?.status).toBe("ask");
  });
  it("a missing DIN is a problem to raise, never declared fatal", () => {
    const c = check(analyseNotice("Notice under section 143(2) dated 15/06/2026 for A.Y. 2025-26", { now: NOW }), "Document Identification Number");
    expect(c?.status).toBe("problem");
    expect(c?.detail).toContain("292BA");
    expect(c?.detail).not.toMatch(/void|ab initio/i);
  });
  it("an impossible date is refused, not rolled over", () => {
    expect(parseDate("31/02/2026")).toBeNull();
    expect(parseDate("5th January 2027")).toBe("2027-01-05");
  });
  it("drops any model point whose quote is not in the notice", () => {
    const g = groundedIssues({ issues: [
      { point: "Explain the cash deposits", quote: "Cash deposits of Rs. 18,40,000 in a savings account" },
      { point: "Pay a penalty", quote: "a penalty of Rs. 5,00,000 is hereby levied" },
      { point: "No quote" },
    ] }, N148A);
    expect(g.map((x) => x.point)).toEqual(["Explain the cash deposits"]);
    expect(groundedIssues("nonsense", N148A)).toEqual([]);
  });
  it("the draft fills known facts, leaves the rest in brackets, and cites no case", () => {
    const r = draftReply(analyseNotice(N148A, { now: NOW }), [], { name: "Asha Rao" })!;
    expect(r).toContain("Asha Rao"); expect(r).toContain("[PAN]"); expect(r).toContain("AY 2021-22"); expect(r).toContain("[AUTHORITIES:");
    expect(r).not.toMatch(/\bv\.\s|\(SC\)|ITR \d/);
  });
});

describe("MNB Proof", () => {
  const key = keyFromSeed(Buffer.alloc(32, 7));
  const keys = async () => publicKeys(key, undefined);
  const body = { kind: "t", title: "T", subject: "S", lines: [{ label: "a", value: "1", status: "confirmed" as const }], not_checked: ["x"], documents: [] };
  it("round-trips through a link and verifies", async () => {
    const p = issueProof("taxsense", key, body);
    const v = await verifyProof(unpackProof(`https://taxsense.mnbresearch.com/verify#p=${packProof(p)}&i=abc`), keys);
    expect(v.ok).toBe(true);
  });
  it("any change breaks it, and so does another key", async () => {
    const p = issueProof("taxsense", key, body);
    for (const bad of [{ ...p, subject: "Z" }, { ...p, lines: [{ ...p.lines[0], value: "2" }] }, { ...p, expires_at: "2099-01-01T00:00:00Z" }, { ...p, extra: 1 }] as MnbProof[]) {
      expect((await verifyProof(bad, keys)).ok).toBe(false);
    }
    expect(await verifyProof(p, async () => publicKeys(keyFromSeed(Buffer.alloc(32, 8)), undefined))).toMatchObject({ ok: false, reason: "no_key" });
  });
  it("never asks for a key from an issuer it does not know", async () => {
    let asked = 0;
    const p = { ...issueProof("taxsense", key, body), issuer: "evil" } as unknown as MnbProof;
    expect(await verifyProof(p, async () => { asked++; return []; })).toMatchObject({ ok: false, reason: "unknown_issuer" });
    expect(await verifyProof({ ...p, issuer: "constructor" }, async () => { asked++; return []; })).toMatchObject({ reason: "unknown_issuer" });
    expect(asked).toBe(0);
  });
  it("expiry is reported, not hidden", async () => {
    const p = issueProof("taxsense", key, { ...body, expires_at: "2026-01-01T00:00:00Z" });
    expect(await verifyProof(p, keys, NOW)).toMatchObject({ ok: true, expired: true });
  });
  it("junk and bombs are unreadable, not crashes", async () => {
    for (const j of ["", "zzzz", "{", null, 5, [], "#p=AAAA"]) expect((await verifyProof(unpackProof(j), keys)).ok).toBe(false);
  });
  it("no secret means no key; a rotated key still verifies through the retired list", async () => {
    expect(resolveKey("taxsense", undefined, [undefined, "short"])).toBeNull();
    const p = issueProof("taxsense", key, body);
    expect((await verifyProof(p, async () => publicKeys(keyFromSeed(Buffer.alloc(32, 9)), key.publicKeyHex))).ok).toBe(true);
    expect(resolveKey("taxsense", undefined, ["x".repeat(40)])!.keyId).not.toBe(resolveKey("nyaya", undefined, ["x".repeat(40)])!.keyId);
  });
  it("a sealed computation recomputes, and a swapped input does not", () => {
    const p = emptyProfile();
    p.salary = { grossSalary: 1_800_000, basicPlusDA: 900_000, hraReceived: 0, rentPaid: 0, isMetroCity: false, employerNpsContribution: 0, professionalTax: 0 };
    const { proof, url } = issueComputation(key, p, "A");
    const inputs = /&i=([\w-]+)/.exec(url)![1];
    expect(recomputeAgainst(proof, inputs)?.matches).toBe(true);
    expect(proof.lines.some((l) => l.value === `₹${computeBoth(p).new.totalTaxLiability.toLocaleString("en-IN")}`)).toBe(true);
    const other = issueComputation(key, { ...p, salary: { ...p.salary, grossSalary: 1_900_000 } }, "A").url;
    expect(recomputeAgainst(proof, /&i=([\w-]+)/.exec(other)![1])?.matches).toBe(false);
  });
});

describe("the tools are in the right year", () => {
  it("the tax year turns over on 1 April in India", () => {
    expect(taxYearOn(new Date("2027-03-31T18:29:00Z")).short).toBe("2026-27");
    expect(taxYearOn(new Date("2027-03-31T18:31:00Z")).short).toBe("2027-28");
    expect(taxYearOn(new Date("2026-03-01T00:00:00Z"))).toMatchObject({ label: "FY 2025-26", act: "1961" });
  });
  it("advance tax shows this year's dates and what to pay next", () => {
    const r = advanceSchedule(100_000, false, { now: NOW, paid: 50_000 });
    expect(r.rows.map((x) => x.due)).toEqual(["15 Jun 2026", "15 Sep 2026", "15 Dec 2026", "15 Mar 2027"]);
    expect(r.payNow).toEqual({ amount: 50_000, by: "15 Mar 2027", missed: 25_000 });
  });
  it("no advance-tax page ships a typed-in year", () => {
    expect(readFileSync("src/lib/advtax.ts", "utf8")).not.toMatch(/"15 (Jun|Sep|Dec|Mar) 20/);
  });
  it("the crosswalk has 80D and HRA where the 2025 Act puts them, and no duplicate ids", () => {
    expect(ACT_CROSSWALK.find((e) => e.id === "deduction_80d")?.section2025).toBe("Section 126");
    expect(ACT_CROSSWALK.find((e) => e.id === "hra_exemption")?.section2025).toContain("Schedule III");
    expect(new Set(ACT_CROSSWALK.map((e) => e.id)).size).toBe(ACT_CROSSWALK.length);
  });
  it("every TDS row says where it sits now", () => { for (const s of TDS_SECTIONS) expect(s.section2025).toMatch(/^39[23]/); });
});
