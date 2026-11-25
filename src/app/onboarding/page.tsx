import type { Metadata } from "next";
import OnboardingWizard from "./OnboardingWizard";

export const metadata: Metadata = {
  title: "Personalize Your Tax Intelligence Workspace | TaxSense AI",
  description:
    "Configure your tailored statutory tax workspace, selected tools, and role-based command center in under 2 minutes.",
};

export default function OnboardingPage() {
  return <OnboardingWizard />;
}
