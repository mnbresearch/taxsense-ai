import { NextRequest, NextResponse } from "next/server";
import { serverError } from "@/lib/http";
import { demoStore, supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { emptyProfile, computeBoth } from "@/lib/tax-engine";
import { bookFor, firmsOf } from "@/lib/workspace/team";
import { may } from "@/lib/workspace/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Client Workbook list. Business/Concierge only (server-enforced);
 * RLS additionally scopes rows to the signed-in user.
 * In demo mode, provides persistent in-memory roster with sample seed data.
 */
type RegimeTotals = { totalTaxLiability?: number; totalIncome?: number };
type SavedRow = {
  label: string;
  updated_at: string;
  computation: { recommended?: "old" | "new"; old?: RegimeTotals; new?: RegimeTotals } | null;
};

// Seed realistic sample clients for demo/practitioner testing
function seedDemoStoreIfEmpty() {
  if (demoStore.size > 0) return;

  const p1 = emptyProfile();
  if (p1.salary) {
    p1.salary.grossSalary = 1800000;
    p1.salary.rentPaid = 360000;
  }
  if (p1.deductions) {
    p1.deductions.section80C = 150000;
    p1.deductions.section80D_selfFamily = 35000;
  }
  const c1 = computeBoth(p1);
  demoStore.set("Mridul Verma (Tech Consultant)", {
    profile: p1,
    computation: c1,
    intake_state: { profile: p1, complete: true },
    updated_at: new Date(Date.now() - 3600000 * 4).toISOString(),
  });

  const p2 = emptyProfile();
  p2.business = {
    netIncome: 1200000,
    presumptive: true,
  };
  const c2 = computeBoth(p2);
  demoStore.set("Apex Retail Pvt Ltd", {
    profile: p2,
    computation: c2,
    intake_state: { profile: p2, complete: true },
    updated_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  });

  const p3 = emptyProfile();
  p3.business = {
    netIncome: 1600000,
    presumptive: true,
  };
  const c3 = computeBoth(p3);
  demoStore.set("Dr. Ananya Rao (Clinic)", {
    profile: p3,
    computation: c3,
    intake_state: { profile: p3, complete: true },
    updated_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  });
}

export async function GET(req?: NextRequest) {
  const sb = await supabaseServer();
  if (!sb) {
    seedDemoStoreIfEmpty();
    const items = Array.from(demoStore.entries()).map(([label, rec]) => {
      const comp = rec.computation as SavedRow["computation"];
      const recRegime = comp?.recommended;
      return {
        label,
        updated_at: rec.updated_at,
        recommended: recRegime ?? "new",
        tax: recRegime ? comp?.[recRegime]?.totalTaxLiability ?? null : null,
        income: recRegime ? comp?.[recRegime]?.totalIncome ?? null : null,
      };
    });
    return NextResponse.json({ items, mode: "demo" });
  }

  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "sign in required" }, { status: 401 });

  const admin = supabaseAdmin();
  if (!admin) return serverError("profile/list", new Error("service role key missing"));
  const firmId = req?.nextUrl.searchParams.get("firm") ?? null;
  const book = await bookFor(admin, auth.user, firmId && /^[0-9a-f-]{36}$/i.test(firmId) ? firmId : null);
  if (!book) {
    return firmId
      ? NextResponse.json({ error: "You no longer have access to this firm's clients." }, { status: 403 })
      : NextResponse.json({ error: "The Client Workbook is a Business feature (₹999/mo).", upgrade: true }, { status: 402 });
  }

  let q = admin
    .from("tax_profiles")
    .select("label, updated_at, computation")
    .eq("user_id", book.ownerId)
    .eq("fy", "FY2025-26");
  // Somebody else's own tax profile is not one of the firm's clients.
  if (book.ownerId !== auth.user.id) q = q.neq("label", "My profile");
  if (book.clients) q = q.in("label", book.clients);
  const { data, error } = await q.order("updated_at", { ascending: false }).limit(500);

  if (error) return serverError("profile/list", error);

  const items = (data ?? []).map((r: SavedRow) => ({
    label: r.label,
    updated_at: r.updated_at,
    recommended: r.computation?.recommended ?? null,
    tax: r.computation?.recommended ? r.computation[r.computation.recommended]?.totalTaxLiability ?? null : null,
    income: r.computation?.recommended ? r.computation[r.computation.recommended]?.totalIncome ?? null : null,
  }));

  const firms = (await firmsOf(admin, auth.user.id)).map((f) => ({ id: f.firmId, name: f.firmName, yours: f.ownerId === auth.user.id }));
  return NextResponse.json({
    items, mode: "supabase", firms,
    book: { firm: book.ownerId === auth.user.id ? null : book.firmId, name: book.firmName, role: book.role, canSave: may(book.role, "save"), canDelete: may(book.role, "delete"), canManage: may(book.role, "team"), assignedOnly: Boolean(book.clients) },
  });
}
