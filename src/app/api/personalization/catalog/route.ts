import { NextResponse } from "next/server";
import { ALL_FEATURES, MODULE_CATEGORIES, PRODUCT_CODE, PRODUCT_NAME } from "@/lib/personalization/featureCatalog";
import { ALL_WIDGETS } from "@/lib/personalization/widgetRegistry";
import { PERSONA_PROFILES } from "@/lib/personalization/presets";
import { supabaseServer, supabaseConfigured } from "@/lib/supabase/server";
import { freeEntitlements, getEntitlementsForEmail } from "@/lib/entitlements";

export const runtime = "nodejs";

export async function GET() {
  let entitlements = freeEntitlements();

  if (supabaseConfigured()) {
    const sb = await supabaseServer();
    if (sb) {
      const { data } = await sb.auth.getUser();
      if (data?.user?.email) {
        entitlements = await getEntitlementsForEmail(data.user.email);
      }
    }
  }

  return NextResponse.json({
    product: {
      name: PRODUCT_NAME,
      code: PRODUCT_CODE,
      version: "FY2025-26",
    },
    categories: MODULE_CATEGORIES,
    features: ALL_FEATURES,
    widgets: ALL_WIDGETS,
    personas: PERSONA_PROFILES,
    entitlements,
  });
}
