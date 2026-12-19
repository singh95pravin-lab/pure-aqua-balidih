import crypto from "node:crypto";
import { formatFirestoreError, getAdminFirestore } from "./firebaseAdmin.js";
import { invalidateFirebaseSnapshotCache } from "../app/api/admin/intelligence/tools.js";

export function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function getIstTodayIso() {
  const now = new Date(Date.now() + 5.5 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

export function normalizeOrderStatus(raw) {
  if (!raw || raw === "pending_call") return "New";
  if (raw === "ready_tempo") return "Out for Delivery";
  if (raw === "delivered") return "Delivered";
  return String(raw);
}

function generateFiveDigitOrderId() {
  return `PA-${10000 + crypto.randomInt(0, 90000)}`;
}

export function normalizeCanonicalOrder(raw = {}) {
  const today = getIstTodayIso();
  const rawId = String(raw?.id || "").replace(/^#+/, "").trim().toUpperCase();
  const id = rawId || generateFiveDigitOrderId();
  const nowIso = new Date().toISOString();
  const status = normalizeOrderStatus(raw?.status);
  const phone = cleanPhone10(raw?.phone || raw?._rawMeta?.phone || "");
  const jars = Math.max(1, Math.min(2000, Math.round(Number(raw?.jars || raw?._rawMeta?.jars || 1))));
  const amount = Math.max(0, Math.round(Number(raw?.amount || 0)));
  const paymentMethod = String(raw?.paymentMethod || raw?._rawMeta?.paymentMethod || "Cash on Delivery").trim();
  const referralCode = String(raw?.referralCode || raw?.referredBy || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);

  const clean = {
    ...raw,
    id,
    customerName: String(raw?.customerName || raw?._rawMeta?.name || "Customer").trim().slice(0, 100),
    phone,
    mode: String(raw?.mode || raw?._rawMeta?.mode || "delivery"),
    modeLabel: String(raw?.modeLabel || "Delivery"),
    address: String(raw?.address || raw?._rawMeta?.area || "Balidih").trim().slice(0, 240),
    landmark: String(raw?.landmark || "").trim().slice(0, 240),
    slot: String(raw?.slot || raw?._rawMeta?.instruction || "").trim().slice(0, 160),
    gpsLink: String(raw?.gpsLink || "").trim().slice(0, 400),
    jars,
    amount,
    paymentMethod,
    paymentStatus: String(
      raw?.paymentStatus ||
        (paymentMethod.toLowerCase().includes("cod") || paymentMethod.toLowerCase().includes("cash")
          ? "cash_pending"
          : "pending")
    ),
    paymentId: raw?.paymentId ? String(raw.paymentId) : null,
    status,
    isoDate: typeof raw?.isoDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.isoDate) ? raw.isoDate : today,
    createdAt: String(raw?.createdAt || nowIso),
    createdAtIso: String(raw?.createdAtIso || nowIso),
    orderSource: String(raw?.orderSource || (raw?.qrToken ? "qr_sticker" : "website")),
    referralCode: referralCode || null,
    referredBy: referralCode || null,
    qrToken: raw?.qrToken ? String(raw.qrToken).slice(0, 64) : null,
    khataLinked: Boolean(raw?.khataLinked),
    khataCustomerId: raw?.khataCustomerId || null,
    khataTxId: raw?.khataTxId || null,
    deliveryVerification: raw?.deliveryVerification || null,
    statusHistory:
      Array.isArray(raw?.statusHistory) && raw.statusHistory.length > 0
        ? raw.statusHistory
        : [{ status, at: nowIso, by: "website", note: "Order placed on website" }],
  };
  delete clean._rawMeta;
  return clean;
}

export async function saveCanonicalOrder(orderInput) {
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return { ok: false, error: adminInit.error || "Firestore unavailable" };
  }
  const db = adminInit.db;
  const hasExplicitId = Boolean(String(orderInput?.id || "").replace(/^#+/, "").trim());
  const order = normalizeCanonicalOrder(orderInput);

  try {
    if (!hasExplicitId) {
      let guard = 0;
      while (guard < 8) {
        const probe = await db.collection("orders").doc(order.id).get();
        if (!probe.exists) break;
        order.id = generateFiveDigitOrderId();
        guard += 1;
      }
    }
    const docRef = db.collection("orders").doc(order.id);
    const existingSnap = await docRef.get();
    if (existingSnap.exists) {
      const existing = { id: existingSnap.id, ...existingSnap.data() };
      const hasPaymentUpgrade =
        (order.paymentStatus === "paid_verified" ||
          order.paymentStatus === "utr_submitted" ||
          order.paymentStatus === "utr_pending_owner_check") &&
        existing.paymentStatus !== order.paymentStatus;
      if (!hasPaymentUpgrade) {
        return { ok: true, duplicate: true, order: existing };
      }
      const upgraded = {
        ...existing,
        paymentStatus: order.paymentStatus,
        paymentId: order.paymentId || existing.paymentId,
        utrNumber: order.utrNumber || existing.utrNumber,
        verifiedAt: order.verifiedAt || existing.verifiedAt,
      };
      await docRef.set(upgraded, { merge: true });
      invalidateFirebaseSnapshotCache();
      return { ok: true, duplicate: true, updated: true, order: upgraded };
    }

    await docRef.set(order, { merge: true });
    invalidateFirebaseSnapshotCache();
    return { ok: true, duplicate: false, order };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, "Failed to save order") };
  }
}

export async function listCanonicalOrders() {
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return { ok: false, error: adminInit.error || "Firestore unavailable", orders: [] };
  }
  try {
    const snap = await adminInit.db.collection("orders").get();
    const orders = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) =>
        String(b.createdAtIso || b.createdAt || b.isoDate || "").localeCompare(
          String(a.createdAtIso || a.createdAt || a.isoDate || "")
        )
      );
    return { ok: true, orders };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, "Failed to load orders"), orders: [] };
  }
}

export async function updateCanonicalOrder(orderId, patchOrOrder) {
  const cleanId = String(orderId || "").replace(/^#+/, "").trim().toUpperCase();
  if (!cleanId) return { ok: false, error: "Missing orderId" };
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return { ok: false, error: adminInit.error || "Firestore unavailable" };
  }
  try {
    const nextData = { ...patchOrOrder, id: cleanId };
    await adminInit.db.collection("orders").doc(cleanId).set(nextData, { merge: true });
    invalidateFirebaseSnapshotCache();
    return { ok: true, order: nextData };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, "Failed to update order") };
  }
}

export async function deleteCanonicalOrder(orderId) {
  const cleanId = String(orderId || "").replace(/^#+/, "").trim().toUpperCase();
  if (!cleanId) return { ok: false, error: "Missing orderId" };
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return { ok: false, error: adminInit.error || "Firestore unavailable" };
  }
  try {
    await adminInit.db.collection("orders").doc(cleanId).delete();
    invalidateFirebaseSnapshotCache();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, "Failed to delete order") };
  }
}
