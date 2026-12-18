"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Droplets, IndianRupee, RefreshCw, Trash2, Wallet } from "lucide-react";
import { summarizeCustomer } from "../KhataBook";
import { PageHeader, SectionCard, StatCard } from "./AdminUI";

const money = (v) => `₹${Math.round(Math.abs(Number(v || 0))).toLocaleString("en-IN")}`;
const todayIso = () => new Date().toISOString().slice(0, 10);

const EXPENSE_PRESETS = [
  { label: "⛽ Tempo Diesel", category: "Tempo Diesel" },
  { label: "⚡ Bijli Bill", category: "Bijli Bill" },
  { label: "👨‍✈️ Driver Salary", category: "Driver Salary" },
  { label: "🔧 RO Filter / Maintenance", category: "RO Filter / Maintenance" },
];

export function JarAssetAndRoWidgets({ customers = [], siteSettings = {}, onResetRoCounter }) {
  const stats = useMemo(() => {
    let pendingJars = 0;
    let totalJarsSold = 0;
    let totalDeposits = 0;

    (customers || []).forEach((c) => {
      const s = summarizeCustomer(c);
      pendingJars += Number(s.pendingEmptyJars || 0);
      totalJarsSold += Number(s.totalJarsDelivered || 0);
      totalDeposits += Number(c.jarSecurityDeposit || 0);
    });

    const assetStuckValue = pendingJars * 130;
    const netUnsecuredRisk = Math.max(0, assetStuckValue - totalDeposits);
    const resetBaseJars = Number(siteSettings?.roLastResetJars || 0);
    const jarsSinceReset = Math.max(0, totalJarsSold - resetBaseJars);
    const litersSinceReset = jarsSinceReset * 20;

    const resetDateStr = String(siteSettings?.roLastResetDate || "").trim();
    let daysSinceReset = 0;
    if (resetDateStr) {
      const ms = Date.now() - Date.parse(resetDateStr);
      if (Number.isFinite(ms) && ms > 0) daysSinceReset = Math.floor(ms / 86_400_000);
    }

    const isRed = litersSinceReset >= 50_000 || daysSinceReset >= 15;
    const isAmber = !isRed && (litersSinceReset >= 40_000 || daysSinceReset >= 12);

    return {
      pendingJars,
      assetStuckValue,
      totalDeposits,
      netUnsecuredRisk,
      totalJarsSold,
      litersSinceReset,
      daysSinceReset,
      resetDateStr,
      isRed,
      isAmber,
    };
  }, [customers, siteSettings]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Market Jar Asset Loss Meter */}
      <SectionCard
        title="🏺 Market Jar Asset Meter"
        subtitle="Pending Empty Jars × ₹130 = Property Stuck in Market"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-3xl font-black text-slate-900">{money(stats.assetStuckValue)}</p>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              {stats.pendingJars} Empty Jars market mein pending hain (₹130/jar cost)
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 px-3.5 py-2 text-right ring-1 ring-amber-200">
            <span className="block text-[10px] font-extrabold uppercase text-amber-800">Security Deposits</span>
            <strong className="text-sm font-black text-amber-950">{money(stats.totalDeposits)}</strong>
          </div>
        </div>
        {stats.totalDeposits > 0 && (
          <p className="mt-2 text-xs font-bold text-slate-500">
            Net Unsecured Jar Risk: <strong className="text-rose-700">{money(stats.netUnsecuredRisk)}</strong>
          </p>
        )}
      </SectionCard>

      {/* RO Plant Maintenance & Liter Counter */}
      <SectionCard
        title="🔧 RO Plant Maintenance & Liter Counter"
        subtitle="Membrane Backwash / Tank Cleaning Alert (Every 50,000L or 15 Days)"
        right={
          onResetRoCounter ? (
            <button
              type="button"
              onClick={() => onResetRoCounter(stats.totalJarsSold)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
            >
              <RefreshCw className="size-3.5" />
              Mark Cleaned / Reset
            </button>
          ) : null
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`text-3xl font-black ${stats.isRed ? "text-rose-600" : stats.isAmber ? "text-amber-600" : "text-sky-700"}`}>
              {stats.litersSinceReset.toLocaleString("en-IN")} L
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              {stats.daysSinceReset > 0 ? `${stats.daysSinceReset} days since last cleaning` : "Last reset: " + (stats.resetDateStr || "Initial")}
            </p>
          </div>
          {(stats.isRed || stats.isAmber) ? (
            <div className={`flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-extrabold ${stats.isRed ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-900"}`}>
              <AlertTriangle className="size-4 shrink-0" />
              <span>{stats.isRed ? "Service Due Now! Backwash & Tank Clean Karein" : "Service Approaching (50,000L / 15d)"}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 rounded-2xl bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800">
              <Droplets className="size-4" />
              <span>RO Plant Healthy</span>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}

export default function ExpensesProfitPanel({ customers = [], siteSettings = {}, onResetRoCounter }) {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    date: todayIso(),
    category: "Tempo Diesel",
    amount: "",
    note: "",
  });

  async function loadExpenses() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/intelligence", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
      } else {
        setError(data?.error || "Expenses load nahi ho paye.");
      }
    } catch {
      setError("Network error while loading expenses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExpenses();
  }, []);

  const monthlyStats = useMemo(() => {
    const curMonth = todayIso().slice(0, 7);
    let monthCollections = 0;
    (customers || []).forEach((c) => {
      (c.transactions || []).forEach((tx) => {
        const isPay = tx.type === "payment" || (tx.type === "adjustment" && tx.adjustmentDirection === "credit");
        const iso = String(tx.isoDate || tx.createdAtIso || "").slice(0, 7);
        if (isPay && (!iso || iso === curMonth)) {
          monthCollections += Number(tx.amount || 0);
        }
      });
    });

    const monthExpenses = expenses
      .filter((e) => String(e.date || "").startsWith(curMonth))
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    return {
      curMonth,
      monthCollections,
      monthExpenses,
      netProfit: monthCollections - monthExpenses,
    };
  }, [customers, expenses]);

  async function handleAddExpense(e) {
    e.preventDefault();
    const amt = Math.round(Number(form.amount || 0));
    if (!amt || amt <= 0 || !form.category.trim()) {
      setError("Sahi category aur positive amount daalein.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_expense",
          expense: { ...form, amount: amt },
        }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
        setForm((prev) => ({ ...prev, amount: "", note: "" }));
      } else {
        setError(data?.error || "Expense save nahi hua.");
      }
    } catch {
      setError("Network error while saving expense.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteExpense(expenseId) {
    if (!window.confirm("Yeh verified expense delete karein?")) return;
    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_expense", expenseId }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
      }
    } catch {
      // Ignore
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Wallet}
        badge="Verified Accounting"
        title="Expenses & True Net Profit"
        description="Log verified diesel, electricity, salary, and RO maintenance expenses to see real monthly profit."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={IndianRupee}
          label={`Collections (${monthlyStats.curMonth})`}
          value={money(monthlyStats.monthCollections)}
          hint="Verified Cash + UPI payments"
          tone="emerald"
        />
        <StatCard
          icon={Wallet}
          label={`Expenses (${monthlyStats.curMonth})`}
          value={money(monthlyStats.monthExpenses)}
          hint={`${expenses.length} recorded entries`}
          tone="amber"
        />
        <StatCard
          icon={IndianRupee}
          label="Monthly Net Profit"
          value={`${monthlyStats.netProfit < 0 ? "−" : ""}${money(monthlyStats.netProfit)}`}
          hint="Verified Collections − Verified Expenses"
          tone={monthlyStats.netProfit >= 0 ? "sky" : "rose"}
        />
      </div>

      <JarAssetAndRoWidgets
        customers={customers}
        siteSettings={siteSettings}
        onResetRoCounter={onResetRoCounter}
      />

      <SectionCard title="Naya Expense Darj Karein" subtitle="Quick presets chunein ya custom kharch likhein">
        <div className="mb-3 flex flex-wrap gap-2">
          {EXPENSE_PRESETS.map((p) => (
            <button
              key={p.category}
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, category: p.category }))}
              className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                form.category === p.category
                  ? "border-sky-600 bg-sky-600 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddExpense} className="grid gap-3 sm:grid-cols-4">
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            required
          />
          <input
            type="text"
            value={form.category}
            onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
            placeholder="Category"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            required
          />
          <input
            type="number"
            min={1}
            value={form.amount}
            onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
            placeholder="Amount (₹)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-black text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "+ Add Expense"}
          </button>
        </form>
        <input
          type="text"
          value={form.note}
          onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
          placeholder="Optional note (e.g. 10L Diesel, Membrane filter change)"
          className="mt-2.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold outline-none focus:border-sky-500"
        />
        {error && <p className="mt-2 text-xs font-bold text-rose-600">{error}</p>}
      </SectionCard>

      <SectionCard title={`Verified Expenses (${expenses.length})`}>
        {loading ? (
          <p className="text-xs font-semibold text-slate-500">Loading expenses...</p>
        ) : expenses.length === 0 ? (
          <p className="text-xs font-semibold text-slate-500">Abhi koi expense record nahi hai.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {expenses.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <strong className="text-sm font-extrabold text-slate-900">{exp.category}</strong>
                  <span className="ml-2 text-xs font-semibold text-slate-400">{exp.date}</span>
                  {exp.note && <p className="text-xs text-slate-500">{exp.note}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <strong className="text-sm font-black text-rose-700">{money(exp.amount)}</strong>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
