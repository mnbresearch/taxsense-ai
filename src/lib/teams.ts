/** What each kind of visitor gets, for the table on the home page. Every line names a page that does the job today (tests/landing-claims.test.ts opens each). */
export interface TeamRow { job: string; does: string; get: string; href: string }
export interface Team { id: string; name: string; line: string; rows: TeamRow[] }
export const TEAMS: Team[] = [
  { id: "ca", name: "CA or tax practice", line: "Less copying between statements, returns and letters.", rows: [
    { job: "A client's return is ready to file", does: "Sets it beside the AIS, Form 26AS and Form 16, and counts income reported twice only once", get: "Each gap in rupees, the line it came from, and an Excel working", href: "/tools/return-check" },
    { job: "A client sends a notice", does: "Reads income-tax and GST notices, works out the time limits and finds what is wrong on the face", get: "A reply, request for time, correction, stay or appeal in Word", href: "/tools/notice-room" },
    { job: "The TDS statement is due", does: "Checks each payment's rate, limit, PAN and deposit date, party by party through the year", get: "What to put right, the interest, and the new payment codes in Excel", href: "/tools/tds-check" },
    { job: "Tax audit season", does: "Reads the cash book, supplier bills, dues and TDS list, and fills the clauses of Form 3CD", get: "Working papers in Excel, with the row behind each figure", href: "/tools/tax-audit-3cd" },
    { job: "Staff work across many clients", does: "One client book, where an associate sees only the clients given to them", get: "Every client's position in one table", href: "/pro/clients" },
  ] },
  { id: "salaried", name: "Salaried", line: "Know the tax, claim all of it back, and file without a surprise later.", rows: [
    { job: "Old regime or new", does: "Works out both, to the rupee, with each step shown", get: "The cheaper one, as a PDF or an Excel file with live formulas", href: "/app" },
    { job: "Changed jobs, or hold a few accounts", does: "Reads your AIS and Form 26AS and finds what the return misses", get: "What to add, and TDS you have not claimed", href: "/tools/return-check" },
    { job: "Paying rent", does: "Finds the HRA exemption, and which of the three limits holds it down", get: "The exemption and twelve rent receipts", href: "/tools/hra" },
    { job: "A letter from the department", does: "Says what it is, how long you have and what to collect", get: "A reply to check and sign", href: "/tools/notice-room" },
    { job: "Sold shares or funds", does: "Reads the broker's file, puts each sale under its rule and sets off the losses", get: "The tax, what waiting would save, and Schedule 112A in Excel", href: "/tools/capital-gains" },
  ] },
  { id: "finance", name: "Finance team", line: "The tax side of month end, with the section beside each number.", rows: [
    { job: "GST turnover does not match the books", does: "Bridges the profit and loss account to GSTR-1, GSTR-3B and AIS", get: "A schedule that explains the gap", href: "/tools/turnover-reconciliation" },
    { job: "Did we cut the right TDS?", does: "Reads the vendor payment list and finds where a yearly limit was crossed", get: "The shortfall by vendor, with interest to date", href: "/tools/tds-check" },
    { job: "Company tax rate and MAT", does: "Compares the normal rate, 115BAA and 115BAB with MAT", get: "The lowest lawful route, side by side", href: "/tools/corporate-tax" },
    { job: "TDS missing from Form 26AS", does: "Matches what customers cut with what they reported", get: "Each gap, and a letter to the customer in Word", href: "/tools/tds-credit" },
    { job: "Payroll and ERP need the figures", does: "Gives the same engine by API, webhook and to AI assistants", get: "A scoped key and a test console", href: "/developers" },
  ] },
  { id: "owner", name: "Business owner", line: "What is due, when, and what it costs to miss it.", rows: [
    { job: "Do I need a tax audit?", does: "Tests turnover, cash and presumptive rules", get: "Yes or no, with the reason", href: "/tools/audit" },
    { job: "Advance tax", does: "Works out each instalment and the interest for missing one", get: "What to pay next, and by when", href: "/tools/advance-tax" },
    { job: "Small suppliers to pay by 31 March", does: "Reads your supplier bills and works out the last day for each under section 43B(h)", get: "Who to pay first, by when, and the interest so far", href: "/tools/tax-audit-3cd" },
    { job: "Every due date for every client", does: "Lists TDS, GST, income tax, PF and company filings, and emails the client before each", get: "One board to tick, and nobody to chase", href: "/pro/due" },
    { job: "Ways to pay less, lawfully", does: "Explains fourteen, each with worked figures", get: "The ones that fit you", href: "/playbook" },
  ] },
  { id: "legal", name: "Tax lawyer", line: "Start from the time limit and the record.", rows: [
    { job: "Is this notice in time?", does: "Works out the limit for that year and that section, for income tax and GST", get: "The date it ended, and the provision", href: "/tools/notice-room" },
    { job: "Grounds of appeal", does: "Sets out the facts and grounds from the order itself", get: "A Word draft. It never adds a case citation", href: "/tools/notice-room" },
    { job: "Old section to new section", does: "Translates between the 1961 and 2025 Acts", get: "Both sections, and what changed", href: "/tools/act-2025" },
    { job: "Interest under 234A, B and C", does: "Works it out by month and instalment", get: "The figure to accept or contest", href: "/tools/interest" },
    { job: "Someone must rely on your numbers", does: "Seals a computation so that others can run it again", get: "A link anyone can check", href: "/verify" },
  ] },
  { id: "abroad", name: "Selling or working abroad", line: "Tax by country, before the invoice goes out.", rows: [
    { job: "Billing a customer abroad", does: "Says who accounts for the VAT, and what to write on the invoice", get: "The answer and the wording", href: "/tools/world" },
    { job: "What is left of a salary there", does: "Works out tax and contributions in 16 countries", get: "Take-home pay, line by line", href: "/tools/world?tab=pay" },
    { job: "Selling into the United States", does: "Compares your sales with each state's limit", get: "Where to register, and where you are close", href: "/tools/world?tab=us" },
    { job: "Is this tax number real?", does: "Checks its shape and check digit for 45 countries", get: "Pass or fail, and the official register", href: "/tools/world?tab=number" },
    { job: "Resident or not?", does: "Counts days under every rule of section 6", get: "Your status for the year", href: "/tools/residency" },
  ] },
];
