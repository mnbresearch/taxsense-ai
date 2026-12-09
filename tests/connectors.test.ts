import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { CONNECTORS, FEATURED_IDS, KIND_LABEL, KIND_ORDER, LOGOS, featured, monogram } from "@/lib/connectors";
import { PRO_TOOLS } from "@/lib/pro";
import { FAQ, PAGE_FAQS, faqsByQuestion } from "@/lib/faq";
import { computeBoth, emptyProfile } from "@/lib/tax-engine";

/**
 * Every connector shown on /connectors, /platform and the landing page is
 * something the product does: each names a file and the line that performs it,
 * matched with comments stripped so a comment cannot keep a tile alive.
 */
function stripComments(src: string): string {
  let out = "", i = 0, quote: string | null = null;
  while (i < src.length) {
    const ch = src[i], next = src[i + 1];
    if (quote) {
      out += ch;
      if (ch === "\\") { out += next ?? ""; i += 2; continue; }
      if (ch === quote) quote = null;
      i++; continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") { quote = ch; out += ch; i++; continue; }
    if (ch === "/" && next === "/") { while (i < src.length && src[i] !== "\n") { out += " "; i++; } continue; }
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) { out += src[i] === "\n" ? "\n" : " "; i++; }
      i += 2; continue;
    }
    out += ch; i++;
  }
  return out;
}

describe("the comment stripper bites", () => {
  it("drops a marker that survives only in a comment", () => {
    expect(stripComments("// export function parseForm16(\nconst a = 1;")).not.toContain("export function parseForm16(");
    expect(stripComments("/* \"BEGIN:VCALENDAR\" */ x();")).not.toContain("BEGIN:VCALENDAR");
  });
  it("keeps strings", () => {
    expect(stripComments('const u = "https://wa.me/?text="; // x')).toContain("https://wa.me/?text=");
  });
});

describe("connectors are performed by live code", () => {
  it("has a real list with unique ids", () => {
    expect(CONNECTORS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(CONNECTORS.map((c) => c.id)).size).toBe(CONNECTORS.length);
  });
  for (const c of CONNECTORS) {
    it(`${c.id} — ${c.consumer}`, () => {
      expect(existsSync(c.consumer), c.consumer).toBe(true);
      expect(stripComments(readFileSync(c.consumer, "utf8"))).toContain(c.marker);
      expect(c.marker.length).toBeGreaterThanOrEqual(8);
      expect(KIND_ORDER).toContain(c.kind);
      expect(KIND_LABEL[c.kind]).toBeTruthy();
      if (c.tool) expect(PRO_TOOLS.some((t) => t.id === c.tool), c.tool).toBe(true);
    });
  }
  it("every featured id exists", () => {
    expect(featured()).toHaveLength(FEATURED_IDS.length);
  });
  it("monograms", () => {
    expect(monogram("Form 16 (Part B)")).toBe("F1");
    expect(monogram("AIS / TIS")).toBe("AT");
  });
  it("WhatsApp Business messaging is not listed while it has no caller", () => {
    expect(CONNECTORS.some((c) => c.consumer.includes("messaging/whatsapp"))).toBe(false);
  });
});

describe("the pages", () => {
  const landing = readFileSync("src/app/page.tsx", "utf8");
  const sitemap = readFileSync("src/app/sitemap.ts", "utf8");
  for (const p of ["/platform", "/connectors"] as const) {
    it(`${p} exists, is linked from the landing page and is in the sitemap`, () => {
      expect(existsSync(`src/app${p}/page.tsx`)).toBe(true);
      expect(landing).toContain(`"${p}"`);
      expect(sitemap).toContain(`\${base}${p}`);
    });
    it(`${p} repeats only questions that exist`, () => {
      expect(faqsByQuestion(PAGE_FAQS[p])).toHaveLength(PAGE_FAQS[p].length);
    });
  }
  it("no page types a connector count", () => {
    for (const f of ["src/app/page.tsx", "src/app/platform/page.tsx", "src/app/connectors/page.tsx"]) {
      expect(stripComments(readFileSync(f, "utf8"))).not.toMatch(/\b\d{1,3}\+?\s+(connectors|connections|integrations)\b/i);
    }
  });
  it("the platform windows say they are illustrations", () => {
    expect(readFileSync("src/app/_marketing/Story.tsx", "utf8")).toContain(">Illustration<");
  });
  it("the platform's worked example is what the engine computes", () => {
    const p = emptyProfile();
    p.salary = { grossSalary: 1_800_000, basicPlusDA: 900_000, hraReceived: 360_000, rentPaid: 420_000, isMetroCity: true, employerNpsContribution: 0, professionalTax: 2_500 };
    p.deductions.section80C = 150_000;
    p.deductions.section80D_selfFamily = 25_000;
    const c = computeBoth(p);
    const page = readFileSync("src/app/platform/page.tsx", "utf8");
    const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
    expect(page).toContain(inr(c.old.totalTaxLiability));
    expect(page).toContain(inr(c.new.totalTaxLiability));
    expect(page).toContain(inr(c.old.totalTaxLiability - c.new.totalTaxLiability));
    expect(page).toContain(inr(c.old.salaryExemptions.hraExempt));
  });
});

describe("your data is reachable", () => {
  it("the account page calls all three verbs of /api/account", () => {
    const ui = stripComments(readFileSync("src/app/account/YourData.tsx", "utf8"));
    expect(ui).toContain('fetch("/api/account", { cache: "no-store" })');
    expect(ui).toContain('method: "DELETE"');
    expect(ui).toContain('method: "PATCH"');
  });
  it("the app menu and the landing footer link to it, and the FAQ points there", () => {
    expect(readFileSync("src/app/app/AppMenu.tsx", "utf8")).toContain('href: "/account"');
    expect(readFileSync("src/app/page.tsx", "utf8")).toContain('"/account"');
    expect(FAQ.find(([q]) => q === "Is my financial data safe?")?.[1]).toContain("/account");
  });
});

describe("logos", () => {
  it("every connector shows a logo whose file is shipped", () => {
    for (const c of CONNECTORS) {
      expect(LOGOS[c.id], `${c.id} has no logo`).toBeTruthy();
      expect(existsSync(`public${LOGOS[c.id]}`), LOGOS[c.id]).toBe(true);
    }
    expect(existsSync("public/logos/SOURCES.md")).toBe(true);
  });
});
