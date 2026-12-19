import { NextResponse } from "next/server";
import { getAdminFirestore } from "../../../../lib/firebaseAdmin.js";
import { cleanPhone10, listCanonicalOrders, saveCanonicalOrder } from "../../../../lib/ordersStore.js";
import { attributeReferralOnOrder, ensureReferrerProfile } from "../../../../lib/referrals.js";
import { fetchAuthorizedFirebaseSnapshot } from "../../admin/intelligence/tools.js";

export const dynamic = "force-dynamic";

const DEFAULT_OWNER_PHONE_10 = "9798093596";
const FALLBACK_OWNER_WA_PHONE = `91${cleanPhone10(process.env.OWNER_WHATSAPP || DEFAULT_OWNER_PHONE_10) || DEFAULT_OWNER_PHONE_10}`;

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

function normalizeWaDestinationPhone(raw) {
  const ten = cleanPhone10(raw);
  if (/^[6-9]\d{9}$/.test(ten)) return `91${ten}`;
  return FALLBACK_OWNER_WA_PHONE;
}

async function getOwnerWhatsAppConfig() {
  const defaults = {
    ownerPhone10: DEFAULT_OWNER_PHONE_10,
    ownerName: "Jeeshan Ali",
    brandTitle: "Pure Aqua",
  };
  try {
    const adminInit = getAdminFirestore();
    if (!adminInit.ok) return defaults;
    const doc = await adminInit.db.collection("config").doc("publicSettings").get();
    if (!doc.exists) return defaults;
    const data = doc.data() || {};
    const phone = cleanPhone10(data.phone) || defaults.ownerPhone10;
    return {
      ownerPhone10: /^[6-9]\d{9}$/.test(phone) ? phone : defaults.ownerPhone10,
      ownerName: String(data.ownerName || defaults.ownerName).trim() || defaults.ownerName,
      brandTitle: String(data.brandTitle || defaults.brandTitle).trim() || defaults.brandTitle,
    };
  } catch (err) {
    console.error("[WA_REDIRECT_NON_FATAL]", err);
    return defaults;
  }
}

export async function POST(request) {
  try {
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
    const id = rawId || `PA-${Math.floor(10000 + Math.random() * 90000)}`;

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

    let saved = null;
    if (customerName.length >= 2 && /^[6-9]\d{9}$/.test(phone)) {
      try {
        saved = await saveCanonicalOrder(savedOrder);
        if (!saved.ok) {
          console.error("[WA_REDIRECT_SAVE_ERROR]", saved.error);
          return NextResponse.json({ ok: false, error: saved.error || "Failed to save order" }, { status: 502 });
        }
        savedOrder = saved.order;
      } catch (err) {
        console.error("[WA_REDIRECT_SAVE_ERROR]", err);
        return NextResponse.json({ ok: false, error: "Failed to save order" }, { status: 502 });
      }

      if (saved && !saved.duplicate && referralCode) {
        try {
          const [snap, ordersRes] = await Promise.all([
            fetchAuthorizedFirebaseSnapshot({ bypassCache: true }),
            listCanonicalOrders(),
          ]);
          await attributeReferralOnOrder({
            order: savedOrder,
            referralCode,
            customers: snap.ok ? snap.customers : [],
            existingOrders: ordersRes.ok ? ordersRes.orders : [],
          });
        } catch (err) {
          console.error("[WA_REDIRECT_NON_FATAL]", err);
        }
      }

      try {
        await ensureReferrerProfile({
          phone: savedOrder.phone,
          name: savedOrder.customerName,
        });
      } catch (err) {
        console.error("[WA_REDIRECT_NON_FATAL]", err);
      }
    }

    let ownerCfg = {
      ownerPhone10: DEFAULT_OWNER_PHONE_10,
      ownerName: "Jeeshan Ali",
      brandTitle: "Pure Aqua",
    };
    try {
      ownerCfg = await getOwnerWhatsAppConfig();
    } catch (err) {
      console.error("[WA_REDIRECT_NON_FATAL]", err);
    }

    const cleanWaPhone = normalizeWaDestinationPhone(ownerCfg.ownerPhone10);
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
    const messageText = waLines.join("\n");

    // Non-blocking owner notification
    try {
      if (process.env.CALLMEBOT_APIKEY) {
        fetch(
          `https://api.callmebot.com/whatsapp.php?phone=${cleanWaPhone}&text=${encodeURIComponent(messageText)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`
        ).catch((err) => console.error("[WA_REDIRECT_NON_FATAL]", err));
      }
      if (process.env.OWNER_WEBHOOK_URL) {
        fetch(process.env.OWNER_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "order", message: messageText, payload: savedOrder }),
        }).catch((err) => console.error("[WA_REDIRECT_NON_FATAL]", err));
      }
    } catch (err) {
      console.error("[WA_REDIRECT_NON_FATAL]", err);
    }

    const waUrl = `https://wa.me/${cleanWaPhone}?text=${encodeURIComponent(messageText)}`;
    new URL(waUrl);
    return NextResponse.redirect(waUrl, 303);
  } catch (err) {
    console.error("[WA_REDIRECT_FATAL]", err);
    return NextResponse.redirect(`https://wa.me/${FALLBACK_OWNER_WA_PHONE}`, 303);
  }
}
