/**
 * Batch 36 — the professional suite catalog. Single source of truth for
 * what exists, who it's for, and which plan unlocks it. Everything is
 * VISIBLE to everyone; execution is gated by entitlements.
 */
export type Segment = "student" | "practitioner" | "firm";
export type Tier = "free" | "pro" | "business";

export interface ProTool {
  id: string;
  title: string;
  desc: string;
  href: string;
  segment: Segment;
  tier: Tier;
  icon: string;
}

export const SEGMENT_META: Record<Segment, { title: string; tagline: string }> = {
  student: {
    title: "Law students",
    tagline: "Learn the Income-tax Act the way it actually computes — free forever.",
  },
  practitioner: {
    title: "Lawyers & practitioners",
    tagline: "The calculations you redo for every client, done once and done right.",
  },
  firm: {
    title: "Firms & advanced",
    tagline: "Run your whole client book through the engine.",
  },
};

export const PRO_TOOLS: ProTool[] = [
  {
    id: "import", title: "Form 16 & AIS Import", icon: "📥",
    desc: "Paste your Form 16 or AIS and TaxSense reads every number — salary, HRA, 80C/80D/NPS, interest, capital gains — so you review instead of type. Nothing stored.",
    href: "/tools/import", segment: "practitioner", tier: "free",
  },
  {
    id: "return-check", title: "Return Check", icon: "🔎",
    desc: "Your return against the AIS, Form 26AS and Form 16 before it goes in: what was reported and is missing, TDS not claimed, the line behind each figure, and an Excel working.",
    href: "/tools/return-check", segment: "practitioner", tier: "free",
  },
  {
    id: "tds-check", title: "TDS Check", icon: "🧮",
    desc: "Your list of payments checked before the quarterly statement: tax cut short, limits crossed, missing PANs, late deposits with interest, and the new payment codes. In Excel.",
    href: "/tools/tds-check", segment: "practitioner", tier: "free",
  },
  {
    id: "capital-gains", title: "Capital Gains from the Broker's File", icon: "📈",
    desc: "The tax P&L from any broker: every sale under its rule, losses set off in order, the tax, what waiting would save, and Schedule 112A in Excel.",
    href: "/tools/capital-gains", segment: "practitioner", tier: "free",
  },
  {
    id: "tds-credit", title: "TDS Credit Match", icon: "🧾",
    desc: "Your TDS receivable against Form 26AS or the AIS, customer by customer: who cut tax and never reported it, what credit is missing, and a letter in Word for each.",
    href: "/tools/tds-credit", segment: "practitioner", tier: "free",
  },
  // ---------- Law students (free) ----------
  {
    id: "filing", title: "ITR Filing Kit", icon: "📋",
    desc: "Which ITR form, the exact documents, the red flags that trigger notices, and a portal-accurate walkthrough — built from YOUR profile.",
    href: "/tools/filing", segment: "practitioner", tier: "free",
  },
  {
    id: "slabs", title: "Slab & Rebate Explorer", icon: "📈",
    desc: "Watch tax curve vs income for both regimes — see the ₹12L 87A cliff and marginal relief with your own eyes.",
    href: "/tools/slabs", segment: "student", tier: "free",
  },
  {
    id: "sections", title: "Section Quick-Reference", icon: "📖",
    desc: "The 24 sections that matter in practice — plain-language holding plus a practitioner's note for each.",
    href: "/tools/sections", segment: "student", tier: "free",
  },
  {
    id: "harvest", title: "LTCG Harvesting Planner", icon: "🌾",
    desc: "The ₹1.25L s.112A exemption is use-it-or-lose-it — compute what to book before 31 March and the 12.5% you avoid.",
    href: "/tools/harvest", segment: "student", tier: "free",
  },
  {
    id: "take-home", title: "In-Hand Salary Calculator", icon: "💸",
    desc: "CTC → honest monthly take-home under both regimes — employer PF, gratuity, employee PF and tax, on the real engine.",
    href: "/tools/take-home", segment: "student", tier: "free",
  },
  {
    id: "rent-receipts", title: "Rent Receipt Generator", icon: "🧾",
    desc: "12 print-ready receipts for the HRA claim in 30 seconds — revenue-stamp and landlord-PAN rules baked in. Nothing leaves your browser.",
    href: "/tools/rent-receipts", segment: "student", tier: "free",
  },
  {
    id: "hra", title: "HRA Exemption Calculator", icon: "🏠",
    desc: "Rule 2A's min-of-three, with the binding limb highlighted — exam answer and client answer in one.",
    href: "/tools/hra", segment: "student", tier: "free",
  },
  {
    id: "quiz", title: "The Tax-Law Quiz", icon: "🎓",
    desc: "12 questions from real practice — 87A, Rule 2A, 44ADA, 234C safe harbour. Every miss teaches the section.",
    href: "/tools/quiz", segment: "student", tier: "free",
  },
  {
    id: "gratuity", title: "Gratuity Calculator", icon: "🎁",
    desc: "The 15/26 formula plus the s.10(10) exemption — least of formula, ₹20L lifetime cap, and amount received.",
    href: "/tools/gratuity", segment: "student", tier: "free",
  },
  {
    id: "80gg", title: "80GG Rent Calculator", icon: "🏘️",
    desc: "No HRA in the salary? The least-of-three 80GG deduction, with the Form 10BA checklist that CPC actually enforces.",
    href: "/tools/80gg", segment: "student", tier: "free",
  },
  {
    id: "glossary", title: "Tax Glossary", icon: "🔤",
    desc: "Every term the Act throws at you, explained like a human.",
    href: "/learn", segment: "student", tier: "free",
  },
  // ---------- Practitioners (Pro) ----------
  {
    id: "playbook", title: "The Tax-Saving Playbook", icon: "🎯",
    desc: "14 legal strategies with real ₹ math — presumptive, depreciation timing, 80JJAA, employer NPS, HUFs — plus engine-verified case studies.",
    href: "/playbook", segment: "practitioner", tier: "free",
  },
  {
    id: "property", title: "Property Sale Tax Planner", icon: "🏘️",
    desc: "12.5% vs grandfathered indexed 20%, then s.54/54F/54EC exemptions — reinvestment, bonds, CGAS — to one final number.",
    href: "/tools/property", segment: "practitioner", tier: "free",
  },
  {
    id: "world", title: "Tax by Country", icon: "🌍",
    desc: "Who charges the VAT when you sell abroad, take-home pay in 16 countries, US sales tax by state, and a check on 45 countries' tax numbers.",
    href: "/tools/world", segment: "practitioner", tier: "free",
  },
  {
    id: "residency", title: "Status & Gifts Desk", icon: "🌏",
    desc: "s.6 residential status (ROR/RNOR/NR) with every day-count relaxation, plus the s.56(2)(x) gift-taxability checker.",
    href: "/tools/residency", segment: "practitioner", tier: "free",
  },
  {
    id: "advance-tax", title: "Advance Tax Planner", icon: "🗓️",
    desc: "The 15/45/75/100 instalment calendar (one-shot 15 March for presumptive), with the 234B/234C rules that punish misses.",
    href: "/tools/advance-tax", segment: "practitioner", tier: "free",
  },
  {
    id: "gst", title: "GST Toolkit", icon: "🛃",
    desc: "Registration thresholds, composition math, GSTR late fees with caps, s.50 interest on cash liability, and the filing calendar.",
    href: "/tools/gst", segment: "practitioner", tier: "free",
  },
  {
    id: "tds-rates", title: "TDS Desk", icon: "📑",
    desc: "AY 2026-27 & TY 2026-27 rates & thresholds (194T + consolidated 2025 Act Sec. 393), 201(1A) interest, 234E fees.",
    href: "/tools/tds-rates", segment: "practitioner", tier: "free",
  },
  {
    id: "audit", title: "Audit & Entity Desk", icon: "⚖️",
    desc: "44AB applicability with every presumptive trap, s.40(b) partner remuneration ceiling, firm tax, 115BAA/BAB comparison.",
    href: "/tools/audit", segment: "practitioner", tier: "free",
  },
  {
    id: "interest", title: "Interest Calculator — 234A/B/C", icon: "⚖️",
    desc: "Late filing, advance-tax default and quarter-wise deferment — Rule 119A rounding, 12%/36% safe harbour, presumptive schedule. The notice-reply workhorse.",
    href: "/tools/interest", segment: "practitioner", tier: "pro",
  },
  {
    id: "breakeven", title: "Regime Breakeven Matrix", icon: "🎯",
    desc: "At what deduction level does the old regime beat the new — across an income grid. Advise in seconds, not spreadsheets.",
    href: "/tools/breakeven", segment: "practitioner", tier: "pro",
  },
  {
    id: "notice-room", title: "Notice Room", icon: "📨",
    desc: "Upload or paste an income-tax or GST notice: when the reply is due, what is wrong on its face, the papers to collect, and the letter to send as a Word file.",
    href: "/tools/notice-room", segment: "practitioner", tier: "free",
  },
  {
    id: "notices", title: "AI Notice Defense & Scrutiny Studio", icon: "🛡️",
    desc: "143(1), 139(9), 148A, 142(1), 245 demand notices — jurisdiction check, authorities to verify, and a structured reply generator.",
    href: "/tools/notices", segment: "practitioner", tier: "pro",
  },
  {
    id: "crypto", title: "Crypto & VDA (115BBH) Tax Shield", icon: "🪙",
    desc: "Section 115BBH flat 30% tax, strict no-loss-setoff rule, Section 194S 1% TDS reconciliation, and auto-generated ITR Schedule VDA.",
    href: "/tools/crypto", segment: "practitioner", tier: "free",
  },
  {
    id: "calendar", title: "Compliance Calendar", icon: "📅",
    desc: "TDS, GST, income tax, PF and company forms for one business, in a live Google, Apple or Outlook calendar that moves when a date is extended.",
    href: "/tools/calendar", segment: "practitioner", tier: "free",
  },
  {
    id: "tds", title: "26AS TDS Reconciliation", icon: "🧾",
    desc: "Paste the 26AS, get every credit extracted, de-duped, totalled by section and matched against the return — without the statement leaving the browser.",
    href: "/tools/tds", segment: "practitioner", tier: "pro",
  },
  {
    id: "ctc", title: "CTC Designer", icon: "🧩",
    desc: "The salary structure to recommend — basic %, HRA and employer NPS optimized jointly.",
    href: "/app", segment: "practitioner", tier: "pro",
  },
  {
    id: "pdfs", title: "Unlimited Filing Summaries", icon: "📄",
    desc: "Branded computation PDFs for every client, every revision — no daily cap.",
    href: "/app", segment: "practitioner", tier: "pro",
  },
  // ---------- Firms (Business) ----------
  {
    id: "clients", title: "Client Workbook", icon: "🗂️",
    desc: "Every client's profile, regime call and liability in one table — open any of them in the workspace and pick up where you left off.",
    href: "/pro/clients", segment: "firm", tier: "business",
  },
  {
    id: "campaigns", title: "Due-Date Board", icon: "🔔",
    desc: "Every filing for every client on one page: tick what is done, and each client is emailed a week and a day before, in your firm's name.",
    href: "/pro/due", segment: "firm", tier: "business",
  },
  {
    id: "forms", title: "All ITR Forms (1-7) Navigator", icon: "📑",
    desc: "Which return form for every entity (ITR-1 through ITR-7), statutory limits, mandatory schedules and draft schemas.",
    href: "/tools/forms", segment: "practitioner", tier: "free",
  },
  {
    id: "corporate-tax", title: "Corporate & MAT Simulator", icon: "🏢",
    desc: "Section 115BAA (22%), 115BAB (15%) vs Normal 25%/30% with 15% MAT u/s 115JB and MAT credit carry-forward.",
    href: "/tools/corporate-tax", segment: "firm", tier: "pro",
  },
  {
    id: "enterprise-tds", title: "Enterprise TDS & 194T Desk", icon: "📊",
    desc: "Form 24Q/26Q/27Q thresholds, Section 194T partner payments, 194H 2% rate, 234E late filing fees, and 206AA non-PAN rates.",
    href: "/tools/enterprise-tds", segment: "firm", tier: "pro",
  },
  {
    id: "act-2025", title: "Income-tax Act 2025 Crosswalk", icon: "📘",
    desc: "1961 Act ↔ Income-tax Act 2025 section translator, Finance Act 2026 marks, and flat 2% LRS TCS calculator.",
    href: "/tools/act-2025", segment: "practitioner", tier: "free",
  },
  {
    id: "bulk-compute", title: "CA Bulk Client Batch Audit", icon: "⚡",
    desc: "Upload/paste up to 500 client rows via CSV — compute Old vs New savings & ITR forms simultaneously.",
    href: "/tools/bulk-compute", segment: "firm", tier: "free",
  },
  {
    id: "mcp-api", title: "MCP Server & REST API Keys", icon: "🤖",
    desc: "Connect Claude Desktop, Cursor, or Antigravity to 20 deterministic tax tools with tsk_ API keys.",
    href: "/developers", segment: "firm", tier: "free",
  },
  {
    id: "tax-audit-3cd", title: "Form 3CD Tax Audit Suite", icon: "📑",
    desc: "Clause 43B(h) MSME 45-day overdue calculator, Clause 40A(3) cash limits, Clause 40(a)(ia) TDS defaults & ICAI audit notes.",
    href: "/tools/tax-audit-3cd", segment: "firm", tier: "free",
  },
  {
    id: "turnover-recon", title: "GSTR vs ITR Turnover Recon", icon: "⚖️",
    desc: "Reconcile audited P&L turnover with GSTR-1, GSTR-3B & AIS, and draft the explanation of the difference.",
    href: "/tools/turnover-reconciliation", segment: "firm", tier: "free",
  },
];

export function toolUnlocked(t: ProTool, features: { proTools?: boolean; clientWorkbook?: boolean } | null | undefined): boolean {
  if (t.tier === "free") return true;
  if (!features) return false;
  if (t.tier === "pro") return !!features.proTools;
  return !!features.clientWorkbook;
}
