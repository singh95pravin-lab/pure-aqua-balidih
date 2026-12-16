"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_SITE_SETTINGS, loadSiteSettings, SETTINGS_STORAGE_KEY } from "../site-config";
import KhataBook from "./KhataBook";
import SiteControl from "./SiteControl";

const ORDER_KEY = "pure_aqua_balidih_orders_v3";
const TEMPO_KEY = "pure_aqua_tempo_status_v2";
const STATUS = {
  pending_call: { label: "Call pending", color: "bg-amber-100 text-amber-800" },
  ready_tempo: { label: "Ready for tempo", color: "bg-sky-100 text-sky-800" },
  delivered: { label: "Delivered", color: "bg-emerald-100 text-emerald-800" },
};
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function Icon({ children }) {
  return <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cyan-50 text-lg text-cyan-800">{children}</span>;
}

function Metric({ label, value, hint, icon }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-black tracking-tight text-slate-900">{value}</p></div><Icon>{icon}</Icon></div><p className="mt-3 text-xs text-slate-500">{hint}</p></article>;
}

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [orders, setOrders] = useState([]);
  const [tempo, setTempo] = useState({ mode: "auto", message: "", tds: 78 });
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [tab, setTab] = useState("overview");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    try {
      const storedOrders = localStorage.getItem(ORDER_KEY);
      const parsedOrders = storedOrders ? JSON.parse(storedOrders) : [];
      setOrders(Array.isArray(parsedOrders) ? parsedOrders : []);
      const storedTempo = localStorage.getItem(TEMPO_KEY);
      if (storedTempo) setTempo((current) => ({ ...current, ...JSON.parse(storedTempo) }));
      setSiteSettings(loadSiteSettings());
    } catch {
      setOrders([]);
    }
    const syncOrders = (event) => {
      if (event.key === ORDER_KEY && event.newValue) {
        try { setOrders(JSON.parse(event.newValue)); } catch { /* Ignore malformed local data. */ }
      }
      if (event.key === TEMPO_KEY && event.newValue) {
        try { setTempo((current) => ({ ...current, ...JSON.parse(event.newValue) })); } catch { /* Ignore malformed local data. */ }
      }
      if (event.key === SETTINGS_STORAGE_KEY) {
        setSiteSettings(loadSiteSettings());
      }
    };
    window.addEventListener("storage", syncOrders);
    return () => window.removeEventListener("storage", syncOrders);
  }, []);

  const activeOrders = orders.filter((order) => order.status !== "delivered");
  const totalJars = orders.reduce((sum, order) => sum + Number(order.jars || 0), 0);
  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const searchable = `${order.id} ${order.customerName} ${order.phone} ${order.address} ${order.landmark}`.toLowerCase();
      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [orders, search, statusFilter]);

  function login(event) {
    event.preventDefault();
    const expectedPin = String(siteSettings?.adminPin || "2026");
    if (pin === expectedPin) { setUnlocked(true); setLoginError(""); }
    else { setLoginError("That PIN does not match. Try again."); setPin(""); }
  }

  function persistOrders(nextOrders) {
    setOrders(nextOrders);
    localStorage.setItem(ORDER_KEY, JSON.stringify(nextOrders));
  }

  function changeStatus(id, status) {
    persistOrders(orders.map((order) => order.id === id ? { ...order, status } : order));
  }

  function confirmUtrOrder(id) {
    persistOrders(
      orders.map((order) =>
        order.id === id ? { ...order, paymentStatus: "paid_verified", status: "ready_tempo" } : order
      )
    );
  }

  function removeOrder(id) {
    if (!window.confirm(`Remove order ${id}?`)) return;
    persistOrders(orders.filter((order) => order.id !== id));
  }

  function saveTempo(event) {
    event.preventDefault();
    const next = { ...tempo, tds: Math.min(500, Math.max(10, Number(tempo.tds) || 78)) };
    setTempo(next);
    localStorage.setItem(TEMPO_KEY, JSON.stringify(next));
    setSavedMessage("Tempo status and TDS saved on this device.");
    window.setTimeout(() => setSavedMessage(""), 3500);
  }

  function exportOrders() {
    const rows = [["Order", "Customer", "Phone", "Mode", "Jars", "Amount", "Status", "Address"], ...orders.map((order) => [order.id, order.customerName, order.phone, order.modeLabel, order.jars, order.amount, STATUS[order.status]?.label || order.status, order.address])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `pure-aqua-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  if (!unlocked) {
    return <main className="grid min-h-screen place-items-center bg-gradient-to-br from-sky-950 via-sky-900 to-cyan-800 p-4 text-slate-900"><form onSubmit={login} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl sm:p-10"><a href="/" className="text-sm font-bold text-cyan-700">← Back to Pure Aqua</a><div className="mt-8 grid size-14 place-items-center rounded-2xl bg-cyan-100 text-3xl">💧</div><p className="mt-6 text-xs font-extrabold uppercase tracking-[.2em] text-cyan-700">Pure Aqua Balidih</p><h1 className="mt-2 text-3xl font-black tracking-tight">Admin sign in</h1><p className="mt-2 text-sm leading-6 text-slate-500">Enter your owner PIN to manage orders and live service information.</p><label htmlFor="admin-pin" className="mt-7 block text-sm font-bold">Owner PIN</label><input id="admin-pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(event) => setPin(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-lg tracking-[.3em] outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100" placeholder="••••" maxLength={8} required />{loginError && <p role="alert" className="mt-3 text-sm font-semibold text-rose-600">{loginError}</p>}<button className="mt-5 w-full rounded-xl bg-cyan-700 px-5 py-3.5 font-bold text-white shadow-lg shadow-cyan-800/20 hover:bg-cyan-800">Open admin panel</button><p className="mt-5 text-xs text-slate-400">This panel currently uses the same local owner PIN as the website.</p></form></main>;
  }

  const tabs = [
    ["overview", "Overview", "▦"],
    ["siteControl", "Website Control", "🎛️"],
    ["khata", "Khata Book", "📒"],
    ["orders", "Orders", "🧾"],
    ["tempo", "Tempo & TDS", "🚚"],
  ];

  return <main className="min-h-screen bg-slate-50 text-slate-900">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-6"><a href="/" className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-cyan-100 text-2xl">💧</span><span><strong className="block leading-5">{siteSettings.brandTitle || "Pure Aqua"}</strong><small className="text-xs text-slate-500">Admin panel · {siteSettings.ownerName || "Jeeshan Ali"}</small></span></a><div className="flex items-center gap-2"><a href="/" className="hidden rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 sm:block">View website</a><button onClick={() => setUnlocked(false)} className="rounded-xl bg-sky-950 px-4 py-2 text-sm font-bold text-white hover:bg-sky-900">Lock panel</button></div></div></header>
    <div className="mx-auto grid max-w-[1500px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:py-9">
      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><p className="px-3 py-2 text-xs font-extrabold uppercase tracking-widest text-slate-400">Workspace</p><nav className="grid grid-cols-2 gap-1 sm:grid-cols-5 lg:grid-cols-1">{tabs.map(([key, label, icon]) => <button key={key} onClick={() => setTab(key)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition ${tab === key ? "bg-sky-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}><span>{icon}</span>{label}</button>)}</nav><div className="mt-4 hidden rounded-xl bg-cyan-50 p-4 lg:block"><p className="text-xs font-bold uppercase tracking-widest text-cyan-800">Service phone</p><a href={`tel:+91${siteSettings.phone || "9798093596"}`} className="mt-2 block text-sm font-extrabold text-slate-800">+91 {siteSettings.phone || "9798093596"}</a></div></aside>
      <section className="min-w-0">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-cyan-700">{siteSettings.brandTitle || "Pure Aqua"} · Balidih, Bokaro</p><h1 className="mt-1 text-3xl font-black tracking-tight">{tabs.find(([key]) => key === tab)?.[1]}</h1><p className="mt-1 text-sm text-slate-500">Offers, Rates, Discount %, Khata Book aur Live Status sab yahin se manage karein.</p></div>{tab === "orders" && <button onClick={exportOrders} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold shadow-sm hover:bg-slate-50">Download CSV</button>}</div>

        {tab === "overview" && <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Active orders" value={activeOrders.length} hint={`${orders.filter((order) => order.status === "pending_call").length} awaiting customer call`} icon="🧾"/><Metric label="Total jars" value={totalJars.toLocaleString("en-IN")} hint="Across all saved orders" icon="🫙"/><Metric label="Order value" value={money(totalRevenue)} hint="Sum of saved order totals" icon="₹"/><Metric label="Delivered" value={orders.filter((order) => order.status === "delivered").length} hint="Orders marked delivered" icon="✓"/></div><div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]"><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-extrabold">Recent orders</h2><p className="mt-1 text-sm text-slate-500">Latest saved bookings</p></div><button onClick={() => setTab("orders")} className="text-sm font-bold text-cyan-800 hover:underline">View all →</button></div><div className="mt-4 divide-y divide-slate-100">{orders.slice(0, 5).map((order) => <OrderRow key={order.id} order={order} onChangeStatus={changeStatus} onConfirmUtr={confirmUtrOrder} compact />)}{orders.length === 0 && <EmptyOrders />}</div></section><div className="space-y-4"><section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm"><h2 className="font-extrabold text-amber-950">🎛️ Offer, Discount &amp; Site Control</h2><p className="mt-1 text-sm text-slate-600">Diwali/Festival offer, {siteSettings.bulkDiscountPercent}% discount, rates aur phone/UPI khud badlein.</p><button onClick={() => setTab("siteControl")} className="mt-4 w-full rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-amber-700">Open Website Control →</button></section><section className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-5 shadow-sm"><h2 className="font-extrabold text-cyan-950">📒 Smart Khata Book</h2><p className="mt-1 text-sm text-slate-600">Manual hisaab, Daily Sale/Jama, Udhaar/Jama aur WhatsApp QR bill se khata chalayein.</p><button onClick={() => setTab("khata")} className="mt-4 w-full rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-cyan-800">Open Khata Book →</button></section><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-extrabold">Live service status</h2><p className="mt-1 text-sm text-slate-500">What customers see on the website</p><div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-widest text-slate-400">Mode</p><p className="mt-1 font-extrabold">{tempo.mode === "manual" ? "Manual update" : "Automatic schedule"}</p><p className="mt-3 text-xs font-bold uppercase tracking-widest text-slate-400">TDS reading</p><p className="mt-1 font-extrabold">{tempo.tds || 78} ppm</p>{tempo.message && <p className="mt-2 text-sm text-slate-600">{tempo.message}</p>}</div><button onClick={() => setTab("tempo")} className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold hover:bg-slate-50">Update status</button></section></div></div></div>}

        {tab === "siteControl" && <SiteControl settings={siteSettings} onChangeSettings={setSiteSettings} />}

        {tab === "khata" && <KhataBook orders={orders} siteSettings={siteSettings} />}

        {tab === "orders" && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[1fr_210px]"><label className="relative"><span className="sr-only">Search orders</span><span className="pointer-events-none absolute left-3 top-2.5 text-slate-400">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-50" placeholder="Search name, phone, address…"/></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold outline-none focus:border-cyan-500"><option value="all">All statuses</option><option value="pending_call">Call pending</option><option value="ready_tempo">Ready for tempo</option><option value="delivered">Delivered</option></select></div><div className="divide-y divide-slate-100">{visibleOrders.map((order) => <OrderRow key={order.id} order={order} onChangeStatus={changeStatus} onConfirmUtr={confirmUtrOrder} onRemove={removeOrder} />)}{visibleOrders.length === 0 && <EmptyOrders />}</div></section>}

        {tab === "tempo" && <div className="grid gap-6 xl:grid-cols-[1fr_.8fr]"><form onSubmit={saveTempo} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><h2 className="text-lg font-extrabold">Tempo status</h2><p className="mt-1 text-sm text-slate-500">Update the service strip and water reading shown on the home page.</p><div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => setTempo({ ...tempo, mode: "auto", message: "" })} className={`rounded-lg px-3 py-2.5 text-sm font-bold ${tempo.mode === "auto" ? "bg-white text-cyan-800 shadow-sm" : "text-slate-500"}`}>Automatic schedule</button><button type="button" onClick={() => setTempo({ ...tempo, mode: "manual" })} className={`rounded-lg px-3 py-2.5 text-sm font-bold ${tempo.mode === "manual" ? "bg-white text-cyan-800 shadow-sm" : "text-slate-500"}`}>Manual message</button></div>{tempo.mode === "manual" && <div className="mt-5"><label htmlFor="tempo-message" className="text-sm font-bold">Customer status message</label><textarea id="tempo-message" rows={3} value={tempo.message} onChange={(event) => setTempo({ ...tempo, message: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-cyan-500" placeholder="For example: Tempo Kurmidih route pe hai"/><div className="mt-3 flex flex-wrap gap-2">{["🟢 Tempo abhi Balidih route pe hai", "🟡 Agla tempo round 4:30 PM", "🔴 Aaj delivery band hai"].map((message) => <button type="button" key={message} onClick={() => setTempo({ ...tempo, message })} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-cyan-50 hover:text-cyan-800">{message}</button>)}</div></div>}<div className="mt-5"><label htmlFor="tds-value" className="text-sm font-bold">TDS reading (ppm)</label><input id="tds-value" type="number" min="10" max="500" value={tempo.tds} onChange={(event) => setTempo({ ...tempo, tds: event.target.value })} className="mt-2 block w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-cyan-500"/></div>{savedMessage && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{savedMessage}</p>}<button className="mt-5 rounded-xl bg-cyan-700 px-5 py-3 font-bold text-white hover:bg-cyan-800">Save service status</button></form><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><Icon>👁</Icon><h2 className="mt-4 text-lg font-extrabold">Customer preview</h2><p className="mt-1 text-sm text-slate-500">Approximate live status strip preview</p><div className="mt-5 rounded-xl bg-sky-950 px-4 py-4 text-sm font-semibold text-white"><span className="mr-2 inline-block size-2 rounded-full bg-emerald-400"/>{tempo.mode === "manual" && tempo.message ? tempo.message : "Rozana Tempo: Subah 7:00–11:00 AM & Shaam 4:00–8:00 PM · Call karein"}</div><div className="mt-4 rounded-xl bg-cyan-50 p-4"><p className="text-xs font-bold uppercase tracking-widest text-cyan-800">TDS shown on home</p><p className="mt-1 text-2xl font-black text-slate-900">{tempo.tds || 78} <span className="text-sm font-semibold text-slate-500">ppm</span></p></div><p className="mt-4 text-xs leading-5 text-slate-400">Status aur TDS changes is browser ke local storage mein turant save aur sync hote hain.</p></section></div>}

      </section>
    </div>
  </main>;
}

function StatusBadge({ status }) {
  const item = STATUS[status] || STATUS.pending_call;
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${item.color}`}>{item.label}</span>;
}

function PaymentBadge({ order }) {
  if (order.paymentStatus === "paid_verified") {
    return <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">💚 PAID ({order.paymentId})</span>;
  }
  if (order.paymentStatus === "paid_demo") {
    return <span className="inline-flex rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-800">🧪 TEST PAID ({order.paymentId})</span>;
  }
  if (order.paymentStatus === "utr_submitted") {
    return <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">🟡 {order.paymentId} (Verify)</span>;
  }
  return <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">💵 Cash / Pending</span>;
}

function OrderRow({ order, onChangeStatus, onConfirmUtr, onRemove, compact = false }) {
  return <article className={`flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between ${compact ? "" : "px-4 sm:px-5"}`}><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-slate-900">{order.customerName || "Customer"}</strong><StatusBadge status={order.status}/><PaymentBadge order={order} /><span className="text-xs text-slate-400">{order.id}</span></div><div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500"><a className="hover:text-cyan-700" href={`tel:${order.phone}`}>{order.phone}</a><span>{order.modeLabel || order.mode}</span><span>{order.jars} jars · {money(order.amount)}</span></div><p className="mt-1 truncate text-xs text-slate-500">{[order.address, order.landmark, order.slot].filter(Boolean).join(" · ")}</p></div><div className="flex shrink-0 flex-wrap items-center gap-2">{order.paymentStatus === "utr_submitted" && onConfirmUtr && <button onClick={() => onConfirmUtr(order.id)} className="rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-emerald-700">✓ Confirm UTR Paid</button>}<a href={`https://wa.me/91${String(order.phone || "").replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50">WhatsApp</a><select aria-label={`Update ${order.id} status`} value={STATUS[order.status] ? order.status : "pending_call"} onChange={(event) => onChangeStatus(order.id, event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700">{Object.entries(STATUS).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select>{onRemove && <button onClick={() => onRemove(order.id)} aria-label={`Remove ${order.id}`} className="rounded-lg px-2 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">Remove</button>}</div></article>;
}

function EmptyOrders() {
  return <div className="px-5 py-12 text-center"><span className="text-3xl">🧾</span><p className="mt-3 font-bold text-slate-700">No matching orders</p><p className="mt-1 text-sm text-slate-500">Try another search or status filter.</p></div>;
}
