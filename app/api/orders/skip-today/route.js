import { getAdminFirestore } from "../../../../lib/firebaseAdmin.js";
import { fetchAuthorizedFirebaseSnapshot, getTodayIso, invalidateFirebaseSnapshotCache } from "../../admin/intelligence/tools.js";

const SKIP_BUCKET = new Map();
const SKIP_LIMIT = 10;
const SKIP_WINDOW_MS = 60_000;

function checkSkipRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (SKIP_BUCKET.get(ip) || []).filter((ts) => now - ts < SKIP_WINDOW_MS);
  if (recent.length >= SKIP_LIMIT) {
    SKIP_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  SKIP_BUCKET.set(ip, recent);
  return true;
}

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export async function POST(request) {
  if (!checkSkipRate(request)) {
    return Response.json(
      { ok: false, error: "Too many requests. Please wait a minute." },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const phone = cleanPhone10(body?.phone);
  const reason = String(body?.reason || "Ghar band hai / Paani bacha hai").trim().slice(0, 100);

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return Response.json(
      { ok: false, error: "Valid 10-digit mobile number daalein." },
      { status: 400 }
    );
  }

  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return Response.json({ ok: false, error: adminInit.error || "Database not configured" }, { status: 502 });
  }

  const todayIso = getTodayIso();
  const docId = `${todayIso}_${phone}`;

  // Optionally resolve customer name from Khata or Parents Plan for driver convenience
  let customerName = "";
  let area = "";
  try {
    const snap = await fetchAuthorizedFirebaseSnapshot();
    if (snap.ok) {
      const cust = (snap.customers || []).find((c) => cleanPhone10(c.phone) === phone);
      if (cust) {
        customerName = cust.name || "";
        area = cust.area || "";
      } else {
        const plan = (snap.parentPlans || []).find((p) => cleanPhone10(p.parentPhone) === phone);
        if (plan) {
          customerName = plan.parentName || "";
          area = plan.parentAddress || "";
        }
      }
    }
  } catch {
    // Non-fatal
  }

  const record = {
    id: docId,
    phone,
    date: todayIso,
    reason,
    customerName,
    area,
    createdAtIso: new Date().toISOString(),
  };

  try {
    await adminInit.db.collection("skip_deliveries").doc(docId).set(record, { merge: true });
    invalidateFirebaseSnapshotCache();
    return Response.json({
      ok: true,
      date: todayIso,
      skipped: true,
      reason,
    });
  } catch (err) {
    return Response.json({ ok: false, error: err?.message || "Failed to save skip request." }, { status: 502 });
  }
}
