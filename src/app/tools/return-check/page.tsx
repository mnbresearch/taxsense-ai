import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import ReturnCheck from "./ReturnCheck";

export const metadata: Metadata = {
  title: "Check a return against AIS, Form 26AS and Form 16 before filing | TaxSense AI",
  description: "Drop in the AIS, Form 26AS and Form 16. See, kind by kind, what the department already holds and your return leaves out, what each gap leads to, and the TDS you have not claimed. Files are read on your own computer.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/return-check" },
};

export default function Page() {
  return (<><SiteNav current="/tools" /><ReturnCheck /><SiteFooter /></>);
}
