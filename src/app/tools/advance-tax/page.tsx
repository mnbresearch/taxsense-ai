import type { Metadata } from "next";
import AdvanceTaxTool from "./AdvanceTaxTool";

export const metadata: Metadata = {
  title: "Advance Tax Calculator Tax Year 2026-27 — Instalments, Due Dates, Interest | TaxSense AI",
  description:
    "Enter your expected tax after TDS and get the exact 15%/45%/75%/100% instalment calendar (one-shot 15 March for 44AD/44ADA), what to pay by the next date, and the interest rules (old 234B/234C, now ss.424 and 425).",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/advance-tax" },
};

/** The dates follow today: a page built in March must not serve last year's calendar in April. */
export const revalidate = 3600;

export default function Page() {
  return <AdvanceTaxTool />;
}
