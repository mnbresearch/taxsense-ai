import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { demoAuthAllowed, supabaseServer } from "@/lib/supabase/server";
import { freeEntitlements, getEntitlementsForEmail, PLAN_FEATURES } from "@/lib/entitlements";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Who am I + what does my plan unlock? Safe for anonymous callers. */
export async function GET() {
  const sb = await supabaseServer();
  if (!sb) {
    // Demo mode: check if demo user cookie exists
    const cookieStore = await cookies();
    const demoCookie = demoAuthAllowed() ? cookieStore.get("taxsense_demo_user") : undefined;
    if (demoCookie?.value) {
      try {
        const parsed = JSON.parse(decodeURIComponent(demoCookie.value));
        if (parsed?.email) {
          return NextResponse.json({
            signedIn: true,
            email: parsed.email,
            plan: "pro",
            active: true,
            features: {
              ...PLAN_FEATURES.pro,
              label: "Pro (Demo)",
            },
          });
        }
      } catch {
        /* invalid cookie format */
      }
    }
    return NextResponse.json(freeEntitlements());
  }

  const { data } = await sb.auth.getUser();
  const email = data.user?.email ?? null;
  if (!email) return NextResponse.json(freeEntitlements());
  return NextResponse.json(await getEntitlementsForEmail(email));
}
