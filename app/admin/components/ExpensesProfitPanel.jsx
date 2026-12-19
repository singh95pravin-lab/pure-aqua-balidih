"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Calendar, Droplets, IndianRupee, RefreshCw, Trash2, Wallet } from "lucide-react";
import { summarizeCustomer } from "../KhataBook";
import { PageHeader, SectionCard, StatCard } from "./AdminUI";

const money = (v) => `₹${Math.round(Math.abs(Number(v || 0))).toLocaleString("en-IN")}`;
const todayIso = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const offsetMonthKey = (deltaMonths) => {
  const today = todayIso();
  const [y, m] = today.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

const MONTH_OPTIONS = [
  { val: "01", label: "Jan" },
  { val: "02", label: "Feb" },
  { val: "03", label: "Mar" },
  { val: "04", label: "Apr" },
  { val: "05", label: "May" },
  { val: "06", label: "Jun" },
  { val: "07", label: "Jul" },
  { val: "08", label: "Aug" },
  { val: "09", label: "Sep" },
  { val: "10", label: "Oct" },
  { val: "11", label: "Nov" },
  { val: "12", label: "Dec" },
];

function formatMonthLabel(monthKey) {
  if (monthKey === "ALL") return "All Time";
  const [y, m] = String(monthKey || "").split("-");
  const opt = MONTH_OPTIONS.find((o) => o.val === m);
  return opt && y ? `${opt.label} ${y}` : monthKey;
}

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
  const currentMonthKey = todayIso().slice(0, 7);
  const prevMonthKey = offsetMonthKey(-1);

  const [expenses, setExpenses] = useState([]);
  const [monthlySummaries, setMonthlySummaries] = useState([]);
  const [availableYears, setAvailableYears] = useState(() => {
    const cy = Number(todayIso().slice(0, 4));
    return [cy, cy - 1, cy - 2, cy - 3, cy - 4, cy - 5];
  });
  const [selectedPeriod, setSelectedPeriod] = useState(currentMonthKey); // "YYYY-MM" | "ALL"
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    date: todayIso(),
    category: "Tempo Diesel",
    amount: "",
    paymentMode: "Cash",
    note: "",
  });

  async function loadExpenses() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/expenses", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setExpenses(Array.isArray(data.allExpenses) ? data.allExpenses : Array.isArray(data.expenses) ? data.expenses : []);
        if (Array.isArray(data.monthlySummaries)) setMonthlySummaries(data.monthlySummaries);
        if (Array.isArray(data.availableYears) && data.availableYears.length > 0) setAvailableYears(data.availableYears);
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

  const filteredExpenses = useMemo(() => {
    if (selectedPeriod === "ALL") return expenses;
    return expenses.filter((e) => {
      const mk = String(e.monthKey || e.isoDate || e.date || "").slice(0, 7);
      return mk === selectedPeriod;
    });
  }, [expenses, selectedPeriod]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map();
    let total = 0;
    filteredExpenses.forEach((e) => {
      const cat = String(e.category || "Other").trim() || "Other";
      const amt = Number(e.amount || 0);
      total += amt;
      const prev = map.get(cat) || { category: cat, amount: 0, count: 0 };
      prev.amount += amt;
      prev.count += 1;
      map.set(cat, prev);
    });
    return Array.from(map.values())
      .map((item) => ({ ...item, pct: total > 0 ? Math.round((item.amount / total) * 100) : 0 }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses]);

  const monthlyStats = useMemo(() => {
    let periodCollections = 0;
    (customers || []).forEach((c) => {
      (c.transactions || []).forEach((tx) => {
        const isPay = tx.type === "payment" || (tx.type === "adjustment" && tx.adjustmentDirection === "credit");
        if (!isPay) return;
        const isoMonth = String(tx.isoDate || tx.createdAtIso || "").slice(0, 7);
        if (selectedPeriod === "ALL" || !isoMonth || isoMonth === selectedPeriod) {
          periodCollections += Number(tx.amount || 0);
        }
      });
    });

    const periodExpenses = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);

    return {
      periodLabel: formatMonthLabel(selectedPeriod),
      monthCollections: periodCollections,
      monthExpenses: periodExpenses,
      netProfit: periodCollections - periodExpenses,
    };
  }, [customers, filteredExpenses, selectedPeriod]);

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
      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_expense",
          expense: { ...form, isoDate: form.date, amount: amt },
        }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
        if (Array.isArray(data.monthlySummaries)) setMonthlySummaries(data.monthlySummaries);
        if (Array.isArray(data.availableYears) && data.availableYears.length > 0) setAvailableYears(data.availableYears);
        const addedMonth = String(form.date || "").slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(addedMonth)) setSelectedPeriod(addedMonth);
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
      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_expense", expenseId }),
      });
      const data = await res.json();
      if (res.ok && data?.ok) {
        setExpenses(Array.isArray(data.expenses) ? data.expenses : []);
        if (Array.isArray(data.monthlySummaries)) setMonthlySummaries(data.monthlySummaries);
      }
    } catch {
      // Ignore
    }
  }

  const activeYear = selectedPeriod === "ALL" ? String(availableYears[0] || todayIso().slice(0, 4)) : selectedPeriod.slice(0, 4);
  const activeMonth = selectedPeriod === "ALL" ? currentMonthKey.slice(5, 7) : selectedPeriod.slice(5, 7);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Wallet}
        badge="Verified Multi-Year Accounting"
        title="Expenses & True Net Profit"
        description="Log verified diesel, electricity, salary, and RO maintenance expenses with permanent multi-year monthly history."
      />

      {/* Month & Year Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
            <Calendar className="size-4 text-sky-700" />
            Period:
          </span>
          <button
            type="button"
            onClick={() => setSelectedPeriod(currentMonthKey)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              selectedPeriod === currentMonthKey
                ? "bg-sky-950 text-white"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Is Mahine ({formatMonthLabel(currentMonthKey)})
          </button>
          <button
            type="button"
            onClick={() => setSelectedPeriod(prevMonthKey)}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              selectedPeriod === prevMonthKey
                ? "bg-sky-950 text-white"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Pichhla Mahina
          </button>
          <button
            type="button"
            onClick={() => setSelectedPeriod("ALL")}
            className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              selectedPeriod === "ALL"
                ? "bg-sky-950 text-white"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            All Time
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select Month"
            value={activeMonth}
            onChange={(e) => setSelectedPeriod(`${activeYear}-${e.target.value}`)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.val} value={m.val}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Select Year"
            value={activeYear}
            onChange={(e) => setSelectedPeriod(`${e.target.value}-${activeMonth}`)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
          >
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={IndianRupee}
          label={`Collections (${monthlyStats.periodLabel})`}
          value={money(monthlyStats.monthCollections)}
          hint="Verified Cash + UPI payments"
          tone="emerald"
        />
        <StatCard
          icon={Wallet}
          label={`Expenses (${monthlyStats.periodLabel})`}
          value={money(monthlyStats.monthExpenses)}
          hint={`${filteredExpenses.length} entries in period`}
          tone="amber"
        />
        <StatCard
          icon={IndianRupee}
          label={`Net Profit (${monthlyStats.periodLabel})`}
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

        <form onSubmit={handleAddExpense} className="grid gap-3 sm:grid-cols-5">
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
          <select
            value={form.paymentMode}
            onChange={(e) => setForm((prev) => ({ ...prev, paymentMode: e.target.value }))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-sky-500"
          >
            <option value="Cash">💵 Cash</option>
            <option value="UPI">📱 UPI</option>
            <option value="Bank">🏦 Bank</option>
          </select>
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

      {/* Category Breakdown for Selected Period */}
      {categoryBreakdown.length > 0 && (
        <SectionCard title={`Category Breakdown (${monthlyStats.periodLabel})`}>
          <div className="space-y-2.5">
            {categoryBreakdown.map((c) => (
              <div key={c.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800">
                    {c.category} <span className="text-slate-400">({c.count})</span>
                  </span>
                  <span className="text-slate-900">
                    {money(c.amount)} ({c.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <SectionCard title={`Verified Expenses — ${monthlyStats.periodLabel} (${filteredExpenses.length})`}>
        {loading ? (
          <p className="text-xs font-semibold text-slate-500">Loading expenses...</p>
        ) : filteredExpenses.length === 0 ? (
          <p className="text-xs font-semibold text-slate-500">Is period mein koi expense record nahi hai.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredExpenses.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <strong className="text-sm font-extrabold text-slate-900">{exp.category}</strong>
                  <span className="ml-2 text-xs font-semibold text-slate-400">{exp.isoDate || exp.date}</span>
                  {exp.paymentMode && (
                    <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {exp.paymentMode}
                    </span>
                  )}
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

      {/* Month-by-Month History */}
      <SectionCard
        title="Mahine-War History (Month-by-Month Summary)"
        subtitle="Kisi bhi purane mahine par click karke uska poora itemized hisaab dekhein."
      >
        {monthlySummaries.length === 0 ? (
          <p className="text-xs font-semibold text-slate-500">Abhi koi monthly history available nahi hai.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {monthlySummaries.map((m) => (
              <button
                key={m.monthKey}
                type="button"
                onClick={() => setSelectedPeriod(m.monthKey)}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                  selectedPeriod === m.monthKey
                    ? "border-sky-600 bg-sky-50 text-sky-950"
                    : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                <div>
                  <strong className="block text-xs font-black">{m.label}</strong>
                  <span className="text-[11px] text-slate-500">{m.count} entries</span>
                </div>
                <strong className="text-sm font-black text-rose-700">{money(m.totalAmount)}</strong>
              </button>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
