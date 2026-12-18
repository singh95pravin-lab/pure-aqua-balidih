"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, Truck, UserX } from "lucide-react";
import { PageHeader, SectionCard } from "./AdminUI";

export default function SecuritySettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [ownerSource, setOwnerSource] = useState("env");
  const [driverPinEnabled, setDriverPinEnabled] = useState(false);
  const [driverPinPlain, setDriverPinPlain] = useState("");
  const [showDriverPin, setShowDriverPin] = useState(false);

  const [ownerForm, setOwnerForm] = useState({ currentPin: "", newPin: "", confirmPin: "" });
  const [driverPinInput, setDriverPinInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ ok: false, msg: "" });

  async function loadSecurity() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/security", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setOwnerSource(data.ownerSource || "env");
        setDriverPinEnabled(Boolean(data.driverPinEnabled));
        setDriverPinPlain(data.driverPinPlain || "");
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSecurity();
  }, []);

  async function handleChangeOwnerPin(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback({ ok: false, msg: "" });
    try {
      const res = await fetch("/api/admin/security", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change_owner_pin", ...ownerForm }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setOwnerSource("firestore");
        setOwnerForm({ currentPin: "", newPin: "", confirmPin: "" });
        setFeedback({ ok: true, msg: "✅ Owner PIN Firestore mein save ho gaya! Agli login par naya PIN chalega." });
      } else {
        setFeedback({ ok: false, msg: data?.error || "Owner PIN change nahi ho paya." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error." });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDriverPin(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback({ ok: false, msg: "" });
    try {
      const res = await fetch("/api/admin/security", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_driver_pin",
          driverPin: driverPinInput,
          enabled: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setDriverPinEnabled(true);
        setDriverPinPlain(data.driverPinPlain || driverPinInput);
        setDriverPinInput("");
        setFeedback({ ok: true, msg: "✅ Driver PIN save aur enable ho gaya! Driver ab /admin par is PIN se login kar sakta hai." });
      } else {
        setFeedback({ ok: false, msg: data?.error || "Driver PIN save nahi ho paya." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error." });
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleDriverAccess(nextEnabled) {
    if (busy) return;
    setBusy(true);
    setFeedback({ ok: false, msg: "" });
    try {
      const res = await fetch("/api/admin/security", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_driver_access", enabled: nextEnabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setDriverPinEnabled(Boolean(data.driverPinEnabled));
        setFeedback({
          ok: true,
          msg: data.driverPinEnabled ? "✅ Driver Access ON kar diya gaya." : "⏸️ Driver Access OFF kar diya gaya.",
        });
      } else {
        setFeedback({ ok: false, msg: data?.error || "Toggle failed." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error." });
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeDriverPin() {
    if (busy || !window.confirm("Driver PIN revoke aur disable karein? Staff turant logout ho jayega.")) return;
    setBusy(true);
    setFeedback({ ok: false, msg: "" });
    try {
      const res = await fetch("/api/admin/security", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke_driver_pin" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setDriverPinEnabled(false);
        setDriverPinPlain("");
        setFeedback({ ok: true, msg: "🗑️ Driver PIN revoke kar diya gaya!" });
      } else {
        setFeedback({ ok: false, msg: data?.error || "Revoke failed." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        badge="Dual-Role PIN Authentication"
        title="Security & PIN Settings"
        description="Change Owner PIN or manage Driver Delivery PIN directly in Firestore without editing .env.local."
      />

      {feedback.msg && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Change Owner PIN */}
        <SectionCard
          title="🔐 Change Owner PIN"
          subtitle={`Active source: ${ownerSource === "firestore" ? "Firestore (Owner Managed)" : "Server Environment Fallback"}`}
          icon={KeyRound}
        >
          <form onSubmit={handleChangeOwnerPin} className="space-y-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700">Current Owner PIN *</label>
              <input
                type="password"
                inputMode="numeric"
                value={ownerForm.currentPin}
                onChange={(e) => setOwnerForm((p) => ({ ...p, currentPin: e.target.value }))}
                placeholder="••••"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-sky-500"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-extrabold text-slate-700">New Owner PIN (4–8 digits) *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={ownerForm.newPin}
                  onChange={(e) => setOwnerForm((p) => ({ ...p, newPin: e.target.value }))}
                  placeholder="4–8 digits"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-sky-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700">Confirm New PIN *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={ownerForm.confirmPin}
                  onChange={(e) => setOwnerForm((p) => ({ ...p, confirmPin: e.target.value }))}
                  placeholder="Repeat PIN"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-sky-500"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy || loading}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-black text-white shadow-sm hover:bg-sky-700 disabled:opacity-60"
            >
              <Lock className="mr-1.5 inline size-4" />
              Save New Owner PIN
            </button>
          </form>
        </SectionCard>

        {/* Manage Driver PIN */}
        <SectionCard
          title="🚚 Manage Driver PIN"
          subtitle="Driver same /admin link par login karke sirf apna Mohalla delivery route dekh sakega."
          icon={Truck}
          right={
            <button
              type="button"
              disabled={busy || loading}
              onClick={() => handleToggleDriverAccess(!driverPinEnabled)}
              className={`rounded-full px-3 py-1 text-xs font-black transition ${
                driverPinEnabled
                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {driverPinEnabled ? "Driver Access: ON" : "Driver Access: OFF"}
            </button>
          }
        >
          <div className="mb-4 flex items-center justify-between rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3">
            <div>
              <span className="block text-[11px] font-bold uppercase text-sky-700">Active Driver PIN</span>
              <strong className="text-lg font-black tracking-widest text-slate-900">
                {driverPinPlain
                  ? showDriverPin
                    ? driverPinPlain
                    : "•".repeat(driverPinPlain.length)
                  : "Not Set"}
              </strong>
            </div>
            {driverPinPlain && (
              <button
                type="button"
                onClick={() => setShowDriverPin((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold text-sky-800"
              >
                {showDriverPin ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                {showDriverPin ? "Hide" : "Show"}
              </button>
            )}
          </div>

          <form onSubmit={handleSaveDriverPin} className="space-y-3">
            <div>
              <label className="block text-xs font-extrabold text-slate-700">Set / Update Driver PIN (4–6 digits) *</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={driverPinInput}
                onChange={(e) => setDriverPinInput(e.target.value.replace(/\D/g, ""))}
                placeholder="Jaise: 4545"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-sky-500"
                required
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="submit"
                disabled={busy || loading}
                className="rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                ✓ Save &amp; Enable Driver PIN
              </button>
              <button
                type="button"
                disabled={busy || loading || (!driverPinPlain && !driverPinEnabled)}
                onClick={handleRevokeDriverPin}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-black text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <UserX className="size-3.5" />
                Revoke Driver PIN
              </button>
            </div>
          </form>
        </SectionCard>
      </div>
    </div>
  );
}
