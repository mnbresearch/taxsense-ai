import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Which ITR form and tax rules apply to me? Free tax guide | TaxSense AI",
  description:
    "Answer a few tap-through questions about how you earn: salary, business, freelancing, rent or investments. Get the ITR form, GST, tax-audit and advance-tax rules that apply to you.",
  alternates: { canonical: "/guide" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
