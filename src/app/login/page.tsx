import { Suspense } from "react";
import LoginClient from "./LoginClient";

export const metadata = {
  title: "Sign In — TaxSense AI",
  description: "Sign in with Google, email & password, or magic link to access your tax filings, saved scenarios, and AI tax tools.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-stone-950 flex items-center justify-center text-stone-400">Loading authentication...</div>}>
      <LoginClient />
    </Suspense>
  );
}
