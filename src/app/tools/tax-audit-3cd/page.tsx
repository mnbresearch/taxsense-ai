import type { Metadata } from "next";
import TaxAudit3CdClient from "./TaxAudit3CdClient";

export const metadata: Metadata = {
  title: "Form 3CD Tax Audit Suite (Sec. 44AB) — TaxSense AI",
  description:
    "Comprehensive Form 3CD tax audit clause analyzer and observation generator for CAs. Automatic Clause 43B(h) MSME overdue disallowance, Clause 40A(3) cash ceilings, Clause 40(a)(ia) TDS defaults, and dual-act statutory citations (Act 1961 ↔ Act 2025).",
};

export default function TaxAudit3CdPage() {
  return <TaxAudit3CdClient />;
}
