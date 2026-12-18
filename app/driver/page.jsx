"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Droplets, Lock, LogOut, MapPin, Phone, RefreshCw, Truck } from "lucide-react";

export default function DriverPortalPage() {
  const [authState, setAuthState] = useState("checking"); // checking | locked | open
  const [pinInput, setPinInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);

  const [routeData, setRouteData] = useState({ todayIso: "", totalStops: 0, skippedCount: 0, groups: [] });
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState("");

  const [activeStop, setActiveStop] = useState(null);
  const [jarsGiven, setJarsGiven] = useState(1);
  const [emptyReturned, setEmptyReturned] = useState(1);
  const [cashOrUpiReceived, setCashOrUpiReceived] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [savingStop, setSavingStop] = useState(false);
  const [toast, setToast] = useState("");

  async function loadRouteSheet() {
    setLoadingRoute(true);
    setRouteError("");
    try {
      const res = await fetch("/api/driver/route-sheet", { credentials: "same-origin", cache: "no-store" });
      if (res.status === 401) {
        setAuthState("locked");
        return;
      }
      const data = await res.json();
      if (res.ok && data?.ok) {
        setRouteData({
          todayIso: data.todayIso || "",
          totalStops: Number(data.totalStops || 0),
          skippedCount: Number(data.skippedCount || 0),
          groups: Array.isArray(data.groups) ? data.groups : [],
        });
      } else {
        setRouteError(data?.error || "Route sheet load nahi ho payi.");
      }
    } catch {
      setRouteError("Network error — dobara refresh karein.");
    } finally {
      setLoadingRoute(false);
    }
  }

  useEffect(() => {
    fetch("/api/driver/auth", { credentials: "same-origin", cache: "no-store" })
      .then((res) => {
        if (res.ok) {
          setAuthState("open");
          loadRouteSheet();
        } else {
          setAuthState("locked");
        }
      })
      .catch(() => setAuthState("locked"));
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    if (!pinInput.trim() || busy) return;
    setBusy(true);
    setLoginError("");
    try {
      const res = await fetch("/api/driver/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", pin: pinInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.authenticated) {
        setAuthState("open");
        setPinInput("");
        loadRouteSheet();
      } else {
        setLoginError(data?.error || "Galat Driver PIN.");
      }
    } catch {
      setLoginError("Server connect nahi ho paya.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/driver/auth", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => null);
    setAuthState("locked");
  }

  function openDeliverModal(stop) {
    setActiveStop(stop);
    setJarsGiven(Math.max(1, Number(stop.jars || 1)));
    setEmptyReturned(Math.max(0, Number(stop.jars || 1)));
    setCashOrUpiReceived(0);
    setPaymentMode("Cash");
  }

  async function handleCompleteStop(e) {
    e.preventDefault();
    if (!activeStop || savingStop) return;
    setSavingStop(true);
    try {
      const res = await fetch("/api/driver/complete-stop", {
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
        setToast(`✓ ${activeStop.customerName} (${jarsGiven} jars) Dispatch Tally mein sync ho gaya!`);
        setActiveStop(null);
        loadRouteSheet();
        setTimeout(() => setToast(""), 4000);
      } else {
        setRouteError(data?.error || "Save nahi ho paya.");
      }
    } catch {
      setRouteError("Network error while saving stop.");
    } finally {
      setSavingStop(false);
    }
  }

  if (authState === "checking") {
    return (
      <div className="grid min-h-screen place-items-center bg-sky-50 p-4">
        <div className="text-center text-sm font-bold text-sky-800">Loading Driver Portal...</div>
      </div>
    );
  }

  if (authState === "locked") {
    return (
      <div className="grid min-h-screen place-items-center bg-gradient-to-b from-sky-50 to-white p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl border border-sky-100 bg-white p-6 shadow-xl shadow-sky-900/10"
        >
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-sky-600 text-white shadow-md">
            <Truck className="size-7" />
          </div>
          <h1 className="mt-4 text-center text-xl font-black text-slate-900">Pure Aqua Driver App</h1>
          <p className="mt-1 text-center text-xs font-semibold text-slate-500">
            Staff Delivery Route Sheet • Balidih
          </p>

          <div className="mt-5">
            <label htmlFor="driverPinInput" className="block text-xs font-extrabold text-slate-700">
              Driver PIN Daalein *
            </label>
            <input
              id="driverPinInput"
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="mt-1.5 w-full rounded-2xl border border-slate-200 px-4 py-3 text-center text-xl font-black tracking-widest outline-none focus:border-sky-500"
              required
            />
          </div>

          {loginError && (
            <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 py-3.5 text-sm font-black text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
          >
            <Lock className="size-4" />
            {busy ? "Checking..." : "Unlock Route Sheet"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      <header className="sticky top-0 z-20 border-b border-sky-100 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-sky-600 text-white">
              <Droplets className="size-5" />
            </span>
            <div>
              <h1 className="text-sm font-black text-slate-900">Tempo Route Sheet</h1>
              <p className="text-[11px] font-bold text-sky-700">
                {routeData.todayIso || "Today"} • {routeData.totalStops} Stops
                {routeData.skippedCount > 0 ? ` • ${routeData.skippedCount} Skipped` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadRouteSheet}
              className="grid size-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700"
              aria-label="Refresh"
            >
              <RefreshCw className={`size-4 ${loadingRoute ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="grid size-9 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700"
              aria-label="Logout"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 pt-4">
        {toast && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-800">
            {toast}
          </div>
        )}
        {routeError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
            {routeError}
          </div>
        )}

        {routeData.groups.length === 0 && !loadingRoute ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-extrabold text-slate-700">Aaj ke liye koi pending delivery stop nahi hai.</p>
          </div>
        ) : (
          routeData.groups.map((grp) => (
            <section key={grp.mohalla} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-black uppercase tracking-wider text-sky-800">
                  📍 {grp.mohalla} ({grp.stops.length})
                </h2>
              </div>

              {grp.stops.map((stop) => {
                const mapUrl = stop.gpsLink || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stop.area} Balidih Bokaro`)}`;
                return (
                  <article
                    key={`${stop.stopType}-${stop.stopId}`}
                    className={`rounded-2xl border p-4 shadow-sm ${
                      stop.isSkippedToday
                        ? "border-rose-300 bg-rose-50/70"
                        : stop.driverCompleted
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-base font-black text-slate-900">{stop.customerName}</strong>
                          {stop.isSkippedToday && (
                            <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                              ⏸️ SKIPPED TODAY
                            </span>
                          )}
                          {stop.driverCompleted && (
                            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                              ✓ DELIVERED ({stop.driverCompleted.jarsGiven} Jars)
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-600">
                          {stop.area}
                          {stop.landmark ? ` • ${stop.landmark}` : ""}
                        </p>
                        {stop.isSkippedToday && stop.skipReason && (
                          <p className="mt-1 text-xs font-extrabold text-rose-700">Reason: {stop.skipReason}</p>
                        )}
                      </div>
                      <div className="shrink-0 rounded-xl bg-sky-100 px-3 py-1.5 text-center">
                        <span className="block text-[10px] font-bold text-sky-700">JARS</span>
                        <strong className="text-lg font-black text-sky-900">{stop.jars}</strong>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <a
                        href={`tel:+91${stop.phone}`}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 text-xs font-extrabold text-slate-800 active:bg-slate-100"
                      >
                        <Phone className="size-4 text-sky-600" />
                        Call
                      </a>
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-3 text-xs font-extrabold text-slate-800 active:bg-slate-100"
                      >
                        <MapPin className="size-4 text-emerald-600" />
                        Map
                      </a>
                      <button
                        type="button"
                        disabled={stop.isSkippedToday}
                        onClick={() => openDeliverModal(stop)}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-3 text-xs font-black text-white shadow-sm active:bg-sky-700 disabled:bg-slate-300"
                      >
                        <CheckCircle2 className="size-4" />
                        Delivered
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          ))
        )}
      </main>

      {activeStop && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-slate-900/50 p-0 sm:place-items-center sm:p-4">
          <form
            onSubmit={handleCompleteStop}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase text-sky-700">Complete Delivery</span>
                <h3 className="text-lg font-black text-slate-900">{activeStop.customerName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveStop(null)}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold text-slate-700">Jars Given</label>
                <input
                  type="number"
                  min={0}
                  value={jarsGiven}
                  onChange={(e) => setJarsGiven(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-lg font-black outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700">Empty Returned</label>
                <input
                  type="number"
                  min={0}
                  value={emptyReturned}
                  onChange={(e) => setEmptyReturned(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-lg font-black outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-extrabold text-slate-700">Cash / UPI Received (₹)</label>
              <input
                type="number"
                min={0}
                value={cashOrUpiReceived}
                onChange={(e) => setCashOrUpiReceived(Math.max(0, Number(e.target.value)))}
                className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-lg font-black outline-none focus:border-sky-500"
              />
            </div>

            <div className="mt-3 flex gap-2">
              {["Cash", "UPI", "Udhaar"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMode(m)}
                  className={`flex-1 rounded-xl py-2.5 text-xs font-black ${
                    paymentMode === m ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={savingStop}
              className="mt-5 w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-black text-white shadow-md active:bg-emerald-700 disabled:opacity-60"
            >
              {savingStop ? "Saving..." : "✓ Confirm Delivery & Sync Dispatch"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
