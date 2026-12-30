import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";
import type { TaxProfile } from "@/lib/tax-engine/types";
import { taxSheets } from "@/lib/taxWorkbook";
import { workbook } from "@/lib/files/office";
import { readZip, writeZip, crc32 } from "@/lib/files/zip";

/** A repeatable spread of profiles: every head, every age band, every surcharge step. */
function profiles(n: number): TaxProfile[] {
  let seed = 20261230; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), upto = (m: number) => Math.round((rnd() * m) / 100) * 100, some = (m: number, chance = 0.5) => (rnd() < chance ? upto(m) : 0);
  const scale = [600_000, 1_250_000, 1_400_000, 3_000_000, 5_100_000, 6_000_000, 10_200_000, 15_000_000, 20_400_000, 30_000_000, 50_500_000, 80_000_000];
  return Array.from({ length: n }, (_, i) => {
    const p = emptyProfile(), top = scale[i % scale.length], gross = i % 5 === 4 ? 0 : Math.round((top * (0.7 + rnd() * 0.35)) / 10) * 10;
    p.age = [30, 45, 62, 71, 83][i % 5]; p.residentialStatus = i % 11 === 10 ? "nri" : "resident";
    p.salary = { grossSalary: gross, basicPlusDA: Math.round(gross * 0.5), hraReceived: Math.round(gross * 0.2), rentPaid: some(900_000), isMetroCity: rnd() < 0.5, employerNpsContribution: some(200_000, 0.4), professionalTax: some(3_000) };
    p.houseProperties = [...(rnd() < 0.5 ? [{ use: "self-occupied" as const, annualRent: 0, municipalTaxes: 0, homeLoanInterest: upto(350_000) }] : []), ...(rnd() < 0.5 ? [{ use: "let-out" as const, annualRent: upto(900_000), municipalTaxes: upto(40_000), homeLoanInterest: upto(700_000) }] : []), ...(i % 7 === 0 ? [{ use: "let-out" as const, annualRent: upto(300_000), municipalTaxes: 0, homeLoanInterest: 0 }] : [])];
    p.capitalGains = { stcg111A: some(top / 3, 0.4), stcgOther: some(200_000, 0.3), ltcg112A: some(top / 2, 0.5), ltcgOther: some(top / 2, 0.3) };
    p.business = { netIncome: gross === 0 ? upto(top) : some(400_000, 0.2), presumptive: false };
    p.otherSources = { savingsInterest: some(30_000), fdInterest: some(300_000), dividends: some(200_000), familyPension: some(120_000, 0.2), other: some(50_000, 0.2) };
    p.deductions = { ...p.deductions, section80C: some(200_000, 0.8), section80CCD1B: some(80_000), section80D_selfFamily: some(60_000), section80D_parents: some(70_000), parentsAreSenior: rnd() < 0.5, section80E: some(90_000, 0.2), section80G: some(20_000, 0.2) };
    p.taxesPaid = some(top / 5);
    return p;
  });
}

describe("the Excel working", () => {
  it("carries the engine's answer in every cell, and a formula behind each", () => {
    for (const p of profiles(24)) {
      const both = computeBoth(p), working = taxSheets(p)[1], tax = working.rows.find((r) => typeof r[0] === "object" && r[0] && "v" in r[0] && r[0].v === "Tax for the year")!;
      expect((tax[1] as { v: number }).v).toBe(both.old.totalTaxLiability); expect((tax[2] as { v: number }).v).toBe(both.new.totalTaxLiability); expect((tax[1] as { f: string }).f).toMatch(/^ROUND\(/);
    }
  });

  // Recalculated by a real spreadsheet program. Skipped where none is installed.
  const office = ["/usr/bin/soffice", "/Applications/LibreOffice.app/Contents/MacOS/soffice"].find((x) => existsSync(x));
  it.skipIf(!office)("recalculates to the same tax, line by line", () => {
    const dir = mkdtempSync(join(tmpdir(), "tw-")), ps = profiles(60);
    // The stored answers are wiped first, so only the formulas can produce them.
    ps.forEach((p, i) => { const sheets = taxSheets(p); writeFileSync(join(dir, `p${i}.xlsx`), workbook(sheets.map((x) => ({ ...x, rows: x.rows.map((r) => r.map((c) => (c && typeof c === "object" && "f" in c ? { ...c, v: NaN } : c))) })))); writeFileSync(join(dir, `p${i}.json`), JSON.stringify(sheets[1].rows.map((r) => [r[1], r[2]].map((c) => (c && typeof c === "object" && "f" in c ? c.v : null))))); });
    execFileSync(office!, ["--headless", "--convert-to", "csv:Text - txt - csv (StarCalc):44,34,76,1,,0,false,false,false,false,false,2", "--outdir", dir, ...ps.map((_, i) => join(dir, `p${i}.xlsx`))], { stdio: "ignore", timeout: 170_000 });
    let compared = 0;
    ps.forEach((_, i) => {
      const csv = readFileSync(join(dir, `p${i}-Working.csv`), "utf8").split("\n").map((l) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "")));
      const want = JSON.parse(readFileSync(join(dir, `p${i}.json`), "utf8")) as (number | null)[][];
      want.forEach((w, r) => w.forEach((x, k) => { if (x === null) return; compared++; expect(Math.abs(Number(csv[r]?.[k + 1] ?? NaN) - x), `profile ${i}, ${csv[r]?.[0]}, ${k ? "new" : "old"}: sheet ${csv[r]?.[k + 1]}, engine ${x}`).toBeLessThanOrEqual(1); }));
    });
    expect(compared).toBeGreaterThan(3000);
  }, 180_000);
});

describe("the small zip", () => {
  it("reads back what it writes", async () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    const z = await readZip(writeZip([{ name: "a/b.xml", text: "<a>₹5 &amp; 6</a>" }, { name: "c.txt", text: "" }]), (n) => n.endsWith(".xml"));
    expect([...z]).toEqual([["a/b.xml", "<a>₹5 &amp; 6</a>"]]);
    await expect(readZip(new TextEncoder().encode("not a zip at all, only words"), () => true)).rejects.toThrow();
  });
});
