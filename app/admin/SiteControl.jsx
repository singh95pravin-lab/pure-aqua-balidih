"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CreditCard,
  Download,
  ExternalLink,
  IndianRupee,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  DEFAULT_SITE_SETTINGS,
  extractAreaNames,
  getDiscountedJarPrice,
  normalizeDeliveryAreaRoutes,
  saveSiteSettings,
} from "../site-config";
import { PageHeader, SectionCard } from "./components/AdminUI";

const OFFER_PRESETS = [
  {
    label: "🪔 Diwali Offer",
    tag: "🪔 DIWALI SPECIAL",
    text: "Diwali Dhamaka: 100+ Jars booking par extra chhoot aur fast delivery!",
  },
  {
    label: "🎨 Holi Offer",
    tag: "🎨 HOLI SPECIAL",
    text: "Holi Party & Function ke liye Bulk 20L RO Jars par special discount!",
  },
  {
    label: "☀️ Garmi Offer",
    tag: "💧 PURE RO OFFER",
    text: "Garmi Special: Shuddh & Fresh 20L RO Jar seedhe ghar ke gate par!",
  },
  {
    label: "🙏 Chhath / Puja",
    tag: "🙏 PUJA SEVA",
    text: "Puja aur Bhandara ke liye Shuddh 20L RO Paani — Advance booking khuli hai!",
  },
];

const ROUTE_STATUS_OPTIONS = ["Tempo Route", "Morning Only", "Evening Only", "Paused"];

export default function SiteControl({ settings, onChangeSettings, onResetDemoKhata, onClearAllOrders }) {
  const [draft, setDraft] = useState(() => {
    const existingRoutes = normalizeDeliveryAreaRoutes(
      settings.deliveryAreaRoutes,
      settings.deliveryAreas
    );
    return {
      ...settings,
      areaRoutes: existingRoutes,
      currentVehicleRoute: settings.currentVehicleRoute || "Plant se Subah & Shaam Tempo Route",
    };
  });
  const [newAreaRow, setNewAreaRow] = useState({
    name: "",
    morningTime: "6:30 – 8:00 AM",
    eveningTime: "4:30 – 6:00 PM",
    routeName: "Tempo Route",
  });
  const [saveFeedback, setSaveFeedback] = useState("");
  const [areasFeedback, setAreasFeedback] = useState({ ok: true, msg: "" });
  const [savingAll, setSavingAll] = useState(false);
  const [savingAreas, setSavingAreas] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState(null);

  // Danger Zone protection state
  const [dangerPin, setDangerPin] = useState("");
  const [dangerUnlocked, setDangerUnlocked] = useState(false);
  const [dangerBusy, setDangerBusy] = useState(false);
  const [dangerError, setDangerError] = useState("");

  useEffect(() => {
    fetch("/api/payment/status")
      .then((r) => r.json())
      .then((d) => setGatewayStatus(d))
      .catch(() => setGatewayStatus({ configured: false, mode: "demo_utr" }));
  }, []);

  const discountedPrice = getDiscountedJarPrice(draft);

  function updateField(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function applyOfferPreset(preset) {
    setDraft((prev) => ({
      ...prev,
      offerEnabled: true,
      offerTag: preset.tag,
      offerText: preset.text,
    }));
  }

  useEffect(() => {
    if (!settings?.adminUpdatedAt) return;
    const syncedRoutes = normalizeDeliveryAreaRoutes(
      settings.deliveryAreaRoutes,
      settings.deliveryAreas
    );
    setDraft((prev) => ({
      ...prev,
      ...settings,
      areaRoutes: syncedRoutes,
    }));
  }, [settings?.adminUpdatedAt]);

  function updateAreaRoute(idx, field, value) {
    setDraft((prev) => ({
      ...prev,
      areaRoutes: (prev.areaRoutes || []).map((row, i) => {
        if (i !== idx) return row;
        const nextRow = { ...row, [field]: value };
        if (field === "routeName") {
          nextRow.active = String(value).toLowerCase() !== "paused";
        }
        return nextRow;
      }),
    }));
  }

  function addAreaRoutePlusOne() {
    const areaName = newAreaRow.name.trim();
    if (!areaName) return;
    const routeName = newAreaRow.routeName.trim() || "Tempo Route";
    setDraft((prev) => ({
      ...prev,
      areaRoutes: [
        ...(prev.areaRoutes || []),
        {
          id: `area-${Date.now()}`,
          name: areaName,
          morningTime: newAreaRow.morningTime.trim() || "6:30 – 8:00 AM",
          eveningTime: newAreaRow.eveningTime.trim() || "4:30 – 6:00 PM",
          routeName,
          active: routeName.toLowerCase() !== "paused",
        },
      ],
    }));
    setNewAreaRow({
      name: "",
      morningTime: "6:30 – 8:00 AM",
      eveningTime: "4:30 – 6:00 PM",
      routeName: "Tempo Route",
    });
  }

  function removeAreaRoute(idx) {
    setDraft((prev) => ({
      ...prev,
      areaRoutes: (prev.areaRoutes || []).filter((_, i) => i !== idx),
    }));
  }

  function buildNormalizedSettingsFromDraft() {
    const cleanRoutes = normalizeDeliveryAreaRoutes(draft.areaRoutes, draft.deliveryAreas);
    const areas = extractAreaNames(cleanRoutes);
    return {
      cleanRoutes,
      saved: saveSiteSettings({
        ...draft,
        deliveryAreaRoutes: cleanRoutes,
        deliveryAreas: areas.length > 0 ? areas : DEFAULT_SITE_SETTINGS.deliveryAreas,
      }),
    };
  }

  async function handleSaveAreasOnly() {
    if (savingAreas) return;
    setSavingAreas(true);
    setAreasFeedback({ ok: true, msg: "" });
    try {
      const { cleanRoutes, saved } = buildNormalizedSettingsFromDraft();
      const res = await Promise.resolve(onChangeSettings(saved));
      setDraft((prev) => ({
        ...prev,
        ...saved,
        areaRoutes: cleanRoutes,
      }));
      if (res && res.ok === false) {
        setAreasFeedback({ ok: false, msg: res.error || "Firebase mein save nahi ho paya." });
      } else {
        setAreasFeedback({ ok: true, msg: "✅ Areas & Timings Firebase mein save ho gaye!" });
        window.setTimeout(() => setAreasFeedback({ ok: true, msg: "" }), 4500);
      }
    } catch {
      setAreasFeedback({ ok: false, msg: "Network error — Areas save nahi ho paye." });
    } finally {
      setSavingAreas(false);
    }
  }

  async function handleSaveAll(e) {
    e.preventDefault();
    if (savingAll) return;
    setSavingAll(true);
    try {
      const { cleanRoutes, saved } = buildNormalizedSettingsFromDraft();
      const res = await Promise.resolve(onChangeSettings(saved));
      setDraft((prev) => ({
        ...prev,
        ...saved,
        areaRoutes: cleanRoutes,
      }));
      if (res && res.ok === false) {
        setSaveFeedback(`⚠️ Local mein save hua, lekin Firebase error: ${res.error}`);
      } else {
        setSaveFeedback("✅ Poori website ki settings, delivery areas & timings live update ho gayi!");
      }
      window.setTimeout(() => setSaveFeedback(""), 4500);
    } finally {
      setSavingAll(false);
    }
  }

  async function handleUnlockDangerZone() {
    if (!dangerPin.trim() || dangerBusy) return;
    setDangerBusy(true);
    setDangerError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_pin", pin: dangerPin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.verified) {
        setDangerUnlocked(true);
        setDangerError("");
        setDangerPin("");
      } else {
        setDangerError(data?.error || "Galat Admin PIN — Danger Zone unlock nahi hua.");
      }
    } catch {
      setDangerError("Server verification failed. Please try again.");
    } finally {
      setDangerBusy(false);
    }
  }

  function handleResetDefaults() {
    if (!dangerUnlocked) return;
    if (!window.confirm("Website ki saari settings (Rates, Offer, Texts) default par reset karein?")) return;
    const saved = saveSiteSettings(DEFAULT_SITE_SETTINGS);
    onChangeSettings(saved);
    setDraft({
      ...saved,
      areaRoutes: normalizeDeliveryAreaRoutes(saved.deliveryAreaRoutes, saved.deliveryAreas),
    });
    setSaveFeedback("🔄 Default settings wapas lagayi gayi!");
    window.setTimeout(() => setSaveFeedback(""), 3500);
  }

  function handleDemoKhataReset() {
    if (!dangerUnlocked || !onResetDemoKhata) return;
    if (!window.confirm("WARNING: Current Khata Book data replace hokar Sample Demo Customers reload honge. Continue?")) {
      return;
    }
    onResetDemoKhata();
    setSaveFeedback("🧪 Sample Demo Khata customers reload ho gaye!");
    window.setTimeout(() => setSaveFeedback(""), 4000);
  }

  function exportSettingsJson() {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `pure-aqua-settings-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function importSettingsJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const saved = saveSiteSettings(parsed);
        onChangeSettings(saved);
        const restoredRoutes = normalizeDeliveryAreaRoutes(
          saved.deliveryAreaRoutes,
          saved.deliveryAreas
        );
        setDraft({ ...saved, areaRoutes: restoredRoutes });
        setSaveFeedback("✅ Backup file se settings restore ho gayi!");
      } catch {
        setSaveFeedback("⚠️ Galat JSON backup file hai.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <PageHeader
        icon={SlidersHorizontal}
        badge="No-Code Website Controller"
        title="Settings & Public Website Control"
        description="Offer banner, Discount %, Jar rates, Phone/UPI, Business details, Admin PIN, and Backup controls."
        actions={
          <>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <ExternalLink className="size-3.5" />
              Live Site
            </a>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-emerald-950/25 transition hover:bg-emerald-400 sm:text-sm"
            >
              <Save className="size-4" />
              Save &amp; Publish
            </button>
          </>
        }
      />

      {saveFeedback && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900 sm:text-sm">
          {saveFeedback}
        </div>
      )}

      {/* 1. Hero Offer / Festival Banner Control */}
      <SectionCard
        title="Hero Offer & Festival Banner Control"
        subtitle="Diwali, Holi, Chhath ya koi bhi special offer customer ko sabse upar Hero bar mein dikhayein."
        icon={Sparkles}
        action={
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-extrabold text-amber-900">
            <input
              type="checkbox"
              checked={Boolean(draft.offerEnabled)}
              onChange={(e) => updateField("offerEnabled", e.target.checked)}
              className="size-4 accent-amber-600"
            />
            {draft.offerEnabled ? "Offer Banner ON" : "Offer Banner OFF"}
          </label>
        }
      >
        <div className="flex flex-wrap gap-2">
          <span className="self-center text-xs font-bold text-slate-500">1-Tap Presets:</span>
          {OFFER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyOfferPreset(preset)}
              className="rounded-full border border-amber-200 bg-amber-50/70 px-3 py-1 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-[0.7fr_1.3fr]">
          <div>
            <label className="block text-xs font-bold text-slate-700">Offer Tag / Badge</label>
            <input
              type="text"
              value={draft.offerTag}
              onChange={(e) => updateField("offerTag", e.target.value)}
              placeholder="Jaise: 🪔 DIWALI OFFER"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Hero Offer Bar Message</label>
            <input
              type="text"
              value={draft.offerText}
              onChange={(e) => updateField("offerText", e.target.value)}
              placeholder="Jaise: Diwali Special — 100+ Jars pe 15% OFF!"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
            />
          </div>
        </div>

        {draft.offerEnabled && (
          <div className="mt-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-2.5 text-sm font-bold text-white shadow-xs">
            <span className="mr-2 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-black">{draft.offerTag}</span>
            {draft.offerText}
          </div>
        )}

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700">Hero Main Slogan (Title)</label>
            <input
              type="text"
              value={draft.heroSlogan}
              onChange={(e) => updateField("heroSlogan", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Serving Area Badge</label>
            <input
              type="text"
              value={draft.servingBadge}
              onChange={(e) => updateField("servingBadge", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-bold text-slate-700">Hero Sub-Description</label>
          <textarea
            rows={2}
            value={draft.heroSubText}
            onChange={(e) => updateField("heroSubText", e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
          />
        </div>
      </SectionCard>

      {/* 2. Rates & Bulk Discount Percentage Control */}
      <SectionCard
        title="Jar Rates & Bulk Discount %"
        subtitle="Rate ya Discount % badalte hi Rate Cards, Booking Form aur Bulk Calculator update ho jayega."
        icon={IndianRupee}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold text-slate-700">Plant Pickup Rate (₹ / jar)</label>
            <input
              type="number"
              min="1"
              max="500"
              value={draft.plantPickupRate}
              onChange={(e) => updateField("plantPickupRate", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-teal-700 outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Home Delivery Rate (₹ / jar)</label>
            <input
              type="number"
              min="1"
              max="500"
              value={draft.homeDeliveryRate}
              onChange={(e) => updateField("homeDeliveryRate", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-sky-700 outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Bulk Discount %</label>
            <input
              type="number"
              min="0"
              max="80"
              value={draft.bulkDiscountPercent}
              onChange={(e) => updateField("bulkDiscountPercent", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-indigo-700 outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Discount Min Jars</label>
            <input
              type="number"
              min="10"
              max="500"
              value={draft.bulkDiscountMinJars}
              onChange={(e) => updateField("bulkDiscountMinJars", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-slate-900 outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50/80 px-4 py-3 text-xs font-bold text-sky-900">
          Live Preview: Plant Pickup <strong>₹{draft.plantPickupRate}/jar</strong> • Home Delivery{" "}
          <strong>₹{draft.homeDeliveryRate}/jar</strong> • Bulk ({draft.bulkDiscountMinJars}+ Jars pe{" "}
          {draft.bulkDiscountPercent}% OFF): <strong>₹{discountedPrice}/jar</strong>
        </div>
      </SectionCard>

      {/* 3. Owner Details, Phone, UPI & Delivery Areas */}
      <SectionCard
        title="Business Details, Phone, UPI & Delivery Areas"
        subtitle="Owner Name, WhatsApp Number, UPI ID, aur Delivery Areas yahan se update karein."
        icon={Building2}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-slate-700">Owner Name</label>
            <input
              type="text"
              value={draft.ownerName}
              onChange={(e) => updateField("ownerName", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Call &amp; WhatsApp Number</label>
            <input
              type="tel"
              maxLength={14}
              value={draft.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">UPI ID (QR / Payments)</label>
            <input
              type="text"
              value={draft.upiId}
              onChange={(e) => updateField("upiId", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700">Plant Address (Footer &amp; Slip)</label>
            <input
              type="text"
              value={draft.plantAddress}
              onChange={(e) => updateField("plantAddress", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Plant Timing</label>
            <input
              type="text"
              value={draft.plantTiming}
              onChange={(e) => updateField("plantTiming", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold text-slate-700">
            FSSAI Registration No. (Optional — blank chhodne par Lab Report mein hide rahega)
          </label>
          <input
            type="text"
            value={draft.fssaiNumber || ""}
            onChange={(e) => updateField("fssaiNumber", e.target.value)}
            placeholder="e.g. 21124010000123 (khali chhodein agar nahi hai)"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
          />
        </div>

        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-800">
                Delivery Areas, Timing &amp; Tempo Route ({(draft.areaRoutes || []).length} Areas)
              </label>
              <p className="text-[11px] text-slate-500">
                Har area ka naam, Subah Timing, Shaam Timing aur Route status edit karein ya naya area add karein.
              </p>
            </div>
          </div>

          {/* Add New Area Row at Top */}
          <div className="grid gap-2 rounded-xl border border-sky-200 bg-sky-50/60 p-3 sm:grid-cols-[1.3fr_1fr_1fr_0.95fr_auto]">
            <input
              type="text"
              value={newAreaRow.name}
              onChange={(e) => setNewAreaRow((p) => ({ ...p, name: e.target.value }))}
              placeholder="Naya Area / Mohalla..."
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-sky-500"
            />
            <input
              type="text"
              value={newAreaRow.morningTime}
              onChange={(e) => setNewAreaRow((p) => ({ ...p, morningTime: e.target.value }))}
              placeholder="Subah (e.g. 6:30 – 8:00 AM)"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <input
              type="text"
              value={newAreaRow.eveningTime}
              onChange={(e) => setNewAreaRow((p) => ({ ...p, eveningTime: e.target.value }))}
              placeholder="Shaam (e.g. 4:30 – 6:00 PM)"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
            <select
              value={newAreaRow.routeName}
              onChange={(e) => setNewAreaRow((p) => ({ ...p, routeName: e.target.value }))}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-sky-900 outline-none focus:border-sky-500"
            >
              {ROUTE_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addAreaRoutePlusOne}
              className="rounded-lg bg-sky-950 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-sky-900"
            >
              + Add Area
            </button>
          </div>

          {/* Column Labels (Desktop) */}
          <div className="hidden gap-2 px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 sm:grid sm:grid-cols-[1.3fr_1fr_1fr_0.95fr_auto]">
            <span>Area / Mohalla Name</span>
            <span>Subah Timing</span>
            <span>Shaam Timing</span>
            <span>Route / Status</span>
            <span className="w-8 text-center">Del</span>
          </div>

          {/* Scrollable List of Delivery Areas */}
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
            {(draft.areaRoutes || []).map((row, idx) => {
              const routeOpts = ROUTE_STATUS_OPTIONS.includes(row.routeName)
                ? ROUTE_STATUS_OPTIONS
                : [row.routeName, ...ROUTE_STATUS_OPTIONS].filter(Boolean);
              return (
                <div
                  key={row.id || `area-row-${idx}`}
                  className="grid items-center gap-2 rounded-lg border border-slate-200/80 bg-white p-2 sm:grid-cols-[1.3fr_1fr_1fr_0.95fr_auto]"
                >
                  <input
                    type="text"
                    value={row.name || ""}
                    onChange={(e) => updateAreaRoute(idx, "name", e.target.value)}
                    placeholder="Area / Mohalla Name"
                    className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={row.morningTime || ""}
                    onChange={(e) => updateAreaRoute(idx, "morningTime", e.target.value)}
                    placeholder="Subah Timing"
                    className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={row.eveningTime || ""}
                    onChange={(e) => updateAreaRoute(idx, "eveningTime", e.target.value)}
                    placeholder="Shaam Timing"
                    className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-sky-500"
                  />
                  <select
                    value={row.routeName || "Tempo Route"}
                    onChange={(e) => updateAreaRoute(idx, "routeName", e.target.value)}
                    className={`rounded-md border border-slate-200 px-2 py-1.5 text-xs font-bold outline-none focus:border-sky-500 ${
                      String(row.routeName || "").toLowerCase() === "paused"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-white text-sky-800"
                    }`}
                  >
                    {routeOpts.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeAreaRoute(idx)}
                    title="Remove area"
                    className="rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Abhi Gaadi / Plant Kahan Hai &amp; Kahan Ja Rahi Hai?
            </label>
            <input
              type="text"
              value={draft.currentVehicleRoute || ""}
              onChange={(e) => updateField("currentVehicleRoute", e.target.value)}
              placeholder="Jaise: Plant se Balidih Basti & Railway Colony route par ja rahi hai"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-500"
            />
          </div>

          {areasFeedback.msg && (
            <div
              role="status"
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                areasFeedback.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {areasFeedback.msg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] font-medium text-slate-500">
              Save karte hi customer booking dropdown aur Tempo Route table turant update ho jayega.
            </p>
            <button
              type="button"
              disabled={savingAreas}
              onClick={handleSaveAreasOnly}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 sm:text-sm"
            >
              {savingAreas ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {savingAreas ? "Saving..." : "💾 Save Areas & Tempo Route"}
            </button>
          </div>
        </div>
      </SectionCard>

      {/* 4. Payment Gateway Status */}
      <SectionCard
        title="Payment Gateway Status (Razorpay + UPI Verify)"
        subtitle="HMAC-SHA256 verified payment callback (/api/payment/verify) active hai."
        icon={CreditCard}
        action={
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              gatewayStatus?.configured
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {gatewayStatus?.configured
              ? `Razorpay Connected (${gatewayStatus.keyPrefix})`
              : "UTR + Sandbox Mode (Keys Pending)"}
          </span>
        }
      >
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs text-slate-600">
          <p className="font-bold text-slate-800">Real Bank Auto-Verification Setup:</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4">
            <li>Razorpay Dashboard se <code>RAZORPAY_KEY_ID</code> aur <code>RAZORPAY_KEY_SECRET</code> banayein.</li>
            <li><code>.env.local</code> ya Vercel Environment Variables mein add karein (see <code>.env.example</code>).</li>
            <li>Optional Webhook URL: <code>/api/payment/webhook</code> with <code>RAZORPAY_WEBHOOK_SECRET</code>.</li>
          </ol>
        </div>
      </SectionCard>

      {/* 5. Admin PIN, Section Visibility & Backup */}
      <SectionCard
        title="Admin PIN, Section Visibility & Settings Backup"
        subtitle="Control visible sections on the homepage, update your PIN, or export/restore settings."
        icon={SlidersHorizontal}
      >
        <div className="flex flex-wrap gap-3">
          {[
            ["showHeroVideo", "Hero Story Video Dikhayein"],
            ["showBulkCalculator", "Bulk Rate Calculator Dikhayein"],
            ["showTempoRoute", "Tempo Route Timing Table Dikhayein"],
          ].map(([key, lbl]) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-sky-200 hover:bg-sky-50/40"
            >
              <input
                type="checkbox"
                checked={Boolean(draft[key])}
                onChange={(e) => updateField(key, e.target.checked)}
                className="size-4 accent-sky-700"
              />
              {lbl}
            </label>
          ))}
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[0.85fr_1.15fr] sm:items-end">
          <div className="rounded-xl border border-sky-100 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900">
            <strong className="block font-extrabold">Server-Side Admin PIN</strong>
            <span className="mt-0.5 block text-[11px] text-sky-800">
              Admin PIN is managed securely via <code>ADMIN_PIN</code> / <code>ADMIN_PIN_HASH</code> in <code>.env.local</code> or Vercel Environment Variables (never stored in browser).
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportSettingsJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100"
            >
              <Download className="size-3.5" />
              Settings Backup JSON
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100">
              <Upload className="size-3.5" />
              Restore JSON
              <input type="file" accept=".json,application/json" onChange={importSettingsJson} className="hidden" />
            </label>
          </div>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-emerald-600/20 transition hover:brightness-105 sm:w-auto"
        >
          <Save className="size-4" />
          Saari Settings &amp; Offers Live Save Karein
        </button>
      </div>

      {/* 6. Protected Danger Zone */}
      <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200/70 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-rose-100 text-rose-700">
              <ShieldAlert className="size-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-rose-950">Danger Zone</h3>
              <p className="text-xs text-rose-700">
                Protected destructive actions — verify your Admin PIN before resetting Demo Khata or Website Defaults.
              </p>
            </div>
          </div>

          {dangerUnlocked && (
            <button
              type="button"
              onClick={() => setDangerUnlocked(false)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
            >
              Lock Danger Zone
            </button>
          )}
        </div>

        {!dangerUnlocked ? (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={dangerPin}
              onChange={(e) => setDangerPin(e.target.value)}
              placeholder="Enter Admin PIN to unlock"
              className="w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-bold tracking-widest outline-none focus:border-rose-500 sm:max-w-xs"
            />
            <button
              type="button"
              onClick={handleUnlockDangerZone}
              className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-rose-800"
            >
              Unlock Danger Zone
            </button>
            {dangerError && <p className="text-xs font-bold text-rose-700">{dangerError}</p>}
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            {onClearAllOrders && (
              <button
                type="button"
                onClick={onClearAllOrders}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="size-3.5" />
                Clear All Website Orders
              </button>
            )}
            {onResetDemoKhata && (
              <button
                type="button"
                onClick={handleDemoKhataReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100"
              >
                <RotateCcw className="size-3.5" />
                Demo Reset (Reload Sample Khata)
              </button>
            )}
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100"
            >
              <RotateCcw className="size-3.5" />
              Reset Website Settings to Default
            </button>
          </div>
        )}
      </section>
    </form>
  );
}
