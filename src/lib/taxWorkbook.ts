/**
 * THE WHOLE TAX WORKING AS AN EXCEL FILE WITH LIVE FORMULAS.
 *
 * A PDF says what the tax is. A reviewer wants to change one number and watch
 * the rest move, and to see which cell a figure came from. Every cell below the
 * inputs is a formula, both regimes side by side, and each carries the answer
 * the engine worked out, so the file is right even before Excel recalculates.
 * tests/tax-workbook.test.ts recalculates the formulas and compares them with
 * the engine over a spread of profiles.
 */
import { computeBoth } from "./tax-engine";
import type { TaxProfile } from "./tax-engine/types";
import { workbook, type Cell, type Sheet } from "./files/office";

type F = (r: "old" | "new") => string;

export function taxSheets(p: TaxProfile): Sheet[] {
  const both = computeBoth(p), s = p.salary, cg = p.capitalGains, o = p.otherSources, d = p.deductions;
  const yes = (b: boolean | undefined) => (b ? 1 : 0);

  /* ── Inputs ── */
  const I: Record<string, string> = {}, input: Cell[][] = [[{ v: `Income-tax working${p.name ? `: ${p.name}` : ""}`, style: "title" }], [{ v: "FY 2025-26 (AY 2026-27). Change a yellow cell and everything on the next sheet follows.", style: "note" }], []];
  const head = (t: string) => { input.push([], [{ v: t, style: "head" }, { v: "", style: "head" }, { v: "", style: "head" }]); };
  const put = (key: string, label: string, v: number, note = "") => { input.push([label, { v, style: "input" }, note ? { v: note, style: "note" } : null]); I[key] = `Inputs!$B$${input.length}`; };
  head("About you");
  put("AGE", "Age", p.age); put("RES", "Resident in India (1 for yes, 0 for no)", yes(p.residentialStatus === "resident"));
  head("Salary");
  put("GROSS", "Gross salary", s?.grossSalary ?? 0, "Before any exemption"); put("BASIC", "Basic pay and DA", s?.basicPlusDA ?? 0); put("HRA", "HRA received", s?.hraReceived ?? 0); put("RENT", "Rent paid", s?.rentPaid ?? 0);
  put("METRO", "Lives in Delhi, Mumbai, Kolkata or Chennai (1 or 0)", yes(s?.isMetroCity)); put("NPS", "Employer's NPS contribution", s?.employerNpsContribution ?? 0); put("PT", "Professional tax", s?.professionalTax ?? 0);
  head("House property");
  put("SOP", "Interest on the loan for the home you live in", p.houseProperties.filter((h) => h.use === "self-occupied").reduce((n, h) => n + h.homeLoanInterest, 0));
  const let_ = p.houseProperties.filter((h) => h.use !== "self-occupied"), rents: string[] = [];
  (let_.length ? let_ : [{ annualRent: 0, municipalTaxes: 0, homeLoanInterest: 0 }]).forEach((h, i) => { put(`LR${i}`, `Let-out property ${i + 1}: rent for the year`, h.annualRent); put(`LT${i}`, `Let-out property ${i + 1}: municipal tax paid`, h.municipalTaxes); put(`LI${i}`, `Let-out property ${i + 1}: loan interest`, h.homeLoanInterest); rents.push(`0.7*MAX(0,${I[`LR${i}`]}-${I[`LT${i}`]})-${I[`LI${i}`]}`); });
  head("Capital gains, business and other income");
  put("ST", "Short-term gains on listed shares and equity funds", cg?.stcg111A ?? 0, "s.111A, 20%"); put("STO", "Other short-term gains", cg?.stcgOther ?? 0, "At slab rates"); put("LTA", "Long-term gains on listed shares and equity funds", cg?.ltcg112A ?? 0, "s.112A, 12.5% above 1,25,000"); put("LTO", "Other long-term gains", cg?.ltcgOther ?? 0, "s.112, 12.5%");
  put("BIZ", "Business or profession, net", p.business?.netIncome ?? 0); put("SB", "Savings account interest", o?.savingsInterest ?? 0); put("FD", "Deposit and other interest", o?.fdInterest ?? 0); put("DIV", "Dividends", o?.dividends ?? 0); put("FP", "Family pension", o?.familyPension ?? 0); put("OTH", "Anything else", o?.other ?? 0);
  head("Deductions, as claimed");
  put("C80", "80C", d.section80C, "Limit 1,50,000"); put("B1", "80CCD(1B), your own NPS", d.section80CCD1B, "Limit 50,000"); put("DS", "80D, yourself and family", d.section80D_selfFamily); put("DP", "80D, parents", d.section80D_parents); put("PSR", "Parents are 60 or older (1 or 0)", yes(d.parentsAreSenior)); put("E80", "80E, education loan interest", d.section80E); put("G80", "80G, donations", d.section80G);
  head("Tax already paid"); put("PAID", "TDS, TCS, advance and self-assessment tax", p.taxesPaid);

  /* ── Working ── */
  const W: Cell[][] = [["", { v: "Old regime", style: "head" }, { v: "New regime", style: "head" }, { v: "How", style: "head" }]], at: Record<string, number> = {};
  const ref = (k: string, r: "old" | "new") => `${r === "old" ? "B" : "C"}${at[k]}`;
  const row = (k: string, label: string, f: F, val: [number, number], how = "", bold = false) => {
    W.push([bold ? { v: label, style: "bold" } : label, { f: f("old"), v: val[0], ...(bold ? { style: "bold" as const } : {}) }, { f: f("new"), v: val[1], ...(bold ? { style: "bold" as const } : {}) }, how ? { v: how, style: "note" } : null]); at[k] = W.length;
  };
  const section = (t: string) => { W.push([], [{ v: t, style: "head" }, { v: "", style: "head" }, { v: "", style: "head" }, { v: "", style: "head" }]); };
  const pick = (a: string, b: string): F => (r) => (r === "old" ? a : b), A = both.old, B = both.new, v = (f: (c: typeof A) => number): [number, number] => [f(A), f(B)];

  section("Salary");
  row("gross", "Gross salary", () => I.GROSS, [s?.grossSalary ?? 0, s?.grossSalary ?? 0]);
  row("hra", "Less HRA exempt", pick(`IF(OR(${I.HRA}<=0,${I.RENT}<=0,${I.GROSS}<=0),0,MAX(0,MIN(${I.HRA},${I.RENT}-0.1*${I.BASIC},IF(${I.METRO}=1,0.5,0.4)*${I.BASIC})))`, "0"), v((c) => c.salaryExemptions.hraExempt), "Least of HRA received, rent less 10% of basic, and 50% or 40% of basic");
  row("std", "Less standard deduction", (r) => `IF(${I.GROSS}<=0,0,MIN(${I.GROSS}-${ref("hra", r)},${r === "old" ? 50000 : 75000}))`, v((c) => c.salaryExemptions.standardDeduction));
  row("pt", "Less professional tax", pick(`IF(${I.GROSS}<=0,0,MIN(${I.PT},2500))`, "0"), v((c) => c.salaryExemptions.professionalTax));
  row("sal", "Income from salary", (r) => `MAX(0,${ref("gross", r)}-${ref("hra", r)}-${ref("std", r)}-${ref("pt", r)})`, v((c) => c.heads.salary), "", true);
  section("Other income");
  const letSum = `(${rents.join("+")})`;
  row("hp", "House property", pick(`IF(${letSum}-MIN(${I.SOP},200000)<0,-MIN(-(${letSum}-MIN(${I.SOP},200000)),200000),${letSum}-MIN(${I.SOP},200000))`, `MAX(0,${letSum})`), v((c) => c.heads.houseProperty), "30% off rent after municipal tax, then interest. Loss up to 2,00,000 set off in the old regime only");
  row("cg", "Capital gains", () => `${I.ST}+${I.STO}+${I.LTA}+${I.LTO}`, v((c) => c.heads.capitalGains));
  row("biz", "Business or profession", () => I.BIZ, v((c) => c.heads.business));
  row("os", "Interest, dividends and other", (r) => `MAX(0,${I.SB}+${I.FD}+${I.DIV}+${I.OTH}+${I.FP}-MIN(${I.FP}/3,${r === "old" ? 15000 : 25000}))`, v((c) => c.heads.otherSources), "One third of family pension is deducted, up to the limit");
  row("gti", "Gross total income", (r) => `MAX(0,${["sal", "hp", "cg", "biz", "os"].map((k) => ref(k, r)).join("+")})`, v((c) => c.grossTotalIncome), "", true);
  section("Deductions");
  const ded = (c: typeof A, k: string) => c.deductionsAllowed[k] ?? 0;
  row("nps", "80CCD(2), employer's NPS", (r) => `MIN(${I.NPS},${r === "old" ? 0.1 : 0.14}*${I.BASIC})`, v((c) => ded(c, "80CCD(2)")), "10% of basic in the old regime, 14% in the new");
  row("c", "80C", pick(`MIN(${I.C80},150000)`, "0"), v((c) => ded(c, "80C"))); row("b", "80CCD(1B)", pick(`MIN(${I.B1},50000)`, "0"), v((c) => ded(c, "80CCD(1B)")));
  row("dd", "80D", pick(`MIN(${I.DS},IF(${I.AGE}>=60,50000,25000))+MIN(${I.DP},IF(${I.PSR}=1,50000,25000))`, "0"), v((c) => ded(c, "80D")));
  row("eg", "80E and 80G", pick(`MAX(0,${I.E80})+MAX(0,${I.G80})`, "0"), v((c) => ded(c, "80E") + ded(c, "80G")));
  row("tt", "80TTA, or 80TTB from age 60", pick(`IF(${I.AGE}>=60,MIN(${I.SB}+${I.FD},50000),MIN(${I.SB},10000))`, "0"), v((c) => ded(c, "80TTA") + ded(c, "80TTB")));
  row("exa", "Long-term equity gains taxed at nil", () => `MIN(${I.LTA},125000)`, [Math.min(cg?.ltcg112A ?? 0, 125_000), Math.min(cg?.ltcg112A ?? 0, 125_000)], "s.112A. Kept out of the slabs");
  const lta = Math.max(0, (cg?.ltcg112A ?? 0) - 125_000), sg = (cg?.stcg111A ?? 0) + lta + (cg?.ltcgOther ?? 0);
  row("sg", "Gains taxed at special rates", () => `${I.ST}+MAX(0,${I.LTA}-125000)+${I.LTO}`, [sg, sg]);
  row("via", "Deductions allowed", (r) => `MIN(${["nps", "c", "b", "dd", "eg", "tt"].map((k) => ref(k, r)).join("+")},MAX(0,${ref("gti", r)}-${ref("sg", r)}-${ref("exa", r)}))`, v((c) => c.totalDeductions), "Cannot be set against gains taxed at special rates", true);
  row("ti", "Total income", (r) => `ROUND(MAX(0,${ref("gti", r)}-${ref("via", r)})/10,0)*10`, v((c) => c.totalIncome), "Rounded to the nearest 10, s.288A", true);
  row("ni", "Taxed at slab rates", (r) => `MAX(0,${ref("ti", r)}-${ref("sg", r)}-${ref("exa", r)})`, v((c) => c.normalIncome));
  section("Tax");
  const base = `IF(${I.AGE}>=80,500000,IF(${I.AGE}>=60,300000,250000))`;
  const slabOld = (x: string) => `MAX(0,MIN(${x},500000)-${base})*0.05+MAX(0,MIN(${x},1000000)-500000)*0.2+MAX(0,${x}-1000000)*0.3`;
  const slabNew = (x: string) => `SUMPRODUCT((${x}>{400000;800000;1200000;1600000;2000000;2400000})*(${x}-{400000;800000;1200000;1600000;2000000;2400000})*0.05)`;
  const slab = (r: "old" | "new", x: string) => (r === "old" ? slabOld(x) : slabNew(x));
  row("st", "Tax at slab rates", (r) => slab(r, ref("ni", r)), v((c) => c.slabLines.reduce((n, l) => n + l.tax, 0)), "Old: 5%, 20%, 30%. New: 5% more for each 4 lakh from 4 lakh to 24 lakh");
  row("sf", "Unused basic exemption, set against gains", (r) => `IF(${I.RES}=1,MAX(0,${r === "old" ? base : "400000"}-${ref("ni", r)}),0)`, v((c) => (p.residentialStatus === "resident" ? Math.max(0, (c.regime === "new" ? 400_000 : p.age >= 80 ? 500_000 : p.age >= 60 ? 300_000 : 250_000) - c.normalIncome) : 0)), "Residents only");
  row("t2", "Tax on other long-term gains", (r) => `MAX(0,${I.LTO}-${ref("sf", r)})*0.125`, v((c) => c.specialRateTax.ltcgOther.tax));
  row("t3", "Tax on long-term equity gains", (r) => `MAX(0,MAX(0,${I.LTA}-125000)-MAX(0,${ref("sf", r)}-${I.LTO}))*0.125`, v((c) => c.specialRateTax.ltcg112A.tax));
  row("t4", "Tax on short-term equity gains", (r) => `MAX(0,${I.ST}-MAX(0,${ref("sf", r)}-${I.LTO}-MAX(0,${I.LTA}-125000)))*0.2`, v((c) => c.specialRateTax.stcg111A.tax));
  const sp = (r: "old" | "new") => `(${ref("t2", r)}+${ref("t3", r)}+${ref("t4", r)})`;
  row("rb", "Less rebate, s.87A", (r) => (r === "old" ? `IF(AND(${I.RES}=1,${ref("ti", r)}<=500000),MAX(0,MIN(12500,${ref("st", r)}+${sp(r)}-${ref("t3", r)})),0)` : `IF(AND(${I.RES}=1,${ref("ti", r)}<=1200000),MIN(60000,${ref("st", r)}),0)`), v((c) => c.rebate87A), "Total income up to 5 lakh (old) or 12 lakh (new)");
  row("mr", "Less marginal relief just above 12 lakh", (r) => (r === "old" ? "0" : `IF(AND(${I.RES}=1,${ref("ti", r)}>1200000,${ref("ni", r)}>1200000,${ref("st", r)}>${ref("ti", r)}-1200000),${ref("st", r)}-(${ref("ti", r)}-1200000),0)`), v((c) => c.rebateMarginalRelief));
  const spv = (c: typeof A) => c.specialRateTax.ltcgOther.tax + c.specialRateTax.ltcg112A.tax + c.specialRateTax.stcg111A.tax, aft = (c: typeof A) => Math.max(0, c.slabLines.reduce((n, l) => n + l.tax, 0) + spv(c) - c.rebate87A - c.rebateMarginalRelief);
  row("af", "Tax after rebate", (r) => `MAX(0,${ref("st", r)}+${sp(r)}-${ref("rb", r)}-${ref("mr", r)})`, v(aft), "", true);
  const pct = (r: "old" | "new", x: string) => (r === "old" ? `IF(${x}>50000000,0.37,IF(${x}>20000000,0.25,IF(${x}>10000000,0.15,IF(${x}>5000000,0.1,0))))` : `IF(${x}>20000000,0.25,IF(${x}>10000000,0.15,IF(${x}>5000000,0.1,0)))`);
  const thr = (r: "old" | "new", x: string) => (r === "old" ? `IF(${x}>50000000,50000000,IF(${x}>20000000,20000000,IF(${x}>10000000,10000000,5000000)))` : `IF(${x}>20000000,20000000,IF(${x}>10000000,10000000,5000000))`);
  row("sc", "Surcharge", (r) => `(${ref("af", r)}-MIN(${sp(r)},${ref("af", r)}))*${pct(r, ref("ti", r))}+MIN(${sp(r)},${ref("af", r)})*MIN(0.15,${pct(r, ref("ti", r))})`, v((c) => c.surcharge), "From 50 lakh. Not more than 15% on gains");
  row("th", "Surcharge step just crossed", (r) => thr(r, ref("ti", r)), v((c) => [50_000_000, 20_000_000, 10_000_000].find((t) => (t < 50_000_000 || c.regime === "old") && c.totalIncome > t) ?? 5_000_000));
  row("sr", "Less marginal relief on surcharge", (r) => {
    const T = ref("th", r), n = `MAX(0,${ref("ni", r)}-(${ref("ti", r)}-${T}))`, gains = `MIN(${sp(r)},${ref("af", r)})`, low = pct(r, T);
    return `IF(${ref("sc", r)}<=0,0,MAX(0,${ref("af", r)}+${ref("sc", r)}-((${slab(r, n)})*(1+${low})+${gains}*(1+MIN(0.15,${low}))+${ref("ti", r)}-${T})))`;
  }, v((c) => c.surchargeMarginalRelief), "Tax and surcharge cannot rise by more than the income above the step");
  row("cs", "Health and education cess, 4%", (r) => `0.04*MAX(0,${ref("af", r)}+${ref("sc", r)}-${ref("sr", r)})`, v((c) => c.cess));
  row("tt2", "Tax for the year", (r) => `ROUND(MAX(0,${ref("af", r)}+${ref("sc", r)}-${ref("sr", r)})+${ref("cs", r)},0)`, v((c) => c.totalTaxLiability), "", true);
  row("pd", "Less tax already paid", () => I.PAID, [p.taxesPaid, p.taxesPaid]);
  row("np", "To pay (a minus is a refund)", (r) => `${ref("tt2", r)}-${ref("pd", r)}`, v((c) => c.netPayable), "", true);
  W.push([], [{ v: "Lower tax", style: "bold" }, { v: both.recommended === "new" ? "New regime" : "Old regime", style: "check" }, both.savings, { v: "Saved by choosing it, on the figures this file was made with", style: "note" }]);

  const notes: Cell[][] = [[{ v: "Read this first", style: "title" }], [], ["Every figure on the Working sheet is a formula over the Inputs sheet. Nothing is typed in."], ["Law: Income-tax Act, 1961 as amended by the Finance Act, 2025, for FY 2025-26 (AY 2026-27)."],
    ["Not covered: foreign income and treaty relief, futures and options as business, alternate minimum tax, clubbing of income, losses brought forward."], ["Surcharge relief assumes the income above the step is taxed at slab rates."], ["This is a working paper to review and sign off, not advice."], [],
    [{ v: "Notes on these figures", style: "bold" }], ...[...new Set([...A.notes.map((n) => `Old regime: ${n}`), ...B.notes.map((n) => `New regime: ${n}`)])].map((n) => [n])];
  return [{ name: "Inputs", widths: [58, 18, 34], rows: input, freeze: 2 }, { name: "Working", widths: [44, 18, 18, 70], rows: W, freeze: 1 }, { name: "Notes", widths: [110], rows: notes }];
}

export const taxWorkbook = (p: TaxProfile): Uint8Array => workbook(taxSheets(p));
