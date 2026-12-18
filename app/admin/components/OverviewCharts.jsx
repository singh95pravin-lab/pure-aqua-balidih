"use client";

import { useMemo, useState } from "react";
import { BarChart3, Droplets, IndianRupee, TrendingUp } from "lucide-react";
import { SectionCard } from "./AdminUI";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function parseTxIso(tx) {
  if (!tx) return "";
  if (typeof tx.isoDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tx.isoDate)) {
    return tx.isoDate;
  }
  const raw = String(tx.date || "").trim();
  const m = raw.match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : "";
}

function shortDayLabel(iso) {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export default function OverviewCharts({ customers = [], dispatches = [], orders = [] }) {
  const [chartMetric, setChartMetric] = useState("amount"); // amount | jars

  // Build real daily series from Khata transactions + Daily Dispatches (no fake data)
  const dailySeries = useMemo(() => {
    const map = new Map();
    const ensure = (iso) => {
      if (!map.has(iso)) {
        map.set(iso, { iso, billed: 0, collected: 0, jarsDelivered: 0, jarsReturned: 0 });
      }
      return map.get(iso);
    };

    customers.forEach((c) => {
      (c.transactions || []).forEach((tx) => {
        const iso = parseTxIso(tx);
        if (!iso) return;
        const row = ensure(iso);
        const amt = Number(tx.amount || 0);
        if (tx.type === "bill") row.billed += amt;
        if (tx.type === "payment") row.collected += amt;
        row.jarsDelivered += Number(tx.jarsGiven || 0);
        row.jarsReturned += Number(tx.jarsReturned || 0);
      });
    });

    dispatches.forEach((d) => {
      const iso = typeof d.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : "";
      if (!iso) return;
      const row = ensure(iso);
      const sold = Math.max(0, Number(d.morningLoaded || 0) - Number(d.eveningFullReturned || 0));
      const col = Math.max(0, Number(d.cashCollected || 0)) + Math.max(0, Number(d.upiCollected || 0));
      // Add dispatch metrics if no Khata entries were recorded on that day for that metric
      if (row.collected === 0 && col > 0) row.collected = col;
      if (row.jarsDelivered === 0 && sold > 0) row.jarsDelivered = sold;
    });

    return Array.from(map.values())
      .sort((a, b) => a.iso.localeCompare(b.iso))
      .slice(-7);
  }, [customers, dispatches]);

  // Real financial & payment breakdown
  const breakdown = useMemo(() => {
    let totalBill = 0;
    let totalPaid = 0;
    let khataCash = 0;
    let khataUpi = 0;
    let khataOther = 0;

    customers.forEach((c) => {
      (c.transactions || []).forEach((tx) => {
        const amt = Number(tx.amount || 0);
        if (tx.type === "bill") totalBill += amt;
        if (tx.type === "payment") {
          totalPaid += amt;
          const m = String(tx.mode || "").toLowerCase();
          if (m.includes("upi")) khataUpi += amt;
          else if (m.includes("cash")) khataCash += amt;
          else khataOther += amt;
        }
      });
    });

    const dispatchCash = dispatches.reduce((s, d) => s + Math.max(0, Number(d.cashCollected || 0)), 0);
    const dispatchUpi = dispatches.reduce((s, d) => s + Math.max(0, Number(d.upiCollected || 0)), 0);
    const pendingDue = Math.max(0, totalBill - totalPaid);
    const collectionRate = totalBill > 0 ? Math.min(100, Math.round((totalPaid / totalBill) * 100)) : 0;

    const deliveredOrders = orders.filter((o) => o.status === "delivered").length;
    const activeOrders = orders.length - deliveredOrders;

    return {
      totalBill,
      totalPaid,
      pendingDue,
      collectionRate,
      khataCash,
      khataUpi,
      khataOther,
      dispatchCash,
      dispatchUpi,
      deliveredOrders,
      activeOrders,
    };
  }, [customers, dispatches, orders]);

  const maxVal = useMemo(() => {
    if (dailySeries.length === 0) return 1;
    const vals = dailySeries.map((d) =>
      chartMetric === "amount" ? Math.max(d.billed, d.collected, 1) : Math.max(d.jarsDelivered, d.jarsReturned, 1)
    );
    return Math.max(...vals, 1);
  }, [dailySeries, chartMetric]);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.35fr_.95fr]">
      {/* Daily Activity Bar Chart */}
      <SectionCard
        title="Recent Daily Activity"
        subtitle="Real Khata & Dispatch records (last 7 active days)"
        icon={BarChart3}
        action={
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setChartMetric("amount")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                chartMetric === "amount" ? "bg-sky-950 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <IndianRupee className="size-3.5" />
              Revenue
            </button>
            <button
              type="button"
              onClick={() => setChartMetric("jars")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                chartMetric === "jars" ? "bg-sky-950 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Droplets className="size-3.5" />
              Jars
            </button>
          </div>
        }
      >
        {dailySeries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-12 text-center">
            <BarChart3 className="size-8 text-slate-300" />
            <p className="mt-2 text-sm font-bold text-slate-700">No dated activity yet</p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Add a Khata bill/payment or Daily Dispatch entry to view real daily trends here.
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-sky-600" />
                {chartMetric === "amount" ? "Billed (₹)" : "Jars Delivered"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-emerald-500" />
                {chartMetric === "amount" ? "Collected (₹)" : "Empty Returned"}
              </span>
            </div>

            <div className="grid h-52 grid-cols-7 items-end gap-2 sm:gap-3 pt-4">
              {dailySeries.map((item) => {
                const v1 = chartMetric === "amount" ? item.billed : item.jarsDelivered;
                const v2 = chartMetric === "amount" ? item.collected : item.jarsReturned;
                const h1 = Math.max(v1 > 0 ? 8 : 2, Math.round((v1 / maxVal) * 100));
                const h2 = Math.max(v2 > 0 ? 8 : 2, Math.round((v2 / maxVal) * 100));
                return (
                  <div key={item.iso} className="group flex h-full flex-col items-center justify-end gap-2">
                    <div className="flex w-full flex-1 items-end justify-center gap-1 sm:gap-1.5">
                      <div
                        title={`${shortDayLabel(item.iso)}: ${chartMetric === "amount" ? money(v1) : `${v1} jars`}`}
                        style={{ height: `${h1}%` }}
                        className="w-3 rounded-t-md bg-gradient-to-t from-sky-700 to-cyan-500 transition-all duration-300 group-hover:brightness-110 sm:w-4"
                      />
                      <div
                        title={`${shortDayLabel(item.iso)}: ${chartMetric === "amount" ? money(v2) : `${v2} jars`}`}
                        style={{ height: `${h2}%` }}
                        className="w-3 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300 group-hover:brightness-110 sm:w-4"
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 sm:text-[11px]">
                      {shortDayLabel(item.iso)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SectionCard>

      {/* Collection Health & Payment Modes */}
      <SectionCard
        title="Collection & Payment Mix"
        subtitle="Computed from Khata ledger & Daily Dispatch"
        icon={TrendingUp}
      >
        <div className="space-y-5">
          {/* Khata Collection Rate */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600">Khata Recovery Rate</span>
              <span className="text-sky-900">{breakdown.collectionRate}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${breakdown.collectionRate}%` }}
                className="h-full rounded-full bg-gradient-to-r from-sky-600 to-emerald-500 transition-all duration-500"
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>Collected: {money(breakdown.totalPaid)}</span>
              <span>Pending: {money(breakdown.pendingDue)}</span>
            </div>
          </div>

          {/* Khata Payment Mode Split */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Khata UPI</p>
              <p className="mt-1 text-lg font-black text-sky-900 tabular-nums">{money(breakdown.khataUpi)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Khata Cash</p>
              <p className="mt-1 text-lg font-black text-emerald-700 tabular-nums">{money(breakdown.khataCash)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Dispatch UPI</p>
              <p className="mt-1 text-base font-extrabold text-cyan-800 tabular-nums">{money(breakdown.dispatchUpi)}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Dispatch Cash</p>
              <p className="mt-1 text-base font-extrabold text-emerald-700 tabular-nums">{money(breakdown.dispatchCash)}</p>
            </div>
          </div>

          {/* Website Orders Status */}
          <div className="flex items-center justify-between rounded-xl border border-sky-100 bg-sky-50/60 px-4 py-3 text-xs">
            <div>
              <p className="font-bold text-sky-950">Website Orders Pipeline</p>
              <p className="mt-0.5 text-slate-600">
                {breakdown.activeOrders} active • {breakdown.deliveredOrders} delivered
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 font-extrabold text-sky-800 shadow-2xs ring-1 ring-sky-200/70">
              {orders.length} Total
            </span>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
