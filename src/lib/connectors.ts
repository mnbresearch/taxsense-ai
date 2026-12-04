/**
 * Everything TaxSense reads from or hands to — documents in, the portal and
 * your CA out, your calendar, your own software — in one list.
 *
 * Read by the landing page, /connectors and /platform, so the three cannot say
 * different things. Each entry names the file that does the work and a
 * `marker` — the line that acts. tests/connectors.test.ts fails when either is
 * gone (matched with comments stripped), and when a `tool` id is not in the
 * live catalogue (src/lib/pro.ts), whose tier is what the tile prints.
 *
 * WhatsApp Business messaging is deliberately absent: src/lib/messaging is an
 * interface with no caller until an opt-in exists. A tile for it would be a
 * claim the product cannot keep.
 *
 * Pure data, no imports.
 */

export type ConnectorKind = "documents" | "filing" | "dates" | "share" | "developers";

export const KIND_LABEL: Record<ConnectorKind, string> = {
  documents: "Reads your tax documents",
  filing: "Gets you to the portal",
  dates: "Keeps your dates",
  share: "Shares with your CA and family",
  developers: "Works with your software",
};

export const KIND_ORDER: ConnectorKind[] = ["documents", "filing", "dates", "share", "developers"];

export type Connector = {
  id: string;
  name: string;
  kind: ConnectorKind;
  what: string;
  /** A tool id in src/lib/pro.ts; its tier (Free / Pro / Business) is printed on the tile. */
  tool?: string;
  consumer: string;
  marker: string;
};

export const CONNECTORS: Connector[] = [
  // ── documents ──
  { id: "form16", name: "Form 16 (Part B)", kind: "documents", tool: "import",
    what: "Paste the text of your Form 16 and the salary, exemptions, deductions and TDS are read into reviewable fields. Deterministic, and nothing is stored.",
    consumer: "src/lib/intake/docImport.ts", marker: "export function parseForm16(" },
  { id: "ais", name: "AIS / TIS", kind: "documents", tool: "import",
    what: "Paste your Annual Information Statement: interest, dividends and other income reported against your PAN are picked up, so nothing is missed.",
    consumer: "src/lib/intake/docImport.ts", marker: "export function parseAIS(" },
  { id: "26as", name: "Form 26AS", kind: "documents", tool: "tds",
    what: "Reconcile the TDS in 26AS against what you are claiming, deductor by deductor. Runs in your browser.",
    consumer: "src/app/tools/tds/TdsReconciler.tsx", marker: "parse26AS(text)" },

  // ── filing ──
  { id: "itr1_json", name: "Income-tax portal (ITR-1 JSON)", kind: "filing", tool: "filing",
    what: "A draft ITR-1 JSON in the portal's layout, for the offline utility to validate before you upload. Refuses cases that need ITR-2, 3 or 4.",
    consumer: "src/lib/itrJson.ts", marker: "export function buildItr1Json(" },
  { id: "filing_sheet", name: "ITR filing sheet", kind: "filing", tool: "filing",
    what: "Every figure mapped to the schedule and line it goes on in the return, so typing it into the portal is copying, not working out.",
    consumer: "src/lib/itrExport.ts", marker: "export function buildFilingSheet(" },
  { id: "pdf", name: "Computation PDF", kind: "filing",
    what: "The computation, regime choice, ITR form, advance-tax calendar and document checklist — to file yourself or hand to your CA.",
    consumer: "src/app/api/pdf/route.ts", marker: "\"content-type\": \"application/pdf\"" },

  // ── dates ──
  { id: "calendar", name: "Google, Apple & Outlook Calendar", kind: "dates", tool: "calendar",
    what: "Every income-tax due date for the year as one calendar file you add once.",
    consumer: "src/app/tools/calendar/CalendarTool.tsx", marker: "\"BEGIN:VCALENDAR\"" },
  { id: "reminders", name: "Email reminders", kind: "dates",
    what: "A reminder a week before and the day before each deadline, with a one-click unsubscribe.",
    consumer: "src/app/api/reminders/route.ts", marker: "from(\"tax_reminders\").insert(" },

  // ── share ──
  { id: "whatsapp_share", name: "WhatsApp share", kind: "share",
    what: "Send the both-regime answer and a link to the full breakdown in one tap. The link carries your figures, never your name, email or PAN, and asks before it is shared.",
    consumer: "src/app/app/page.tsx", marker: "https://wa.me/?text=" },
  { id: "rent_receipts", name: "Rent receipts for your employer", kind: "share", tool: "rent-receipts",
    what: "Print-ready monthly rent receipts as a PDF, for the HRA proof your employer asks for.",
    consumer: "src/app/api/rent-receipts/route.ts", marker: "\"content-type\": \"application/pdf\"" },

  // ── developers ──
  { id: "rest_api", name: "REST API & OpenAPI", kind: "developers",
    what: "Compute tax under both regimes, parse Form 16 and AIS text, read deadlines and manage saved profiles from your own software, with scoped keys.",
    consumer: "src/app/api/v1/openapi.json/route.ts", marker: "NextResponse.json(openApiSpec()" },
  { id: "webhooks", name: "Signed webhooks", kind: "developers",
    what: "Your systems are told when a profile is saved or a plan activates, each delivery signed with HMAC-SHA256.",
    consumer: "src/lib/api/webhooks.ts", marker: "createHmac(\"sha256\", secret).update(`${t}.${body}`)" },
];

export const FEATURED_IDS = ["form16", "ais", "26as", "itr1_json", "calendar", "whatsapp_share", "rest_api", "pdf"];

export function featured(): Connector[] {
  const by = new Map(CONNECTORS.map((c) => [c.id, c]));
  return FEATURED_IDS.map((id) => by.get(id)).filter((c): c is Connector => Boolean(c));
}

/**
 * Each tile's mark: the company's own logo, or a plain icon for a capability
 * that is not a company (email, CSV, a QR code). Files live in public/logos,
 * sources in public/logos/SOURCES.md; the connectors test fails when a
 * connector has no logo or its file is missing.
 */
export const LOGOS: Record<string, string> = {
  "26as": "/logos/26as.svg",
  "ais": "/logos/ais.png",
  "calendar": "/logos/calendar.svg",
  "filing_sheet": "/logos/filing_sheet.svg",
  "form16": "/logos/form16.svg",
  "itr1_json": "/logos/itr1_json.svg",
  "pdf": "/logos/pdf.svg",
  "reminders": "/logos/reminders.svg",
  "rent_receipts": "/logos/rent_receipts.svg",
  "rest_api": "/logos/rest_api.svg",
  "webhooks": "/logos/webhooks.svg",
  "whatsapp_share": "/logos/whatsapp_share.svg",
};

export function tileHue(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

export function monogram(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}
