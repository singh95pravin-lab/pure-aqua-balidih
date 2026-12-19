"use client";

import { IndianRupee, PackageCheck, TrendingUp, Wallet } from "lucide-react";
import { money } from "../../lib/formatters";

export default function KhataStats({ totals, totalCustomers, firebaseStatus }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          📊 Overall (Ab Tak Ka Total)
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <article className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Lena Hai (Total Baaki)</p>
          <Wallet className="size-4 text-rose-500" />
        </div>
        <p className="mt-2 text-3xl font-black text-rose-700 tabular-nums dark:text-rose-400">{money(totals.totalDue)}</p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">{totals.dueCount} customers par udhaar baaki</p>
      </article>

      <article className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Total Jama (Vasooli)</p>
          <IndianRupee className="size-4 text-emerald-600" />
        </div>
        <p className="mt-2 text-3xl font-black text-emerald-700 tabular-nums dark:text-emerald-400">{money(totals.totalPaid)}</p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Ab tak kul cash / UPI jama</p>
      </article>

      <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Kul Karobar (Total Bill)</p>
          <TrendingUp className="size-4 text-slate-500" />
        </div>
        <p className="mt-2 text-3xl font-black text-slate-900 tabular-nums dark:text-white">{money(totals.totalBill)}</p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">{totalCustomers} total khata accounts</p>
      </article>

      <article className="rounded-2xl border border-sky-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-cyan-400">Empty Jars in Market</p>
          <PackageCheck className="size-4 text-sky-600" />
        </div>
        <p className="mt-2 text-3xl font-black text-sky-800 tabular-nums dark:text-cyan-300">{totals.totalJarsOut} Jars</p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {firebaseStatus === "connected" ? "Firebase Synced" : "Delivered − Returned balance"}
        </p>
      </article>
      </div>
    </div>
  );
}
