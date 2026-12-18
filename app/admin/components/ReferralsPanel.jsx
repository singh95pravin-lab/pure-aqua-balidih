"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gift,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { PageHeader, SectionCard, StatCard } from "./AdminUI";

export default function ReferralsPanel({ onFreeJarCountChange }) {
  const [profiles, setProfiles] = useState([]);
  const [kpis, setKpis] = useState({
    totalReferrers: 0,
    pendingVerification: 0,
    totalVerified: 0,
    freeJarsReady: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [search, setSearch] = useState("");
  const [expandedCode, setExpandedCode] = useState(null);
  const [feedback, setFeedback] = useState({ ok: true, msg: "" });

  async function loadReferrals() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/referrals", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
        const nextKpis = data.kpis || {};
        setKpis({
          totalReferrers: Number(nextKpis.totalReferrers || 0),
          pendingVerification: Number(nextKpis.pendingVerification || 0),
          totalVerified: Number(nextKpis.totalVerified || 0),
          freeJarsReady: Number(nextKpis.freeJarsReady || 0),
        });
        if (onFreeJarCountChange) {
          onFreeJarCountChange(Number(nextKpis.freeJarsReady || 0));
        }
      } else {
        setFeedback({ ok: false, msg: data?.error || "Referrals load nahi ho paye." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error — referrals load nahi hue." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReferrals();
  }, []);

  async function handleMarkFreeJarGiven(code) {
    if (busyKey) return;
    setBusyKey(`redeem-${code}`);
    setFeedback({ ok: true, msg: "" });
    try {
      const res = await fetch("/api/admin/referrals", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_free_jar_given", code }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setProfiles(data.profiles || []);
        setKpis(data.kpis || kpis);
        if (onFreeJarCountChange) onFreeJarCountChange(Number(data.kpis?.freeJarsReady || 0));
        setFeedback({ ok: true, msg: `🎉 ${code} ke liye 1 Free Jar redeemed mark ho gaya!` });
      } else {
        setFeedback({ ok: false, msg: data?.error || "Free Jar mark nahi ho paya." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error." });
    } finally {
      setBusyKey("");
    }
  }

  async function handleRejectReferral(code, referralId) {
    if (busyKey) return;
    if (!window.confirm("Is referral entry ko Fake / Rejected mark karein?")) return;
    setBusyKey(`reject-${referralId}`);
    setFeedback({ ok: true, msg: "" });
    try {
      const res = await fetch("/api/admin/referrals", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject_referral",
          code,
          referralId,
          reason: "Flagged suspicious by Owner",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setProfiles(data.profiles || []);
        setKpis(data.kpis || kpis);
        if (onFreeJarCountChange) onFreeJarCountChange(Number(data.kpis?.freeJarsReady || 0));
        setFeedback({ ok: true, msg: "🚫 Suspicious referral entry reject kar di gayi." });
      } else {
        setFeedback({ ok: false, msg: data?.error || "Reject nahi ho paya." });
      }
    } catch {
      setFeedback({ ok: false, msg: "Network error." });
    } finally {
      setBusyKey("");
    }
  }

  const filteredProfiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) =>
      `${p.name || ""} ${p.phone || ""} ${p.code || ""}`.toLowerCase().includes(q)
    );
  }, [profiles, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Gift}
        badge="Anti-Bypass Referral System"
        title="Referrals & Free Jars"
        description="3 Verified New Friends = 1 Free 20L RO Jar. Credit sirf Owner Delivery Verification ke baad milta hai."
        actions={
          <button
            type="button"
            onClick={loadReferrals}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard icon={Users} label="Active Referrers" value={kpis.totalReferrers} tone="sky" />
        <StatCard icon={Clock} label="Pending Verification" value={kpis.pendingVerification} tone="amber" />
        <StatCard icon={CheckCircle2} label="Verified Referrals" value={kpis.totalVerified} tone="emerald" />
        <StatCard icon={Gift} label="Free Jars Ready" value={kpis.freeJarsReady} tone="indigo" />
      </div>

      {feedback.msg && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm font-bold ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <SectionCard
        title={`Referrer Leaderboard & Audit (${filteredProfiles.length})`}
        subtitle="Har referrer ke referred friends aur delivery status ki poori jaanch."
        icon={Gift}
        action={
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, Phone ya PA-XXXX..."
              className="rounded-xl border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs font-semibold outline-none focus:border-sky-500"
            />
          </div>
        }
      >
        {loading && profiles.length === 0 ? (
          <p className="py-8 text-center text-sm font-semibold text-slate-500">Loading referrals...</p>
        ) : filteredProfiles.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-3xl">🎁</p>
            <p className="mt-2 font-bold text-slate-700">Abhi koi referral record nahi hai</p>
            <p className="mt-1 text-xs text-slate-500">
              Jab customers website par order karenge, unka unique referral code (PA-XXXX) yahan dikhega.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProfiles.map((p) => {
              const verified = Number(p.verifiedCount || 0);
              const pending = Number(p.pendingCount || 0);
              const redeemed = Number(p.redeemedFreeJars || 0);
              const freeAvailable = Number(p.freeJarsAvailable || 0);
              const progressMod = freeAvailable > 0 ? 3 : verified % 3;
              const pct = Math.min(100, Math.round((progressMod / 3) * 100));
              const isExpanded = expandedCode === p.code;
              const friendList = Array.isArray(p.referrals) ? p.referrals : [];
              const waCongratsUrl = `https://wa.me/91${p.phone}?text=${encodeURIComponent(
                `Namaste ${p.name || ""} ji! 🎉 Pure Aqua Balidih ki taraf se badhai! Aapke 3 verified friends ne 20L RO jar order kar liya hai — aapka 1 FREE 20L RO Jar unlock ho gaya hai! Agle order par free jar lein.`
              )}`;

              return (
                <div
                  key={p.code}
                  className={`rounded-2xl border p-4 transition ${
                    freeAvailable > 0
                      ? "border-emerald-300 bg-emerald-50/40 shadow-xs"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm font-black text-slate-900">{p.name || "Customer"}</strong>
                        <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-black text-sky-900">
                          {p.code}
                        </span>
                        {freeAvailable > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-xs">
                            🎉 {freeAvailable} Free Jar Ready!
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">
                        +91 {p.phone} • Total Verified: {verified} • Redeemed: {redeemed}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {freeAvailable > 0 && (
                        <>
                          <button
                            type="button"
                            disabled={busyKey === `redeem-${p.code}`}
                            onClick={() => handleMarkFreeJarGiven(p.code)}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            ✓ Mark Free Jar Given
                          </button>
                          <a
                            href={waCongratsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-50"
                          >
                            <MessageCircle className="size-3.5" />
                            WhatsApp Congrats
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedCode(isExpanded ? null : p.code)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Friends ({friendList.length})
                        {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-700">
                        {progressMod} / 3 Verified{pending > 0 ? ` (+${pending} Pending)` : ""}
                      </span>
                      <span className="text-slate-400">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          freeAvailable > 0 ? "bg-emerald-500" : "bg-sky-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Expandable Audit List */}
                  {isExpanded && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      {friendList.length === 0 ? (
                        <p className="text-xs font-semibold text-slate-500">Abhi kisi friend ne is code se order nahi kiya.</p>
                      ) : (
                        <div className="divide-y divide-slate-200/70">
                          {friendList.map((f) => (
                            <div key={f.id || f.orderId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                              <div>
                                <strong className="text-slate-900">{f.friendName || "Friend"}</strong>{" "}
                                <span className="text-slate-500">(+91 {f.friendPhone})</span>
                                <span className="ml-2 rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                  #{f.orderId}
                                </span>
                                {f.reason && (
                                  <span className="ml-2 text-[11px] font-semibold text-rose-600">
                                    • {f.reason}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                    f.status === "verified"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : f.status === "rejected"
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-amber-100 text-amber-900"
                                  }`}
                                >
                                  {f.status === "verified"
                                    ? "✓ Verified"
                                    : f.status === "rejected"
                                    ? "✕ Rejected"
                                    : "⏳ Pending Delivery"}
                                </span>
                                {f.status !== "rejected" && (
                                  <button
                                    type="button"
                                    disabled={busyKey === `reject-${f.id}`}
                                    onClick={() => handleRejectReferral(p.code, f.id)}
                                    title="Reject / Flag Fake"
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-50"
                                  >
                                    <ShieldAlert className="size-3" />
                                    Reject
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
