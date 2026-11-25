import type { Metadata } from "next";
import ToolsDirectoryClient from "./ToolsDirectoryClient";

export const metadata: Metadata = {
  title: "Statutory Tax Tools & Engines Directory FY 2025-26 | TaxSense AI",
  description:
    "Comprehensive directory of all TaxSense AI statutory engines: HRA, 80GG, Crypto 115BBH, AI Notice Defense, 26AS reconciliation, 234 interest, Corporate MAT, and more.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools" },
};

export default function ToolsHubPage() {
  return (
    <main className="min-h-screen bg-stone-50">
      <ToolsDirectoryClient />
    </main>
  );
}
