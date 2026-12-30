"use client";

/**
 * The TaxSense AI Workspace & Personal Command Center:
 * Features a dual-mode interface:
 * 1. Personal Command Center (role-aware widgets, statutory radars & quick actions)
 * 2. Classic Split Workspace (conversational AI intake & live both-regime computation)
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Planner from "./Planner";
import { AccountControl, UpsellModal, useEntitlements } from "./Account";
import { HINDI_OPENER, quickChips, t, type Lang } from "@/lib/i18n";
import PdfHistory from "./PdfHistory";
import ExcelWorking from "./ExcelWorking";
import SealComputation from "./SealComputation";
import { SAMPLES } from "./samples";
import InstallApp from "../InstallApp";
import { nextDeadline } from "@/lib/deadlines";
import { trackEvent } from "../track";

// Personalization Imports
import { getLocalPreferences, saveLocalPreferences, syncPreferencesToServer, setPersona } from "@/lib/personalization/storage";
import { PERSONA_PROFILES } from "@/lib/personalization/presets";
import type { UserPersona, UserPreferences } from "@/lib/personalization/types";
import CustomizeDashboardModal from "./CustomizeDashboardModal";
import TaxOverviewWidget from "./widgets/TaxOverviewWidget";
import DeadlineTrackerWidget from "./widgets/DeadlineTrackerWidget";
import CryptoVdaWidget from "./widgets/CryptoVdaWidget";
import TdsRadarWidget from "./widgets/TdsRadarWidget";
import NoticeDefenseWidget from "./widgets/NoticeDefenseWidget";
import RegimeBreakevenWidget from "./widgets/RegimeBreakevenWidget";
import ClientWorkbookWidget from "./widgets/ClientWorkbookWidget";
import CorporateMatWidget from "./widgets/CorporateMatWidget";
import QuickActionsWidget from "./widgets/QuickActionsWidget";
import AiCopilotWidget from "./widgets/AiCopilotWidget";
import DualActCrosswalkWidget from "./widgets/DualActCrosswalkWidget";
import McpBridgeWidget from "./widgets/McpBridgeWidget";
import PracticeAnalyticsWidget from "./widgets/PracticeAnalyticsWidget";
import TaxAuditWidget from "./widgets/TaxAuditWidget";

type Msg = { role: "user" | "assistant"; content: string };

const OPENER =
  "Hi! I'm TaxSense AI — think of me as a Senior CA who never makes you fill a form. Ready for AY 2026-27 & Tax Year 2026-27 (Income-tax Act 2025 + Finance Act 2026). How do you earn — salary, freelancing/44ADA, business, stocks/crypto, or managing client returns?";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function AppPage() {
  const [nextDl] = useState(() => nextDeadline());
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: OPENER }]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [provider, setProvider] = useState<string>("");
  const [saved, setSaved] = useState<string>("");
  const [tab, setTab] = useState<"results" | "planner">("results");
  const [scenarios, setScenarios] = useState<any[]>([]);
  const ent = useEntitlements();
  const [upsell, setUpsell] = useState<string | null>(null);
  const scenarioCap = ent?.features.scenarios ?? 3;
  const [lang, setLang] = useState<Lang>("en");

  // Personalization Engine State
  const [prefs, setPrefs] = useState<UserPreferences>(() => getLocalPreferences());
  const [viewMode, setViewMode] = useState<"personalized" | "classic">("personalized");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [editLayoutMode, setEditLayoutMode] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);

  // Sync initial viewMode with stored preference
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      const p = getLocalPreferences();
      setPrefs(p);
      if (p.preferredViewMode) setViewMode(p.preferredViewMode);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function handleUpdatePreferences(updated: UserPreferences) {
    setPrefs(updated);
    saveLocalPreferences(updated);
    syncPreferencesToServer(updated);
  }

  function handleToggleViewMode(mode: "personalized" | "classic") {
    setViewMode(mode);
    const updated: UserPreferences = {
      ...prefs,
      preferredViewMode: mode,
      updatedAt: new Date().toISOString(),
    };
    handleUpdatePreferences(updated);
  }

  // Bilingual UI
  useEffect(() => {
    const saved = (localStorage.getItem("ts_lang") as Lang) ?? "en";
    if (saved === "hi") switchLang("hi", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore saved profile or client profile
  const [savedRec, setSavedRec] = useState<any>(null);
  const [restoreDismissed, setRestoreDismissed] = useState(false);
  const [profileLabel, setProfileLabel] = useState("My profile");
  const [profileFirm, setProfileFirm] = useState<string | null>(null);

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    const client = asked.get("client");
    const firm = asked.get("firm");
    if (client) {
      fetch(`/api/profile?label=${encodeURIComponent(client)}${firm ? `&firm=${encodeURIComponent(firm)}` : ""}`)
        .then(async (r) => ({ ok: r.ok, ...(await r.json()) }))
        .then((d) => {
          if (!d.ok) {
            setMessages((m) => [...m, { role: "assistant", content: `I could not open "${client}". ${d.error ?? "Try again from your workbook."}` }]);
            return;
          }
          setProfileFirm(firm);
          setProfileLabel(client);
          setRestoreDismissed(true);
          if (!d?.record?.profile) return;
          const st = d.record.intake_state?.profile
            ? d.record.intake_state
            : { profile: d.record.profile, notApplicable: [], estimates: [], covered: [], complete: false };
          setState(st);
          setMessages((m) => [
            ...m,
            { role: "assistant", content: `Opened client "${client}" from your workbook. Update anything in conversation — Save writes it back to their row.` },
          ]);
        })
        .catch(() => {});
      return;
    }
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => d?.record?.profile && setSavedRec(d.record))
      .catch(() => {});
  }, []);

  function restoreSaved() {
    if (!savedRec) return;
    const st = savedRec.intake_state?.profile
      ? savedRec.intake_state
      : { profile: savedRec.profile, notApplicable: [], estimates: [], covered: [], complete: false };
    setState(st);
    setRestoreDismissed(true);
    setMessages((m) => [
      ...m,
      { role: "assistant", content: "Welcome back! I've restored your saved profile — the computation on the right is live again. What's changed since last time?" },
    ]);
  }

  function loadSample(id: string) {
    const smp = SAMPLES.find((x) => x.id === id);
    if (!smp) return;
    setState({ profile: JSON.parse(JSON.stringify(smp.profile)), notApplicable: [], estimates: ["Sample data — replace with your real numbers"], covered: [], complete: false });
    setMessages((m) => [...m, { role: "assistant", content: smp.message }]);
  }

  function switchLang(next: Lang, silent = false) {
    setLang(next);
    localStorage.setItem("ts_lang", next);
    setMessages((m) =>
      m.length === 1 && m[0].role === "assistant"
        ? [{ role: "assistant", content: next === "hi" ? HINDI_OPENER : OPENER }]
        : m
    );
    if (!silent) trackEvent("feature_used", { feature: "lang_switch", lang: next });
  }

  const importRef = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  // Guide deep link
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith("#guide=")) return;
    const parts = decodeURIComponent(hash.slice(7)).split(",").filter(Boolean);
    if (!parts.length) return;
    const label = parts
      .map((p) => ({ salaried: "salary", business: "your business", professional: "freelancing/practice", rental: "rent", investor: "investments" } as Record<string, string>)[p] ?? p)
      .join(" + ");
    const opener = parts.includes("business")
      ? `Welcome from the Tax Guide! Since you run a business, let's start there: what was your total turnover this year, roughly? (If you're on the presumptive scheme, that's the only number I really need.)`
      : parts.includes("professional")
        ? `Welcome from the Tax Guide! For your freelance/professional work: what were your gross receipts this year, roughly?`
        : `Welcome from the Tax Guide! You mentioned earning from ${label}. Let's get the numbers — what's the biggest income first?`;
    Promise.resolve().then(() => {
      setMessages([{ role: "assistant", content: opener }]);
    });
  }, []);

  // Telemetry error listener
  useEffect(() => {
    let sent = false;
    const h = (e: ErrorEvent) => {
      if (sent) return;
      sent = true;
      fetch("/api/telemetry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "window.onerror", message: e.message }),
      }).catch(() => {});
    };
    window.addEventListener("error", h);
    return () => window.removeEventListener("error", h);
  }, []);

  function saveScenario() {
    if (!state?.profile || !cmp) return;
    if (scenarios.length >= scenarioCap) {
      setUpsell(`The free plan keeps ${scenarioCap} saved scenario — Pro lets you compare 3 side by side.`);
      return;
    }
    if (scenarios.length >= 3) return;
    const name = ["A", "B", "C"][scenarios.length];
    setScenarios([...scenarios, {
      name: `Scenario ${name}`,
      profile: JSON.parse(JSON.stringify(state.profile)),
      state: JSON.parse(JSON.stringify(state)),
      old: cmp.old.totalTaxLiability,
      new: cmp.new.totalTaxLiability,
      recommended: cmp.recommended,
    }]);
  }

  function loadScenario(s: any) {
    setState(s.state);
    setMessages((m) => [...m, { role: "assistant", content: `Loaded ${s.name} — the computation reflects it now.` }]);
  }

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  // Recompute on profile change
  useEffect(() => {
    const p = state?.profile;
    if (!p) return;
    const hasIncome =
      p.salary?.grossSalary || p.business?.netIncome || p.capitalGains || p.houseProperties?.length || p.otherSources;
    if (!hasIncome) return;
    fetch("/api/compute", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profile: p }),
    })
      .then((r) => r.json())
      .then((d) => !d.error && setResult(d))
      .catch(() => {});
  }, [state]);

  async function send(text?: string) {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", content: message }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, state, history: messages.slice(-10), lang }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (data.state?.complete && !state?.complete) trackEvent("onboarding_completed");
      if (messages.filter((x) => x.role === "user").length === 0) trackEvent("feature_used", { feature: "chat" });
      if (data.provider === "docimport/local") trackEvent("feature_used", { feature: "form16_import" });
      setState(data.state);
      setProvider(data.provider);
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (e: any) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Hmm, something went wrong on my side — try that again?" },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdf() {
    if (!state?.profile) return;
    const res = await fetch("/api/pdf", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profile: state.profile, estimates: state.estimates }),
    });
    if (res.status === 402) {
      const d = await res.json().catch(() => ({}));
      setUpsell(d.error ?? "Free plan PDF limit reached for today — Pro removes the limit.");
      return;
    }
    if (!res.ok) {
      setSaved("PDF generation failed — try again.");
      return;
    }
    trackEvent("feature_used", { feature: "pdf" });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "taxsense-filing-summary.pdf";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function saveProfile() {
    if (!state?.profile) return;
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profile: state.profile, intakeState: state, label: profileLabel, firm: profileFirm ?? undefined }),
    });
    const d = await res.json();
    setSaved(d.saved ? (d.mode === "demo" ? "Saved (demo mode — sign in to persist)" : "Saved to your account") : d.error);
  }

  function shareResults() {
    if (!state?.profile) return;
    const json = JSON.stringify(state.profile);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = `${window.location.origin}/s/${b64}`;
    navigator.clipboard?.writeText(url).then(
      () => setSaved("Share link copied — anyone with it sees a read-only summary."),
      () => setSaved(url)
    );
  }

  async function emailResults() {
    if (!state?.profile) return;
    const email = window.prompt("Send this snapshot to which email?");
    if (!email) return;
    try {
      const res = await fetch("/api/email-results", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, profile: state.profile }),
      });
      const d = await res.json();
      setSaved(res.ok ? d.message : d.error ?? "send failed");
    } catch {
      setSaved("send failed — try again");
    }
  }

  function exportProfile() {
    if (!state) return;
    const blob = new Blob([JSON.stringify({ taxsense: 1, state }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "taxsense-profile.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importProfile(file: File) {
    file.text().then((t) => {
      try {
        const data = JSON.parse(t);
        if (data?.state?.profile) {
          setState(data.state);
          setMessages((m) => [
            ...m,
            { role: "assistant", content: "Profile imported — your computation is refreshed. Anything to update?" },
          ]);
        }
      } catch {
        setMessages((m) => [...m, { role: "assistant", content: "That file didn't look like a TaxSense profile export." }]);
      }
    });
  }

  const cmp = result?.comparison;
  const opt = result?.optimizer;
  const score = result?.score;

  function shareWhatsApp() {
    if (!state?.profile || !cmp) return;
    trackEvent("feature_used", { feature: "share" });
    if (!window.confirm("The share link contains your income and deduction figures (no name, email or PAN). Anyone with the link can see them. Share it?")) return;
    const json = JSON.stringify(state.profile);
    const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const url = `${window.location.origin}/s/${b64}`;
    const text = `My tax under both regimes, computed by TaxSense AI 🧮\nOld: ${inr(cmp.old.totalTaxLiability)} · New: ${inr(cmp.new.totalTaxLiability)} → ${cmp.recommended} regime wins${cmp.savings > 0 ? ` (saves ${inr(cmp.savings)})` : ""}.\nSee the full breakdown: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  function pasteForm16() {
    setMessages((m) => [
      ...m,
      {
        role: "assistant",
        content:
          "📄 Open your Form 16 PDF, select all the text (Ctrl/Cmd+A), copy it, and paste it into this chat. It's read by our own parser on our server — never sent to an AI model — and your PAN/TAN are not stored. I'll pull out salary, TDS, HRA and deductions for you to check.",
      },
    ]);
  }

  const [fbSent, setFbSent] = useState(false);
  function sendFeedback(up: boolean) {
    setFbSent(true);
    fetch("/api/telemetry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: up ? "feedback_up" : "feedback_down" }),
    }).catch(() => {});
  }

  async function subscribeReminders() {
    const email = window.prompt(
      "Email for deadline reminders (7 days & 1 day before every due date).\n\nBy submitting you agree to the Privacy Policy (taxsense.mnbresearch.com/privacy) and to receive these reminders. One-click unsubscribe in every email."
    );
    if (!email) return;
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, consent: true }),
      });
      const d = await res.json();
      setSaved(res.ok ? d.message : d.error ?? "failed");
    } catch {
      setSaved("failed — try again");
    }
  }

  const activePersonaMeta = PERSONA_PROFILES[prefs.persona];

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-4">
      {/* Top Header Navigation */}
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-lg font-black text-brand-700 tracking-tight flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-emerald-600 text-xs font-bold text-white">TS</span>
            <span>TaxSense <span className="font-normal text-stone-400">AI</span></span>
          </Link>

          {/* Active Persona Badge & Switcher */}
          <button
            onClick={() => setCustomizeOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-100 hover:bg-stone-200 px-3 py-1 text-xs font-semibold text-stone-800 transition"
            title="Click to change your persona or reorder dashboard widgets"
          >
            <span>{activePersonaMeta.icon}</span>
            <span>{activePersonaMeta.title.split(" ")[0]} Workspace</span>
            <span className="text-[10px] text-stone-500 font-mono">▾</span>
          </button>
        </div>

        {/* View Mode Toggle & Actions */}
        <div className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5 text-xs text-stone-600">
          {/* View Mode Toggle */}
          <div className="flex rounded-lg bg-stone-200/80 p-0.5 text-xs font-medium">
            <button
              onClick={() => handleToggleViewMode("personalized")}
              className={`rounded-md px-2.5 py-1 transition flex items-center gap-1 ${
                viewMode === "personalized"
                  ? "bg-white text-stone-900 font-bold shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span>◫</span> Command Center
            </button>
            <button
              onClick={() => handleToggleViewMode("classic")}
              className={`rounded-md px-2.5 py-1 transition flex items-center gap-1 ${
                viewMode === "classic"
                  ? "bg-white text-stone-900 font-bold shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span>💬</span> Classic Chat
            </button>
          </div>

          <button
            onClick={() => setCustomizeOpen(true)}
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-brand-600 transition"
          >
            ⚙️ Customize
          </button>

          <Link
            href="/onboarding"
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-brand-600 transition hidden sm:inline"
          >
            Discovery Wizard
          </Link>

          {nextDl && (
            <Link
              href="/deadlines"
              title={nextDl.detail}
              className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-200 hidden md:inline"
            >
              ⏳ {nextDl.days} {t("daysLeft", lang)}
            </Link>
          )}

          <button
            onClick={() => switchLang(lang === "en" ? "hi" : "en")}
            className="rounded-full border border-stone-300 px-2.5 py-1 font-semibold text-stone-600 hover:border-brand-600 hover:text-brand-700"
            title={lang === "en" ? "हिंदी में देखें" : "Switch to English"}
          >
            {lang === "en" ? "हिंदी" : "EN"}
          </button>

          <AccountControl ent={ent} />

          <Link href="/tools" className="hover:text-brand-700 hidden lg:inline font-medium">Tools</Link>
          <Link href="/professional" className="hover:text-brand-700 hidden lg:inline font-medium">Practice</Link>
          <InstallApp compact />
        </div>
      </header>

      {/* Saved Profile Banner */}
      {savedRec && !restoreDismissed && !result && messages.length <= 1 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm">
          <span className="text-stone-700 text-xs sm:text-sm">
            👋 Welcome back — you have a saved profile
            {savedRec.updated_at && <span className="text-stone-500"> (updated {new Date(savedRec.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})</span>}.
          </span>
          <span className="flex gap-2">
            <button onClick={restoreSaved} className="rounded-md bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700">Restore</button>
            <button onClick={() => setRestoreDismissed(true)} className="rounded-md px-2 py-1 text-xs text-stone-500 hover:text-stone-700">Dismiss</button>
          </span>
        </div>
      )}

      {/* ================= VIEW MODE 1: PERSONAL COMMAND CENTER ================= */}
      {viewMode === "personalized" ? (
        <div className="space-y-4">
          {/* Persona Header Banner */}
          <div className="rounded-2xl border border-stone-800 bg-linear-to-r from-stone-900 via-stone-950 to-stone-900 p-5 text-stone-100 flex flex-wrap items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3.5">
              <span className="text-4xl">{activePersonaMeta.icon}</span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-bold text-white">{activePersonaMeta.title}</h1>
                  <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.2 text-[10px] font-bold">
                    Active Workspace
                  </span>
                </div>
                <p className="text-xs text-stone-400 mt-0.5">{activePersonaMeta.tagline}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={prefs.persona}
                onChange={(e) => {
                  const next = setPersona(prefs, e.target.value as UserPersona);
                  setPrefs(next);
                }}
                aria-label="Switch active persona"
                className="rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-semibold text-emerald-300 focus:border-emerald-500 focus:outline-hidden"
              >
                {(Object.keys(PERSONA_PROFILES) as UserPersona[]).map((pKey) => (
                  <option key={pKey} value={pKey}>
                    {PERSONA_PROFILES[pKey].icon} {PERSONA_PROFILES[pKey].title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setEditLayoutMode(!editLayoutMode)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition flex items-center gap-1.5 ${
                  editLayoutMode
                    ? "border-amber-400 bg-amber-500/20 text-amber-300"
                    : "border-stone-700 bg-stone-800 hover:bg-stone-700 text-white"
                }`}
              >
                <span>⠿</span> {editLayoutMode ? "Done Editing" : "Drag & Resize"}
              </button>

              <button
                onClick={() => setCustomizeOpen(true)}
                className="rounded-xl border border-stone-700 bg-stone-800 hover:bg-stone-700 px-3.5 py-2 text-xs font-semibold text-white transition flex items-center gap-1.5"
              >
                <span>⚙️</span> Customize Widgets
              </button>

              <Link
                href="/tools"
                className="rounded-xl border border-stone-700 bg-stone-950 hover:border-emerald-500/50 px-3 py-2 text-xs font-semibold text-stone-200 transition"
              >
                My Ranked Tools ↗
              </Link>

              <button
                onClick={() => handleToggleViewMode("classic")}
                className="rounded-xl bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs font-bold text-stone-950 transition"
              >
                Open Full Chat ↗
              </button>
            </div>
          </div>

          {editLayoutMode && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Interactive Layout Mode:</strong> Drag and drop any widget card onto another to reorder, or use the top-right controls on each card to resize (`Full` / `Half`) or hide.
              </span>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="underline font-bold text-amber-300 hover:text-white"
              >
                Restore hidden widgets →
              </button>
            </div>
          )}

          {/* Dynamic Grid of Configured Widgets */}
          <div className={`grid grid-cols-1 md:grid-cols-2 ${prefs.themeDensity === "compact" ? "gap-3" : "gap-5"}`}>
            {prefs.activeLayout.widgets
              .filter((w) => w.visible)
              .map((widgetConfig, visIndex) => {
                const isFull = widgetConfig.size === "full";
                const wrapperClass = isFull ? "md:col-span-2" : "col-span-1";

                const moveVisibleWidget = (dir: -1 | 1) => {
                  const all = [...prefs.activeLayout.widgets];
                  const fromIdx = all.findIndex((x) => x.widgetId === widgetConfig.widgetId);
                  const visibleIds = all.filter((x) => x.visible).map((x) => x.widgetId);
                  const targetVisId = visibleIds[visIndex + dir];
                  if (fromIdx < 0 || !targetVisId) return;
                  const toIdx = all.findIndex((x) => x.widgetId === targetVisId);
                  const [moved] = all.splice(fromIdx, 1);
                  all.splice(toIdx, 0, moved);
                  handleUpdatePreferences({
                    ...prefs,
                    activeLayout: {
                      ...prefs.activeLayout,
                      widgets: all.map((w, i) => ({ ...w, order: i + 1 })),
                    },
                  });
                };

                const toggleCardSize = () => {
                  handleUpdatePreferences({
                    ...prefs,
                    activeLayout: {
                      ...prefs.activeLayout,
                      widgets: prefs.activeLayout.widgets.map((w) =>
                        w.widgetId === widgetConfig.widgetId
                          ? { ...w, size: w.size === "full" ? "half" : "full" }
                          : w
                      ),
                    },
                  });
                };

                const hideCard = () => {
                  handleUpdatePreferences({
                    ...prefs,
                    activeLayout: {
                      ...prefs.activeLayout,
                      widgets: prefs.activeLayout.widgets.map((w) =>
                        w.widgetId === widgetConfig.widgetId ? { ...w, visible: false } : w
                      ),
                    },
                  });
                };

                const handleDrop = (targetId: string) => {
                  if (!draggedWidgetId || draggedWidgetId === targetId) return;
                  const all = [...prefs.activeLayout.widgets];
                  const fromIdx = all.findIndex((x) => x.widgetId === draggedWidgetId);
                  const toIdx = all.findIndex((x) => x.widgetId === targetId);
                  if (fromIdx < 0 || toIdx < 0) return;
                  const [moved] = all.splice(fromIdx, 1);
                  all.splice(toIdx, 0, moved);
                  setDraggedWidgetId(null);
                  handleUpdatePreferences({
                    ...prefs,
                    activeLayout: {
                      ...prefs.activeLayout,
                      widgets: all.map((w, i) => ({ ...w, order: i + 1 })),
                    },
                  });
                };

                let content: React.ReactNode = null;
                switch (widgetConfig.widgetId) {
                  case "tax_overview":
                    content = (
                      <TaxOverviewWidget
                        computation={result?.comparison}
                        profile={state?.profile}
                        onOpenPlanner={() => {
                          handleToggleViewMode("classic");
                          setTab("planner");
                        }}
                      />
                    );
                    break;
                  case "deadline_tracker":
                    content = <DeadlineTrackerWidget />;
                    break;
                  case "crypto_shield":
                    content = <CryptoVdaWidget />;
                    break;
                  case "tds_radar":
                    content = <TdsRadarWidget />;
                    break;
                  case "notice_radar":
                    content = <NoticeDefenseWidget />;
                    break;
                  case "regime_breakeven":
                    content = <RegimeBreakevenWidget />;
                    break;
                  case "client_roster":
                    content = <ClientWorkbookWidget />;
                    break;
                  case "corporate_mat":
                    content = <CorporateMatWidget />;
                    break;
                  case "act_crosswalk":
                    content = <DualActCrosswalkWidget />;
                    break;
                  case "mcp_api_bridge":
                    content = <McpBridgeWidget />;
                    break;
                  case "practice_analytics":
                    content = <PracticeAnalyticsWidget />;
                    break;
                  case "tax_audit_suite":
                    content = <TaxAuditWidget />;
                    break;
                  case "quick_actions":
                    content = (
                      <QuickActionsWidget
                        onOpenPlanner={() => {
                          handleToggleViewMode("classic");
                          setTab("planner");
                        }}
                        onGeneratePdf={downloadPdf}
                      />
                    );
                    break;
                  case "ai_assistant":
                    content = (
                      <AiCopilotWidget
                        onSendMessage={(msg) => {
                          handleToggleViewMode("classic");
                          send(msg);
                        }}
                        onOpenSplitChat={() => handleToggleViewMode("classic")}
                        busy={busy}
                      />
                    );
                    break;
                }

                if (!content) return null;

                return (
                  <div
                    key={widgetConfig.widgetId}
                    draggable={editLayoutMode}
                    onDragStart={() => editLayoutMode && setDraggedWidgetId(widgetConfig.widgetId)}
                    onDragOver={(e) => {
                      if (editLayoutMode) e.preventDefault();
                    }}
                    onDrop={() => editLayoutMode && handleDrop(widgetConfig.widgetId)}
                    className={`${wrapperClass} relative group ${
                      editLayoutMode ? "cursor-grab ring-1 ring-amber-500/40 rounded-2xl" : ""
                    }`}
                  >
                    {editLayoutMode && (
                      <div className="mb-1.5 flex items-center justify-between rounded-xl bg-stone-900/95 border border-amber-500/30 px-3 py-1.5 text-[11px]">
                        <span className="font-mono text-amber-300 font-bold">⠿ Drag to reorder</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveVisibleWidget(-1)}
                            className="rounded bg-stone-800 px-2 py-0.5 text-stone-200 hover:bg-stone-700"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            onClick={() => moveVisibleWidget(1)}
                            className="rounded bg-stone-800 px-2 py-0.5 text-stone-200 hover:bg-stone-700"
                          >
                            →
                          </button>
                          <button
                            type="button"
                            onClick={toggleCardSize}
                            className="rounded bg-stone-800 px-2 py-0.5 text-stone-200 hover:bg-stone-700"
                          >
                            {widgetConfig.size === "full" ? "Half Width" : "Full Width"}
                          </button>
                          <button
                            type="button"
                            onClick={hideCard}
                            className="rounded bg-red-950/60 px-2 py-0.5 text-red-300 hover:bg-red-900"
                          >
                            Hide ✕
                          </button>
                        </div>
                      </div>
                    )}
                    {content}
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        /* ================= VIEW MODE 2: CLASSIC SPLIT WORKSPACE ================= */
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
          {/* Chat panel */}
          <section className="flex h-[62vh] min-h-0 flex-col rounded-xl border border-stone-200 bg-white lg:h-auto">
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm " +
                      (m.role === "user"
                        ? "rounded-br-sm bg-brand-600 text-white"
                        : "rounded-bl-sm bg-stone-100 text-stone-800")
                    }
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {busy && <div className="px-2 text-sm text-stone-400">{t("thinking", lang)}</div>}
              <div ref={bottom} />
            </div>

            <div className="border-t border-stone-200 p-3">
              {messages.length <= 1 && !busy && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  <button
                    onClick={pasteForm16}
                    className="rounded-full border border-brand-600 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    {t("pasteForm16", lang)}
                  </button>
                  {quickChips(lang).map((q) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="rounded-full border border-stone-300 px-3 py-1.5 text-xs text-stone-600 hover:border-brand-600 hover:text-brand-700"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder={t("placeholder", lang)}
                  className="flex-1 rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-hidden focus:border-brand-600"
                />
                <button
                  onClick={() => send()}
                  disabled={busy}
                  className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                >
                  {t("send", lang)}
                </button>
              </div>

              {messages.length <= 1 && (
                <div className="mt-2 text-xs text-stone-400">
                  Try a sample:{" "}
                  {SAMPLES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => loadSample(s.id)}
                      className="mr-2 underline hover:text-stone-700"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Right computation panel */}
          <section className="flex flex-col rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div className="mb-3 flex items-center justify-between border-b border-stone-200 pb-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setTab("results")}
                  className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                    tab === "results"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  Computation Results
                </button>
                <button
                  onClick={() => setTab("planner")}
                  className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                    tab === "planner"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  What-If Planner Levers
                </button>
              </div>

              {cmp && (
                <span className="text-xs font-bold text-emerald-700">
                  Save {inr(cmp.savings)} in {cmp.recommended}
                </span>
              )}
            </div>

            {tab === "planner" ? (
              <Planner profile={state?.profile} />
            ) : !cmp ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-xs text-stone-400">
                <span className="text-3xl mb-2">⚡</span>
                <p>Answer the intake questions or paste your Form 16 to see live computation under both regimes.</p>
              </div>
            ) : (
              <div className="space-y-4 text-xs text-stone-700 overflow-y-auto max-h-[70vh] pr-1">
                {/* Both Regimes Comparison Card */}
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-3 ${
                      cmp.recommended === "old"
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-stone-200 bg-white"
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase text-stone-500">Old Regime</span>
                    <span className="text-lg font-black text-stone-900 block mt-0.5">
                      {inr(cmp.old.totalTaxLiability)}
                    </span>
                    <span className="text-[10px] text-stone-500">
                      Taxable: {inr(cmp.old.netTaxableIncome)}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border p-3 ${
                      cmp.recommended === "new"
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-stone-200 bg-white"
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase text-stone-500">New Regime (115BAC)</span>
                    <span className="text-lg font-black text-stone-900 block mt-0.5">
                      {inr(cmp.new.totalTaxLiability)}
                    </span>
                    <span className="text-[10px] text-stone-500">
                      Taxable: {inr(cmp.new.netTaxableIncome)}
                    </span>
                  </div>
                </div>

                {/* Optimization Advice */}
                {opt?.insights?.length > 0 && (
                  <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                      Optimization Levers Identified
                    </span>
                    {opt.insights.map((ins: any, idx: number) => (
                      <div key={idx} className="text-[11px] text-stone-700 border-t border-stone-100 pt-1.5">
                        <strong className="text-emerald-700">{ins.title}</strong>: {ins.detail}
                      </div>
                    ))}
                  </div>
                )}

                {/* PDF and Save Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={downloadPdf}
                    className="flex-1 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700 transition"
                  >
                    {t("downloadPdf", lang)}
                  </button>
                  <button
                    onClick={saveProfile}
                    className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-bold text-stone-700 hover:border-brand-600 transition"
                  >
                    {t("save", lang)}
                  </button>
                </div>

                {state?.profile && <ExcelWorking profile={state.profile} />}
                {state?.profile && <SealComputation key={JSON.stringify(state.profile)} profile={state.profile} />}

                <div className="flex flex-wrap gap-2 text-[11px] text-stone-500 pt-2 border-t border-stone-200">
                  <button onClick={shareResults} className="underline hover:text-brand-700">Share Link</button>
                  <span>·</span>
                  <button onClick={emailResults} className="underline hover:text-brand-700">Email Me</button>
                  <span>·</span>
                  <button onClick={shareWhatsApp} className="underline hover:text-brand-700">WhatsApp</button>
                  <span>·</span>
                  <button onClick={exportProfile} className="underline hover:text-brand-700">Export JSON</button>
                </div>

                <PdfHistory signedIn={!!ent?.signedIn} />
                {saved && <p className="text-xs text-stone-500 font-medium">{saved}</p>}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Hidden File Input for Import */}
      <input
        ref={importRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && importProfile(e.target.files[0])}
      />

      {/* Upsell Modal */}
      <UpsellModal message={upsell} onClose={() => setUpsell(null)} />

      {/* Customize Dashboard Modal */}
      <CustomizeDashboardModal
        prefs={prefs}
        isOpen={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        onUpdatePreferences={handleUpdatePreferences}
      />
    </main>
  );
}
