/**
 * Header, footer and connector tile for the marketing pages beyond the landing
 * page (/platform, /connectors). Same stone surfaces and brand green as
 * src/app/page.tsx, so moving between them reads as one site. Server component.
 */
import Link from "next/link";
import { LOGOS, monogram, tileHue, type Connector } from "@/lib/connectors";

const NAV: [string, string][] = [
  ["/platform", "Platform"],
  ["/connectors", "Connectors"],
  ["/tools", "Tools"],
  ["/tools/notice-room", "Notice Room"],
  ["/professional", "For professionals"],
  ["/pricing", "Pricing"],
];

export function SiteNav({ current }: { current?: string }) {
  return (
    <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5">
      <Link href="/" className="text-lg font-bold text-brand-700">
        TaxSense <span className="font-normal text-stone-400">AI</span>
      </Link>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className={current === href ? "font-semibold text-brand-700" : "text-stone-600 hover:text-brand-700"}>
            {label}
          </Link>
        ))}
        <Link href="/signin?next=/app" className="font-medium text-stone-700 hover:text-brand-700">Sign in</Link>
        <Link href="/app" className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">Try it free</Link>
      </div>
    </nav>
  );
}

function Col({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div className="text-sm">
      <div className="text-xs font-semibold uppercase tracking-wide text-stone-400">{title}</div>
      <div className="mt-2 flex flex-col gap-1.5 text-stone-600">
        {links.map(([href, label]) =>
          href.startsWith("http") ? (
            <a key={href} href={href} className="hover:text-brand-700">{label}</a>
          ) : (
            <Link key={href} href={href} className="hover:text-brand-700">{label}</Link>
          ),
        )}
      </div>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-4">
          <div>
            <div className="text-sm font-bold text-brand-700">TaxSense <span className="font-normal text-stone-400">AI</span></div>
            <p className="mt-2 text-xs text-stone-500">Indian income tax, worked out in one conversation. An MNB Research product.</p>
            <p className="mt-2 text-xs font-semibold text-stone-600">Operated by ABROBOT TECHNOLOGIES PRIVATE LIMITED</p>
          </div>
          <Col title="Product" links={[["/platform", "Platform"], ["/connectors", "Connectors"], ["/app", "Open the app"], ["/pricing", "Pricing"], ["/tools", "All tools"], ["/verify", "Check a proof"]]} />
          <Col title="Free help" links={[["/guide", "60-second Tax Guide"], ["/playbook", "Tax-Saving Playbook"], ["/deadlines", "Deadlines + reminders"], ["/learn", "Tax glossary"]]} />
          <Col title="Company" links={[["https://www.mnbresearch.com", "MNB Research"], ["/developers", "Developers & API"], ["/account", "Your data"], ["/privacy", "Privacy"], ["/terms", "Terms"]]} />
        </div>
        <div className="mt-8 border-t border-stone-100 pt-4 text-center text-xs text-stone-400">
          © 2026 ABROBOT TECHNOLOGIES PRIVATE LIMITED · TaxSense AI, an MNB Research product · Not a substitute for professional advice on complex matters.
        </div>
      </div>
    </footer>
  );
}

/** The organisation's own logo from public/logos, or a lettermark if a file is ever missing. */
export function ConnectorTile({ c, size = 44 }: { c: Pick<Connector, "id" | "name">; size?: number }) {
  const logo = LOGOS[c.id];
  if (logo) {
    // White chip: the ground every brand kit draws its mark for.
    return (
      <span
        aria-hidden="true"
        className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white"
        style={{ width: size, height: size, boxShadow: "inset 0 0 0 1px rgba(15,23,42,.10), 0 1px 2px rgba(15,23,42,.06)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static brand file */}
        <img src={logo} alt="" loading="lazy" decoding="async" style={{ width: size * 0.64, height: size * 0.64, objectFit: "contain" }} />
      </span>
    );
  }
  const h = tileHue(c.name);
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-xl font-bold tracking-tight"
      style={{
        width: size, height: size, fontSize: size * 0.34,
        background: `hsl(${h} 40% 93%)`, color: `hsl(${h} 50% 24%)`,
        boxShadow: `inset 0 0 0 1px hsl(${h} 30% 80%)`,
      }}
    >
      {monogram(c.name)}
    </span>
  );
}

export function FaqList({ items, title }: { items: [string, string][]; title: string }) {
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-3xl px-6 py-14">
      <h2 className="text-center text-2xl font-bold text-stone-800">{title}</h2>
      <div className="mt-6 space-y-3">
        {items.map(([q, a]) => (
          <details key={q} className="rounded-xl border border-stone-200 bg-white p-4">
            <summary className="cursor-pointer text-sm font-semibold text-stone-800">{q}</summary>
            <p className="mt-2 text-sm text-stone-600">{a}</p>
          </details>
        ))}
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
          }).replace(/</g, "\\u003c"),
        }}
      />
    </section>
  );
}
