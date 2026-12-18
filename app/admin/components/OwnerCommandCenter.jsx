"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  IndianRupee,
  Lightbulb,
  Package,
  Receipt,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { evaluateDispatchMetrics } from "../DailyDispatch";
import {
  analyzeCustomerIntelligence,
  auditKhataHealth,
  buildFollowUpQueue,
  computeFinancialComparisons,
  localTodayIso,
  summarizeForIntelligence,
} from "../khataIntelligence";
import { PageHeader, SectionCard, StatCard } from "./AdminUI";

const REVIEWED_KEY = "pure_aqua_reviewed_alerts_v1";
const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function buildOwnerAttentionItems({
  customers = [],
  dispatches = [],
  orders = [],
  expenses = [],
  firebaseStatus = "connecting",
  comparisons,
  health,
}) {
  const items = [];
  const today = localTodayIso();

  // 1. Data synchronization warning
  if (firebaseStatus === "offline") {
    items.push({
      id: `sync_offline_${today}`,
      severity: "high",
      category: "Sync Warning",
      what: "Firebase cloud sync is currently offline",
      why: "Changes made on this device are stored in local cache only and will not sync across devices.",
      amountOrQty: "Local Cache Mode",
      date: today,
      actionLabel: "Check AI & Sync Status",
      targetTab: "intelligence",
    });
  }

  // 2. Important order updates: UTR verification pending
  orders
    .filter((o) => o.paymentStatus === "utr_submitted")
    .slice(0, 3)
    .forEach((o) => {
      items.push({
        id: `utr_pending_${o.id}`,
        severity: "high",
        category: "Order Payment",
        what: `UTR payment submitted by ${o.customerName || "Customer"} (${o.paymentId})`,
        why: "Tempo dispatch should wait until the 12-digit UPI UTR is verified in your bank/PhonePe app.",
        amountOrQty: `${money(o.amount)} · ${o.jars} jars`,
        date: o.createdAt || today,
        actionLabel: "Verify in Orders",
        targetTab: "orders",
      });
    });

  // 3. Daily dispatch cash / jar leakage alerts
  dispatches.forEach((d) => {
    const m = evaluateDispatchMetrics(d);
    if (!m.hasLeakage) return;
    const parts = [];
    if (m.cashShortage > 0) parts.push(`${money(m.cashShortage)} cash shortage`);
    if (m.emptyJarShortage > 0) parts.push(`${m.emptyJarShortage} missing empty jar(s)`);
    if (m.fullReturnOverflow) parts.push("returned full jars exceed loaded count");
    items.push({
      id: `dispatch_leak_${d.id}`,
      severity: "high",
      category: "Dispatch Leakage",
      what: `${d.boyName}'s daily tally has ${parts.join(" & ")}`,
      why: "Unresolved route shortages directly reduce daily cash collection and jar inventory.",
      amountOrQty: `${m.cashShortage > 0 ? money(m.cashShortage) : `${m.emptyJarShortage} Jars`}`,
      date: d.date || today,
      actionLabel: "Inspect Dispatch",
      targetTab: "dispatch",
    });
  });

  // 4. Outstanding payment & overdue customer alerts
  const alertedCustomerIds = new Set();
  customers.forEach((c) => {
    const s = summarizeForIntelligence(c);
    const intel = analyzeCustomerIntelligence(c, s);
    if (s.due > 0 && (intel.overdueDays !== null && intel.overdueDays >= 1 || s.due >= 1500)) {
      alertedCustomerIds.add(c.id);
      items.push({
        id: `cust_overdue_${c.id}_${s.due}`,
        severity: intel.overdueDays >= 5 || s.due >= 2000 ? "high" : "medium",
        category: "Outstanding Payment",
        what: `${c.name} has ${intel.overdueDays >= 1 ? `${intel.overdueDays}d overdue` : "high pending"} udhaar`,
        why: "Delayed receivables lock up working capital and increase collection risk.",
        amountOrQty: `${money(s.due)} (${s.pendingEmptyJars} jars out)`,
        date: c.dueDate || intel.lastPaymentDisplay,
        actionLabel: "Open Khata Book",
        targetTab: "khata",
      });
    }
  });

  // 5. Jar balance alerts (high empty jar holds not already alerted)
  customers.forEach((c) => {
    if (alertedCustomerIds.has(c.id)) return;
    const s = summarizeForIntelligence(c);
    if (s.pendingEmptyJars >= 5) {
      items.push({
        id: `jar_hold_${c.id}_${s.pendingEmptyJars}`,
        severity: "medium",
        category: "Jar Balance",
        what: `${c.name} is holding ${s.pendingEmptyJars} unreturned empty 20L jars`,
        why: "Idle jars in the market reduce daily filling capacity for other routes.",
        amountOrQty: `${s.pendingEmptyJars} Empty Jars`,
        date: today,
        actionLabel: "Recover Jars in Khata",
        targetTab: "khata",
      });
    }
  });

  // 6. Un-synced website orders
  const importedIds = new Set();
  customers.forEach((c) => {
    (c.transactions || []).forEach((t) => {
      if (typeof t.id === "string" && t.id.startsWith("ORD-")) importedIds.add(t.id.slice(4));
    });
  });
  const unsyncedCount = orders.filter((o) => o?.id && !importedIds.has(o.id)).length;
  if (unsyncedCount > 0) {
    items.push({
      id: `unsynced_orders_${unsyncedCount}`,
      severity: "medium",
      category: "Order Sync",
      what: `${unsyncedCount} website order(s) not yet synced to Khata Book`,
      why: "Customer ledger balances and jar counts remain incomplete until orders are imported.",
      amountOrQty: `${unsyncedCount} Order(s)`,
      date: today,
      actionLabel: "Sync in Khata Book",
      targetTab: "khata",
    });
  }

  // 7. Data health duplicates
  if (health.duplicates.length > 0) {
    items.push({
      id: `dup_tx_${health.duplicates.length}`,
      severity: "medium",
      category: "Data Health",
      what: `${health.duplicates.length} possible duplicate transaction(s) detected`,
      why: "Duplicate bills or payments can overstate or understate customer udhaar.",
      amountOrQty: `${health.duplicates.length} Entry(s)`,
      date: today,
      actionLabel: "Review Data Health",
      targetTab: "khata",
    });
  }

  // 8. Expense alert (only if business has billing/dispatch activity but 0 verified expenses)
  if (expenses.length === 0 && (comparisons.thisMonth.billed > 0 || dispatches.length > 0)) {
    items.push({
      id: `no_expenses_${comparisons.thisMonth.label}`,
      severity: "low",
      category: "Expense Tracking",
      what: `No verified expenses logged for ${comparisons.thisMonth.label}`,
      why: "Net profit cannot be calculated accurately without verified diesel, electricity, and staff costs.",
      amountOrQty: "0 Expense Logs",
      date: comparisons.thisMonth.label,
      actionLabel: "Log Verified Expenses",
      targetTab: "intelligence",
    });
  }

  const rank = { high: 0, medium: 1, low: 2 };
  return items.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

export default function OwnerCommandCenter({
  customers = [],
  dispatches = [],
  orders = [],
  firebaseStatus = "connecting",
  onNavigate,
}) {
  const [reviewedIds, setReviewedIds] = useState({});
  const [showReviewed, setShowReviewed] = useState(false);
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(REVIEWED_KEY);
      if (raw) setReviewedIds(JSON.parse(raw));
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/intelligence", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.ok && Array.isArray(json.expenses)) {
          setExpenses(json.expenses);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function toggleReviewed(id) {
    setReviewedIds((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = new Date().toISOString();
      try {
        localStorage.setItem(REVIEWED_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota error
      }
      return next;
    });
  }

  const comparisons = useMemo(() => computeFinancialComparisons(customers), [customers]);
  const health = useMemo(
    () => auditKhataHealth(customers, orders, firebaseStatus),
    [customers, orders, firebaseStatus]
  );
  const followUpTop = useMemo(() => buildFollowUpQueue(customers).slice(0, 3), [customers]);

  const allAttentionItems = useMemo(
    () =>
      buildOwnerAttentionItems({
        customers,
        dispatches,
        orders,
        expenses,
        firebaseStatus,
        comparisons,
        health,
      }),
    [customers, dispatches, orders, expenses, firebaseStatus, comparisons, health]
  );

  const visibleAlerts = allAttentionItems.filter((item) => showReviewed || !reviewedIds[item.id]);
  const reviewedCount = allAttentionItems.filter((item) => Boolean(reviewedIds[item.id])).length;

  const totalPendingUdhaar = useMemo(
    () => customers.reduce((s, c) => s + Math.max(0, summarizeForIntelligence(c).due), 0),
    [customers]
  );
  const totalEmptyJars = useMemo(
    () => customers.reduce((s, c) => s + summarizeForIntelligence(c).pendingEmptyJars, 0),
    [customers]
  );
  const pendingCallOrders = orders.filter((o) => o.status === "pending_call").length;
  const pendingUtrOrders = orders.filter((o) => o.paymentStatus === "utr_submitted").length;
  const monthExpensesTotal = useMemo(() => {
    const prefix = localTodayIso().slice(0, 7);
    return expenses
      .filter((e) => String(e.date || "").startsWith(prefix))
      .reduce((s, e) => s + Math.max(0, Number(e.amount || 0)), 0);
  }, [expenses]);

  const recommendations = useMemo(() => {
    const list = [];
    if (followUpTop.length > 0) {
      list.push(`Follow up with ${followUpTop[0].customer.name} first (${money(followUpTop[0].summary.due)} due).`);
    }
    if (pendingUtrOrders > 0) {
      list.push(`Verify ${pendingUtrOrders} pending UPI UTR payment(s) before Tempo dispatch.`);
    }
    if (totalEmptyJars > 0) {
      list.push(`Track ${totalEmptyJars} pending empty jars across customer routes.`);
    }
    if (expenses.length === 0) {
      list.push("Log verified plant/tempo expenses in AI Intelligence to track net profit.");
    }
    return list.slice(0, 4);
  }, [followUpTop, pendingUtrOrders, totalEmptyJars, expenses.length]);

  const collectionDelta = comparisons.today.collected - comparisons.yesterday.collected;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Compass}
        badge="30-Second Executive View"
        title="Owner Command Center"
        description="Real-time business briefing, prioritized owner alerts, collection trends, and immediate action items."
        actions={
          <button
            type="button"
            onClick={() => onNavigate("intelligence", { focusAsk: true })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-sky-950 shadow-xs transition hover:bg-sky-50"
          >
            Ask AI Business Analyst
            <ArrowRight className="size-3.5" />
          </button>
        }
      />

      {/* 1. Compact Daily Business Briefing */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's Sales & Collection"
          value={money(comparisons.today.collected)}
          hint={`Billed today: ${money(comparisons.today.billed)} · ${
            collectionDelta >= 0 ? `+${money(collectionDelta)}` : `−${money(collectionDelta)}`
          } vs yesterday`}
          icon={IndianRupee}
          tone="emerald"
        />
        <StatCard
          label="Market Udhaar (Due)"
          value={money(totalPendingUdhaar)}
          hint={`${followUpTop.length > 0 ? `${followUpTop.length}+ accounts need follow-up` : "All clear"}`}
          icon={BellRing}
          tone={totalPendingUdhaar > 0 ? "rose" : "emerald"}
        />
        <StatCard
          label="Market Empty Jars"
          value={`${totalEmptyJars} Jars`}
          hint={`${comparisons.today.jarsDelivered} delivered · ${comparisons.today.jarsReturned} returned today`}
          icon={Package}
          tone="blue"
        />
        <StatCard
          label="Month Verified Expenses"
          value={expenses.length > 0 ? money(monthExpensesTotal) : "Not Logged"}
          hint={
            expenses.length > 0
              ? `Month billed: ${money(comparisons.thisMonth.billed)}`
              : "Log verified costs in AI Intelligence"
          }
          icon={Receipt}
          tone={expenses.length > 0 ? "slate" : "amber"}
        />
      </div>

      {/* 2. OWNER ATTENTION REQUIRED */}
      <SectionCard
        title="OWNER ATTENTION REQUIRED"
        subtitle={
          visibleAlerts.length > 0
            ? `${visibleAlerts.length} prioritized item(s) based on live Khata, Dispatch, Orders, and Sync data`
            : "No unreviewed issues — your business operations look healthy"
        }
        icon={ShieldAlert}
        className={visibleAlerts.some((a) => a.severity === "high") ? "border-rose-200" : "border-sky-200/80"}
        action={
          reviewedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowReviewed((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {showReviewed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              {showReviewed ? "Hide Reviewed" : `Show Reviewed (${reviewedCount})`}
            </button>
          )
        }
      >
        {visibleAlerts.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-4 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
            All important alerts have been reviewed or resolved.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleAlerts.map((alert) => {
              const isReviewed = Boolean(reviewedIds[alert.id]);
              const badgeCls =
                alert.severity === "high"
                  ? "bg-rose-100 text-rose-800 border-rose-200"
                  : alert.severity === "medium"
                  ? "bg-amber-100 text-amber-800 border-amber-200"
                  : "bg-sky-100 text-sky-800 border-sky-200";

              return (
                <article
                  key={alert.id}
                  className={`rounded-2xl border p-4 transition ${
                    isReviewed
                      ? "border-slate-200 bg-slate-50/60 opacity-70"
                      : alert.severity === "high"
                      ? "border-rose-200 bg-rose-50/35"
                      : "border-slate-200 bg-white hover:border-sky-200"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${badgeCls}`}>
                          {alert.severity} · {alert.category}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800">
                          {alert.amountOrQty}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">{alert.date}</span>
                      </div>

                      <h3 className="text-sm font-black text-slate-900">{alert.what}</h3>
                      <p className="text-xs text-slate-600">
                        <strong>Why it matters:</strong> {alert.why}
                      </p>
                      <p className="text-xs font-semibold text-sky-800">
                        <strong>Suggested action:</strong> {alert.actionLabel}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate(alert.targetTab)}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-950 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-sky-900"
                      >
                        {alert.actionLabel}
                        <ArrowRight className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleReviewed(alert.id)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          isReviewed
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Check className="size-3.5" />
                        {isReviewed ? "Reviewed" : "Mark Reviewed"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </SectionCard>

      {/* 3. Compact 3-Column Business Pulse */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Collection Trends */}
        <SectionCard title="Collection Trends" subtitle="Khata billing vs collection" icon={TrendingUp}>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
              <span className="font-bold text-slate-600">Today</span>
              <strong className="font-black text-emerald-700 tabular-nums">{money(comparisons.today.collected)}</strong>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
              <span className="font-bold text-slate-600">Last 7 Days</span>
              <strong className="font-black text-sky-900 tabular-nums">{money(comparisons.thisWeek.collected)}</strong>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
              <span className="font-bold text-slate-600">{comparisons.thisMonth.label}</span>
              <strong className="font-black text-slate-900 tabular-nums">{money(comparisons.thisMonth.collected)}</strong>
            </div>
          </div>
        </SectionCard>

        {/* Order Updates & Follow-up Priorities */}
        <SectionCard title="Orders & Follow-up Priorities" subtitle="Immediate queue" icon={Droplets}>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <span className="font-bold text-slate-700">Pending Call Orders</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-extrabold text-amber-800">{pendingCallOrders}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <span className="font-bold text-slate-700">UTR Payment Verify</span>
              <span className="rounded-full bg-rose-100 px-2 py-0.5 font-extrabold text-rose-800">{pendingUtrOrders}</span>
            </div>
            {followUpTop.slice(0, 2).map((f) => (
              <div key={f.customer.id} className="flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50/50 px-3 py-2">
                <span className="truncate font-bold text-sky-950">{f.customer.name}</span>
                <strong className="shrink-0 text-rose-700">{money(f.summary.due)}</strong>
              </div>
            ))}
          </div>
        </SectionCard>

        {/* Business Recommendations */}
        <SectionCard title="Owner Recommendations" subtitle="Actionable next steps" icon={Lightbulb}>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
            {recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl bg-emerald-50/50 px-3 py-2">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
