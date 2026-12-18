import { fetchAuthorizedFirebaseSnapshot, getTodayIso } from "../../admin/intelligence/tools.js";

const TRACK_BUCKET = new Map();
const TRACK_LIMIT = 15;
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

  const phoneQuery = cleanPhone10(rawQuery);
  const idQuery = rawQuery.replace(/^#/, "").toUpperCase();
  const isPhoneSearch = /^[6-9]\d{9}$/.test(phoneQuery);

  if (!isPhoneSearch && idQuery.length < 3) {
    return Response.json(
      { ok: false, error: "Sahi 10-digit Mobile Number ya Order ID daalein." },
      { status: 400 }
    );
  }

  const snap = await fetchAuthorizedFirebaseSnapshot();
  if (!snap.ok) {
    return Response.json({ ok: false, error: "Tracking service temporarily unavailable." }, { status: 502 });
  }

  const todayIso = getTodayIso();
  const allOrders = Array.isArray(snap.websiteOrders) ? snap.websiteOrders : [];

  const matched = allOrders
    .filter((o) => {
      if (isPhoneSearch) {
        return cleanPhone10(o.phone) === phoneQuery;
      }
      return String(o.id || "").toUpperCase() === idQuery;
    })
    .slice(0, 5)
    .map((o) => ({
      // Privacy-safe projection ONLY: no full address, no payment UTR, no Khata balance
      id: o.id,
      status: o.status || "New",
      jars: Number(o.jars || 1),
      modeLabel: o.modeLabel || "20L RO Jar",
      createdAt: o.createdAt || o.isoDate || todayIso,
      isToday: o.isoDate === todayIso,
      timeline: buildTimeline(o.status),
    }));

  return Response.json({
    ok: true,
    count: matched.length,
    orders: matched,
  });
}
