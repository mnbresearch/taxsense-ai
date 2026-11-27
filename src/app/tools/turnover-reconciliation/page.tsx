import type { Metadata } from "next";
import TurnoverReconClient from "./TurnoverReconClient";

export const metadata: Metadata = {
  title: "GSTR vs ITR Turnover Reconciliation Engine — TaxSense AI",
  description:
    "ICAI Guidance Note compliant GSTR-1 / GSTR-3B vs ITR-3/5/6 Turnover Reconciliation Engine. Reconciles branch transfers, advance payments, and exempt income with instant Section 143(1)(a)(vi) objection letter drafting.",
};

export default function TurnoverReconPage() {
  return <TurnoverReconClient />;
}
