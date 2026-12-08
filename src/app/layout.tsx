import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import UpdateWatcher from "./UpdateWatcher";
import PageBeacon from "./PageBeacon";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://taxsense.mnbresearch.com"),
  title: "TaxSense AI — India's Most Advanced Tax, Audit & Notice Defense AI",
  description:
    "Sovereign direct tax AI by MNB Research. Dual-regime tax optimization (Act 1961 & 2025), Form 3CD Clause 43B(h) audit suite, GSTR reconciliation, High Court-cited notice defense, and 12 MCP tools.",
  openGraph: {
    title: "TaxSense AI — India's Most Advanced Tax, Audit & Notice Defense AI",
    description:
      "Compute Old vs New Regime down to the rupee, audit Form 3CD & GSTR-1, draft High Court-cited notice replies, and connect AI agents via 12 MCP tools. By MNB Research.",
    url: "https://taxsense.mnbresearch.com",
    siteName: "TaxSense AI",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "TaxSense AI — Sovereign Direct Tax AI" }],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TaxSense AI — India's Most Advanced Tax, Audit & Notice Defense AI",
    description: "Dual-regime optimization, Form 3CD audits, notice defense, and 12 MCP tools.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#FAF9F6] font-sans text-stone-900 antialiased">
        {children}
        <UpdateWatcher />
        <PageBeacon />
      </body>
    </html>
  );
}
