import { saveParentPlanToFirebase } from "../admin/intelligence/tools";

const RATE_BUCKET = new Map();
const LIMIT = 15;
const WINDOW_MS = 60_000;

function checkRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (RATE_BUCKET.get(ip) || []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length >= LIMIT) {
    RATE_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  RATE_BUCKET.set(ip, recent);
  return true;
}

export async function POST(request) {
  if (!checkRate(request)) {
    return Response.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const parentName = String(body?.parentName || "").trim().slice(0, 80);
  const sonName = String(body?.sonName || "").trim().slice(0, 80);
  const phone = String(body?.phone || "").replace(/\D/g, "").slice(-10);
  const colony = String(body?.colony || "").trim().slice(0, 80);
  const address = String(body?.address || "").trim().slice(0, 200);
  const jarsPerDay = Math.max(1, Math.min(50, Math.round(Number(body?.jarsPerDay || 1))));
  const monthlyAmount = Math.max(100, Math.round(Number(body?.monthlyAmount || jarsPerDay * 600)));

  if (parentName.length < 2 || !/^[6-9]\d{9}$/.test(phone)) {
    return Response.json({ ok: false, error: "Valid parent name and 10-digit Indian phone required." }, { status: 400 });
  }

  const planRecord = {
    id: String(body?.id || `PP-${Date.now().toString().slice(-6)}`),
    parentName,
    sonName,
    phone,
    colony,
    address,
    jarsPerDay,
    monthlyAmount,
    advancePaid: Math.max(0, Math.round(Number(body?.advancePaid || 0))),
    status: "pending_confirmation",
    createdAt: new Date().toISOString(),
  };

  const saved = await saveParentPlanToFirebase(planRecord);
  if (!saved.ok) {
    return Response.json({ ok: false, error: saved.error || "Failed to save monthly plan." }, { status: 502 });
  }

  // Optional owner notification via CallMeBot / Webhook
  try {
    const ownerPhone = "919798093596";
    const msg = `💧 *Pure Aqua — New Parents Monthly Plan*\nID: ${planRecord.id}\nParent: ${parentName}\nSon/Booker: ${sonName || "-"}\nPhone: +91 ${phone}\nArea: ${colony || address}\nJars/Day: ${jarsPerDay}\nMonthly: ₹${monthlyAmount}`;
    if (process.env.CALLMEBOT_APIKEY) {
      await fetch(
        `https://api.callmebot.com/whatsapp.php?phone=${ownerPhone}&text=${encodeURIComponent(msg)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`
      );
    }
    if (process.env.OWNER_WEBHOOK_URL) {
      await fetch(process.env.OWNER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "parents_plan", message: msg, payload: planRecord }),
      });
    }
  } catch {
    // Non-fatal if notification fails
  }

  return Response.json({ ok: true, id: saved.id, plan: planRecord });
}
