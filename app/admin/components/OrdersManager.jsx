"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  PackageCheck,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import { PageHeader, SectionCard, StatCard } from "./AdminUI";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

function normalizeStatus(raw) {
  if (raw === "pending_call") return "New";
  if (raw === "ready_tempo") return "Out for Delivery";
  if (raw === "delivered") return "Delivered";
  return raw || "New";
}

const STATUS_BADGE = {
  New: "bg-amber-100 text-amber-900 border-amber-200",
  Confirmed: "bg-sky-100 text-sky-900 border-sky-200",
  Preparing: "bg-indigo-100 text-indigo-900 border-indigo-200",
  "Out for Delivery": "bg-cyan-100 text-cyan-900 border-cyan-200",
  Delivered: "bg-emerald-100 text-emerald-900 border-emerald-200",
  Cancelled: "bg-slate-200 text-slate-700 border-slate-300",
  "Failed Delivery": "bg-rose-100 text-rose-800 border-rose-200",
};

const MUTABLE_STATUSES = [
  "New",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Cancelled",
  "Failed Delivery",
];

function PaymentBadge({ order }) {
  if (order.paymentStatus === "paid_verified") {
    return (
      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
        PAID {order.paymentId ? `(${order.paymentId})` : ""}
      </span>
    );
  }
  if (order.paymentStatus === "partial_paid") {
    return (
      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
        PARTIAL PAID
      </span>
    );
  }
  if (order.paymentStatus === "unpaid_udhaar") {
    return (
      <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800">
        UDHAAR DUE
      </span>
    );
  }
  if (order.paymentStatus === "utr_pending_owner_check" || order.paymentStatus === "utr_submitted") {
    return (
      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900 ring-1 ring-amber-300">
        🟡 UTR CHECK PENDING ({order.paymentId || order.utrNumber})
      </span>
    );
  }
  if (order.paymentStatus === "utr_rejected") {
    return (
      <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800 ring-1 ring-rose-300">
        ❌ REJECTED UTR
      </span>
    );
  }
  if (order.paymentStatus === "Paid") {
    return (
      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
        ✓ ₹{Number(order.paymentReceived ?? order.amount ?? 0)} Paid
      </span>
    );
  }
  if (order.paymentStatus === "Partial") {
    return (
      <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 ring-1 ring-amber-300">
        ₹{Number(order.paymentReceived || 0)} Paid • ₹{Number(order.remainingDue || 0)} Udhaar Due
      </span>
    );
  }
  if (order.paymentStatus === "Udhaar") {
    return (
      <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800 ring-1 ring-rose-300">
        ₹{Number(order.remainingDue ?? order.amount ?? 0)} Udhaar Due
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
      {order.paymentMethod || "COD / Pending"}
    </span>
  );
}

export default function OrdersManager({
  orders = [],
  customers = [],
  skipDeliveries = [],
  onOrdersChange,
  onCustomersChange,
  onRefreshOrders,
  onExportCsv,
}) {
  const skippedPhoneSet = useMemo(
    () => new Set((skipDeliveries || []).map((s) => cleanPhone10(s.phone)).filter(Boolean)),
    [skipDeliveries]
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all"); // all | today | 7d | custom
  const [customDate, setCustomDate] = useState(todayIso());
  const [customerFilter, setCustomerFilter] = useState("all"); // all | repeat | new
  const [expandedId, setExpandedId] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState("");
  const [toast, setToast] = useState("");

  // Delivery Verification Modal state
  const [verifyModalOrder, setVerifyModalOrder] = useState(null);
  const [verifyForm, setVerifyForm] = useState({
    deliveredJars: "0",
    returnedEmptyJars: "0",
    damagedJars: "0",
    actualAmountPayable: "0",
    paymentReceived: "0",
    paymentMode: "Cash",
    matchedCustomerId: "",
    deliveryNote: "",
  });
  const [verifyError, setVerifyError] = useState("");

  function notify(msg) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 4500);
  }

  // Phone -> order count map for Repeat Order Intelligence
  const phoneOrderMap = useMemo(() => {
    const map = new Map();
    orders.forEach((o) => {
      const p = cleanPhone10(o.phone);
      if (!p) return;
      if (!map.has(p)) map.set(p, []);
      map.get(p).push(o);
    });
    return map;
  }, [orders]);

  // Analytics metrics (Strictly distinguishing placed vs delivered sales)
  const analytics = useMemo(() => {
    let active = 0;
    let delivered = 0;
    let cancelledOrFailed = 0;
    let verifiedSales = 0;
    const repeatPhones = new Set();

    orders.forEach((o) => {
      const st = normalizeStatus(o.status);
      if (st === "Delivered") {
        delivered += 1;
        verifiedSales += Number(o.deliveryVerification?.actualAmountPayable ?? o.amount ?? 0);
      } else if (st === "Cancelled" || st === "Failed Delivery") {
        cancelledOrFailed += 1;
      } else {
        active += 1;
      }
      const p = cleanPhone10(o.phone);
      if (p && (phoneOrderMap.get(p)?.length || 0) > 1) repeatPhones.add(p);
    });

    const deliveryRate = orders.length > 0 ? Math.round((delivered / orders.length) * 100) : 0;
    return {
      total: orders.length,
      active,
      delivered,
      cancelledOrFailed,
      deliveryRate,
      repeatCustomersCount: repeatPhones.size,
      verifiedSales,
    };
  }, [orders, phoneOrderMap]);

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    const today = todayIso();
    const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);

    return orders.filter((order) => {
      const st = normalizeStatus(order.status);
      if (statusFilter !== "all" && st !== statusFilter) return false;

      const iso = order.isoDate || today;
      if (dateFilter === "today" && iso !== today) return false;
      if (dateFilter === "7d" && iso < weekAgo) return false;
      if (dateFilter === "custom" && customDate && iso !== customDate) return false;

      const p = cleanPhone10(order.phone);
      const count = p ? phoneOrderMap.get(p)?.length || 1 : 1;
      if (customerFilter === "repeat" && count <= 1) return false;
      if (customerFilter === "new" && count > 1) return false;

      if (!term) return true;
      const searchable = `${order.id} ${order.customerName} ${order.phone} ${order.address} ${order.landmark} ${order._rawMeta?.area || ""}`.toLowerCase();
      return searchable.includes(term);
    });
  }, [orders, search, statusFilter, dateFilter, customDate, customerFilter, phoneOrderMap]);

  async function callOrderApi(payload) {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `HTTP ${res.status}`);
    }
    return data;
  }

  async function handleStatusChange(order, nextStatus) {
    setBusyOrderId(order.id);
    try {
      const data = await callOrderApi({ action: "update_status", orderId: order.id, status: nextStatus });
      if (Array.isArray(data.orders) && onOrdersChange) onOrdersChange(data.orders);
      notify(`Order #${order.id} marked as ${nextStatus} (No Khata entry created).`);
    } catch (err) {
      notify(`⚠️ ${err.message}`);
    } finally {
      setBusyOrderId("");
    }
  }

  async function handleConfirmUtr(order) {
    setBusyOrderId(order.id);
    try {
      const data = await callOrderApi({ action: "confirm_utr", orderId: order.id });
      if (Array.isArray(data.orders) && onOrdersChange) onOrdersChange(data.orders);
      notify(`✅ PhonePe/Paytm payment verified for Order #${order.id}.`);
    } catch (err) {
      notify(`⚠️ ${err.message}`);
    } finally {
      setBusyOrderId("");
    }
  }

  async function handleRejectUtr(order) {
    if (!window.confirm(`Order #${order.id} ka UTR reject karein (paise nahi aaye)?`)) return;
    setBusyOrderId(order.id);
    try {
      const data = await callOrderApi({ action: "reject_utr", orderId: order.id });
      if (Array.isArray(data.orders) && onOrdersChange) onOrdersChange(data.orders);
      notify(`❌ UTR rejected for Order #${order.id} (Khata payment blocked).`);
    } catch (err) {
      notify(`⚠️ ${err.message}`);
    } finally {
      setBusyOrderId("");
    }
  }

  async function handleDeleteOrder(order) {
    if (!window.confirm(`Remove order #${order.id} (${order.customerName})?`)) return;
    setBusyOrderId(order.id);
    try {
      const data = await callOrderApi({ action: "delete_order", orderId: order.id });
      if (Array.isArray(data.orders) && onOrdersChange) onOrdersChange(data.orders);
      notify(`🗑️ Order #${order.id} removed.`);
    } catch (err) {
      notify(`⚠️ ${err.message}`);
    } finally {
      setBusyOrderId("");
    }
  }

  function openDeliveryVerification(order) {
    const ordPhone = cleanPhone10(order.phone);
    const matchedByPhone = customers.find((c) => ordPhone && cleanPhone10(c.phone) === ordPhone);
    const matchedByName = !matchedByPhone
      ? customers.find((c) => c.name.toLowerCase() === String(order.customerName || "").toLowerCase())
      : null;
    const matched = matchedByPhone || matchedByName;
    const isPrepaid = order.paymentStatus === "paid_verified";

    setVerifyError("");
    setVerifyForm({
      deliveredJars: String(order.jars || 1),
      returnedEmptyJars: "0",
      damagedJars: "0",
      actualAmountPayable: String(order.amount || 0),
      paymentReceived: isPrepaid ? String(order.amount || 0) : "0", // COD never auto-marked received!
      paymentMode: isPrepaid ? "UPI" : "Cash",
      matchedCustomerId: matched ? matched.id : "NEW",
      deliveryNote: "",
    });
    setVerifyModalOrder(order);
  }

  async function submitDeliveryVerification(e) {
    e.preventDefault();
    if (!verifyModalOrder || busyOrderId) return;
    setVerifyError("");
    setBusyOrderId(verifyModalOrder.id);

    try {
      const data = await callOrderApi({
        action: "complete_delivery",
        orderId: verifyModalOrder.id,
        deliveredJars: Number(verifyForm.deliveredJars || 0),
        returnedEmptyJars: Number(verifyForm.returnedEmptyJars || 0),
        damagedJars: Number(verifyForm.damagedJars || 0),
        actualAmountPayable: Number(verifyForm.actualAmountPayable || 0),
        paymentReceived: Number(verifyForm.paymentReceived || 0),
        paymentMode: verifyForm.paymentMode,
        matchedCustomerId: verifyForm.matchedCustomerId,
        deliveryNote: verifyForm.deliveryNote,
      });

      if (Array.isArray(data.orders) && onOrdersChange) onOrdersChange(data.orders);
      if (Array.isArray(data.customers) && onCustomersChange) onCustomersChange(data.customers);
      notify(
        data.recovered
          ? `✅ Order #${verifyModalOrder.id} Delivered mark ho gaya (existing Khata entry synced)!`
          : `✅ Delivery verified & Khata linked for Order #${verifyModalOrder.id}!`
      );
      setVerifyModalOrder(null);
    } catch (err) {
      setVerifyError(err.message);
    } finally {
      setBusyOrderId("");
    }
  }

  const modalPayable = Math.max(0, Number(verifyForm.actualAmountPayable || 0));
  const modalReceived = Math.max(0, Number(verifyForm.paymentReceived || 0));
  const modalRemainingDue = Math.max(0, modalPayable - modalReceived);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ReceiptText}
        badge="Website Order Pipeline • Delivery-Verified Accounting"
        title="Website Orders & Delivery Verification"
        description="Khata Book entries are created ONLY after delivery verification—never when an order is merely placed, confirmed, or out for delivery."
        actions={
          <>
            {onRefreshOrders && (
              <button
                type="button"
                onClick={onRefreshOrders}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
              >
                <RefreshCw className="size-3.5" />
                Sync Orders
              </button>
            )}
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-sky-950 shadow-xs transition hover:bg-sky-50"
            >
              <Download className="size-3.5" />
              Download CSV
            </button>
          </>
        }
      />

      {toast && (
        <div role="status" className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-bold text-sky-950">
          {toast}
        </div>
      )}

      {/* Owner UTR Approval Gate: Highlight Pending UTR Checks at Top */}
      {(() => {
        const pendingUtrs = orders.filter(
          (o) => o.paymentStatus === "utr_pending_owner_check" || o.paymentStatus === "utr_submitted"
        );
        if (pendingUtrs.length === 0) return null;
        return (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm">
            <h3 className="text-sm font-black text-amber-950">
              🟡 PhonePe / Paytm UTR Check Pending ({pendingUtrs.length})
            </h3>
            <p className="mt-0.5 text-xs font-semibold text-amber-800">
              Apne PhonePe / Paytm app mein amount aur UTR match karne ke baad hi Confirm Paid dabayein:
            </p>
            <div className="mt-3 space-y-2">
              {pendingUtrs.map((uOrd) => (
                <div
                  key={uOrd.id}
                  className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <strong className="text-sm font-black text-slate-900">
                      {uOrd.customerName} • {money(uOrd.amount)}
                    </strong>
                    <p className="text-xs font-bold text-amber-900">
                      UTR: <code>{uOrd.utrNumber || uOrd.paymentId}</code> • Order #{uOrd.id}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyOrderId === uOrd.id}
                      onClick={() => handleConfirmUtr(uOrd)}
                      className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      ✅ PhonePe/Paytm Mein Aa Gaya (Confirm Paid)
                    </button>
                    <button
                      type="button"
                      disabled={busyOrderId === uOrd.id}
                      onClick={() => handleRejectUtr(uOrd)}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-black text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                    >
                      ❌ Nahi Aaya / Fake UTR (Reject)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Order Analytics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Website Orders"
          value={analytics.total}
          hint={`${analytics.active} active · ${analytics.cancelledOrFailed} cancelled/failed`}
          icon={ReceiptText}
          tone="blue"
        />
        <StatCard
          label="Delivered & Verified"
          value={analytics.delivered}
          hint={`${analytics.deliveryRate}% delivery completion rate`}
          icon={PackageCheck}
          tone="emerald"
        />
        <StatCard
          label="Verified Website Sales"
          value={money(analytics.verifiedSales)}
          hint="Only from delivery-verified orders"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Repeat Customers"
          value={analytics.repeatCustomersCount}
          hint="Customers with 2+ website orders"
          icon={UserCheck}
          tone="blue"
        />
      </div>

      {/* Filters & Order List */}
      <SectionCard
        title={`Orders (${visibleOrders.length})`}
        subtitle="Filter by status, date, customer type, or search name/phone/ID"
        icon={Truck}
      >
        <div className="grid gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, name, phone, area..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs font-semibold outline-none focus:border-sky-500"
            />
          </label>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-sky-500"
          >
            <option value="all">All Statuses</option>
            {MUTABLE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
            <option value="Delivered">Delivered</option>
          </select>

          <div className="flex gap-1.5">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-sky-500"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="custom">Pick Date</option>
            </select>
            {dateFilter === "custom" && (
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-2 py-1.5 text-xs font-bold outline-none"
              />
            )}
          </div>

          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-sky-500"
          >
            <option value="all">All Customers</option>
            <option value="repeat">Repeat Customers (2+)</option>
            <option value="new">First-Time Customers</option>
          </select>
        </div>

        <div className="-mx-5 -mb-5 divide-y divide-slate-100 border-t border-slate-100">
          {visibleOrders.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <ReceiptText className="mx-auto size-8 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">No matching orders</p>
              <p className="mt-1 text-xs text-slate-500">Try clearing filters or wait for new website bookings.</p>
            </div>
          ) : (
            visibleOrders.map((order) => {
              const st = normalizeStatus(order.status);
              const isExpanded = expandedId === order.id;
              const p = cleanPhone10(order.phone);
              const prevOrders = (p ? phoneOrderMap.get(p) || [] : []).filter((o) => o.id !== order.id);
              const canCompleteDelivery = st !== "Delivered" && st !== "Cancelled" && st !== "Failed Delivery";
              const meta = order._rawMeta || {};

              return (
                <article key={order.id} className="px-5 py-4 transition hover:bg-slate-50/70">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-black text-slate-900">{order.customerName || "Customer"}</strong>
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${STATUS_BADGE[st] || STATUS_BADGE.New}`}>
                          {st}
                        </span>
                        <PaymentBadge order={order} />
                        {skippedPhoneSet.has(p) && (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900 ring-1 ring-amber-300">
                            ⏸️ SKIPPED TODAY
                          </span>
                        )}
                        {order.referredBy && (
                          <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-extrabold text-pink-700 ring-1 ring-pink-200">
                            🎁 Ref: {order.referredBy}
                          </span>
                        )}
                        {prevOrders.length > 0 && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">
                            Repeat ({prevOrders.length + 1}x)
                          </span>
                        )}
                        {order.deliveredBy === "driver" && (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold text-sky-800 ring-1 ring-sky-300">
                            🚚 By Driver
                          </span>
                        )}
                        {order.khataLinked && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                            Khata: {order.khataTxId}
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-400">#{order.id}</span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                        <a href={`tel:+91${p}`} className="font-bold text-sky-800 hover:underline">
                          +91 {p || order.phone}
                        </a>
                        <span>{order.modeLabel || order.mode}</span>
                        <strong className="text-slate-900">
                          {order.jars} Jars · {money(order.amount)}
                        </strong>
                        <span className="text-slate-400">{order.createdAt}</span>
                      </div>

                      <p className="mt-1 truncate text-xs text-slate-500">
                        {[order.address, order.landmark, order.slot].filter(Boolean).join(" · ")}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {(order.paymentStatus === "utr_pending_owner_check" || order.paymentStatus === "utr_submitted") && (
                        <>
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() => handleConfirmUtr(order)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            ✅ Confirm Paid
                          </button>
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() => handleRejectUtr(order)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                          >
                            ❌ Reject UTR
                          </button>
                        </>
                      )}

                      {canCompleteDelivery && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() => openDeliveryVerification(order)}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-950 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-sky-900"
                        >
                          <PackageCheck className="size-3.5 text-cyan-300" />
                          Complete Delivery &amp; Update Khata
                        </button>
                      )}

                      {st !== "Delivered" && (
                        <select
                          aria-label={`Update ${order.id} status`}
                          disabled={busyOrderId === order.id}
                          value={MUTABLE_STATUSES.includes(st) ? st : "New"}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-sky-500"
                        >
                          {MUTABLE_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      )}

                      <a
                        href={`https://wa.me/91${p}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
                      >
                        <MessageCircle className="size-3.5" />
                        WA
                      </a>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : order.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Details
                        {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                      </button>

                      <button
                        type="button"
                        disabled={busyOrderId === order.id}
                        onClick={() => handleDeleteOrder(order)}
                        aria-label={`Delete ${order.id}`}
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Order Details + Status History + Previous Orders */}
                  {isExpanded && (
                    <div className="mt-4 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs lg:grid-cols-3">
                      <div className="space-y-1.5">
                        <p className="font-extrabold uppercase tracking-wider text-slate-500">Submitted Order Fields</p>
                        <p><strong>Area:</strong> {meta.area || order.address}</p>
                        <p><strong>Landmark:</strong> {meta.landmark || order.landmark || "-"}</p>
                        {meta.altPhone && <p><strong>Alt Phone:</strong> {meta.altPhone}</p>}
                        <p><strong>Instruction / Slot:</strong> {meta.instruction || order.slot || "-"}</p>
                        <p><strong>Payment Method:</strong> {meta.paymentMethod || order.paymentMethod || "COD"}</p>
                        <p><strong>Source:</strong> {order.orderSource || "website"}</p>
                        {order.gpsLink && (
                          <a
                            href={order.gpsLink}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
                          >
                            <MapPin className="size-3.5" />
                            Open GPS Map
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="flex items-center gap-1 font-extrabold uppercase tracking-wider text-slate-500">
                          <Clock className="size-3.5" />
                          Status History
                        </p>
                        <ul className="space-y-1">
                          {(order.statusHistory || []).map((h, i) => (
                            <li key={i} className="rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200/70">
                              <strong>{h.status}</strong> · <span className="text-slate-400">{String(h.at || "").slice(0, 16).replace("T", " ")}</span>
                              {h.note && <p className="text-[11px] text-slate-600">{h.note}</p>}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <p className="font-extrabold uppercase tracking-wider text-slate-500">
                          Customer Previous Orders ({prevOrders.length})
                        </p>
                        {prevOrders.length === 0 ? (
                          <p className="text-slate-500">First-time website customer.</p>
                        ) : (
                          <ul className="space-y-1">
                            {prevOrders.slice(0, 4).map((po) => (
                              <li key={po.id} className="flex justify-between rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200/70">
                                <span>#{po.id} · {po.jars} jars ({normalizeStatus(po.status)})</span>
                                <strong>{money(po.amount)}</strong>
                              </li>
                            ))}
                          </ul>
                        )}
                        {order.deliveryVerification && (
                          <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-900">
                            <p className="font-extrabold">Delivery Verified</p>
                            <p>
                              Delivered: {order.deliveryVerification.deliveredJars} · Empty Ret: {order.deliveryVerification.returnedEmptyJars} · Paid: {money(order.deliveryVerification.paymentReceived)} · Due: {money(order.deliveryVerification.remainingOutstanding)}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </SectionCard>

      {/* Delivery Verification & Khata Linking Modal */}
      {verifyModalOrder && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-sky-950 to-cyan-800 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-200">
                  Order #{verifyModalOrder.id} · Accounting Verification
                </p>
                <h3 className="text-lg font-black">Complete Delivery &amp; Update Khata</h3>
              </div>
              <button
                type="button"
                onClick={() => setVerifyModalOrder(null)}
                className="grid size-8 place-items-center rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={submitDeliveryVerification} className="space-y-4 p-5 text-xs">
              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-3">
                <p className="font-extrabold text-sky-950">
                  {verifyModalOrder.customerName} (+91 {cleanPhone10(verifyModalOrder.phone)})
                </p>
                <p className="mt-0.5 text-slate-600">
                  Ordered: <strong>{verifyModalOrder.jars} Jars</strong> · Quoted: <strong>{money(verifyModalOrder.amount)}</strong> · Method: <strong>{verifyModalOrder.paymentMethod || "COD"}</strong>
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Link to Khata Customer Account</label>
                <select
                  value={verifyForm.matchedCustomerId}
                  onChange={(e) => setVerifyForm((p) => ({ ...p, matchedCustomerId: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-sky-500"
                >
                  <option value="NEW">+ Create New Khata Account ({verifyModalOrder.customerName})</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (+91 {c.phone}) — {c.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700">Delivered Jars *</label>
                  <input
                    type="number"
                    min="0"
                    value={verifyForm.deliveredJars}
                    onChange={(e) => setVerifyForm((p) => ({ ...p, deliveredJars: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Empty Returned</label>
                  <input
                    type="number"
                    min="0"
                    value={verifyForm.returnedEmptyJars}
                    onChange={(e) => setVerifyForm((p) => ({ ...p, returnedEmptyJars: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700">Damaged Jars</label>
                  <input
                    type="number"
                    min="0"
                    value={verifyForm.damagedJars}
                    onChange={(e) => setVerifyForm((p) => ({ ...p, damagedJars: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700">Actual Amount Payable (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    value={verifyForm.actualAmountPayable}
                    onChange={(e) => setVerifyForm((p) => ({ ...p, actualAmountPayable: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-black outline-none focus:border-sky-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-emerald-800">Payment Received (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={verifyForm.paymentReceived}
                    onChange={(e) => setVerifyForm((p) => ({ ...p, paymentReceived: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-sm font-black text-emerald-800 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700">Payment Method</label>
                  <select
                    value={verifyForm.paymentMode}
                    onChange={(e) => setVerifyForm((p) => ({ ...p, paymentMode: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Bank">Bank</option>
                    <option value="Udhaar">Udhaar (Unpaid)</option>
                  </select>
                </div>
                <div className="flex flex-col justify-center rounded-xl bg-slate-100 px-3 py-2">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Remaining Outstanding</span>
                  <strong className={`text-base font-black ${modalRemainingDue > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                    {modalRemainingDue > 0 ? money(modalRemainingDue) : "₹0 (Fully Paid)"}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700">Delivery Verification Note (Optional)</label>
                <input
                  type="text"
                  value={verifyForm.deliveryNote}
                  onChange={(e) => setVerifyForm((p) => ({ ...p, deliveryNote: e.target.value }))}
                  placeholder="e.g. Partial delivery / Gate pickup / Evening round"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-sky-500"
                />
              </div>

              {verifyError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-700">
                  {verifyError}
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={busyOrderId === verifyModalOrder.id}
                  className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-50"
                >
                  {busyOrderId === verifyModalOrder.id ? "Saving to Khata..." : "✓ Confirm Delivery & Update Khata"}
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyModalOrder(null)}
                  className="rounded-xl border border-slate-200 px-4 py-3 font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
