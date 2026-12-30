/*
  TAX ON A YEAR'S INCOME IN SIXTEEN PLACES, worked out line by line.

  Each country says what goes in (a salary, or income after its own deductions),
  what is counted and what is left out. It is the national answer for one person
  living there all year with one job: enough to compare an offer or plan a move,
  and not a return. India has its own engine (../tax-engine), with both regimes.

  Bands are data with a year and a source. A new year is a new entry, never an
  edit, so an old answer can be worked out again.
*/
export interface Line { label: string; amount: number; how?: string }
export interface PersonalResult { cc: string; name: string; currency: string; year: string; income: number; tax: number; contributions: number; keep: number; rate: number; /** On the next unit earned. */ marginal: number; lines: Line[]; leavesOut: string[]; sources: string[] }
export interface PersonalOption { id: string; label: string; choices: { value: string; label: string }[] }
type Opts = Record<string, string>;
type Work = { tax: number; contributions: number; lines: Line[] };
interface Plan { cc: string; name: string; currency: string; years: string[]; takes: string; options?: PersonalOption[]; leavesOut: string[]; sources: string[]; work: (income: number, year: string, o: Opts) => Work }

type Band = readonly [upTo: number, pct: number];
const INF = Infinity;
export function onBands(x: number, bands: readonly Band[]): number { let t = 0, low = 0; for (const [up, p] of bands) { if (x > low) t += ((Math.min(x, up) - low) * p) / 100; low = up; } return t; }
const r2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => Math.max(0, n);
const between = (x: number, a: number, b: number) => pos(Math.min(x, b) - a);

const US: Record<string, Record<string, { std: number; bands: Band[] }>> = {
  "2026": { single: { std: 16100, bands: [[12400, 10], [50400, 12], [105700, 22], [201775, 24], [256225, 32], [640600, 35], [INF, 37]] }, joint: { std: 32200, bands: [[24800, 10], [100800, 12], [211400, 22], [403550, 24], [512450, 32], [768700, 35], [INF, 37]] } },
  "2027": { single: { std: 16600, bands: [[12800, 10], [52025, 12], [109125, 22], [208325, 24], [264550, 32], [661375, 35], [INF, 37]] }, joint: { std: 33200, bands: [[25600, 10], [104050, 12], [218250, 22], [416650, 24], [529100, 32], [793650, 35], [INF, 37]] } },
};
const CA: Record<string, { bands: Band[]; bpa: [number, number, number, number]; cpp: number; ympe: number; yampe: number; ei: number; mie: number }> = {
  "2026": { bands: [[58523, 14], [117045, 20.5], [181440, 26], [258482, 29], [INF, 33]], bpa: [16452, 14829, 181440, 258482], cpp: 5.95, ympe: 74600, yampe: 85000, ei: 1.63, mie: 68900 },
  "2027": { bands: [[60044, 14], [120088, 20.5], [186157, 26], [265203, 29], [INF, 33]], bpa: [16879, 15214, 186157, 265203], cpp: 5.75, ympe: 76700, yampe: 87400, ei: 1.64, mie: 70800 },
};
const IE: Record<string, { cut: [number, number]; credit: number; usc: Band[]; prsi: number; prsiHow: string }> = {
  "2026": { cut: [44000, 53000], credit: 2000, usc: [[12012, 0.5], [28700, 2], [70044, 3], [INF, 8]], prsi: (4.2 * 9 + 4.35 * 3) / 12, prsiHow: "4.2% to September and 4.35% from October, on pay spread evenly" },
  "2027": { cut: [46500, 55500], credit: 2125, usc: [[12012, 0.5], [30300, 2], [70044, 3], [INF, 8]], prsi: (4.35 * 9 + 4.5 * 3) / 12, prsiHow: "4.35% to September and 4.5% from October, on pay spread evenly" },
};
/** § 32a EStG, 2026. Income is rounded down to the euro, and so is the tax. */
export function germanTax(zvE: number): number {
  const x = Math.floor(zvE);
  if (x <= 12348) return 0;
  if (x <= 17799) { const y = (x - 12348) / 10000; return Math.floor((914.51 * y + 1400) * y); }
  if (x <= 69878) { const z = (x - 17799) / 10000; return Math.floor((173.1 * z + 2397) * z + 1034.87); }
  return Math.floor(x <= 277825 ? 0.42 * x - 11135.63 : 0.45 * x - 19470.38);
}
const FR_BANDS: Band[] = [[11600, 0], [29579, 11], [84577, 30], [181917, 41], [INF, 45]];
const SCOT: Band[] = [[3967, 19], [16956, 20], [31092, 21], [62430, 42], [125140, 45], [INF, 48]];
const single: PersonalOption = { id: "status", label: "Filing as", choices: [{ value: "single", label: "Single" }, { value: "joint", label: "Married, one income" }] };
const PWC = (c: string) => `https://taxsummaries.pwc.com/${c}/individual/taxes-on-personal-income`;

const PLANS: Plan[] = [
  { cc: "US", name: "United States (federal)", currency: "USD", years: ["2027", "2026"], takes: "Salary before tax", options: [{ ...single, choices: [single.choices[0]!, { value: "joint", label: "Married filing jointly" }] }],
    leavesOut: ["State and city income tax", "Social Security and Medicare", "Credits, retirement contributions and itemised deductions"], sources: ["https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts", "https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill"],
    work: (g, y, o) => { const p = US[y]![o.status === "joint" ? "joint" : "single"]!, t = pos(g - p.std), tax = onBands(t, p.bands); return { tax, contributions: 0, lines: [{ label: "Standard deduction", amount: -Math.min(g, p.std) }, { label: "Taxable income", amount: t }, { label: "Federal income tax", amount: tax }] }; } },
  { cc: "GB", name: "United Kingdom", currency: "GBP", years: ["2026-27"], takes: "Salary before tax", options: [{ id: "where", label: "Living in", choices: [{ value: "ruk", label: "England, Wales or Northern Ireland" }, { value: "scot", label: "Scotland" }] }],
    leavesOut: ["Student loan and pension deductions", "Marriage allowance", "Savings and dividends"], sources: ["https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances", "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027"],
    work: (g, _y, o) => { const pa = pos(12570 - Math.floor(pos(g - 100000) / 2)), t = pos(g - pa), tax = onBands(t, o.where === "scot" ? SCOT : [[37700, 20], [125140, 40], [INF, 45]]), ni = between(g, 12570, 50270) * 0.08 + pos(g - 50270) * 0.02;
      return { tax, contributions: ni, lines: [{ label: "Personal allowance", amount: -Math.min(g, pa), ...(g > 100000 ? { how: "Falls by £1 for every £2 above £100,000" } : {}) }, { label: "Taxable income", amount: t }, { label: "Income tax", amount: tax }, { label: "National Insurance", amount: ni, how: "8% from £12,570 to £50,270, then 2%" }] }; } },
  { cc: "CA", name: "Canada (federal)", currency: "CAD", years: ["2027", "2026"], takes: "Salary before tax", leavesOut: ["Provincial or territorial income tax, which is large", "The Canada employment amount and other credits", "Quebec, which has its own pension plan and a federal abatement"], sources: ["https://bbatax.ca/canadian-tax-rates-and-limits/", "https://www.brooksidecpa.ca/posts/tax-brackets-2027-canada"],
    work: (g, y) => { const p = CA[y]!, pens = between(g, 3500, p.ympe), cpp = (pens * p.cpp) / 100, cpp2 = between(g, p.ympe, p.yampe) * 0.04, ei = (Math.min(g, p.mie) * p.ei) / 100, extra = pens * 0.01 + cpp2, t = pos(g - extra);
      const [hi, lo, from, to] = p.bpa, bpa = t <= from ? hi : t >= to ? lo : hi - ((hi - lo) * (t - from)) / (to - from), credit = (bpa + (cpp - pens * 0.01) + ei) * 0.14, tax = pos(onBands(t, p.bands) - credit);
      return { tax, contributions: cpp + cpp2 + ei, lines: [{ label: "Taxable income", amount: t, how: "After the part of CPP that is a deduction" }, { label: "Tax on the bands", amount: onBands(t, p.bands) }, { label: "Credits", amount: -Math.min(credit, onBands(t, p.bands)), how: "14% of the basic personal amount, CPP and EI" }, { label: "Federal income tax", amount: tax }, { label: "CPP", amount: cpp + cpp2 }, { label: "Employment Insurance", amount: ei }] }; } },
  { cc: "AU", name: "Australia", currency: "AUD", years: ["2026-27", "2027-28"], takes: "Taxable income", leavesOut: ["Medicare levy surcharge", "Study loan repayments", "Offsets other than the low income tax offset"], sources: ["https://duguid.com.au/rates/individual-income-tax/", "https://opentaxcalculator.com/au/tax-brackets"],
    work: (g, y) => { const tax0 = onBands(g, [[18200, 0], [45000, y === "2027-28" ? 14 : 15], [135000, 30], [190000, 37], [INF, 45]]), lito = g <= 37500 ? 700 : g <= 45000 ? 700 - (g - 37500) * 0.05 : pos(325 - (g - 45000) * 0.015), tax = pos(tax0 - lito), med = Math.min(g * 0.02, pos(g - 28011) * 0.1);
      return { tax, contributions: med, lines: [{ label: "Tax on the bands", amount: tax0 }, { label: "Low income tax offset", amount: -Math.min(lito, tax0) }, { label: "Income tax", amount: tax }, { label: "Medicare levy", amount: med, how: "2%, less at low incomes" }] }; } },
  { cc: "NZ", name: "New Zealand", currency: "NZD", years: ["2026-27"], takes: "Salary before tax", leavesOut: ["KiwiSaver and student loan deductions", "The independent earner tax credit"], sources: ["https://nztax.tools/tax-rates/", "https://opentaxcalculator.com/nz/tax-rates"],
    work: (g) => { const tax = onBands(g, [[15600, 10.5], [53500, 17.5], [78100, 30], [180000, 33], [INF, 39]]), acc = Math.min(g, 156641) * 0.0175; return { tax, contributions: acc, lines: [{ label: "Income tax", amount: tax, how: "No tax-free amount" }, { label: "ACC earners' levy", amount: acc, how: "1.75%, up to 156,641" }] }; } },
  { cc: "IE", name: "Ireland", currency: "EUR", years: ["2027", "2026"], takes: "Salary before tax", options: [single], leavesOut: ["Pension contributions", "Reduced USC for people over 70 or with a medical card"], sources: ["https://kpmg.com/ie/en/insights/tax/budget-2026/tables.html", "https://www.irishtaxhub.ie/blog/irish-income-tax-bands-usc-rates-what-you-will-pay"],
    work: (g, y, o) => { const p = IE[y]!, joint = o.status === "joint", cut = p.cut[joint ? 1 : 0], credits = p.credit * (joint ? 3 : 2), gross = onBands(g, [[cut, 20], [INF, 40]]), tax = pos(gross - credits), usc = g <= 13000 ? 0 : onBands(g, p.usc), prsi = g <= 352 * 52 ? 0 : (g * p.prsi) / 100;
      return { tax, contributions: usc + prsi, lines: [{ label: "Tax at 20% and 40%", amount: gross }, { label: "Tax credits", amount: -Math.min(credits, gross) }, { label: "Income tax", amount: tax }, { label: "Universal Social Charge", amount: usc }, { label: "PRSI", amount: prsi, how: p.prsiHow }] }; } },
  { cc: "DE", name: "Germany", currency: "EUR", years: ["2026"], takes: "Taxable income (zvE), after deductions", options: [{ ...single, choices: [{ value: "single", label: "Single" }, { value: "joint", label: "Married, assessed together" }] }], leavesOut: ["Health, pension, care and unemployment insurance, which are large", "Church tax", "Child allowances"], sources: ["https://fixrechner.de/einkommensteuer-rechner/", "https://rechnercheck.de/rechner/einkommensteuer/"],
    work: (g, _y, o) => { const k = o.status === "joint" ? 2 : 1, tax = germanTax(g / k) * k, free = 20350 * k, soli = tax <= free ? 0 : r2(Math.min(tax * 0.055, (tax - free) * 0.119)); return { tax: tax + soli, contributions: 0, lines: [{ label: "Income tax (§ 32a EStG)", amount: tax }, { label: "Solidarity surcharge", amount: soli, how: `None until the tax passes €${free.toLocaleString("en-GB")}` }] }; } },
  { cc: "FR", name: "France", currency: "EUR", years: ["2026 (income of 2025)"], takes: "Net taxable income of the household", options: [{ id: "parts", label: "Household shares", choices: [{ value: "1", label: "1: single" }, { value: "2", label: "2: couple" }, { value: "2.5", label: "2.5: couple, 1 child" }, { value: "3", label: "3: couple, 2 children" }, { value: "4", label: "4: couple, 3 children" }] }], leavesOut: ["The cap on what children can save", "The reduction for small amounts of tax (décote)", "Social charges, and the surtax above €250,000"], sources: ["https://www.service-public.gouv.fr/particuliers/vosdroits/F1419"],
    work: (g, _y, o) => { const k = [1, 2, 2.5, 3, 4].includes(+o.parts!) ? +o.parts! : 1, tax = onBands(g / k, FR_BANDS) * k; return { tax, contributions: 0, lines: [{ label: "Income for each share", amount: g / k }, { label: "Income tax", amount: tax, how: `The bands on one share, times ${k}` }] }; } },
  { cc: "SG", name: "Singapore", currency: "SGD", years: ["Assessment 2026"], takes: "Chargeable income, after reliefs", leavesOut: ["CPF contributions", "Personal reliefs, which reduce the income you enter", "One-off rebates"], sources: [PWC("singapore")],
    work: (g) => { const tax = onBands(g, [[20000, 0], [30000, 2], [40000, 3.5], [80000, 7], [120000, 11.5], [160000, 15], [200000, 18], [240000, 19], [280000, 19.5], [320000, 20], [500000, 22], [1000000, 23], [INF, 24]]); return { tax, contributions: 0, lines: [{ label: "Income tax", amount: tax, how: "Resident rates" }] }; } },
  { cc: "HK", name: "Hong Kong", currency: "HKD", years: ["2026/27"], takes: "Salary before tax", options: [{ ...single, choices: [{ value: "single", label: "Single" }, { value: "joint", label: "Married, one income" }] }], leavesOut: ["MPF contributions, which also reduce the tax a little", "Child, parent and other allowances"], sources: ["https://pkf-hk.com/media/pqxe3xk4/2026-27-hk-budget-summary.pdf"],
    work: (g, _y, o) => { const al = o.status === "joint" ? 290000 : 145000, prog = onBands(pos(g - al), [[50000, 2], [100000, 6], [150000, 10], [200000, 14], [INF, 17]]), std = onBands(g, [[5000000, 15], [INF, 16]]), tax = Math.min(prog, std); return { tax, contributions: 0, lines: [{ label: "Allowance", amount: -Math.min(al, g) }, { label: "At the rising rates", amount: prog }, { label: "At the standard rate", amount: std, how: "15% with no allowance, 16% above 5 million" }, { label: "Salaries tax, the lower of the two", amount: tax }] }; } },
  { cc: "MY", name: "Malaysia", currency: "MYR", years: ["Assessment 2026"], takes: "Chargeable income, after reliefs", leavesOut: ["EPF and SOCSO", "Reliefs, which reduce the income you enter: 9,000 for yourself"], sources: ["https://jomeinvoice.my/article/income-tax-rates-malaysia-ya-2026/", "https://payrollcalculator.my/income-tax-calculator/"],
    work: (g) => { const t = onBands(g, [[5000, 0], [20000, 1], [35000, 3], [50000, 6], [70000, 11], [100000, 19], [400000, 25], [600000, 26], [2000000, 28], [INF, 30]]), reb = g <= 35000 ? Math.min(400, t) : 0; return { tax: t - reb, contributions: 0, lines: [{ label: "Tax on the bands", amount: t }, ...(reb ? [{ label: "Rebate", amount: -reb, how: "For chargeable income up to 35,000" }] : []), { label: "Income tax", amount: t - reb }] }; } },
  { cc: "ZA", name: "South Africa", currency: "ZAR", years: ["2027 (March 2026 to February 2027)"], takes: "Taxable income", options: [{ id: "age", label: "Age", choices: [{ value: "u65", label: "Under 65" }, { value: "65", label: "65 to 74" }, { value: "75", label: "75 or over" }] }], leavesOut: ["UIF", "Medical scheme credits"], sources: [PWC("south-africa"), "https://taxsummaries.pwc.com/south-africa/individual/other-tax-credits-and-incentives"],
    work: (g, _y, o) => { const t = onBands(g, [[245100, 18], [383100, 26], [530200, 31], [695800, 36], [887000, 39], [1878600, 41], [INF, 45]]), reb = 17820 + (o.age === "65" || o.age === "75" ? 9765 : 0) + (o.age === "75" ? 3249 : 0), tax = pos(t - reb); return { tax, contributions: 0, lines: [{ label: "Tax on the bands", amount: t }, { label: "Rebate", amount: -Math.min(reb, t) }, { label: "Income tax", amount: tax }] }; } },
  { cc: "JP", name: "Japan", currency: "JPY", years: ["2026"], takes: "Taxable income, after deductions", leavesOut: ["Social insurance", "The employment income deduction and personal deductions, which reduce the income you enter"], sources: [PWC("japan")],
    work: (g) => { const x = Math.floor(g / 1000) * 1000, t = onBands(x, [[1950000, 5], [3300000, 10], [6950000, 20], [9000000, 23], [18000000, 33], [40000000, 40], [INF, 45]]), s = t * 0.021, l = x * 0.1; return { tax: t + s + l, contributions: 0, lines: [{ label: "National income tax", amount: t }, { label: "Reconstruction surtax", amount: s, how: "2.1% of the national tax" }, { label: "Local inhabitant's tax", amount: l, how: "About 10%" }] }; } },
  ...([["AE", "United Arab Emirates", "AED"], ["SA", "Saudi Arabia", "SAR"], ["QA", "Qatar", "QAR"]] as const).map(([cc, name, currency]): Plan => ({ cc, name, currency, years: ["2026"], takes: "Salary before tax", leavesOut: ["Social insurance, which applies mainly to nationals", ...(cc === "AE" ? ["9% corporate tax on business income above AED 375,000, once turnover passes the line for individuals"] : [])], sources: ["https://taxsummaries.pwc.com/quick-charts/personal-income-tax-pit-rates"], work: () => ({ tax: 0, contributions: 0, lines: [{ label: "Income tax on salary", amount: 0, how: "There is none" }] }) })),
];
export const PERSONAL_COUNTRIES: readonly { cc: string; name: string; currency: string; years: string[]; takes: string; options: PersonalOption[] }[] = PLANS.map((p) => ({ cc: p.cc, name: p.name, currency: p.currency, years: p.years, takes: p.takes, options: p.options ?? [] }));

export function personalTax(cc: string, income: number, year?: string, opts: Opts = {}): PersonalResult | { error: string } {
  const p = PLANS.find((x) => x.cc === cc.toUpperCase());
  if (!p) return { error: "We do not work out personal tax for that country yet." };
  if (!Number.isFinite(income) || income < 0 || income > 1e12) return { error: "Enter the income as a number." };
  const y = year && p.years.includes(year) ? year : p.years[0]!;
  const a = p.work(income, y, opts), step = Math.max(100, income / 1000), b = p.work(income + step, y, opts);
  const out = a.tax + a.contributions;
  return {
    cc: p.cc, name: p.name, currency: p.currency, year: y, income, tax: r2(a.tax), contributions: r2(a.contributions), keep: r2(income - out),
    rate: income ? r2((out / income) * 100) : 0, marginal: Math.round(((b.tax + b.contributions - out) / step) * 1000) / 10,
    lines: a.lines.map((l) => ({ ...l, amount: r2(l.amount) })), leavesOut: p.leavesOut, sources: p.sources,
  };
}
