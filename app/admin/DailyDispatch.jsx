"use client";

import { useMemo, useState } from "react";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function evaluateDispatchMetrics(entry) {
  const rate = Math.max(1, Number(entry.ratePerJar || 20));
  const morningLoaded = Math.max(0, Number(entry.morningLoaded || 0));
  const eveningFullReturned = Math.max(0, Number(entry.eveningFullReturned || 0));
  const eveningEmptyReturned = Math.max(0, Number(entry.eveningEmptyReturned || 0));
  const cashCollected = Math.max(0, Number(entry.cashCollected || 0));
  const upiCollected = Math.max(0, Number(entry.upiCollected || 0));

  const fullReturnOverflow = eveningFullReturned > morningLoaded;
  const jarsSold = Math.max(0, morningLoaded - eveningFullReturned);
  const emptyJarShortage = jarsSold - eveningEmptyReturned; // >0 means missing empty jars; <0 means extra old empty jars returned
  const expectedCollection = jarsSold * rate;
  const totalCollected = cashCollected + upiCollected;
  const cashShortage = expectedCollection - totalCollected; // >0 means cash/payment kam aaya (leakage!)
  const hasLeakage = fullReturnOverflow || emptyJarShortage > 0 || cashShortage > 0;

  return {
    rate,
    morningLoaded,
    eveningFullReturned,
    eveningEmptyReturned,
    cashCollected,
    upiCollected,
    jarsSold,
    emptyJarShortage,
    expectedCollection,
    totalCollected,
    cashShortage,
    fullReturnOverflow,
    hasLeakage,
  };
}

export default function DailyDispatch({
  dispatches = [],
  onSaveDispatch,
  onDeleteDispatch,
  siteSettings = {},
  firebaseStatus = "connecting",
}) {
  const defaultRate = Math.max(1, Number(siteSettings?.homeDeliveryRate || 20));
  const [form, setForm] = useState({
    date: todayIso(),
    boyName: "",
    ratePerJar: String(defaultRate),
    morningLoaded: "40",
    eveningFullReturned: "0",
    eveningEmptyReturned: "40",
    cashCollected: "500",
    upiCollected: "300",
    note: "",
  });
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");

  const live = useMemo(() => evaluateDispatchMetrics(form), [form]);

  const summary = useMemo(() => {
    return dispatches.reduce(
      (acc, row) => {
        const m = evaluateDispatchMetrics(row);
        acc.totalJarsSold += m.jarsSold;
        acc.totalCollected += m.totalCollected;
        if (m.emptyJarShortage > 0) acc.totalJarShortage += m.emptyJarShortage;
        if (m.cashShortage > 0) acc.totalCashShortage += m.cashShortage;
        if (m.hasLeakage) acc.leakageDays += 1;
        return acc;
      },
      { totalJarsSold: 0, totalCollected: 0, totalJarShortage: 0, totalCashShortage: 0, leakageDays: 0 }
    );
  }, [dispatches]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const boyName = form.boyName.trim();
    if (boyName.length < 2) {
      setFormError("Delivery Boy ka naam likhein (jaise: Raju / Sonu).");
      return;
    }
    setFormError("");

    const entry = {
      id: `DSP-${Date.now()}`,
      date: form.date || todayIso(),
      boyName,
      ratePerJar: Math.max(1, Number(form.ratePerJar) || defaultRate),
      morningLoaded: Math.max(0, Number(form.morningLoaded) || 0),
      eveningFullReturned: Math.max(0, Number(form.eveningFullReturned) || 0),
      eveningEmptyReturned: Math.max(0, Number(form.eveningEmptyReturned) || 0),
      cashCollected: Math.max(0, Number(form.cashCollected) || 0),
      upiCollected: Math.max(0, Number(form.upiCollected) || 0),
      note: form.note.trim(),
      createdAt: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true }),
    };

    if (onSaveDispatch) onSaveDispatch(entry);
    setToast(
      live.hasLeakage
        ? `🚨 ${boyName} ka Tally save hua — Shortage highlight check karein!`
        : `✅ ${boyName} ka Tally 100% Match hokar Firebase mein save ho gaya!`
    );
    window.setTimeout(() => setToast(""), 4500);
  }

  function exportCsv() {
    const rows = [
      ["Date", "Delivery Boy", "Morning Loaded", "Evening Full Returned", "Jars Sold", "Empty Returned", "Empty Jar Shortage", "Expected ₹", "Cash ₹", "UPI ₹", "Cash Shortage ₹", "Note"],
      ...dispatches.map((d) => {
        const m = evaluateDispatchMetrics(d);
        return [
          d.date,
          d.boyName,
          m.morningLoaded,
          m.eveningFullReturned,
          m.jarsSold,
          m.eveningEmptyReturned,
          m.emptyJarShortage,
          m.expectedCollection,
          m.cashCollected,
          m.upiCollected,
          m.cashShortage,
          d.note || "",
        ];
      }),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `pure-aqua-dispatch-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-sm font-bold shadow-sm ${
            toast.includes("Shortage")
              ? "border-rose-300 bg-rose-50 text-rose-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          {toast}
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-sky-950 via-sky-900 to-cyan-800 p-5 text-white shadow-md">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cyan-100">
            🚚 Delivery Boy Daily Tally • Leakage Control
          </span>
          <h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl">
            Subah Loaded vs Shaam Return &amp; Cash/UPI Match
          </h2>
          <p className="mt-0.5 text-xs text-sky-100 sm:text-sm">
            1 minute mein check karein ki gaadi se kitna jar bika, kitna khali wapas aaya, aur cash/UPI kam toh nahi hai.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl bg-white/15 px-3 py-2 text-xs font-bold">
            {firebaseStatus === "connected" ? "🔥 Firebase Synced" : "💾 Local Cache"}
          </span>
          {dispatches.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              📥 CSV Export
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Jars Sold</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{summary.totalJarsSold}</p>
          <p className="mt-1 text-xs text-slate-500">{dispatches.length} dispatch entries</p>
        </article>
        <article className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Cash + UPI Collected</p>
          <p className="mt-2 text-3xl font-black text-emerald-700">{money(summary.totalCollected)}</p>
          <p className="mt-1 text-xs text-slate-500">Delivery boys se jama</p>
        </article>
        <article className={`rounded-2xl border p-5 shadow-sm ${summary.totalJarShortage > 0 ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-white"}`}>
          <p className={`text-xs font-bold uppercase tracking-wider ${summary.totalJarShortage > 0 ? "text-rose-700" : "text-slate-500"}`}>
            Empty Jar Shortage
          </p>
          <p className={`mt-2 text-3xl font-black ${summary.totalJarShortage > 0 ? "text-rose-700" : "text-emerald-700"}`}>
            {summary.totalJarShortage} Jars
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalJarShortage > 0 ? "⚠️ Khali jar kam wapas aaye" : "Koi empty jar missing nahi"}
          </p>
        </article>
        <article className={`rounded-2xl border p-5 shadow-sm ${summary.totalCashShortage > 0 ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-white"}`}>
          <p className={`text-xs font-bold uppercase tracking-wider ${summary.totalCashShortage > 0 ? "text-rose-700" : "text-slate-500"}`}>
            Cash / Payment Shortage
          </p>
          <p className={`mt-2 text-3xl font-black ${summary.totalCashShortage > 0 ? "text-rose-700" : "text-emerald-700"}`}>
            {money(summary.totalCashShortage)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {summary.leakageDays > 0 ? `${summary.leakageDays} entry mein mismatch` : "Sabhi hisaab clear"}
          </p>
        </article>
      </div>

      {/* Main Split: Form + Live Verification */}
      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h3 className="text-lg font-extrabold text-slate-900">Naya Daily Dispatch Tally Darj Karein</h3>
            <div className="flex flex-wrap gap-1.5">
              {["Raju", "Sonu", "Munna"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField("boyName", preset)}
                  className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-900 hover:bg-cyan-100"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Date *</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => updateField("date", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Delivery Boy Name *</label>
              <input
                type="text"
                value={form.boyName}
                onChange={(e) => updateField("boyName", e.target.value)}
                placeholder="Jaise: Raju Kumar"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Rate / Jar (₹)</label>
              <input
                type="number"
                min="1"
                value={form.ratePerJar}
                onChange={(e) => updateField("ratePerJar", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Morning Loaded Full Jars</label>
              <input
                type="number"
                min="0"
                value={form.morningLoaded}
                onChange={(e) => updateField("morningLoaded", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Evening Returned Full Jars</label>
              <input
                type="number"
                min="0"
                value={form.eveningFullReturned}
                onChange={(e) => updateField("eveningFullReturned", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Evening Returned Empty Jars</label>
              <input
                type="number"
                min="0"
                value={form.eveningEmptyReturned}
                onChange={(e) => updateField("eveningEmptyReturned", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-emerald-800">Cash Collected (₹)</label>
              <input
                type="number"
                min="0"
                value={form.cashCollected}
                onChange={(e) => updateField("cashCollected", e.target.value)}
                className="mt-1 w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-sm font-extrabold text-emerald-900 outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-cyan-800">UPI Collected (₹)</label>
              <input
                type="number"
                min="0"
                value={form.upiCollected}
                onChange={(e) => updateField("upiCollected", e.target.value)}
                className="mt-1 w-full rounded-xl border border-cyan-200 bg-cyan-50/40 px-3 py-2 text-sm font-extrabold text-cyan-900 outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Note (Optional)</label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => updateField("note", e.target.value)}
                placeholder="Jaise: 2 jar udhaar / Kurmidih"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {formError && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{formError}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-sky-950 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-sky-900"
          >
            ✓ Verify &amp; Save Daily Tally
          </button>
        </form>

        {/* Live Leakage Check Card */}
        <section
          className={`rounded-2xl border p-5 shadow-sm ${
            live.hasLeakage
              ? "border-rose-300 bg-gradient-to-br from-rose-50 via-white to-rose-50"
              : "border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-cyan-50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Live Tally Verification</span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                live.hasLeakage ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"
              }`}
            >
              {live.hasLeakage ? "🚨 Shortage / Mismatch" : "✅ 100% Clear Match"}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <span className="block text-[11px] font-bold text-slate-500">Jars Delivered (Sold)</span>
              <strong className="mt-1 block text-2xl font-black text-slate-900">{live.jarsSold} Jars</strong>
              <span className="text-[11px] text-slate-400">
                {live.morningLoaded} loaded − {live.eveningFullReturned} full wapas
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <span className="block text-[11px] font-bold text-slate-500">Expected Collection</span>
              <strong className="mt-1 block text-2xl font-black text-slate-900">{money(live.expectedCollection)}</strong>
              <span className="text-[11px] text-slate-400">
                {live.jarsSold} jars × ₹{live.rate}
              </span>
            </div>
          </div>

          {/* Highlighted Mismatch Alerts */}
          <div className="mt-4 space-y-2.5">
            {live.fullReturnOverflow && (
              <div className="rounded-xl border border-rose-300 bg-rose-100 px-3.5 py-2.5 text-xs font-extrabold text-rose-900">
                🚨 Galat Entry: Evening Returned Full ({live.eveningFullReturned}) &gt; Morning Loaded ({live.morningLoaded})!
              </div>
            )}

            <div
              className={`rounded-xl border px-3.5 py-3 text-sm font-extrabold ${
                live.emptyJarShortage > 0
                  ? "border-rose-300 bg-rose-100 text-rose-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
              }`}
            >
              {live.emptyJarShortage > 0 ? (
                <span>
                  🚨 Empty Jar Shortage: <u>{live.emptyJarShortage} Khali Jar Kam</u> wapas aaye! ({live.jarsSold} bika, sirf {live.eveningEmptyReturned} khali mila)
                </span>
              ) : live.emptyJarShortage < 0 ? (
                <span>
                  ♻️ Extra Empty Recovery: +{Math.abs(live.emptyJarShortage)} purane market wale khali jar wapas aaye!
                </span>
              ) : (
                <span>✅ Empty Jars Match: {live.eveningEmptyReturned} bika = {live.eveningEmptyReturned} khali wapas</span>
              )}
            </div>

            <div
              className={`rounded-xl border px-3.5 py-3 text-sm font-extrabold ${
                live.cashShortage > 0
                  ? "border-rose-300 bg-rose-100 text-rose-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
              }`}
            >
              {live.cashShortage > 0 ? (
                <span>
                  🚨 Cash / Payment Shortage: <u>{money(live.cashShortage)} Kam</u> mila! (Expected {money(live.expectedCollection)}, Mila {money(live.totalCollected)})
                </span>
              ) : live.cashShortage < 0 ? (
                <span>
                  💚 Extra Vasooli: +{money(live.cashShortage)} purana udhaar mila! (Total {money(live.totalCollected)})
                </span>
              ) : (
                <span>
                  ✅ Cash + UPI Match: {money(live.totalCollected)} poora hisaab barabar
                </span>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Saved Daily Tally History */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-extrabold text-slate-900">Saved Daily Dispatch Records ({dispatches.length})</h3>
            <p className="text-xs text-slate-500">Lal (Red) row matlab us din jar ya cash mein shortage mila tha.</p>
          </div>
        </div>

        {dispatches.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            Abhi koi Daily Dispatch entry save nahi hai — upar form bharkar aaj ka hisaab verify karein!
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dispatches.map((row) => {
              const m = evaluateDispatchMetrics(row);
              return (
                <article
                  key={row.id}
                  className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                    m.hasLeakage ? "bg-rose-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-black text-slate-900">{row.boyName}</strong>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">{row.date}</span>
                      {m.emptyJarShortage > 0 && (
                        <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                          🚨 Jar Shortage: {m.emptyJarShortage}
                        </span>
                      )}
                      {m.cashShortage > 0 && (
                        <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                          🚨 Cash Kam: {money(m.cashShortage)}
                        </span>
                      )}
                      {!m.hasLeakage && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                          ✅ Clear Match
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
                      <span>Loaded: {m.morningLoaded}</span>
                      <span>Full Ret: {m.eveningFullReturned}</span>
                      <span>Sold: {m.jarsSold}</span>
                      <span>Empty Ret: {m.eveningEmptyReturned}</span>
                      <span>Cash: {money(m.cashCollected)}</span>
                      <span>UPI: {money(m.upiCollected)}</span>
                      <span>Expected: {money(m.expectedCollection)}</span>
                    </div>
                    {row.note && <p className="mt-1 text-xs text-slate-500">Note: {row.note}</p>}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteDispatch && onDeleteDispatch(row.id)}
                    className="shrink-0 self-start rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 sm:self-center"
                  >
                    🗑️ Delete
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
