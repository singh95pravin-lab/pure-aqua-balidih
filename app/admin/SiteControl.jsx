"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_SITE_SETTINGS,
  getDiscountedJarPrice,
  saveSiteSettings,
} from "../site-config";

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
    tag: "❄️ CHILLED OFFER",
    text: "Garmi Special: Thanda & Meetha 20L RO Jar seedhe ghar ke gate par!",
  },
  {
    label: "🙏 Chhath / Puja",
    tag: "🙏 PUJA SEVA",
    text: "Puja aur Bhandara ke liye Shuddh 20L RO Paani — Advance booking khuli hai!",
  },
];

export default function SiteControl({ settings, onChangeSettings }) {
  const [draft, setDraft] = useState(() => ({
    ...settings,
    areasText: (settings.deliveryAreas || []).join(", "),
  }));
  const [saveFeedback, setSaveFeedback] = useState("");
  const [newPinVisible, setNewPinVisible] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState(null);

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

  function handleSaveAll(e) {
    e.preventDefault();
    const areas = draft.areasText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const saved = saveSiteSettings({
      ...draft,
      deliveryAreas: areas.length > 0 ? areas : DEFAULT_SITE_SETTINGS.deliveryAreas,
    });
    onChangeSettings(saved);
    setDraft((prev) => ({ ...prev, ...saved, areasText: saved.deliveryAreas.join(", ") }));
    setSaveFeedback("✅ Poori website ki settings & offers live update ho gayi! View Website par turant dikhega.");
    window.setTimeout(() => setSaveFeedback(""), 4500);
  }

  function handleResetDefaults() {
    if (!window.confirm("Website ki saari settings (Rates, Offer, Texts) default par reset karein?")) return;
    const saved = saveSiteSettings(DEFAULT_SITE_SETTINGS);
    onChangeSettings(saved);
    setDraft({ ...saved, areasText: saved.deliveryAreas.join(", ") });
    setSaveFeedback("🔄 Default settings wapas lagayi gayi!");
    window.setTimeout(() => setSaveFeedback(""), 3500);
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
        setDraft({ ...saved, areasText: saved.deliveryAreas.join(", ") });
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
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-sky-950 via-sky-900 to-cyan-800 p-5 text-white shadow-md">
        <div>
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cyan-200">
            🎛️ No-Code Website Controller
          </span>
          <h2 className="mt-2 text-xl font-black sm:text-2xl">Customer Website ki Har Cheez Yahan Se Badlein</h2>
          <p className="mt-1 text-xs text-sky-100 sm:text-sm">
            Offer banner, Discount %, Jar rates, Phone/UPI, Naam, Address aur Sections — sab yahin se control karein.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            👁️ Live Site Dekhein
          </a>
          <button
            type="submit"
            className="rounded-xl bg-emerald-500 px-5 py-2 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/30 hover:bg-emerald-400"
          >
            🚀 Save &amp; Publish Changes
          </button>
        </div>
      </div>

      {saveFeedback && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          {saveFeedback}
        </div>
      )}

      {/* 1. Hero Offer / Festival Banner Control */}
      <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-black text-slate-900">🎉 Hero Offer &amp; Festival Banner Control</h3>
            <p className="text-xs text-slate-500">
              Diwali, Holi, Chhath ya koi bhi special offer customer ko sabse upar Hero bar mein dikhayein.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-900 ring-1 ring-amber-200">
            <input
              type="checkbox"
              checked={Boolean(draft.offerEnabled)}
              onChange={(e) => updateField("offerEnabled", e.target.checked)}
              className="size-4 accent-amber-600"
            />
            {draft.offerEnabled ? "🟢 Offer Banner ON Hai" : "⚪ Offer Banner Band Hai"}
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="self-center text-xs font-bold text-slate-500">1-Tap Offer Presets:</span>
          {OFFER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyOfferPreset(preset)}
              className="rounded-full border border-amber-200 bg-amber-50/70 px-3 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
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
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Hero Offer Bar Message</label>
            <input
              type="text"
              value={draft.offerText}
              onChange={(e) => updateField("offerText", e.target.value)}
              placeholder="Jaise: Diwali Special — 100+ Jars pe 15% OFF!"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {draft.offerEnabled && (
          <div className="mt-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm">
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
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Serving Area Badge</label>
            <input
              type="text"
              value={draft.servingBadge}
              onChange={(e) => updateField("servingBadge", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-xs font-bold text-slate-700">Hero Sub-Description</label>
          <textarea
            rows={2}
            value={draft.heroSubText}
            onChange={(e) => updateField("heroSubText", e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
          />
        </div>
      </section>

      {/* 2. Rates & Bulk Discount Percentage Control */}
      <section className="rounded-2xl border border-cyan-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-black text-slate-900">💰 Jar Rates &amp; Discount % Control</h3>
        <p className="text-xs text-slate-500">
          Rate ya Discount % badalte hi Rate Cards, Booking Form aur Bulk Calculator sab jagah rate badal jayega.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold text-slate-700">Plant Pickup Rate (₹ / jar)</label>
            <input
              type="number"
              min="1"
              max="500"
              value={draft.plantPickupRate}
              onChange={(e) => updateField("plantPickupRate", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-teal-700 outline-none focus:border-cyan-500"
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
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-sky-700 outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Bulk Discount % (e.g. 10, 15, 0)</label>
            <input
              type="number"
              min="0"
              max="80"
              value={draft.bulkDiscountPercent}
              onChange={(e) => updateField("bulkDiscountPercent", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-indigo-700 outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Discount Min Jars (e.g. 100)</label>
            <input
              type="number"
              min="10"
              max="500"
              value={draft.bulkDiscountMinJars}
              onChange={(e) => updateField("bulkDiscountMinJars", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-black text-slate-900 outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-sky-50 px-4 py-3 text-xs font-bold text-sky-900">
          💡 Live Preview: Plant Pickup <strong>₹{draft.plantPickupRate}/jar</strong> • Ghar Delivery{" "}
          <strong>₹{draft.homeDeliveryRate}/jar</strong> • Bulk ({draft.bulkDiscountMinJars}+ Jars pe{" "}
          {draft.bulkDiscountPercent}% OFF): <strong>₹{discountedPrice}/jar</strong>
        </div>
      </section>

      {/* 3. Owner Details, Phone, UPI & Delivery Areas */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-black text-slate-900">👤 Business Details, Phone, UPI &amp; Areas</h3>
        <p className="text-xs text-slate-500">
          Agar aap site kisi aur ko de rahe hain toh Owner Name, WhatsApp Number aur UPI ID yahin se badlein.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-slate-700">Owner / Dost ka Naam</label>
            <input
              type="text"
              value={draft.ownerName}
              onChange={(e) => updateField("ownerName", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Call &amp; WhatsApp Number (10 digit)</label>
            <input
              type="tel"
              maxLength={14}
              value={draft.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">UPI ID (QR / Payments)</label>
            <input
              type="text"
              value={draft.upiId}
              onChange={(e) => updateField("upiId", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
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
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Plant Timing</label>
            <input
              type="text"
              value={draft.plantTiming}
              onChange={(e) => updateField("plantTiming", e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-bold text-slate-700">
            Delivery Areas (Comma se alag likhein — Order Form dropdown aur Footer dono update honge)
          </label>
          <input
            type="text"
            value={draft.areasText}
            onChange={(e) => updateField("areasText", e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
          />
        </div>
      </section>

      {/* 4. Payment Gateway Security Status & Live Razorpay Setup */}
      <section className="rounded-2xl border border-purple-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-black text-slate-900">💳 Payment Gateway Status (Razorpay + UPI Verify)</h3>
            <p className="text-xs text-slate-500">
              Verified UPI payment callback (`/api/payment/verify`) HMAC-SHA256 security ke saath active hai.
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-extrabold ${
              gatewayStatus?.configured
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {gatewayStatus?.configured
              ? `🟢 Razorpay Connected (${gatewayStatus.keyPrefix})`
              : "🟡 UTR + Sandbox Test Mode (Keys Pending)"}
          </span>
        </div>

        <div className="mt-3 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
          <p className="font-bold text-slate-800">Real Bank Auto-Verification Chalu Karne Ke Liye (Sirf 2 Minute):</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-4">
            <li>Razorpay Dashboard se <code>RAZORPAY_KEY_ID</code> aur <code>RAZORPAY_KEY_SECRET</code> banayein.</li>
            <li>Project ke <code>.env.local</code> (ya Vercel Environment Variables) mein add karein (<code>.env.example</code> mein format diya hai).</li>
            <li>Optional Webhook URL set karein: <code>/api/payment/webhook</code> with <code>RAZORPAY_WEBHOOK_SECRET</code>.</li>
          </ol>
        </div>
      </section>

      {/* 5. Visibility Toggles, Admin PIN & Backup */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-black text-slate-900">🔐 Admin PIN, Section Visibility &amp; Backup</h3>

        <div className="mt-4 flex flex-wrap gap-3">
          {[
            ["showHeroVideo", "🎬 Hero Story Video Dikhayein"],
            ["showBulkCalculator", "🎉 Bulk Rate Calculator Dikhayein"],
            ["showTempoRoute", "🚚 Tempo Route Timing Table Dikhayein"],
          ].map(([key, lbl]) => (
            <label
              key={key}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800"
            >
              <input
                type="checkbox"
                checked={Boolean(draft[key])}
                onChange={(e) => updateField(key, e.target.checked)}
                className="size-4 accent-cyan-700"
              />
              {lbl}
            </label>
          ))}
        </div>

        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[0.7fr_1.3fr] sm:items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700">Admin Panel PIN Badlein</label>
            <div className="mt-1 flex gap-2">
              <input
                type={newPinVisible ? "text" : "password"}
                maxLength={8}
                value={draft.adminPin}
                onChange={(e) => updateField("adminPin", e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black tracking-widest outline-none focus:border-cyan-500"
              />
              <button
                type="button"
                onClick={() => setNewPinVisible((v) => !v)}
                className="rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600"
              >
                {newPinVisible ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportSettingsJson}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              📥 Settings Backup Download
            </button>
            <label className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100">
              📤 Settings Restore Karein
              <input type="file" accept=".json,application/json" onChange={importSettingsJson} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              🔄 Default Reset
            </button>
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="w-full rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-emerald-600/20 hover:brightness-105 sm:w-auto"
        >
          🚀 Saari Settings &amp; Offers Live Save Karein
        </button>
      </div>
    </form>
  );
}
