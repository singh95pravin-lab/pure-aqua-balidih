import { fetchAuthorizedFirebaseSnapshot } from "../admin/intelligence/tools.js";

const QR_BUCKET = new Map();
const QR_LIMIT = 20;
const QR_WINDOW_MS = 60_000;

function checkQrRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (QR_BUCKET.get(ip) || []).filter((ts) => now - ts < QR_WINDOW_MS);
  if (recent.length >= QR_LIMIT) {
    QR_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  QR_BUCKET.set(ip, recent);
  return true;
}

function maskPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "").slice(-10);
  if (digits.length < 4) return "******";
  return `******${digits.slice(-4)}`;
}

export async function GET(request) {
  if (!checkQrRate(request)) {
    return Response.json(
      { ok: false, error: "Too many QR lookups. Please wait a minute." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const token = String(searchParams.get("token") || "").trim();

  if (!/^[a-f0-9]{16,64}$/i.test(token)) {
    return Response.json({ ok: false, error: "Invalid QR token." }, { status: 400 });
  }

  const snap = await fetchAuthorizedFirebaseSnapshot();
  if (!snap.ok) {
    return Response.json({ ok: false, error: "Unable to load QR profile." }, { status: 502 });
  }

  const customer = (snap.customers || []).find(
    (c) => String(c.qrToken || "").toLowerCase() === token.toLowerCase()
  );

  if (!customer) {
    return Response.json({ ok: false, error: "QR sticker not found." }, { status: 404 });
  }

  const firstName = String(customer.name || "Customer").trim().split(/\s+/)[0];

  // Privacy rule: ONLY non-sensitive quick-reorder fields (no full phone, address, or Khata balance)
  return Response.json({
    ok: true,
    profile: {
      qrToken: customer.qrToken,
      firstName,
      area: String(customer.area || "").trim(),
      maskedPhone: maskPhone(customer.phone),
      defaultJars: Math.max(1, Number(customer.defaultJars || 1)),
    },
  });
}
