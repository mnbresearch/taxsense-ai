import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import TdsCredit from "./TdsCredit";

export const metadata: Metadata = {
  title: "TDS not showing in Form 26AS? Match it with your books, customer by customer | TaxSense AI",
  description: "Bring your TDS receivable list and Form 26AS or the AIS. See which customers cut tax and never reported it, how much credit is missing, and get a letter in Word for each. Read on your own computer.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/tds-credit" },
};
export default function Page() {
  return (<><SiteNav current="/tools" /><TdsCredit /><SiteFooter /></>);
}
