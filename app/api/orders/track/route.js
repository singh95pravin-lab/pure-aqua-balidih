import { getOffsetIso } from "../../admin/intelligence/tools.js";
import { getIstTodayIso, listCanonicalOrders } from "../../../../lib/ordersStore.js";
import { getReferralSummaryForPhone } from "../../../../lib/referrals.js";

export const dynamic = "force-dynamic";

const TRACK_BUCKET = new Map();
const TRACK_LIMIT = 20;
const TRACK_WINDOW_MS = 60_000;

function checkTrackRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (TRACK_BUCKET.get(ip) || []).filter((ts) => now - ts < TRACK_WINDOW_MS);
  if (recent.length >= TRACK_LIMIT) {
    TRACK_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  TRACK_BUCKET.set(ip, recent);
  return true;
}

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

function mapStatusToStep(status) {
  const s = String(status || "New").toLowerCase();
  if (s === "cancelled" || s === "failed delivery" || s === "failed") return -1;
  if (s === "delivered") return 4;
  if (s === "out for delivery" || s === "ready_tempo") return 3;
  if (s === "preparing") return 2;
  if (s === "confirmed") return 1;
  return 0; // New / pending_call
}

function buildTimeline(status) {
  const step = mapStatusToStep(status);
  if (step === -1) {
    return [
      { key: "new", label: "Order Placed", done: true },
      { key: "ended", label: String(status), done: true, failed: true },
    ];
  }
  const steps = [
    { key: "new", label: "New" },
    { key: "confirmed", label: "Confirmed" },
    { key: "out", label: "Out for Delivery" },
    { key: "delivered", label: "Delivered" },
  ];
  const mappedIndex = step === 0 ? 0 : step <= 2 ? 1 : step === 3 ? 2 : 3;
  return steps.map((st, idx) => ({
    ...st,
    done: idx <= mappedIndex,
    current: idx === mappedIndex,
  }));
}

export async function POST(request) {
  if (!checkTrackRate(request)) {
    return Response.json(
      { ok: false, error: "Too many tracking requests. Please wait a minute." },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const rawQuery = String(body?.query || "").trim();
  if (!rawQuery || rawQuery.length > 40) {
    return Response.json(
      { ok: false, error: "10-digit Mobile Number ya Order ID (jaise PA-101) daalein." },
      { status: 400 }
    );
  }

  const looksLikeOrderId =
    rawQuery.startsWith("#") || /^PA/i.test(rawQuery) || /[A-Za-z]/.test(rawQuery);
  const idQuery = rawQuery.replace(/^#+/, "").replace(/\s+/g, "").toUpperCase();
  const phoneQuery = cleanPhone10(rawQuery);
  const isPhoneSearch = !looksLikeOrderId && /^[6-9]\d{9}$/.test(phoneQuery);

  if (!looksLikeOrderId && !isPhoneSearch) {
    return Response.json(
      { ok: false, error: "Sahi 10-digit Mobile Number ya Order ID daalein." },
      { status: 400 }
    );
  }

  const ordersRes = await listCanonicalOrders();
  if (!ordersRes.ok) {
    return Response.json({ ok: false, error: "Tracking service temporarily unavailable." }, { status: 502 });
  }

  const todayIso = getIstTodayIso();
  const cutoffIso = getOffsetIso(-30);
  const allOrders = Array.isArray(ordersRes.orders) ? [...ordersRes.orders] : [];

  allOrders.sort((a, b) =>
    String(b.createdAtIso || b.createdAt || "").localeCompare(String(a.createdAtIso || a.createdAt || ""))
  );

  const rawMatched = allOrders.filter((o) => {
    if (looksLikeOrderId) {
      return String(o.id || "").replace(/^#+/, "").replace(/\s+/g, "").toUpperCase() === idQuery;
    }
    const orderIso = String(o.isoDate || "").slice(0, 10);
    if (orderIso && orderIso < cutoffIso) return false;
    return cleanPhone10(o.phone) === phoneQuery;
  });

  const matched = rawMatched.slice(0, 3).map((o) => ({
    // Privacy-safe projection ONLY: no full address, no UTR number, no Khata balance
    id: o.id,
    status: o.status || "New",
    jars: Number(o.jars || 1),
    amount: Number(o.amount || 0),
    paymentStatus: String(o.paymentStatus || "cash_pending"),
    modeLabel: o.modeLabel || "20L RO Jar",
    createdAt: o.createdAt || o.isoDate || todayIso,
    isoDate: o.isoDate || todayIso,
    isToday: o.isoDate === todayIso,
    statusHistory: Array.isArray(o.statusHistory)
      ? o.statusHistory.map((h) => ({ status: h.status, at: h.at }))
      : [],
    timeline: buildTimeline(o.status),
  }));

  const lookupPhone = isPhoneSearch ? phoneQuery : cleanPhone10(rawMatched[0]?.phone || "");
  const referralProgress = lookupPhone ? await getReferralSummaryForPhone(lookupPhone) : null;

  return Response.json(
    {
      ok: true,
      count: matched.length,
      orders: matched,
      referralProgress,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
