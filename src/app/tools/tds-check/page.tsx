import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import TdsCheck from "./TdsCheck";

export const metadata: Metadata = {
  title: "Check TDS before the quarterly statement: short deduction, limits, PAN and payment codes | TaxSense AI",
  description: "Bring your list of payments. Every party is checked through the year: tax cut short, limits crossed, missing PANs, late deposits with interest, and the new payment codes under the Income-tax Act, 2025. Read on your own computer.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/tds-check" },
};
export default function Page() {
  return (<><SiteNav current="/tools" /><TdsCheck /><SiteFooter /></>);
}
