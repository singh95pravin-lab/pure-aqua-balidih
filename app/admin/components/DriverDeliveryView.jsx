"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Droplets, Lock, LogOut, MapPin, Minus, Phone, Plus, RefreshCw } from "lucide-react";

export default function DriverDeliveryView({ onLogout }) {
  const [routeData, setRouteData] = useState({ todayIso: "", totalStops: 0, skippedCount: 0, groups: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [activeStop, setActiveStop] = useState(null);
  const [jarsGiven, setJarsGiven] = useState(1);
  const [emptyReturned, setEmptyReturned] = useState(1);
  const [cashOrUpiReceived, setCashOrUpiReceived] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Exact Cash");
  const [savingStop, setSavingStop] = useState(false);

  async function loadRouteSheet() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/driver/route-sheet", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setRouteData({
          todayIso: data.todayIso || "",
          totalStops: Number(data.totalStops || 0),
          skippedCount: Number(data.skippedCount || 0),
          groups: Array.isArray(data.groups) ? data.groups : [],
        });
      } else {
        setError(data?.error || "Route sheet load nahi ho payi.");
      }
    } catch {
      setError("Network error — dobara refresh karein.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRouteSheet();
  }, []);

  const liveProgress = useMemo(() => {
    let totalTargetJars = 0;
    let deliveredJars = 0;
    let collectedToday = 0;
    (routeData.groups || []).forEach((g) => {
      (g.stops || []).forEach((st) => {
        if (st.isSkippedToday) return;
        totalTargetJars += Number(st.jars || 1);
        if (st.driverCompleted) {
          deliveredJars += Number(st.driverCompleted.jarsGiven || 0);
          collectedToday += Number(st.driverCompleted.cashOrUpiReceived || 0);
        }
      });
    });
    const remainingJars = Math.max(0, totalTargetJars - deliveredJars);
    const pct = totalTargetJars > 0 ? Math.min(100, Math.round((deliveredJars / totalTargetJars) * 100)) : 0;
    return { totalTargetJars, deliveredJars, remainingJars, collectedToday, pct };
  }, [routeData]);

  function openDeliverModal(stop) {
    const qty = Math.max(1, Number(stop.jars || 1));
    setActiveStop(stop);
    setJarsGiven(qty);
    setEmptyReturned(qty);
    setCashOrUpiReceived(qty * 20);
    setPaymentMode("Exact Cash");
  }

  function selectPaymentPreset(mode) {
    setPaymentMode(mode);
    if (mode === "Udhaar") {
      setCashOrUpiReceived(0);
    } else if (cashOrUpiReceived === 0) {
      setCashOrUpiReceived(jarsGiven * 20);
    }
  }

  async function handleCompleteStop(e) {
    e.preventDefault();
    if (!activeStop || savingStop) return;
    setSavingStop(true);
    try {
      const res = await fetch("/api/admin/driver/complete-stop", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stopId: activeStop.stopId,
          stopType: activeStop.stopType,
          customerName: activeStop.customerName,
          area: activeStop.area,
          phone: activeStop.phone,
          jarsGiven,
          emptyReturned,
          cashOrUpiReceived,
          paymentMode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setToast(`✓ ${activeStop.customerName} (${jarsGiven} jars) Dispatch Tally mein update ho gaya!`);
        setActiveStop(null);
        loadRouteSheet();
        setTimeout(() => setToast(""), 4000);
      } else {
        setError(data?.error || "Save nahi ho paya.");
      }
    } catch {
      setError("Network error while saving stop.");
    } finally {
      setSavingStop(false);
    }
  }

  // Always high-contrast sunlight light surfaces regardless of Owner dark mode
  return (
    <div className="min-h-screen bg-slate-100 pb-14 text-slate-950">
      <header className="sticky top-0 z-20 border-b-2 border-sky-200 bg-white px-4 py-3 shadow-xs">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-10 place-items-center rounded-xl bg-sky-700 text-white shadow-sm">
                <Droplets className="size-5" />
              </span>
              <div>
                <h1 className="text-base font-black text-slate-950">Driver Delivery Panel</h1>
                <p className="text-xs font-extrabold text-sky-800 tabular-nums">
                  {routeData.todayIso || "Today"} • {routeData.totalStops} Stops
                  {routeData.skippedCount > 0 ? ` • ${routeData.skippedCount} Skipped` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadRouteSheet}
                className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl border-2 border-slate-300 bg-white text-slate-800"
                aria-label="Refresh route"
              >
                <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-rose-300 bg-rose-50 px-3 text-xs font-black text-rose-800"
              >
                <LogOut className="size-4" />
                Logout
              </button>
            </div>
          </div>

          {/* Top Live Target Header */}
          <div className="mt-3 rounded-2xl border-2 border-sky-200 bg-sky-50 p-3">
            <div className="flex items-center justify-between text-xs font-black text-slate-900 tabular-nums">
              <span>
                {liveProgress.deliveredJars} / {liveProgress.totalTargetJars} Jars Delivered •{" "}
                <span className="text-rose-700">{liveProgress.remainingJars} Baaki</span>
              </span>
              <span className="rounded-lg bg-emerald-700 px-2.5 py-0.5 text-white">
                Cash+UPI: ₹{liveProgress.collectedToday.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white ring-1 ring-sky-200">
              <div
                style={{ width: `${liveProgress.pct}%` }}
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 pt-4">
        {toast && (
          <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 px-4 py-3 text-sm font-black text-emerald-900">
            {toast}
          </div>
        )}
        {error && (
          <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-3 text-sm font-black text-rose-900">
            {error}
          </div>
        )}

        {routeData.groups.length === 0 && !loading ? (
          <div className="rounded-3xl border-2 border-slate-200 bg-white p-8 text-center">
            <p className="text-base font-black text-slate-800">Aaj ke liye koi pending delivery stop nahi hai.</p>
          </div>
        ) : (
          routeData.groups.map((grp) => (
            <section key={grp.mohalla} className="space-y-3">
              <h2 className="px-1 text-xs font-black uppercase tracking-wider text-sky-900">
                📍 {grp.mohalla} ({grp.stops.length})
              </h2>

              {grp.stops.map((stop) => {
                const mapUrl =
                  stop.gpsLink ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stop.area} Balidih Bokaro`)}`;
                return (
                  <article
                    key={`${stop.stopType}-${stop.stopId}`}
                    className={`rounded-2xl border-2 p-4 shadow-sm ${
                      stop.isSkippedToday
                        ? "border-rose-500 bg-rose-50"
                        : stop.driverCompleted
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {stop.isSkippedToday && (
                      <div className="mb-2.5 rounded-xl bg-rose-600 px-3 py-1.5 text-center text-xs font-black tracking-wide text-white">
                        ⏸️ SKIPPED TODAY — {stop.skipReason || "Aaj paani nahi chahiye"}
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-lg font-black text-slate-950">{stop.customerName}</strong>
                          {(stop.driverCompleted || stop.driverLocked) && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-black text-white tabular-nums">
                              <Lock className="size-3" />
                              Delivered &amp; Locked • ₹{Number(stop.driverCompleted?.cashOrUpiReceived || 0)} Recorded
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-700">
                          {stop.area}
                          {stop.landmark ? ` • ${stop.landmark}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0 rounded-xl border-2 border-sky-300 bg-sky-100 px-3.5 py-1.5 text-center">
                        <span className="block text-[10px] font-black text-sky-900">JARS</span>
                        <strong className="text-xl font-black text-sky-950 tabular-nums">{stop.jars}</strong>
                      </div>
                    </div>

                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <a
                        href={`tel:+91${stop.phone}`}
                        className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white text-sm font-black text-slate-900 active:bg-slate-100"
                      >
                        <Phone className="size-4 text-sky-700" />
                        Call
                      </a>
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-slate-300 bg-white text-sm font-black text-slate-900 active:bg-slate-100"
                      >
                        <MapPin className="size-4 text-emerald-700" />
                        Map
                      </a>
                    </div>

                  {stop.driverCompleted || stop.driverLocked ? (
                    <div className="mt-2.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-100/80 px-3 text-xs font-black text-emerald-900">
                      <Lock className="size-4 shrink-0" />
                      <span>
                        🔒 Delivered &amp; Locked • {Number(stop.driverCompleted?.jarsGiven ?? stop.jars ?? 0)} Jars • ₹
                        {Number(stop.driverCompleted?.cashOrUpiReceived || 0)} Recorded
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={stop.isSkippedToday}
                      onClick={() => openDeliverModal(stop)}
                      className="mt-2.5 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-black text-white shadow-sm active:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600"
                    >
                      <CheckCircle2 className="size-5" />
                      Mark Delivered
                    </button>
                  )}
                  </article>
                );
              })}
            </section>
          ))
        )}
      </main>

      {/* Zero-Keyboard Stepper Modal */}
      {activeStop && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-slate-950/60 p-0 sm:place-items-center sm:p-4">
          <form
            onSubmit={handleCompleteStop}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 text-slate-950 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
              <div>
                <span className="text-xs font-black uppercase text-sky-700">Complete Delivery</span>
                <h3 className="text-lg font-black text-slate-950">{activeStop.customerName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStop(null)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 text-sm font-black text-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 text-center">
                <span className="block text-xs font-black text-slate-700">Jars Given</span>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setJarsGiven((v) => Math.max(0, v - 1))}
                    className="grid min-h-[52px] min-w-[52px] place-items-center rounded-xl border-2 border-slate-300 bg-white text-slate-900 active:bg-slate-200"
                    aria-label="Decrease jars given"
                  >
                    <Minus className="size-5" />
                  </button>
                  <strong className="text-2xl font-black tabular-nums">{jarsGiven}</strong>
                  <button
                    type="button"
                    onClick={() => setJarsGiven((v) => v + 1)}
                    className="grid min-h-[52px] min-w-[52px] place-items-center rounded-xl bg-sky-600 text-white active:bg-sky-700"
                    aria-label="Increase jars given"
                  >
                    <Plus className="size-5" />
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 text-center">
                <span className="block text-xs font-black text-slate-700">Empty Returned</span>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setEmptyReturned((v) => Math.max(0, v - 1))}
                    className="grid min-h-[52px] min-w-[52px] place-items-center rounded-xl border-2 border-slate-300 bg-white text-slate-900 active:bg-slate-200"
                    aria-label="Decrease empty returned"
                  >
                    <Minus className="size-5" />
                  </button>
                  <strong className="text-2xl font-black tabular-nums">{emptyReturned}</strong>
                  <button
                    type="button"
                    onClick={() => setEmptyReturned((v) => v + 1)}
                    className="grid min-h-[52px] min-w-[52px] place-items-center rounded-xl bg-sky-600 text-white active:bg-sky-700"
                    aria-label="Increase empty returned"
                  >
                    <Plus className="size-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-black text-slate-700">Cash / UPI Collected (₹)</label>
              <input
                type="number"
                min={0}
                value={cashOrUpiReceived}
                onChange={(e) => setCashOrUpiReceived(Math.max(0, Number(e.target.value)))}
                className="mt-1 min-h-[48px] w-full rounded-2xl border-2 border-slate-300 px-3 py-2 text-xl font-black tabular-nums outline-none focus:border-sky-600"
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              {["Exact Cash", "UPI", "Udhaar"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => selectPaymentPreset(m)}
                  className={`min-h-[48px] rounded-xl text-xs font-black ${
                    paymentMode === m ? "bg-sky-700 text-white" : "border-2 border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={savingStop}
              className="mt-5 min-h-[54px] w-full rounded-2xl bg-emerald-600 text-base font-black text-white shadow-md active:bg-emerald-700 disabled:opacity-60"
            >
              {savingStop ? "Saving..." : "✓ Confirm Delivery"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
