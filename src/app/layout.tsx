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
  // Bing Webmaster Tools site verification (the code is per account, not secret).
  verification: { other: { "msvalidate.01": "7EBA14D1AD3C44002B53A08BC8A77D1E" } },
  metadataBase: new URL("https://taxsense.mnbresearch.com"),
  title: "TaxSense AI — Tax, Audits & Notices Proven to the Rupee",
  description:
    "Compute Old vs New tax, audit Form 3CD Clause 43B(h), reconcile GSTR-1, and draft 143(1) replies. Dual-Act 1961 & 2025 engine by MNB Research.",
  openGraph: {
    title: "TaxSense AI — Tax, Audits & Notices Proven to the Rupee",
    description:
      "Compute Old vs New tax, audit Form 3CD Clause 43B(h), reconcile GSTR-1, and draft 143(1) replies. Dual-Act 1961 & 2025 engine by MNB Research.",
    url: "https://taxsense.mnbresearch.com",
    siteName: "TaxSense AI",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "TaxSense AI — Direct Tax & CA Platform by MNB Research" }],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TaxSense AI — Tax, Audits & Notices Proven to the Rupee",
    description: "Dual-regime tax, Form 3CD Clause 43B(h), GSTR-1 recon, and 12 MCP tools.",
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
