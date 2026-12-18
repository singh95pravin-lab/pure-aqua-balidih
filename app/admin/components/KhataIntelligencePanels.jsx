"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  HeartPulse,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  answerKhataQuery,
  auditKhataHealth,
  buildFollowUpQueue,
  computeFinancialComparisons,
} from "../khataIntelligence";
import { SectionCard } from "./AdminUI";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function DeltaBadge({ current, previous, isCurrency = true }) {
  const diff = Number(current || 0) - Number(previous || 0);
  if (diff === 0) {
    return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">No change</span>;
  }
  const positive = diff > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
        positive ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
      }`}
    >
      {positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
      {positive ? "+" : "−"}
      {isCurrency ? money(diff) : `${Math.abs(diff)} Jars`}
    </span>
  );
}

export function SummaryComparisonPanel({ customers = [] }) {
  const cmp = useMemo(() => computeFinancialComparisons(customers), [customers]);

  const comparisonRows = [
    {
      title: "Today vs Yesterday",
      curLabel: "Today",
      prevLabel: "Yesterday",
      cur: cmp.today,
      prev: cmp.yesterday,
    },
    {
      title: "This Week vs Last Week",
      curLabel: "Last 7 Days",
      prevLabel: "Prior 7 Days",
      cur: cmp.thisWeek,
      prev: cmp.lastWeek,
    },
    {
      title: "This Month vs Last Month",
      curLabel: cmp.thisMonth.label,
      prevLabel: cmp.lastMonth.label,
      cur: cmp.thisMonth,
      prev: cmp.lastMonth,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Owner's Today Summary */}
      <SectionCard
        title="Owner's Khata Summary (Today)"
        subtitle="Real-time today's billing, collection, outstanding change, and jar balance movement"
        icon={TrendingUp}
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Today&apos;s Total Bill</p>
            <p className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">{money(cmp.today.billed)}</p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>{cmp.today.billCount} bills</span>
              <DeltaBadge current={cmp.today.billed} previous={cmp.yesterday.billed} />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Today&apos;s Collection</p>
            <p className="mt-1.5 text-2xl font-black text-emerald-700 tabular-nums">{money(cmp.today.collected)}</p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>{cmp.today.paymentCount} payments</span>
              <DeltaBadge current={cmp.today.collected} previous={cmp.yesterday.collected} />
            </div>
          </div>

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Outstanding Change</p>
            <p className="mt-1.5 text-2xl font-black text-slate-900 tabular-nums">
              {cmp.today.outstandingChange > 0 ? `+${money(cmp.today.outstandingChange)}` : cmp.today.outstandingChange < 0 ? `−${money(cmp.today.outstandingChange)}` : "₹0"}
            </p>
            <p className="mt-2 text-[11px] font-medium text-slate-500">
              {cmp.today.outstandingChange > 0 ? "Net udhaar added today" : cmp.today.outstandingChange < 0 ? "Net old udhaar recovered" : "Balanced today"}
            </p>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800">Jar Balance Change</p>
            <p className="mt-1.5 text-2xl font-black text-sky-900 tabular-nums">
              {cmp.today.jarBalanceChange > 0 ? `+${cmp.today.jarBalanceChange}` : cmp.today.jarBalanceChange} Jars
            </p>
            <p className="mt-2 text-[11px] font-medium text-slate-500">
              {cmp.today.jarsDelivered} delivered · {cmp.today.jarsReturned} returned
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Financial Comparisons */}
      <div className="grid gap-4 lg:grid-cols-3">
        {comparisonRows.map((row) => (
          <SectionCard key={row.title} title={row.title} subtitle={`${row.curLabel} vs ${row.prevLabel}`}>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                <div>
                  <span className="block text-[11px] font-bold text-slate-500">Billed</span>
                  <strong className="text-sm font-black text-slate-900 tabular-nums">{money(row.cur.billed)}</strong>
                  <span className="ml-1.5 text-[11px] text-slate-400">vs {money(row.prev.billed)}</span>
                </div>
                <DeltaBadge current={row.cur.billed} previous={row.prev.billed} />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-emerald-50/60 px-3 py-2.5">
                <div>
                  <span className="block text-[11px] font-bold text-emerald-700">Collected</span>
                  <strong className="text-sm font-black text-emerald-800 tabular-nums">{money(row.cur.collected)}</strong>
                  <span className="ml-1.5 text-[11px] text-slate-500">vs {money(row.prev.collected)}</span>
                </div>
                <DeltaBadge current={row.cur.collected} previous={row.prev.collected} />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-sky-50/60 px-3 py-2.5">
                <div>
                  <span className="block text-[11px] font-bold text-sky-800">Jars Delivered</span>
                  <strong className="text-sm font-black text-sky-950 tabular-nums">{row.cur.jarsDelivered} Jars</strong>
                  <span className="ml-1.5 text-[11px] text-slate-500">vs {row.prev.jarsDelivered}</span>
                </div>
                <DeltaBadge current={row.cur.jarsDelivered} previous={row.prev.jarsDelivered} isCurrency={false} />
              </div>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}

export function SmartFollowUpPanel({ customers = [], siteSettings = {}, onSelectCustomer }) {
  const queue = useMemo(() => buildFollowUpQueue(customers, siteSettings), [customers, siteSettings]);
  const [draftEdits, setDraftEdits] = useState({});
  const [approvedIds, setApprovedIds] = useState({});

  function getDraft(item) {
    return draftEdits[item.customer.id] ?? item.draftMessage;
  }

  function handleApproveAndSend(item) {
    if (!approvedIds[item.customer.id]) return;
    const msg = getDraft(item);
    const digits = String(item.customer.phone || "").replace(/\D/g, "").slice(-10);
    const url = `https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <SectionCard
      title={`Smart Follow-up Queue (${queue.length})`}
      subtitle="Prioritized overdue & pending customers. Review/edit the WhatsApp draft and approve before sending."
      icon={MessageCircle}
    >
      {queue.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-4 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          Sabhi customers ka hisaab clear hai — koi follow-up pending nahi hai.
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => {
            const { customer, summary, intel, priority } = item;
            const isApproved = Boolean(approvedIds[customer.id]);
            const priorityStyle =
              priority === "high"
                ? "bg-rose-100 text-rose-800 border-rose-200"
                : priority === "medium"
                ? "bg-amber-100 text-amber-800 border-amber-200"
                : "bg-sky-100 text-sky-800 border-sky-200";

            return (
              <article
                key={customer.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-sky-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectCustomer && onSelectCustomer(customer.id)}
                        className="text-sm font-black text-slate-900 hover:text-sky-700 hover:underline"
                      >
                        {customer.name}
                      </button>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${priorityStyle}`}>
                        {priority} priority
                      </span>
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
                        {intel.delayTrend}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Due: <strong className="text-rose-700">{money(summary.due)}</strong> • Empty Jars:{" "}
                      <strong>{summary.pendingEmptyJars}</strong> • Last Paid: {intel.lastPaymentDisplay}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    WhatsApp Reminder Draft (Editable)
                  </label>
                  <textarea
                    rows={3}
                    value={getDraft(item)}
                    onChange={(e) => setDraftEdits((prev) => ({ ...prev, [customer.id]: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 outline-none focus:border-sky-500"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isApproved}
                      onChange={(e) => setApprovedIds((prev) => ({ ...prev, [customer.id]: e.target.checked }))}
                      className="size-4 accent-emerald-600"
                    />
                    <ShieldCheck className="size-4 text-emerald-600" />
                    Owner Approved (Ready to send)
                  </label>

                  <button
                    type="button"
                    disabled={!isApproved}
                    onClick={() => handleApproveAndSend(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <Send className="size-3.5" />
                    Send Approved WhatsApp
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}

export function DataHealthPanel({ customers = [], orders = [], firebaseStatus = "connecting", onSelectCustomer }) {
  const report = useMemo(
    () => auditKhataHealth(customers, orders, firebaseStatus),
    [customers, orders, firebaseStatus]
  );

  const sections = [
    {
      title: "Possible Duplicate Transactions",
      items: report.duplicates,
      emptyText: "No duplicate transactions detected.",
      tone: "rose",
    },
    {
      title: "Unusual Balance / Jar Changes",
      items: report.unusualBalances,
      emptyText: "All customer balances and jar counts are within normal range.",
      tone: "amber",
    },
    {
      title: "Incomplete Customer Records",
      items: report.incompleteRecords,
      emptyText: "All customer phone numbers, addresses, and due dates look complete.",
      tone: "sky",
    },
    {
      title: "Synchronization Status",
      items: report.syncIssues,
      emptyText: "Firebase and Website Orders are fully synchronized.",
      tone: "emerald",
    },
  ];

  return (
    <div className="space-y-6">
      <SectionCard
        title="Khata Data Health Diagnostic"
        subtitle="Read-only integrity check — historical transactions are never modified automatically."
        icon={HeartPulse}
        action={
          <span
            className={`rounded-full px-3 py-1 text-xs font-black ${
              report.healthScore >= 90
                ? "bg-emerald-100 text-emerald-800"
                : report.healthScore >= 70
                ? "bg-amber-100 text-amber-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            Health Score: {report.healthScore}% ({report.totalIssues} notices)
          </span>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          {sections.map((sec) => (
            <div key={sec.title} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">{sec.title}</h4>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-slate-700 ring-1 ring-slate-200">
                  {sec.items.length}
                </span>
              </div>
              {sec.items.length === 0 ? (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="size-3.5 shrink-0" />
                  {sec.emptyText}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {sec.items.slice(0, 6).map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-200/70">
                      <div className="min-w-0">
                        {item.customerName && (
                          <button
                            type="button"
                            onClick={() => onSelectCustomer && onSelectCustomer(item.customerId)}
                            className="font-extrabold text-sky-800 hover:underline"
                          >
                            {item.customerName}
                          </button>
                        )}
                        <p className="text-slate-600">{item.detail}</p>
                      </div>
                      <AlertTriangle className="size-3.5 shrink-0 text-amber-500 mt-0.5" />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function AiAssistantPanel({ customers = [], orders = [], onSelectCustomer }) {
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState(() => [
    {
      q: "Khata summary & overdue check",
      res: answerKhataQuery("overdue", customers, orders),
    },
  ]);

  const quickPrompts = [
    "Overdue customers dikhao",
    "Today vs month collection trends",
    "Market mein kitne khali jar hain?",
    "Highest udhaar kiska hai?",
  ];

  function ask(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return;
    const res = answerKhataQuery(trimmed, customers, orders);
    setHistory((prev) => [{ q: trimmed, res }, ...prev.slice(0, 5)]);
    setQuery("");
  }

  return (
    <SectionCard
      title="AI Khata Assistant"
      subtitle="Ask about customer balances, overdue payments, collection trends, or empty jar counts (100% live Khata data)"
      icon={Bot}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask e.g. 'Sanjay ka kitna baaki hai?' or 'Overdue customers'..."
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sky-950 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-sky-900"
        >
          <Sparkles className="size-3.5 text-cyan-300" />
          Ask Assistant
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {quickPrompts.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            className="rounded-full border border-sky-200 bg-sky-50/70 px-3 py-1 text-xs font-bold text-sky-900 transition hover:bg-sky-100"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {history.map((item, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold text-slate-500">You: &ldquo;{item.q}&rdquo;</p>
            {item.res && (
              <div className="mt-2">
                <h4 className="text-sm font-black text-sky-950">{item.res.title}</h4>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-700">
                  {item.res.answerLines.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
                {item.res.matchedCustomers && item.res.matchedCustomers.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.res.matchedCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCustomer && onSelectCustomer(c.id)}
                        className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-sky-800 hover:bg-sky-50"
                      >
                        Open {c.name} Passbook →
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}
