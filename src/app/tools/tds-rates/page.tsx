import type { Metadata } from "next";
import TdsSuite from "./TdsSuite";

export const metadata: Metadata = {
  title: "TDS Rate Finder Tax Year 2026-27 — Section 393, New Forms, Interest & Late Fee | TaxSense AI",
  description:
    "Every TDS section that matters with its place in the Income-tax Act 2025 (ss.392 and 393) and the new form numbers — 194A, 194C, 194H, 194I, 194J, 194Q, the new 194T — plus 201(1A) interest, 234E fees and the deductor's calendar.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/tds-rates" },
};

export default function Page() {
  return <TdsSuite />;
}
