"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Compass,
  Download,
  Droplets,
  Eye,
  Gauge,
  Gift,
  IndianRupee,
  LayoutDashboard,
  Lock,
  MessageCircle,
  Package,
  Radio,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  Wallet,
} from "lucide-react";
import { DEFAULT_SITE_SETTINGS, loadSiteSettings, saveSiteSettings, SETTINGS_STORAGE_KEY } from "../site-config";
import AdminShell from "./components/AdminShell";
import { AdminSkeletonLoader, PageHeader, SectionCard, StatCard } from "./components/AdminUI";
import DriverDeliveryView from "./components/DriverDeliveryView";
import ExpensesProfitPanel, { JarAssetAndRoWidgets } from "./components/ExpensesProfitPanel";
import SecuritySettingsPanel from "./components/SecuritySettingsPanel";
import OverviewCharts from "./components/OverviewCharts";
import OrdersManager from "./components/OrdersManager";
import OwnerCommandCenter from "./components/OwnerCommandCenter";
import PureAquaIntelligence from "./components/PureAquaIntelligence";
import ReferralsPanel from "./components/ReferralsPanel";
import DailyDispatch, { evaluateDispatchMetrics } from "./DailyDispatch";
import { fetchFirebaseAdminSnapshot, saveFirebaseAdminField } from "./firebaseClient";
import KhataBook, {
  buildRepeatNudgeWhatsappUrl,
  buildWhatsappMessage,
  computeRepeatAlert,
  createSampleCustomers,
  KHATA_KEY,
  summarizeCustomer,
} from "./KhataBook";
import SiteControl from "./SiteControl";

const ORDER_KEY = "pure_aqua_balidih_orders_v3";
const TEMPO_KEY = "pure_aqua_tempo_status_v2";
const DISPATCH_KEY = "pure_aqua_daily_dispatch_v1";
const ARCHIVE_KEY = "pure_aqua_khata_archive_v1";
const DEMO_CLEARED_KEY = "pure_aqua_demo_cleared_v1";
const DEMO_CUSTOMER_IDS = new Set(["KH-101", "KH-102", "KH-103", "KH-104"]);
const STATUS = {
  New: { label: "New", color: "bg-amber-100 text-amber-800 border border-amber-200/70" },
  Confirmed: { label: "Confirmed", color: "bg-sky-100 text-sky-800 border border-sky-200/70" },
  Preparing: { label: "Preparing", color: "bg-indigo-100 text-indigo-800 border border-indigo-200/70" },
  "Out for Delivery": { label: "Out for Delivery", color: "bg-cyan-100 text-cyan-800 border border-cyan-200/70" },
  Delivered: { label: "Delivered", color: "bg-emerald-100 text-emerald-800 border border-emerald-200/70" },
  Cancelled: { label: "Cancelled", color: "bg-slate-200 text-slate-700 border border-slate-300" },
  "Failed Delivery": { label: "Failed Delivery", color: "bg-rose-100 text-rose-800 border border-rose-200" },
  pending_call: { label: "New", color: "bg-amber-100 text-amber-800 border border-amber-200/70" },
  ready_tempo: { label: "Out for Delivery", color: "bg-sky-100 text-sky-800 border border-sky-200/70" },
  delivered: { label: "Delivered", color: "bg-emerald-100 text-emerald-800 border border-emerald-200/70" },
};
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [authRole, setAuthRole] = useState("owner");
  const [authChecking, setAuthChecking] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [pin, setPin] = useState("");
  const [loginError, setLoginError] = useState("");
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [archivedCustomers, setArchivedCustomers] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [skipDeliveries, setSkipDeliveries] = useState([]);
  const [firebaseStatus, setFirebaseStatus] = useState("connecting"); // connecting | connected | offline
  const [tempo, setTempo] = useState({ mode: "auto", message: "", tds: 78 });
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [tab, setTab] = useState("command");
  const [askFocusTick, setAskFocusTick] = useState(0);
  const [freeJarsReadyCount, setFreeJarsReadyCount] = useState(0);

  function navigateToTab(nextTab, opts = {}) {
    setTab(nextTab);
    if (nextTab === "intelligence" && opts?.focusAsk) {
      setAskFocusTick((n) => n + 1);
    }
    if (nextTab === "orders") {
      refreshOrdersFromServer();
    }
  }
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { method: "GET", credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.authenticated) {
          setAuthRole(d?.role === "driver" ? "driver" : "owner");
          setUnlocked(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!unlocked || authRole !== "owner") return;
    let initialCustomers = [];
    const demoAlreadyCleared = (() => {
      try {
        return localStorage.getItem(DEMO_CLEARED_KEY) === "1";
      } catch {
        return false;
      }
    })();

    try {
      const storedOrders = localStorage.getItem(ORDER_KEY);
      const parsedOrders = storedOrders ? JSON.parse(storedOrders) : [];
      if (!demoAlreadyCleared) {
        setOrders([]);
        localStorage.setItem(ORDER_KEY, "[]");
      } else {
        setOrders(Array.isArray(parsedOrders) ? parsedOrders : []);
      }

      const storedKhata = localStorage.getItem(KHATA_KEY);
      const parsedKhata = storedKhata ? JSON.parse(storedKhata) : [];
      const rawCust = Array.isArray(parsedKhata) ? parsedKhata : [];
      initialCustomers = demoAlreadyCleared
        ? rawCust
        : rawCust.filter((c) => !DEMO_CUSTOMER_IDS.has(c.id));
      setCustomers(initialCustomers);
      if (!demoAlreadyCleared) {
        localStorage.setItem(KHATA_KEY, JSON.stringify(initialCustomers));
        localStorage.setItem(DEMO_CLEARED_KEY, "1");
      }

      const storedArchive = localStorage.getItem(ARCHIVE_KEY);
      const parsedArchive = storedArchive ? JSON.parse(storedArchive) : [];
      setArchivedCustomers(Array.isArray(parsedArchive) ? parsedArchive : []);

      const storedDispatch = localStorage.getItem(DISPATCH_KEY);
      const parsedDispatch = storedDispatch ? JSON.parse(storedDispatch) : [];
      setDispatches(Array.isArray(parsedDispatch) ? parsedDispatch : []);

      const storedTempo = localStorage.getItem(TEMPO_KEY);
      if (storedTempo) setTempo((current) => ({ ...current, ...JSON.parse(storedTempo) }));
      setSiteSettings(loadSiteSettings());
    } catch {
      setOrders([]);
      initialCustomers = [];
      setCustomers([]);
      setArchivedCustomers([]);
      setDispatches([]);
    }

    let active = true;
    fetchFirebaseAdminSnapshot().then((snap) => {
      if (!active) return;
      if (!snap.ok) {
        setFirebaseStatus("offline");
        return;
      }
      setFirebaseStatus("connected");
      if (Array.isArray(snap.khataCustomers)) {
        const cleanedFb = demoAlreadyCleared
          ? snap.khataCustomers
          : snap.khataCustomers.filter((c) => !DEMO_CUSTOMER_IDS.has(c.id));
        setCustomers(cleanedFb);
        try {
          localStorage.setItem(KHATA_KEY, JSON.stringify(cleanedFb));
        } catch { /* Ignore quota error */ }
        if (!demoAlreadyCleared && cleanedFb.length !== snap.khataCustomers.length) {
          saveFirebaseAdminField("khataCustomersJson", cleanedFb);
        }
      }

      if (Array.isArray(snap.archivedCustomers)) {
        setArchivedCustomers(snap.archivedCustomers);
        try {
          localStorage.setItem(ARCHIVE_KEY, JSON.stringify(snap.archivedCustomers));
        } catch { /* Ignore quota error */ }
      }

      if (Array.isArray(snap.websiteOrders)) {
        setOrders((localList) => {
          const map = new Map();
          snap.websiteOrders.forEach((o) => { if (o?.id) map.set(o.id, o); });
          (Array.isArray(localList) ? localList : []).forEach((o) => { if (o?.id && !map.has(o.id)) map.set(o.id, o); });
          const merged = Array.from(map.values());
          try {
            localStorage.setItem(ORDER_KEY, JSON.stringify(merged));
          } catch { /* Ignore quota error */ }
          return merged;
        });
      }

      if (Array.isArray(snap.dailyDispatches)) {
        setDispatches(snap.dailyDispatches);
        try {
          localStorage.setItem(DISPATCH_KEY, JSON.stringify(snap.dailyDispatches));
        } catch { /* Ignore quota error */ }
      }
      if (Array.isArray(snap.skipDeliveries)) {
        setSkipDeliveries(snap.skipDeliveries);
      }
      if (snap.siteSettings && typeof snap.siteSettings === "object") {
        const syncedSettings = saveSiteSettings(snap.siteSettings);
        setSiteSettings(syncedSettings);
      }
    });

    fetch("/api/admin/referrals", { method: "GET", credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.ok && d?.kpis) {
          setFreeJarsReadyCount(Number(d.kpis.freeJarsReady || 0));
        }
      })
      .catch(() => null);

    const syncOrders = (event) => {
      if (event.key === ORDER_KEY && event.newValue) {
        try { setOrders(JSON.parse(event.newValue)); } catch { /* Ignore malformed local data. */ }
      }
      if (event.key === KHATA_KEY && event.newValue) {
        try { setCustomers(JSON.parse(event.newValue)); } catch { /* Ignore malformed local data. */ }
      }
      if (event.key === DISPATCH_KEY && event.newValue) {
        try { setDispatches(JSON.parse(event.newValue)); } catch { /* Ignore malformed local data. */ }
      }
      if (event.key === TEMPO_KEY && event.newValue) {
        try { setTempo((current) => ({ ...current, ...JSON.parse(event.newValue) })); } catch { /* Ignore malformed local data. */ }
      }
      if (event.key === SETTINGS_STORAGE_KEY) {
        setSiteSettings(loadSiteSettings());
      }
    };
    const handleFocus = () => {
      if (unlocked && authRole === "owner") {
        refreshOrdersFromServer();
      }
    };
    window.addEventListener("storage", syncOrders);
    window.addEventListener("focus", handleFocus);
    return () => {
      active = false;
      window.removeEventListener("storage", syncOrders);
      window.removeEventListener("focus", handleFocus);
    };
  }, [unlocked, authRole]);

  const activeOrders = orders.filter(
    (order) => !["delivered", "Delivered", "Cancelled", "Failed Delivery"].includes(order.status)
  );
  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
  const marketEmptyJars = useMemo(
    () => customers.reduce((sum, cust) => sum + summarizeCustomer(cust).pendingEmptyJars, 0),
    [customers]
  );
  const marketPendingUdhaar = useMemo(
    () => customers.reduce((sum, cust) => sum + Math.max(0, summarizeCustomer(cust).due), 0),
    [customers]
  );
  const dispatchLeakageCount = useMemo(
    () => dispatches.filter((d) => evaluateDispatchMetrics(d).hasLeakage).length,
    [dispatches]
  );
  const repeatAlertsDue = useMemo(() => {
    return customers
      .map((cust) => ({ customer: cust, alert: computeRepeatAlert(cust, orders) }))
      .filter(({ alert }) => Boolean(alert && alert.isDueOrOverdue))
      .sort((a, b) => a.alert.daysUntilDue - b.alert.daysUntilDue);
  }, [customers, orders]);

  async function login(event) {
    event.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.authenticated) {
        setAuthRole(data?.role === "driver" ? "driver" : "owner");
        setUnlocked(true);
        setPin("");
        setLoginError("");
      } else {
        setLoginError(data?.error || "Invalid owner PIN. Please try again.");
        setPin("");
      }
    } catch {
      setLoginError("Unable to reach authentication server. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // Ignore network error on logout
    }
    setUnlocked(false);
    setAuthRole("owner");
    setPin("");
  }

  function persistCustomers(nextCustomers) {
    setCustomers(nextCustomers);
    try {
      localStorage.setItem(KHATA_KEY, JSON.stringify(nextCustomers));
    } catch { /* Ignore storage quota error */ }
    saveFirebaseAdminField("khataCustomersJson", nextCustomers).then((r) => {
      setFirebaseStatus(r.ok ? "connected" : "offline");
    });
  }

  function persistArchivedCustomers(nextArchive) {
    setArchivedCustomers(nextArchive);
    try {
      localStorage.setItem(ARCHIVE_KEY, JSON.stringify(nextArchive));
    } catch { /* Ignore storage quota error */ }
    saveFirebaseAdminField("archivedCustomersJson", nextArchive).then((r) => {
      setFirebaseStatus(r.ok ? "connected" : "offline");
    });
  }

  function handleClearAllOrders() {
    if (!window.confirm("Saare website orders clear karein?")) return;
    persistOrders([]);
  }

  function handleResetDemoKhata() {
    const seeded = createSampleCustomers();
    persistCustomers(seeded);
    return seeded;
  }

  function quickAdjustOverviewEmptyJar(custId, delta) {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const quickId = `TX-RET-${today}`;
    const stamp = new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
    const next = customers.map((c) => {
      if (c.id !== custId) return c;
      const sum = summarizeCustomer(c);
      if (delta < 0 && sum.emptyJarsReturned <= 0) return c;
      const nextTxs = [...(c.transactions || [])];
      const existingIdx = nextTxs.findIndex((t) => t.id === quickId);
      if (existingIdx >= 0) {
        const curTx = nextTxs[existingIdx];
        const updatedRet = Number(curTx.jarsReturned || 0) + delta;
        if (updatedRet === 0 && Number(curTx.jarsGiven || 0) === 0 && Number(curTx.amount || 0) === 0) {
          nextTxs.splice(existingIdx, 1);
        } else {
          nextTxs[existingIdx] = {
            ...curTx,
            jarsReturned: updatedRet,
            note: `Khali Jar Wapas (${updatedRet >= 0 ? `+${updatedRet}` : updatedRet})`,
            date: stamp,
            isoDate: today,
          };
        }
      } else {
        nextTxs.unshift({
          id: quickId,
          type: "note",
          amount: 0,
          jarsGiven: 0,
          jarsReturned: delta,
          mode: "Jar",
          note: `Khali Jar Wapas (${delta > 0 ? `+${delta}` : delta})`,
          date: stamp,
          isoDate: today,
        });
      }
      return {
        ...c,
        jarsWithCustomer: Math.max(0, sum.totalJarsDelivered - Math.max(0, sum.emptyJarsReturned + delta)),
        transactions: nextTxs,
      };
    });
    persistCustomers(next);
  }

  function handleSaveDispatch(entry) {
    const nextDispatches = [entry, ...dispatches];
    setDispatches(nextDispatches);
    try {
      localStorage.setItem(DISPATCH_KEY, JSON.stringify(nextDispatches));
    } catch { /* Ignore storage quota error */ }
    saveFirebaseAdminField("dailyDispatchesJson", nextDispatches).then((r) => {
      setFirebaseStatus(r.ok ? "connected" : "offline");
    });
  }

  function handleDeleteDispatch(id) {
    if (!window.confirm("Yeh Daily Dispatch entry delete karein?")) return;
    const nextDispatches = dispatches.filter((d) => d.id !== id);
    setDispatches(nextDispatches);
    try {
      localStorage.setItem(DISPATCH_KEY, JSON.stringify(nextDispatches));
    } catch { /* Ignore storage quota error */ }
    saveFirebaseAdminField("dailyDispatchesJson", nextDispatches).then((r) => {
      setFirebaseStatus(r.ok ? "connected" : "offline");
    });
  }

  async function refreshOrdersFromServer() {
    try {
      const res = await fetch("/api/admin/orders", { method: "GET", credentials: "same-origin", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && Array.isArray(data.orders)) {
        persistOrders(data.orders);
      }
    } catch {
      // Ignore transient network error
    }
  }

  function persistOrders(nextOrders) {
    setOrders(nextOrders);
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify(nextOrders));
    } catch { /* Ignore quota error */ }
  }

  function changeStatus(id, status) {
    persistOrders(orders.map((order) => (order.id === id ? { ...order, status } : order)));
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
    const rows = [
      ["Order", "Customer", "Phone", "Mode", "Jars", "Amount", "Status", "Address"],
      ...orders.map((order) => [
        order.id,
        order.customerName,
        order.phone,
        order.modeLabel,
        order.jars,
        order.amount,
        STATUS[order.status]?.label || order.status,
        order.address,
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `pure-aqua-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  if (authChecking) {
    return (
      <main className="grid min-h-screen place-items-center bg-gradient-to-br from-sky-950 via-sky-900 to-cyan-800 p-4 text-white">
        <div className="rounded-2xl border border-white/15 bg-white/10 px-6 py-4 text-sm font-bold backdrop-blur-xs">
          Verifying secure admin session...
        </div>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden bg-gradient-to-br from-sky-950 via-sky-900 to-cyan-800 p-4 text-slate-900">
        <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 size-96 rounded-full bg-sky-300/10 blur-3xl" />

        <form
          onSubmit={login}
          className="relative w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl sm:p-10"
        >
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 transition hover:text-sky-900"
          >
            ← Back to Pure Aqua
          </a>

          <div className="mt-7 flex items-center gap-3.5">
            <div className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-sky-600 to-cyan-500 text-white shadow-lg shadow-sky-600/25">
              <Droplets className="size-7" />
            </div>
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-sky-700">
                {siteSettings.brandTitle || "Pure Aqua"} Balidih
              </p>
              <h1 className="text-2xl font-black tracking-tight text-slate-900">Admin Console</h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-6 text-slate-500">
            Enter your owner PIN to access Khata Book, Daily Dispatch, Orders, and Website Control.
          </p>

          <label htmlFor="admin-pin" className="mt-6 block text-xs font-bold uppercase tracking-wider text-slate-600">
            Owner / Driver PIN
          </label>
          <div className="relative mt-2">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              id="admin-pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 text-lg font-bold tracking-[0.35em] outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"
              placeholder="••••"
              maxLength={8}
              required
            />
          </div>

          {loginError && (
            <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {loginError}
            </p>
          )}

          <button
            disabled={authBusy}
            className="mt-5 w-full rounded-xl bg-gradient-to-r from-sky-950 to-sky-800 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-sky-950/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {authBusy ? "Verifying..." : "Unlock Admin Panel"}
          </button>

          <p className="mt-5 text-center text-xs text-slate-400">
            Secured with server-side HttpOnly session authentication.
          </p>
        </form>
      </main>
    );
  }

  if (authRole === "driver") {
    return <DriverDeliveryView onLogout={handleLogout} />;
  }

  const navItems = [
    {
      key: "command",
      label: "Command Center",
      icon: Compass,
    },
    {
      key: "overview",
      label: "Overview",
      icon: LayoutDashboard,
      badge: repeatAlertsDue.length,
      badgeTone: "default",
    },
    {
      key: "khata",
      label: "Khata Book",
      icon: BookOpen,
    },
    {
      key: "expenses",
      label: "Expenses & Profit",
      icon: Wallet,
    },
    {
      key: "intelligence",
      label: "AI Intelligence",
      icon: BrainCircuit,
    },
    {
      key: "dispatch",
      label: "Daily Dispatch",
      icon: Truck,
      badge: dispatchLeakageCount,
      badgeTone: "alert",
    },
    {
      key: "orders",
      label: "Orders",
      icon: ReceiptText,
      badge: orders.filter((o) => !o.status || o.status === "New" || o.status === "pending_call").length || activeOrders.length,
      badgeTone: orders.some((o) => !o.status || o.status === "New" || o.status === "pending_call") ? "alert" : "default",
    },
    {
      key: "referrals",
      label: "Referrals",
      icon: Gift,
      badge: freeJarsReadyCount,
      badgeTone: freeJarsReadyCount > 0 ? "alert" : "default",
    },
    {
      key: "tempo",
      label: "Tempo & TDS",
      icon: Radio,
    },
    {
      key: "siteControl",
      label: "Settings & Site",
      icon: SlidersHorizontal,
    },
    {
      key: "security",
      label: "Security & PIN",
      icon: ShieldCheck,
    },
  ];

  return (
    <AdminShell
      navItems={navItems}
      activeTab={tab}
      onSelectTab={navigateToTab}
      siteSettings={siteSettings}
      firebaseStatus={firebaseStatus}
      tdsValue={tempo.tds}
      onLock={handleLogout}
    >
      {firebaseStatus === "connecting" && customers.length === 0 && orders.length === 0 ? (
        <AdminSkeletonLoader />
      ) : (
        <>
      {tab === "command" && (
        <OwnerCommandCenter
          customers={customers}
          dispatches={dispatches}
          orders={orders}
          firebaseStatus={firebaseStatus}
          onNavigate={navigateToTab}
        />
      )}

      {tab === "overview" && (
        <div className="space-y-6">
          <PageHeader
            icon={LayoutDashboard}
            badge={`${siteSettings.brandTitle || "Pure Aqua"} · Balidih, Bokaro`}
            title="Operations & Water Business Overview"
            description="Live Khata balances, empty jar circulation, daily dispatch tallies, and repeat delivery alerts synced with Firebase."
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setTab("khata")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-sky-950 shadow-xs transition hover:bg-sky-50"
                >
                  <BookOpen className="size-3.5" />
                  Open Khata Book
                </button>
                <button
                  type="button"
                  onClick={() => setTab("dispatch")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <Truck className="size-3.5" />
                  Daily Dispatch
                </button>
              </>
            }
          />

          {/* 4 KPI Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Empty Jars in Market"
              value={`${marketEmptyJars} Jars`}
              hint={`${customers.length} accounts (Delivered − Returned)`}
              icon={Package}
              tone="blue"
            />
            <StatCard
              label="Pani Khatam Alerts"
              value={repeatAlertsDue.length}
              hint="Due today or overdue repeat cycle"
              icon={BellRing}
              tone={repeatAlertsDue.length > 0 ? "amber" : "emerald"}
            />
            <StatCard
              label="Market Udhaar (Due)"
              value={money(marketPendingUdhaar)}
              hint="Pending collection across Khata"
              icon={IndianRupee}
              tone={marketPendingUdhaar > 0 ? "rose" : "emerald"}
            />
            <StatCard
              label="Daily Tally Alerts"
              value={dispatchLeakageCount}
              hint={dispatchLeakageCount > 0 ? "Mismatch detected — check Dispatch" : `${dispatches.length} tallies all clear`}
              icon={Truck}
              tone={dispatchLeakageCount > 0 ? "rose" : "emerald"}
              alert={dispatchLeakageCount > 0}
            />
          </div>

          {/* Real-data Analytics Charts */}
          <OverviewCharts customers={customers} dispatches={dispatches} orders={orders} />

          {/* Market Jar Asset Meter & RO Maintenance Counter */}
          <JarAssetAndRoWidgets
            customers={customers}
            siteSettings={siteSettings}
            onResetRoCounter={(totalJarsSold) => {
              const next = {
                ...siteSettings,
                roLastResetJars: totalJarsSold,
                roLastResetDate: new Date().toISOString().slice(0, 10),
              };
              setSiteSettings(next);
              try { localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next)); } catch {}
              saveFirebaseAdminField("siteSettingsJson", next);
            }}
          />

          {/* Smart Repeat Alert */}
          <SectionCard
            title={`Pani Khatam Hone Wala Hai (${repeatAlertsDue.length})`}
            subtitle="Based on each customer's past order cycle (default 3 days)"
            icon={BellRing}
            className="border-amber-200/80"
          >
            {repeatAlertsDue.length > 0 ? (
              <div className="divide-y divide-slate-100 rounded-xl border border-amber-100 bg-amber-50/25">
                {repeatAlertsDue.map(({ customer, alert }) => (
                  <article
                    key={customer.id}
                    className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-amber-50/50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-extrabold text-slate-900">{customer.name}</strong>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            alert.daysUntilDue === 0 ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {alert.daysUntilDue === 0 ? "Due Today" : `${Math.abs(alert.daysUntilDue)} din overdue`}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                          Every {alert.avgDays} days
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Last Order: <strong>{alert.lastOrderIso}</strong> • +91 {customer.phone}
                        {customer.address ? ` • ${customer.address}` : ""}
                      </p>
                    </div>
                    <a
                      href={buildRepeatNudgeWhatsappUrl(customer)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700 sm:self-center"
                    >
                      <MessageCircle className="size-3.5" />
                      WhatsApp Nudge
                    </a>
                  </article>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                Aaj koi repeat follow-up overdue nahi hai — sabhi customers ke paas paani available hai.
              </div>
            )}
          </SectionCard>

          {/* Khali Jar Tracker & 1-Click WhatsApp Bill */}
          <SectionCard
            title="Khali Jar Tracker & 1-Click WhatsApp Bill"
            subtitle="Quick +1 / -1 Empty Returned update ya seedhe WhatsApp Bill bhejein"
            icon={RefreshCw}
            action={
              <button
                type="button"
                onClick={() => setTab("khata")}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-700 hover:text-sky-900"
              >
                Full Khata Book
                <ArrowRight className="size-3.5" />
              </button>
            }
          >
            <div className="divide-y divide-slate-100">
              {customers.slice(0, 6).map((cust) => {
                const s = summarizeCustomer(cust);
                const waHref = buildWhatsappMessage(cust, s, siteSettings);
                return (
                  <article
                    key={cust.id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-extrabold text-slate-900">{cust.name}</strong>
                        <span className="text-xs text-slate-500">+91 {cust.phone}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                            s.pendingEmptyJars > 0 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          Pending Empty: {s.pendingEmptyJars}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                        <span>Delivered: {s.totalJarsDelivered}</span>
                        <span>Empty Returned: {s.emptyJarsReturned}</span>
                        <span className={s.due > 0 ? "text-rose-700" : "text-emerald-700"}>
                          {s.due > 0 ? `Baaki: ${money(s.due)}` : "Clear ✓"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-xs">
                        <span className="font-bold text-sky-900">Empty:</span>
                        <button
                          type="button"
                          onClick={() => quickAdjustOverviewEmptyJar(cust.id, -1)}
                          disabled={s.emptyJarsReturned <= 0}
                          className="grid size-6 place-items-center rounded bg-white font-black text-slate-700 shadow-2xs hover:bg-rose-50 disabled:opacity-40"
                        >
                          −1
                        </button>
                        <strong className="min-w-[20px] text-center font-black text-sky-950">{s.emptyJarsReturned}</strong>
                        <button
                          type="button"
                          onClick={() => quickAdjustOverviewEmptyJar(cust.id, 1)}
                          className="grid size-6 place-items-center rounded bg-sky-700 font-black text-white hover:bg-sky-800"
                        >
                          +1
                        </button>
                      </div>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="size-3.5" />
                        Send WhatsApp Bill
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </SectionCard>

          {/* Recent Orders + Quick Action Cards */}
          <div className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
            <SectionCard
              title="Recent Orders"
              subtitle={`Latest saved bookings · Total order value ${money(totalRevenue)}`}
              icon={ReceiptText}
              action={
                <button
                  type="button"
                  onClick={() => setTab("orders")}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-sky-700 hover:text-sky-900"
                >
                  View all
                  <ArrowRight className="size-3.5" />
                </button>
              }
            >
              <div className="divide-y divide-slate-100">
                {orders.slice(0, 5).map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    onChangeStatus={changeStatus}
                    onConfirmUtr={confirmUtrOrder}
                    compact
                  />
                ))}
                {orders.length === 0 && <EmptyOrders />}
              </div>
            </SectionCard>

            <div className="space-y-4">
              <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-cyan-50 p-5 shadow-xs">
                <div className="flex items-center gap-2 text-sky-950">
                  <Truck className="size-5 text-sky-700" />
                  <h2 className="font-extrabold">Delivery Boy Daily Tally</h2>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Subah loaded vs shaam return aur Cash/UPI leakage 1 minute mein pakdein.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("dispatch")}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-950 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-sky-900"
                >
                  Open Daily Dispatch
                  <ArrowRight className="size-3.5" />
                </button>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-amber-950">
                  <SlidersHorizontal className="size-5 text-amber-600" />
                  <h2 className="font-extrabold">Offers, Rates &amp; Site Control</h2>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Festival offer banner, {siteSettings.bulkDiscountPercent}% bulk discount, rates aur phone/UPI badlein.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("siteControl")}
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700"
                >
                  Open Settings &amp; Site
                  <ArrowRight className="size-3.5" />
                </button>
              </div>

              <SectionCard title="Live Service Status" subtitle="What customers see on the website" icon={Gauge}>
                <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Mode</p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                      {tempo.mode === "manual" ? "Manual update" : "Automatic schedule"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">TDS Reading</p>
                    <p className="mt-0.5 text-sm font-extrabold text-sky-900">{tempo.tds || 78} ppm</p>
                  </div>
                  {tempo.message && <p className="text-xs text-slate-600">{tempo.message}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setTab("tempo")}
                  className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Update Status &amp; TDS
                </button>
              </SectionCard>
            </div>
          </div>
        </div>
      )}

      {tab === "dispatch" && (
        <div className="space-y-4">
          {skipDeliveries.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-extrabold text-amber-950">
                  ⏸️ SKIPPED TODAY ({skipDeliveries.length})
                </span>
                <span className="text-xs font-bold text-amber-900">
                  In customers ne aaj paani skip kiya hai — Driver route par inke ghar na rukein:
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {skipDeliveries.map((s) => (
                  <span key={s.id} className="rounded-xl border border-amber-200 bg-white px-3 py-1 text-xs font-bold text-slate-800">
                    {s.customerName || "Customer"} (+91 {s.phone}){s.area ? ` • ${s.area}` : ""} — {s.reason}
                  </span>
                ))}
              </div>
            </div>
          )}
          <DailyDispatch
            dispatches={dispatches}
            onSaveDispatch={handleSaveDispatch}
            onDeleteDispatch={handleDeleteDispatch}
            siteSettings={siteSettings}
            firebaseStatus={firebaseStatus}
          />
        </div>
      )}

      {tab === "siteControl" && (
        <SiteControl
          settings={siteSettings}
          onChangeSettings={async (nextSettings) => {
            setSiteSettings(nextSettings);
            const r = await saveFirebaseAdminField("siteSettingsJson", nextSettings);
            if (r.ok) {
              setFirebaseStatus("connected");
            }
            return r;
          }}
          onResetDemoKhata={handleResetDemoKhata}
          onClearAllOrders={handleClearAllOrders}
        />
      )}

      {tab === "khata" && (
        <KhataBook
          orders={orders}
          siteSettings={siteSettings}
          customers={customers}
          onChangeCustomers={persistCustomers}
          archivedCustomers={archivedCustomers}
          onChangeArchivedCustomers={persistArchivedCustomers}
          firebaseStatus={firebaseStatus}
          showDemoReset={false}
        />
      )}

      {tab === "expenses" && (
        <ExpensesProfitPanel
          customers={customers}
          siteSettings={siteSettings}
          onResetRoCounter={(totalJarsSold) => {
            const next = {
              ...siteSettings,
              roLastResetJars: totalJarsSold,
              roLastResetDate: new Date().toISOString().slice(0, 10),
            };
            setSiteSettings(next);
            try { localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next)); } catch {}
            saveFirebaseAdminField("siteSettingsJson", next);
          }}
        />
      )}

      {tab === "security" && <SecuritySettingsPanel />}

      {tab === "intelligence" && (
        <PureAquaIntelligence
          customers={customers}
          dispatches={dispatches}
          focusAskTick={askFocusTick}
          onNavigate={navigateToTab}
        />
      )}

      {tab === "orders" && (
        <OrdersManager
          orders={orders}
          customers={customers}
          skipDeliveries={skipDeliveries}
          onOrdersChange={persistOrders}
          onCustomersChange={persistCustomers}
          onRefreshOrders={refreshOrdersFromServer}
          onExportCsv={exportOrders}
        />
      )}

      {tab === "referrals" && <ReferralsPanel onFreeJarCountChange={setFreeJarsReadyCount} />}

      {tab === "tempo" && (
        <div className="space-y-6">
          <PageHeader
            icon={Radio}
            badge="Live Plant & Delivery Strip"
            title="Tempo Route Status & Water TDS Reading"
            description="Update the live service banner and RO TDS ppm reading displayed to customers on the website."
          />

          <div className="grid gap-6 xl:grid-cols-[1fr_.85fr]">
            <form
              onSubmit={saveTempo}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7"
            >
              <h2 className="text-lg font-extrabold text-slate-900">Service Mode &amp; TDS Control</h2>
              <p className="mt-1 text-xs text-slate-500">
                Choose automatic schedule or broadcast a custom tempo route update.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setTempo({ ...tempo, mode: "auto", message: "" })}
                  className={`rounded-lg px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                    tempo.mode === "auto" ? "bg-white text-sky-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Automatic schedule
                </button>
                <button
                  type="button"
                  onClick={() => setTempo({ ...tempo, mode: "manual" })}
                  className={`rounded-lg px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                    tempo.mode === "manual" ? "bg-white text-sky-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Manual message
                </button>
              </div>

              {tempo.mode === "manual" && (
                <div className="mt-5">
                  <label htmlFor="tempo-message" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Customer status message
                  </label>
                  <textarea
                    id="tempo-message"
                    rows={3}
                    value={tempo.message}
                    onChange={(event) => setTempo({ ...tempo, message: event.target.value })}
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
                    placeholder="For example: Tempo Kurmidih route pe hai"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      "🟢 Tempo abhi Balidih route pe hai",
                      "🟡 Agla tempo round 4:30 PM",
                      "🔴 Aaj delivery band hai",
                    ].map((message) => (
                      <button
                        type="button"
                        key={message}
                        onClick={() => setTempo({ ...tempo, message })}
                        className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-900"
                      >
                        {message}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5">
                <label htmlFor="tds-value" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  TDS reading (ppm)
                </label>
                <input
                  id="tds-value"
                  type="number"
                  min="10"
                  max="500"
                  value={tempo.tds}
                  onChange={(event) => setTempo({ ...tempo, tds: event.target.value })}
                  className="mt-2 block w-full rounded-xl border border-slate-200 px-4 py-3 text-base font-extrabold text-sky-950 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
                />
              </div>

              {savedMessage && (
                <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                  {savedMessage}
                </p>
              )}

              <button className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-950 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-sky-900">
                Save Service Status
              </button>
            </form>

            <SectionCard title="Customer Preview" subtitle="Approximate live status strip preview" icon={Eye}>
              <div className="rounded-xl bg-gradient-to-r from-sky-950 to-cyan-900 px-4 py-4 text-sm font-semibold text-white shadow-xs">
                <span className="mr-2 inline-block size-2 rounded-full bg-emerald-400" />
                {tempo.mode === "manual" && tempo.message
                  ? tempo.message
                  : "Rozana Tempo: Subah 7:00–11:00 AM & Shaam 4:00–8:00 PM · Call karein"}
              </div>
              <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-sky-800">TDS shown on home</p>
                <p className="mt-1 text-3xl font-black text-slate-900 tabular-nums">
                  {tempo.tds || 78} <span className="text-sm font-semibold text-slate-500">ppm</span>
                </p>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-400">
                Status aur TDS changes is browser ke local storage mein turant save aur sync hote hain.
              </p>
            </SectionCard>
          </div>
        </div>
      )}
        </>
      )}
    </AdminShell>
  );
}

function StatusBadge({ status }) {
  const item = STATUS[status] || STATUS.pending_call;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${item.color}`}>{item.label}</span>;
}

function PaymentBadge({ order }) {
  if (order.paymentStatus === "paid_verified") {
    return (
      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
        PAID ({order.paymentId})
      </span>
    );
  }
  if (order.paymentStatus === "paid_demo") {
    return (
      <span className="inline-flex rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-800">
        TEST PAID ({order.paymentId})
      </span>
    );
  }
  if (order.paymentStatus === "utr_submitted") {
    return (
      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
        {order.paymentId} (Verify)
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
      Cash / Pending
    </span>
  );
}

function OrderRow({ order, onChangeStatus, onConfirmUtr, onRemove, compact = false }) {
  return (
    <article
      className={`flex flex-col gap-3 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between ${
        compact ? "" : "px-4 sm:px-5"
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="text-sm font-extrabold text-slate-900">{order.customerName || "Customer"}</strong>
          <StatusBadge status={order.status} />
          <PaymentBadge order={order} />
          <span className="text-xs text-slate-400">{order.id}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
          <a className="font-semibold hover:text-sky-700" href={`tel:${order.phone}`}>
            {order.phone}
          </a>
          <span>{order.modeLabel || order.mode}</span>
          <span className="font-bold text-slate-700">
            {order.jars} jars · {money(order.amount)}
          </span>
        </div>
        <p className="mt-1 truncate text-xs text-slate-500">
          {[order.address, order.landmark, order.slot].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {order.paymentStatus === "utr_submitted" && onConfirmUtr && (
          <button
            type="button"
            onClick={() => onConfirmUtr(order.id)}
            className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            ✓ Confirm UTR Paid
          </button>
        )}
        <a
          href={`https://wa.me/91${String(order.phone || "").replace(/\D/g, "")}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
        >
          <MessageCircle className="size-3.5" />
          WhatsApp
        </a>
        <select
          aria-label={`Update ${order.id} status`}
          value={STATUS[order.status] ? order.status : "pending_call"}
          onChange={(event) => onChangeStatus(order.id, event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-sky-500"
        >
          {Object.entries(STATUS).map(([key, value]) => (
            <option key={key} value={key}>
              {value.label}
            </option>
          ))}
        </select>
        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(order.id)}
            aria-label={`Remove ${order.id}`}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}

function EmptyOrders() {
  return (
    <div className="px-5 py-12 text-center">
      <ReceiptText className="mx-auto size-8 text-slate-300" />
      <p className="mt-3 text-sm font-bold text-slate-700">No matching orders</p>
      <p className="mt-1 text-xs text-slate-500">Try another search or status filter.</p>
    </div>
  );
}
