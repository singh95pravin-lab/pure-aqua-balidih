import { NextResponse } from "next/server";
import { getAdminFirestore } from "../../../../lib/firebaseAdmin.js";
import { cleanPhone10, listCanonicalOrders, saveCanonicalOrder } from "../../../../lib/ordersStore.js";
import { attributeReferralOnOrder, ensureReferrerProfile } from "../../../../lib/referrals.js";
import { fetchAuthorizedFirebaseSnapshot } from "../../admin/intelligence/tools.js";

export const dynamic = "force-dynamic";

const WA_RATE_BUCKET = new Map();
const WA_LIMIT = 25;
const WA_WINDOW_MS = 60_000;

function checkRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (WA_RATE_BUCKET.get(ip) || []).filter((ts) => now - ts < WA_WINDOW_MS);
  if (recent.length >= WA_LIMIT) {
    WA_RATE_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  WA_RATE_BUCKET.set(ip, recent);
  return true;
}

async function getOwnerWhatsAppConfig() {
  const defaults = { ownerPhone: "9798093596", ownerName: "Jeeshan Ali", brandTitle: "Pure Aqua" };
  try {
    const adminInit = getAdminFirestore();
    if (!adminInit.ok) return defaults;
    const doc = await adminInit.db.collection("config").doc("publicSettings").get();
    if (!doc.exists) return defaults;
    const data = doc.data() || {};
    const phone = cleanPhone10(data.phone) || defaults.ownerPhone;
    return {
      ownerPhone: /^[6-9]\d{9}$/.test(phone) ? phone : defaults.ownerPhone,
      ownerName: String(data.ownerName || defaults.ownerName).trim(),
      brandTitle: String(data.brandTitle || defaults.brandTitle).trim(),
    };
  } catch {
    return defaults;
  }
}

export async function POST(request) {
  if (!checkRate(request)) {
    return NextResponse.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  let fields = {};
  try {
    const contentType = String(request.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      fields = Object.fromEntries(
        Array.from(fd.entries()).map(([k, v]) => [k, typeof v === "string" ? v : ""])
      );
    } else {
      const raw = await request.text();
      if (contentType.includes("application/json")) {
        fields = JSON.parse(raw || "{}") || {};
      } else {
        const params = new URLSearchParams(raw);
        fields = Object.fromEntries(params.entries());
      }
    }
  } catch (err) {
    console.error("[WA_REDIRECT_PARSE_ERROR]", err);
    return NextResponse.json({ ok: false, error: "Invalid form payload" }, { status: 400 });
  }

  const customerName = String(fields.customerName || "Customer").trim().slice(0, 100);
  const phone = cleanPhone10(fields.phone || "");
  const jars = Math.max(1, Math.min(2000, Math.round(Number(fields.jars || 1))));
  const rawId = String(fields.id || "").replace(/^#+/, "").trim().toUpperCase();
  const id = rawId || `PA-${Date.now().toString().slice(-4)}`;

  console.log("[WA_REDIRECT_HIT]", { id, phone, jars });
  const amount = Math.max(0, Math.round(Number(fields.amount || 0)));
  const address = String(fields.address || "Balidih").trim().slice(0, 240);
  const landmark = String(fields.landmark || "").trim().slice(0, 240);
  const slot = String(fields.slot || "").trim().slice(0, 160);
  const gpsLink = String(fields.gpsLink || "").trim().slice(0, 400);
  const mode = String(fields.mode || "delivery").trim();
  const modeLabel = String(fields.modeLabel || "Delivery").trim();
  const paymentMethod = String(fields.paymentMethod || "Cash on Delivery").trim();
  const orderSource = String(fields.orderSource || "website").trim();
  const referralCode = String(fields.referralCode || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);

  let savedOrder = {
    id,
    customerName,
    phone,
    mode,
    modeLabel,
    address,
    landmark,
    slot,
    gpsLink,
    jars,
    amount,
    paymentMethod,
    orderSource,
    referralCode: referralCode || undefined,
    referredBy: referralCode || undefined,
  };

  if (customerName.length >= 2 && /^[6-9]\d{9}$/.test(phone)) {
    try {
      const saved = await saveCanonicalOrder(savedOrder);
      if (!saved.ok) {
        console.error("[WA_REDIRECT_SAVE_ERROR]", saved.error);
        return NextResponse.json({ ok: false, error: saved.error || "Failed to save order" }, { status: 502 });
      }
      savedOrder = saved.order;
    } catch (err) {
      console.error("[WA_REDIRECT_SAVE_ERROR]", err);
      return NextResponse.json({ ok: false, error: "Failed to save order" }, { status: 502 });
    }

    if (!saved.duplicate && referralCode) {
      const [snap, ordersRes] = await Promise.all([
        fetchAuthorizedFirebaseSnapshot({ bypassCache: true }),
        listCanonicalOrders(),
      ]);
      await attributeReferralOnOrder({
        order: savedOrder,
        referralCode,
        customers: snap.ok ? snap.customers : [],
        existingOrders: ordersRes.ok ? ordersRes.orders : [],
      }).catch(() => null);
    }

    await ensureReferrerProfile({
      phone: savedOrder.phone,
      name: savedOrder.customerName,
    }).catch(() => null);
  }

  const ownerCfg = await getOwnerWhatsAppConfig();
  const customWaText = String(fields.waText || "").trim();
  const waLines = customWaText
    ? [customWaText]
    : [
        `Namaste ${ownerCfg.ownerName} ji (${ownerCfg.brandTitle} Balidih)!`,
        `Naya Water Jar Order (#${savedOrder.id}):`,
        `Naam: ${savedOrder.customerName}`,
        ...(savedOrder.phone ? [`Mobile: +91 ${savedOrder.phone}`] : []),
        `Area/Address: ${savedOrder.address}`,
        ...(savedOrder.landmark ? [`Details: ${savedOrder.landmark}`] : []),
        `Quantity: ${savedOrder.jars} Jar (20L) • ${savedOrder.modeLabel}`,
        `Total Amount: ₹${Number(savedOrder.amount || 0).toLocaleString("en-IN")}`,
        `Payment: ${savedOrder.paymentMethod}`,
        ...(savedOrder.slot ? [`Slot/Instruction: ${savedOrder.slot}`] : []),
        ...(savedOrder.gpsLink ? [`Map: ${savedOrder.gpsLink}`] : []),
      ];

  // Non-blocking owner notification
  try {
    const msg = waLines.join("\n");
    if (process.env.CALLMEBOT_APIKEY) {
      fetch(
        `https://api.callmebot.com/whatsapp.php?phone=91${ownerCfg.ownerPhone}&text=${encodeURIComponent(msg)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`
      ).catch(() => null);
    }
    if (process.env.OWNER_WEBHOOK_URL) {
      fetch(process.env.OWNER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "order", message: msg, payload: savedOrder }),
      }).catch(() => null);
    }
  } catch {
    // Non-fatal
  }

  const waUrl = `https://wa.me/91${ownerCfg.ownerPhone}?text=${encodeURIComponent(waLines.join("\n"))}`;
  return NextResponse.redirect(waUrl, 303);
}
