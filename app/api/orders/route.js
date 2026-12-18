import { fetchAuthorizedFirebaseSnapshot, saveWebsiteOrderToFirebase } from "../admin/intelligence/tools";

const ORDER_RATE_BUCKET = new Map();
const ORDER_LIMIT = 20;
const ORDER_WINDOW_MS = 60_000;

function checkOrderRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (ORDER_RATE_BUCKET.get(ip) || []).filter((ts) => now - ts < ORDER_WINDOW_MS);
  if (recent.length >= ORDER_LIMIT) {
    ORDER_RATE_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  ORDER_RATE_BUCKET.set(ip, recent);
  return true;
}

export async function POST(request) {
  if (!checkOrderRate(request)) {
    return Response.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  let rawOrder = body?.order || body?.payload || body;
  const qrToken = String(rawOrder?.qrToken || "").trim();

  // Server-side QR sticker resolution (never exposes full phone to browser)
  if (/^[a-f0-9]{16,64}$/i.test(qrToken)) {
    const snap = await fetchAuthorizedFirebaseSnapshot();
    const matchedCust = snap.ok
      ? (snap.customers || []).find((c) => String(c.qrToken || "").toLowerCase() === qrToken.toLowerCase())
      : null;
    if (matchedCust) {
      rawOrder = {
        ...rawOrder,
        customerName: rawOrder?.customerName || matchedCust.name,
        phone: matchedCust.phone,
        address: rawOrder?.address || matchedCust.area || matchedCust.address,
        khataCustomerId: matchedCust.id,
        orderSource: "qr_sticker",
      };
    }
  }

  const phoneDigits = String(rawOrder?.phone || rawOrder?._rawMeta?.phone || "").replace(/\D/g, "");
  const name = String(rawOrder?.customerName || rawOrder?._rawMeta?.name || "").trim();

  if (name.length < 2 || phoneDigits.length < 10) {
    return Response.json({ ok: false, error: "Valid customer name and 10-digit phone required." }, { status: 400 });
  }

  const saved = await saveWebsiteOrderToFirebase(rawOrder);
  if (!saved.ok) {
    return Response.json({ ok: false, error: saved.error || "Failed to save order." }, { status: 502 });
  }

  return Response.json({
    ok: true,
    orderId: saved.order.id,
    duplicate: Boolean(saved.duplicate),
    order: saved.order,
  });
}
