import crypto from "node:crypto";
import { formatFirestoreError, getAdminFirestore } from "./firebaseAdmin.js";

const REF_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const SHARE_BASE_URL = "https://pure-aqua-balidih.vercel.app";

export function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

function generateOpaqueReferralCode() {
  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
  }
  return `PA-${suffix}`;
}

function recomputeCounts(profile) {
  const list = Array.isArray(profile.referrals) ? profile.referrals : [];
  const verifiedCount = list.filter((r) => r.status === "verified").length;
  const pendingCount = list.filter((r) => r.status === "pending_delivery").length;
  const redeemedFreeJars = Math.max(0, Number(profile.redeemedFreeJars || 0));
  const freeJarsAvailable = Math.max(0, Math.floor((verifiedCount - redeemedFreeJars * 3) / 3));
  return {
    ...profile,
    verifiedCount,
    pendingCount,
    redeemedFreeJars,
    freeJarsAvailable,
  };
}

export async function listAllReferralProfiles() {
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return { ok: false, error: adminInit.error || "Firestore unavailable", profiles: [] };
  }
  try {
    const snap = await adminInit.db.collection("referrals").get();
    const profiles = snap.docs
      .map((d) => recomputeCounts({ code: d.id, ...d.data() }))
      .sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
    return { ok: true, profiles };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, "Failed to load referrals"), profiles: [] };
  }
}

export async function ensureReferrerProfile({ phone, name }) {
  const cleanPhone = cleanPhone10(phone);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) return null;

  const adminInit = getAdminFirestore();
  if (!adminInit.ok) return null;
  const db = adminInit.db;

  try {
    const all = await listAllReferralProfiles();
    const existing = all.ok ? all.profiles.find((p) => cleanPhone10(p.phone) === cleanPhone) : null;
    if (existing) {
      if (name && name !== "Customer" && (!existing.name || existing.name === "Customer")) {
        const updated = { ...existing, name: String(name).trim().slice(0, 80), updatedAt: new Date().toISOString() };
        await db.collection("referrals").doc(existing.code).set(updated, { merge: true });
        return {
          ...recomputeCounts(updated),
          shareUrl: `${SHARE_BASE_URL}/?ref=${encodeURIComponent(existing.code)}`,
        };
      }
      return {
        ...existing,
        shareUrl: `${SHARE_BASE_URL}/?ref=${encodeURIComponent(existing.code)}`,
      };
    }

    let code = generateOpaqueReferralCode();
    const existingCodes = new Set((all.profiles || []).map((p) => String(p.code || "").toUpperCase()));
    let guard = 0;
    while (existingCodes.has(code) && guard < 10) {
      code = generateOpaqueReferralCode();
      guard += 1;
    }

    const nowIso = new Date().toISOString();
    const profile = recomputeCounts({
      code,
      phone: cleanPhone,
      name: String(name || "Customer").trim().slice(0, 80) || "Customer",
      verifiedCount: 0,
      pendingCount: 0,
      redeemedFreeJars: 0,
      redemptionHistory: [],
      referrals: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    await db.collection("referrals").doc(code).set(profile);
    return {
      ...profile,
      shareUrl: `${SHARE_BASE_URL}/?ref=${encodeURIComponent(code)}`,
    };
  } catch {
    return null;
  }
}

export async function attributeReferralOnOrder({ order, referralCode, customers = [], existingOrders = [] }) {
  const code = String(referralCode || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!code) return { attributed: false, reason: "none" };

  const friendPhone = cleanPhone10(order?.phone);
  if (!/^[6-9]\d{9}$/.test(friendPhone)) {
    return { attributed: false, reason: "invalid_friend_phone" };
  }

  const all = await listAllReferralProfiles();
  if (!all.ok) return { attributed: false, reason: "db_error" };

  const referrer = all.profiles.find((p) => String(p.code || "").toUpperCase() === code);
  if (!referrer) {
    return { attributed: false, reason: "invalid_code" };
  }

  // Check 1: No Self-Referral
  if (cleanPhone10(referrer.phone) === friendPhone) {
    return { attributed: false, reason: "self_referral" };
  }

  // Check 2: Brand-New Friend Only (not in Khata and no previous delivered order)
  const inKhata = (customers || []).some((c) => cleanPhone10(c.phone) === friendPhone);
  if (inKhata) {
    return { attributed: false, reason: "existing_customer" };
  }
  const hasDeliveredOrder = (existingOrders || []).some(
    (o) => o.id !== order.id && cleanPhone10(o.phone) === friendPhone && String(o.status || "") === "Delivered"
  );
  if (hasDeliveredOrder) {
    return { attributed: false, reason: "existing_customer" };
  }

  // Check 3: 1 Friend = Max 1 Credit Ever (across all referrers)
  const alreadyClaimed = all.profiles.some((p) =>
    (p.referrals || []).some(
      (r) => cleanPhone10(r.friendPhone) === friendPhone && (r.status === "pending_delivery" || r.status === "verified")
    )
  );
  if (alreadyClaimed) {
    return { attributed: false, reason: "already_claimed" };
  }

  // Check 4: Log strictly as pending_delivery (0 credit until Owner delivery verification)
  const nowIso = new Date().toISOString();
  const nextEntry = {
    id: `REF-${Date.now().toString().slice(-6)}`,
    friendName: String(order.customerName || "Customer").trim().slice(0, 80),
    friendPhone,
    orderId: String(order.id),
    status: "pending_delivery",
    reason: "",
    createdAt: nowIso,
    verifiedAt: null,
    verifiedOrderId: null,
  };

  const nextProfile = recomputeCounts({
    ...referrer,
    referrals: [nextEntry, ...(Array.isArray(referrer.referrals) ? referrer.referrals : [])],
    updatedAt: nowIso,
  });

  const adminInit = getAdminFirestore();
  if (!adminInit.ok) return { attributed: false, reason: "db_error" };
  await adminInit.db.collection("referrals").doc(referrer.code).set(nextProfile, { merge: true });

  return {
    attributed: true,
    status: "pending_delivery",
    referrerCode: referrer.code,
  };
}

export async function syncReferralOnOrderStatus({
  orderId,
  newStatus,
  deliveredJars = 0,
  actualAmountPayable = 0,
  paymentReceived = 0,
}) {
  const cleanOrderId = String(orderId || "").trim().toUpperCase().replace(/^#/, "");
  if (!cleanOrderId) return { updated: false };

  const all = await listAllReferralProfiles();
  if (!all.ok) return { updated: false };

  const adminInit = getAdminFirestore();
  if (!adminInit.ok) return { updated: false };

  const nowIso = new Date().toISOString();
  for (const profile of all.profiles) {
    const list = Array.isArray(profile.referrals) ? [...profile.referrals] : [];
    const idx = list.findIndex((r) => String(r.orderId || "").toUpperCase().replace(/^#/, "") === cleanOrderId);
    if (idx < 0) continue;

    const entry = list[idx];
    if (newStatus === "Delivered") {
      if (entry.status !== "pending_delivery") return { updated: false };
      if (Number(deliveredJars) >= 1 && (Number(actualAmountPayable) > 0 || Number(paymentReceived) > 0)) {
        list[idx] = {
          ...entry,
          status: "verified",
          verifiedAt: nowIso,
          verifiedOrderId: cleanOrderId,
          reason: "",
        };
      } else {
        return { updated: false };
      }
    } else if (newStatus === "Cancelled" || newStatus === "Failed Delivery" || newStatus === "Deleted") {
      if (entry.status === "rejected") return { updated: false };
      list[idx] = {
        ...entry,
        status: "rejected",
        reason: newStatus,
      };
    } else {
      return { updated: false };
    }

    const nextProfile = recomputeCounts({
      ...profile,
      referrals: list,
      updatedAt: nowIso,
    });
    await adminInit.db.collection("referrals").doc(profile.code).set(nextProfile, { merge: true });
    return { updated: true, referrerCode: profile.code, status: list[idx].status };
  }

  return { updated: false };
}

export async function getReferralSummaryForPhone(phone) {
  const cleanPhone = cleanPhone10(phone);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) return null;
  const all = await listAllReferralProfiles();
  if (!all.ok) return null;
  const profile = all.profiles.find((p) => cleanPhone10(p.phone) === cleanPhone);
  if (!profile) return null;

  return {
    referralCode: profile.code,
    shareUrl: `${SHARE_BASE_URL}/?ref=${encodeURIComponent(profile.code)}`,
    verifiedCount: profile.verifiedCount,
    pendingCount: profile.pendingCount,
    redeemedFreeJars: profile.redeemedFreeJars,
    freeJarsAvailable: profile.freeJarsAvailable,
  };
}
