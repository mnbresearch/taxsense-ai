import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Income-tax calculator: old vs new regime, FY 2025-26 | TaxSense AI",
  description:
    "Compare the old and new tax regime section by section, find the deductions you can claim and get a filing-ready summary for FY 2025-26 (AY 2026-27).",
  alternates: { canonical: "/app" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
