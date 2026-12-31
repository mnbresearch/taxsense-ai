/** Batch 62 — the public build log. Newest first. */
export interface ChangeEntry {
  date: string;
  title: string;
  items: string[];
}

export const CHANGELOG: ChangeEntry[] = [
  {
    date: "2026-12-31",
    title: "Capital gains from your broker's own file",
    items: [
      "Capital Gains (/tools/capital-gains): drop in the tax P&L from each broker and fund house. Every sale gets its rule: listed shares, gold funds, debt funds, buybacks, and shares bought before February 2018 at the price of 31 January 2018",
      "Losses go against gains in the order the Act gives, with losses of earlier years. The tax is worked out on your whole income, so a rebate that the gains take away is counted and named",
      "For what you still hold: the day each lot becomes long-term and the tax that waiting saves, the gain that fits in the ₹1,25,000, and the losses you could use before 31 March",
      "An Excel file with every sale, the five periods the return asks for, and Schedule 112A",
      "The file is read in your browser and is not uploaded. If its columns cannot be told apart, you say which is which",
    ],
  },
  {
    date: "2026-12-31",
    title: "Tax audit from the books, and TDS your customers never reported",
    items: [
      "The Form 3CD suite (/tools/tax-audit-3cd) now reads your books. Drop in the cash or day book, supplier bills, PF, ESI and GST dues, and the TDS list, from Tally or Excel. The clauses fill themselves, and each figure shows its row",
      "It finds cash split between payments to one person on one day, loans taken or repaid in cash, ₹2,00,000 or more in cash from one person, days when the cash book goes below zero, assets bought in cash, fines and donations, GST numbers that cannot be right, and expenses by the supplier's GST status",
      "Small suppliers to pay by 31 March: every unpaid bill with its last day, the date that still saves the deduction, and the interest so far. For suppliers whose size you do not know, a letter that asks",
      "A partners' tab for firms and LLPs, and working papers in Excel with one sheet for each clause",
      "TDS Credit Match (/tools/tds-credit): your TDS receivable against Form 26AS or the AIS. See which customers cut tax and never reported it, with a letter in Word for each",
      "Corrected: the suite gave wrong section numbers for the 2025 Act. 43B(h) is section 37(2)(g), 40A(3) is 36(4), 40(a)(ia) is 35(b)(i), and tax audit is section 63",
      "Corrected: cash was tested payment by payment. The limit is on the whole day's cash to one person",
      "Corrected: TDS cut short is now reported and no longer added back at 30%, because the courts differ on it. Expenses with no TDS at all are still added back",
      "Corrected: for assessment year 2026-27 the return of an audited business was due on 21 November 2026, after CBDT Circular 07/2026",
    ],
  },
  {
    date: "2026-12-31",
    title: "TDS checked before the statement",
    items: [
      "TDS Check (/tools/tds-check): bring your list of payments in Excel. Each party is followed through the year, so a limit crossed in October shows the tax missed in May. It finds tax cut short, missing PANs, late deposits with interest, and payments listed twice",
      "The new payment codes, such as 1027 for professional fees, in place of the old section numbers that statements no longer take for payments from 1 April 2026",
      "Everything in Excel: what to put right, and one line for each party for the statement. The list is read in your browser and is not uploaded",
      "Corrected: the Enterprise TDS desk still used the limits from before April 2025. They are ₹50,000 a year for professional and technical fees, ₹50,000 a month for rent, ₹20,000 for commission, and ₹10,000 for interest paid by a business. If you relied on it since then, check those payments again",
      "One more tool for Claude, ChatGPT and other assistants: check TDS",
    ],
  },
  {
    date: "2026-12-31",
    title: "Check a return before it goes in, GST notices, and Word and Excel files",
    items: [
      "Return Check (/tools/return-check): choose the AIS, Form 26AS and Form 16, and see what the department already holds and the return leaves out. Income reported twice is counted once, each figure shows the line it came from, and TDS you have not claimed is pointed out",
      "Notice Room reads GST notices too: DRC-01, DRC-01A, DRC-01B, DRC-01C, DRC-07, ASMT-10, REG-17, REG-03, GSTR-3A, RFD-08 and ADT-01, with the time limits of sections 73, 74 and 74A",
      "Choose the notice as a PDF or Word file. It is opened on your own computer, and a locked PDF asks for its password there",
      "Scans and photographs are read as well: a scanned page inside a PDF, or a picture of a notice, a 26AS or a Form 16. It is read in your browser, straightened if it was taken at an angle, and marked so you check the figures",
      "Return Check reads the new form 168 layout and the codes of the Income-tax Act, 2025, and says when the entries in an AIS do not add up to its own total",
      "Besides the reply: a request for more time, a correction, a stay of the demand, and the facts and grounds of an appeal, each as a Word file with what is still to fill in marked yellow",
      "The tax working as an Excel file with live formulas, both regimes side by side: change an input and the rest follows",
      "Due dates worked out for you: say who you are and see only your filings, across income tax, TDS, TCS, GST monthly or quarterly, PF and ESI, and company and LLP forms. Subscribe in Google, Apple or Outlook Calendar and the entry moves when a date is extended",
      "Due-date board for firms (/pro/due): every filing for every client on one page, ticked as it is done. Each client you choose is emailed a week and a day before, in your firm's name, with replies to you, and you get the week ahead every Monday",
      "Reminders that make up for a missed day: each is kept as sent, so none goes twice and none is lost. Several dates together come in one email",
      "Corrected: the GST page gave 30 April for GSTR-4. It has been 30 June since FY 2024-25",
      "Corrected: the turnover letter answered an adjustment under section 143(1)(a)(vi), which has not applied to returns since assessment year 2018-19. It now explains the difference and says so",
      "Two new tools for Claude, ChatGPT and other assistants: read a notice, and check a return",
    ],
  },
  {
    date: "2026-12-30",
    title: "Tax by country",
    items: [
      "Selling abroad (/tools/world): name the two countries, goods or services, and who the buyer is. It says who charges the VAT, what to write on the invoice, and whether they may hold tax back from your payment",
      "Take-home pay in 16 countries, line by line, with what is left out said beside it. The United States, Canada and Ireland have 2026 and 2027",
      "US sales tax: enter your sales by state and see where you must register, where you are close, and where you are not",
      "Check a VAT, GST or business number from 45 countries, digit by digit, before it goes on an invoice",
      "One page for each of 146 countries: VAT, company tax, tax held back on payments abroad, filing dates and electronic invoicing",
      "Five new tools on the MCP server for the same answers inside Claude, ChatGPT and other assistants",
    ],
  },
  {
    date: "2026-12-27",
    title: "Your firm, on one client book",
    items: [
      "Team Workspace is real: invite partners, associates and reviewers by email, choose what each may do, and give an associate only the clients they work on. Removing a person ends their access at once. Part of the Business plan",
      "It replaces a preview that showed an example team. If you typed a colleague's email there, no invitation was sent: please invite them again",
      "The workbook shows up to 500 clients. It stopped at 100 before, without saying so",
      "Adding a client whose name is already in your book is refused. It used to replace the client who was there",
      "Form 3CD: MSME interest follows the RBI Bank Rate on each day and stops at the year end, and a bill still inside its 15 or 45 days on 31 March is no longer disallowed",
    ],
  },
  {
    date: "2026-12-26",
    title: "Notice Room, proofs anyone can check, and the tools move to Tax Year 2026-27",
    items: [
      "Notice Room (/tools/notice-room): paste an income-tax notice and get the governing Act, the reply date and how it was worked out, problems on the face of the notice, the papers to collect, and a draft reply. It never adds a case citation",
      "Sealed computations: get a link from the workspace that a bank, employer or CA can check, and run again, without an account (/verify)",
      "Corrected: the advance-tax calculator was still showing last year's due dates. It now follows the current tax year, takes what you have paid, and says what to pay next",
      "Corrected: the Act 2025 crosswalk had section 80D and HRA under the wrong provisions. They are section 126 and Schedule III. Twenty-one more sections were added",
      "TDS desk moved to sections 392 and 393 of the Income-tax Act, 2025, with the new form numbers (138, 140, 141, 130, 131 and others)",
      "Fixed: a sign-in link could be written to send you to another website after you signed in. It now only ever opens a TaxSense page",
      "Notice replies now mark every proposed authority as one to verify before filing, and no longer treat a mistake in quoting a DIN as fatal, after section 292BA",
    ],
  },
  {
    date: "2026-11-26",
    title: "CA Practice Revolution: MCP Server, Income-tax Act 2025 Crosswalk & Customer-First Dashboard",
    items: [
      "Model Context Protocol (MCP) Server (/api/v1/mcp): 10 deterministic CA AI tools + 4 statutory resources + 3 prompt workflows ready for Claude Desktop, Cursor & Antigravity with scoped tsk_ API keys (mcp:tools) & live Playground (/developers)",
      "Income-tax Act, 2025 & Finance Act 2026 Crosswalk (/tools/act-2025): Instant 1961 ↔ 2025 Act section mapping (87A→156, 115BAC→202, 148A→281, 194J→393), Sec. 536 continuity guidance, and Finance Act 2026 flat 2% LRS TCS working-capital calculator",
      "Bulk Client Tax Audit & Batch Runner (/tools/bulk-compute): Client-side & API batch processor evaluating Old vs New regime savings across up to 500 CSV client rows simultaneously",
      "Customer-First Intent Discovery (/tools): Adaptive 3-question discovery engine ranking & filtering ONLY your exact matched tools first at the top of the app, with Focused Mode toggle and instant workspace sync",
      "Interactive & Customizable Command Center (/app): Added Drag-and-Drop widget reordering, inline live sandbox sliders on Tax Overview, Crypto 115BBH, Regime Breakeven Solver, Notice Triage & Corporate MAT, plus 3 new widgets (Dual-Act Crosswalk, MCP Bridge, Practice Analytics)",
      "Comprehensive 2026 Comparison Matrix (/compare & homepage): Interactive 13-benchmark comparison against ClearTax, Quicko, Legacy CA Desktop suites, and the Govt Portal + CA Firm ROI Estimator",
    ],
  },
  {
    date: "2026-10-27",
    title: "Enterprise Tax Intelligence, All-Forms Spectrum & Automated B2B GST Invoicing",
    items: [
      "Corporate Tax & MAT Simulator (/tools/corporate-tax): Section 115BAA (22%), 115BAB (15%) vs Normal Corporate Regime (25%/30%) + 15% MAT u/s 115JB with automated MAT credit carry-forward u/s 115JAA",
      "All-Forms Architecture (/tools/forms): Universal return form coverage across ITR-1 (Sahaj), ITR-2 (Capital gains & foreign assets), ITR-3 (Business & profession), ITR-4 (Sugam 44AD/ADA), ITR-5 (LLP/Partnership firms), ITR-6 (Corporations), and ITR-7 (Trusts)",
      "Multi-Form CBDT Draft JSON Generator: Structured, offline-utility-ready draft JSONs for ITR-1, ITR-2, ITR-3, ITR-4, ITR-5, and ITR-6",
      "Enterprise TDS & 194T Compliance Desk (/tools/enterprise-tds): Form 24Q, 26Q & 27Q health check, Section 194T partner remuneration (10%), Section 194H 2% rate, Section 206AA 20% escalation, and Section 234E late fee engine",
      "Automated B2B GST Tax Invoices: Rule 46 CGST compliant tax invoices with SAC 998313, intra-state CGST/SGST vs inter-state IGST calculation, downloadable HTML/PDF view, and buyer GSTIN recording for Input Tax Credit (ITC)",
      "Enterprise Batch Compute API (/api/v1/batch-compute): Bulk JSON and CSV processing computing both regimes, statutory form picks, and aggregate organization tax savings in milliseconds",
      "Live Hero Tax & Corporate Simulator: Instant interactive toggle between Salaried, Freelance (44ADA), and Enterprise (115BAA vs MAT) right on the homepage",
      "Enterprise Tier Launch: Unlocking the corporate tax simulator, enterprise TDS desk, batch compute engine, and B2B GST invoicing",
    ],
  },
  {
    date: "2026-08-30",
    title: "The Practice Suite — GST, TDS and audit move in",
    items: [
      "GST Toolkit: registration thresholds by state, composition eligibility + tax, GSTR late fees with turnover caps, s.50 interest on net cash liability, filing calendar — free",
      "TDS Desk: every FY 2025-26 rate and post-Budget threshold (including the new s.194T on partner payments), 201(1A) interest both legs, 234E fees, deductor's calendar — free",
      "Audit & Entity Desk: 44AB applicability with the presumptive traps (44AD(5), 5-year lock-in), s.40(b) partner remuneration ceiling + firm tax, 115BAA/115BAB company comparison — free",
      "Pay online is live: Cashfree checkout with instant automatic plan activation",
      "Property Sale Tax Planner: 12.5% vs grandfathered indexed 20%, with s.54/54F/54EC exemption planning to a final number — free",
      "Status & Gifts Desk: s.6 residential status (ROR/RNOR/NR) with every relaxation + s.56(2)(x) gift taxability — free",
      "Advance Tax Planner: the exact instalment calendar with 234B/234C rules — free",
      "Pricing refreshed to match everything now inside the product",
      "The Tax-Saving Playbook: 14 legal strategies with real ₹ math and honest watch-outs, plus engine-verified case studies — a ₹30L freelancer paying ₹1.09L tax is the law, used properly",
      "60-second Tax Check on the homepage: four questions → both regimes + your ₹ savings opportunity, live — full report by email",
    ],
  },
  {
    date: "2026-08-12",
    title: "TaxSense starts acting like your CA",
    items: [
      "The ITR Filing Kit: which form applies to YOU, the exact documents to gather, and a portal-accurate e-filing walkthrough — free, at /tools/filing",
      "Scrutiny Risk Radar: the mismatches that actually trigger 143(1) notices — AIS gaps, landlord-PAN rules, refund checks, 10-IEA timing — each with a fix",
      "The chat now nudges like a CA: missed deductions with ₹ impact, AIS awareness, belated-return deadlines",
      "Document checklist remembers what you've collected, on this device",
      "Rent Receipt Generator: 12 print-ready HRA receipts in 30 seconds, compliance rules baked in — free",
      "Notice Helper now includes copy-ready draft reply skeletons for all six notices (Pro)",
      "In-Hand Salary Calculator: CTC → honest monthly take-home, both regimes, on the real engine — free",
      "Pay online: Cashfree checkout on the pricing page — UPI/cards/netbanking, plans activate automatically within seconds of payment",
    ],
  },
  {
    date: "2026-08-07",
    title: "Sign in from any device + a phone-friendly workspace",
    items: [
      "Sign-in email now carries a 6-digit code you can type on ANY device — no more links that only work where you requested them",
      "The sign-in email is fully TaxSense-branded, sent from updates.mnbresearch.com, with a one-tap fallback link",
      "The workspace is mobile-first: responsive header, scrollable chat panel, and layouts that fit your phone",
      "TaxSense now lives at taxsense.mnbresearch.com — the old address redirects automatically",
    ],
  },
  {
    date: "2026-07-27",
    title: "Launch week — the Professional Suite goes public",
    items: [
      "Traffic analytics land in the founder dashboard (privacy-light: paths only, never people)",
      "The Tax-Law Quiz doubles to a 24-question bank with a fresh random 12 every attempt",
      "Quiz finishers can join the update list in one tap",
      "Branded link-preview cards for the Professional Suite",
    ],
  },
  {
    date: "2026-07-26",
    title: "Email Studio + a landing page that sells",
    items: [
      "Admin Email Studio: reusable templates, one-click audiences, open-rate analytics per template",
      "Every campaign email carries a signed one-click unsubscribe; opted-out addresses are never emailed again",
      "Landing page: live deadline countdown, who-it's-for paths, pricing upfront, honest FAQ",
      "Founder daily digest now reports opens, unsubscribes, activations and live MRR",
    ],
  },
  {
    date: "2026-07-24",
    title: "Tools for the people who do this for a living",
    items: [
      "Notice Helper: 143(1) → 148A playbooks with deadlines, checklists and escalation paths (Pro)",
      "26AS TDS Reconciliation — fully in-browser; your statement never leaves the tab (Pro)",
      "s.234A/B/C Interest Calculator with Rule 119A rounding and the 12%/36% safe harbour (Pro)",
      "Free: gratuity + s.10(10) exemption, 80GG rent, LTCG harvesting, tax-deadline calendar (.ics)",
    ],
  },
  {
    date: "2026-07-22",
    title: "The Professional Suite arrives",
    items: [
      "One catalog, three audiences: law students (free forever), practitioners (Pro), firms (Business)",
      "Slab & Rebate Explorer — watch 87A and marginal relief on a live engine-drawn curve",
      "Section Quick-Reference: the 24 sections that dominate practice, each with a practice note",
      "Client Workbook: your whole client book, one click into a conversational workspace per client (Business)",
      "Regime Breakeven Matrix: the deduction level where old beats new, per income (Pro)",
    ],
  },
  {
    date: "2026-07-20",
    title: "Plans that unlock things, and an app that updates itself",
    items: [
      "Magic-link sign-in; paid plans unlock the CTC Designer, unlimited PDFs and practitioner tools",
      "हिंदी mode — the interface and the conversation itself",
      "Per-user PDF history with one-click re-download",
      "Instant sample profiles and a welcome-back restore",
      "The app auto-updates in place the moment we ship — including installed phone versions",
    ],
  },
  {
    date: "2026-07-13",
    title: "TaxSense AI launches",
    items: [
      "Conversational tax intake — describe your income, get both regimes computed with section-cited math",
      "Tax Health Score, ₹-quantified optimizer moves, filing-summary PDFs, Form-16 paste",
      "Installable phone app, deadline reminder emails, share links and WhatsApp cards",
    ],
  },
];
