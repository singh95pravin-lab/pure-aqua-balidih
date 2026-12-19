import { logSecurityAudit, verifyOwnerRequest } from "../_auth.js";
import { getAdminFirestore } from "../../../../lib/firebaseAdmin.js";
import { deleteCanonicalOrder, listCanonicalOrders, updateCanonicalOrder } from "../../../../lib/ordersStore.js";
import { syncReferralOnOrderStatus } from "../../../../lib/referrals.js";
import {
  fetchAuthorizedFirebaseSnapshot,
  getTodayIso,
  ORDER_STATUS_LIST,
  saveAdminFieldToFirebase,
} from "../intelligence/tools.js";

export const dynamic = "force-dynamic";

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

function nowStampIst() {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

// Pure, testable helper for Delivery Verification -> Khata integration
export function applyDeliveryVerification({ order, customers, payload }) {
  if (!order) {
    return { ok: false, status: 404, error: "Order not found." };
  }
  if (order.khataLinked || order.status === "Delivered") {
    return {
      ok: false,
      status: 409,
      error: "Order is already delivered and linked to Khata. Duplicate Khata entry blocked.",
    };
  }

  const billId = `ORD-${order.id}`;
  const duplicateInKhata = (customers || []).some((c) =>
    (c.transactions || []).some((t) => t.id === billId || t.linkedOrderId === order.id)
  );
  if (duplicateInKhata) {
    return {
      ok: false,
      status: 409,
      error: `Khata transaction ${billId} already exists. Duplicate entry blocked.`,
    };
  }

  const deliveredJars = Math.max(0, Math.round(Number(payload?.deliveredJars ?? order.jars ?? 0)));
  const returnedEmptyJars = Math.max(0, Math.round(Number(payload?.returnedEmptyJars ?? 0)));
  const damagedJars = Math.max(0, Math.round(Number(payload?.damagedJars ?? 0)));
  const actualAmountPayable = Math.max(0, Math.round(Number(payload?.actualAmountPayable ?? order.amount ?? 0)));
  const paymentReceived = Math.max(0, Math.round(Number(payload?.paymentReceived ?? 0)));
  const paymentMode = String(payload?.paymentMode || "Cash").trim() || "Cash";
  const deliveryNote = String(payload?.deliveryNote || "").trim().slice(0, 140);
  const matchedCustomerId = String(payload?.matchedCustomerId || "").trim();

  if (deliveredJars === 0 && actualAmountPayable === 0 && paymentReceived === 0) {
    return {
      ok: false,
      status: 400,
      error: "0 jars delivered and ₹0 payable. Please mark as 'Failed Delivery' instead.",
    };
  }

  const today = getTodayIso();
  const stamp = nowStampIst();
  const nowIso = new Date().toISOString();

  const billTx = {
    id: billId,
    linkedOrderId: order.id,
    type: "bill",
    amount: actualAmountPayable,
    jarsGiven: deliveredJars,
    jarsReturned: returnedEmptyJars,
    damagedJars,
    mode: paymentReceived >= actualAmountPayable && actualAmountPayable > 0 ? paymentMode : "Udhaar",
    note: `Order #${order.id} (${order.modeLabel || "Delivery"})${damagedJars > 0 ? ` • ${damagedJars} damaged` : ""}${deliveryNote ? ` • ${deliveryNote}` : ""}`,
    date: stamp,
    isoDate: today,
  };

  const payTx =
    paymentReceived > 0
      ? {
          id: `ORD-PAY-${order.id}`,
          linkedOrderId: order.id,
          type: "payment",
          amount: paymentReceived,
          jarsGiven: 0,
          jarsReturned: 0,
          mode: paymentMode,
          note: `Payment for Order #${order.id} (${paymentMode})`,
          date: stamp,
          isoDate: today,
        }
      : null;

  const newTxs = payTx ? [payTx, billTx] : [billTx];
  const nextCustomers = [...(customers || [])];
  const ordPhone = cleanPhone10(order.phone);

  let targetIdx = -1;
  if (matchedCustomerId && matchedCustomerId !== "NEW") {
    targetIdx = nextCustomers.findIndex((c) => c.id === matchedCustomerId);
  } else if (matchedCustomerId !== "NEW" && ordPhone) {
    targetIdx = nextCustomers.findIndex((c) => cleanPhone10(c.phone) === ordPhone);
  }

  let targetCustomerId = "";
  if (targetIdx >= 0) {
    const existing = nextCustomers[targetIdx];
    targetCustomerId = existing.id;
    nextCustomers[targetIdx] = {
      ...existing,
      jarsWithCustomer: Math.max(0, Number(existing.jarsWithCustomer || 0) + deliveredJars - returnedEmptyJars),
      transactions: [...newTxs, ...(existing.transactions || [])],
    };
  } else {
    targetCustomerId = `KH-${Date.now().toString().slice(-6)}`;
    const unitRate = deliveredJars > 0 ? Math.max(1, Math.round(actualAmountPayable / deliveredJars)) : 20;
    nextCustomers.unshift({
      id: targetCustomerId,
      name: order.customerName || "Customer",
      phone: ordPhone || "9798093596",
      address: order.address || "Balidih",
      category: order.mode === "bulk" ? "Event" : "Ghar",
      defaultRate: unitRate,
      jarsWithCustomer: Math.max(0, deliveredJars - returnedEmptyJars),
      dueDate: "",
      transactions: newTxs,
    });
  }

  const remainingOutstanding = Math.max(0, actualAmountPayable - paymentReceived);
  const updatedOrder = {
    ...order,
    status: "Delivered",
    khataLinked: true,
    khataCustomerId: targetCustomerId,
    khataTxId: billTx.id,
    paymentStatus:
      actualAmountPayable > 0 && paymentReceived >= actualAmountPayable
        ? "paid_verified"
        : paymentReceived > 0
        ? "partial_paid"
        : "unpaid_udhaar",
    deliveryVerification: {
      deliveredJars,
      returnedEmptyJars,
      damagedJars,
      actualAmountPayable,
      paymentReceived,
      remainingOutstanding,
      paymentMode,
      deliveryNote,
      verifiedAt: nowIso,
    },
    statusHistory: [
      ...(Array.isArray(order.statusHistory) ? order.statusHistory : []),
      {
        status: "Delivered",
        at: nowIso,
        by: "owner",
        note: `Verified: ${deliveredJars} jars, Payable ₹${actualAmountPayable}, Received ₹${paymentReceived} (${paymentMode})`,
      },
    ],
  };

  return {
    ok: true,
    updatedOrder,
    nextCustomers,
    targetCustomerId,
    billTxId: billTx.id,
  };
}

export async function GET(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }
  const [ordersRes, snap] = await Promise.all([
    listCanonicalOrders(),
    fetchAuthorizedFirebaseSnapshot({ bypassCache: true }),
  ]);
  if (!ordersRes.ok) {
    return Response.json({ ok: false, error: ordersRes.error || "Firebase error" }, { status: 502 });
  }
  return Response.json(
    {
      ok: true,
      orders: ordersRes.orders || [],
      customers: snap.ok ? snap.customers || [] : [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const action = String(body?.action || "");
  const orderId = String(body?.orderId || "").trim();
  if (!orderId) {
    return Response.json({ ok: false, error: "Missing orderId" }, { status: 400 });
  }

  const [snap, ordersRes] = await Promise.all([
    fetchAuthorizedFirebaseSnapshot({ bypassCache: true }),
    listCanonicalOrders(),
  ]);
  if (!snap.ok && !ordersRes.ok) {
    return Response.json({ ok: false, error: snap.error || ordersRes.error || "Firebase error" }, { status: 502 });
  }

  const orders = ordersRes.ok ? [...ordersRes.orders] : Array.isArray(snap.websiteOrders) ? [...snap.websiteOrders] : [];
  const idx = orders.findIndex((o) => String(o.id || "").toUpperCase() === orderId.toUpperCase());
  if (idx < 0) {
    return Response.json({ ok: false, error: `Order ${orderId} not found` }, { status: 404 });
  }

  const currentOrder = orders[idx];
  const nowIso = new Date().toISOString();

  if (action === "update_status") {
    const nextStatus = String(body?.status || "").trim();
    if (!ORDER_STATUS_LIST.includes(nextStatus) || nextStatus === "Delivered") {
      return Response.json(
        {
          ok: false,
          error:
            nextStatus === "Delivered"
              ? "Use 'Complete Delivery & Update Khata' verification to mark an order Delivered."
              : "Invalid order status.",
        },
        { status: 400 }
      );
    }

    orders[idx] = {
      ...currentOrder,
      status: nextStatus,
      statusHistory: [
        ...(Array.isArray(currentOrder.statusHistory) ? currentOrder.statusHistory : []),
        { status: nextStatus, at: nowIso, by: "owner", note: String(body?.note || "").slice(0, 120) },
      ],
    };

    const saved = await updateCanonicalOrder(currentOrder.id, orders[idx]);
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error || "Failed to update order" }, { status: 502 });
    }
    if (nextStatus === "Cancelled" || nextStatus === "Failed Delivery") {
      await syncReferralOnOrderStatus({ orderId: currentOrder.id, newStatus: nextStatus }).catch(() => null);
    }
    logSecurityAudit("admin_order_status_updated", { orderId: currentOrder.id, status: nextStatus });
    return Response.json({ ok: true, order: orders[idx], orders });
  }

  if (action === "confirm_utr") {
    orders[idx] = {
      ...currentOrder,
      paymentStatus: "paid_verified",
      verifiedAt: nowIso,
      verifiedBy: "owner_manual_utr",
      status: currentOrder.status === "New" ? "Confirmed" : currentOrder.status,
      statusHistory: [
        ...(Array.isArray(currentOrder.statusHistory) ? currentOrder.statusHistory : []),
        { status: currentOrder.status === "New" ? "Confirmed" : currentOrder.status, at: nowIso, by: "owner", note: "PhonePe/Paytm UTR payment verified" },
      ],
    };
    const saved = await updateCanonicalOrder(currentOrder.id, orders[idx]);
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error || "Failed to update order" }, { status: 502 });
    }
    const rawUtr = String(currentOrder.utrNumber || String(currentOrder.paymentId || "").replace(/^UTR-/, "")).replace(/\D/g, "");
    if (/^\d{12}$/.test(rawUtr)) {
      const adminInit = getAdminFirestore();
      if (adminInit.ok) {
        await adminInit.db.collection("used_utrs").doc(rawUtr).set({ status: "verified", verifiedAt: nowIso }, { merge: true }).catch(() => null);
      }
    }
    logSecurityAudit("admin_order_utr_verified", { orderId: currentOrder.id });
    return Response.json({ ok: true, order: orders[idx], orders });
  }

  if (action === "reject_utr") {
    orders[idx] = {
      ...currentOrder,
      paymentStatus: "utr_rejected",
      rejectedAt: nowIso,
      statusHistory: [
        ...(Array.isArray(currentOrder.statusHistory) ? currentOrder.statusHistory : []),
        { status: currentOrder.status || "New", at: nowIso, by: "owner", note: "UTR rejected (payment not received / fake UTR)" },
      ],
    };
    const saved = await updateCanonicalOrder(currentOrder.id, orders[idx]);
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error || "Failed to update order" }, { status: 502 });
    }
    const rawUtr = String(currentOrder.utrNumber || String(currentOrder.paymentId || "").replace(/^UTR-/, "")).replace(/\D/g, "");
    if (/^\d{12}$/.test(rawUtr)) {
      const adminInit = getAdminFirestore();
      if (adminInit.ok) {
        await adminInit.db.collection("used_utrs").doc(rawUtr).set({ status: "rejected", rejectedAt: nowIso }, { merge: true }).catch(() => null);
      }
    }
    logSecurityAudit("admin_order_utr_rejected", { orderId: currentOrder.id });
    return Response.json({ ok: true, order: orders[idx], orders });
  }

  if (action === "complete_delivery") {
    const billId = `ORD-${currentOrder.id}`;
    const customersList = Array.isArray(snap.customers) ? snap.customers : [];
    const existingKhataCust = customersList.find((c) =>
      (c.transactions || []).some((t) => t.id === billId || t.linkedOrderId === currentOrder.id)
    );

    // Idempotent self-healing: if Khata already has ORD-{id} and order isn't Delivered yet,
    // do NOT double-bill — just mark the canonical order Delivered.
    if (existingKhataCust && currentOrder.status !== "Delivered") {
      const recoveredOrder = {
        ...currentOrder,
        status: "Delivered",
        khataLinked: true,
        khataCustomerId: existingKhataCust.id,
        khataTxnId: billId,
        khataTxId: billId,
        deliveredAt: currentOrder.deliveredAt || nowIso,
        statusHistory: [
          ...(Array.isArray(currentOrder.statusHistory) ? currentOrder.statusHistory : []),
          { status: "Delivered", at: nowIso, by: "owner", note: "Delivered (recovered existing Khata entry)" },
        ],
      };
      const recRes = await updateCanonicalOrder(currentOrder.id, recoveredOrder);
      if (!recRes.ok) {
        return Response.json({ ok: false, error: `Order recovery save failed: ${recRes.error}` }, { status: 502 });
      }
      orders[idx] = recoveredOrder;
      await syncReferralOnOrderStatus({
        orderId: currentOrder.id,
        newStatus: "Delivered",
        deliveredJars: Number(currentOrder.jars || 1),
        actualAmountPayable: Number(currentOrder.amount || 0),
        paymentReceived: Number(body?.paymentReceived ?? 0),
      }).catch(() => null);

      logSecurityAudit("admin_delivery_recovered_khata_linked", {
        orderId: currentOrder.id,
        khataCustomerId: existingKhataCust.id,
        billTxId: billId,
      });

      return Response.json({
        ok: true,
        recovered: true,
        order: recoveredOrder,
        orders,
        customers: customersList,
      });
    }

    const result = applyDeliveryVerification({
      order: currentOrder,
      customers: customersList,
      payload: body,
    });
    if (!result.ok) {
      return Response.json({ ok: false, error: result.error }, { status: result.status });
    }

    orders[idx] = { ...result.updatedOrder, khataTxnId: result.billTxId };

    // Persist Khata first, then canonical Order; rollback Khata if Order save fails
    const khataRes = await saveAdminFieldToFirebase("khataCustomersJson", result.nextCustomers);
    if (!khataRes.ok) {
      return Response.json({ ok: false, error: `Khata save failed: ${khataRes.error}` }, { status: 502 });
    }
    const orderRes = await updateCanonicalOrder(currentOrder.id, orders[idx]);
    if (!orderRes.ok) {
      await saveAdminFieldToFirebase("khataCustomersJson", customersList);
      return Response.json(
        { ok: false, error: `Order save failed (Khata rolled back): ${orderRes.error}` },
        { status: 502 }
      );
    }

    await syncReferralOnOrderStatus({
      orderId: currentOrder.id,
      newStatus: "Delivered",
      deliveredJars: result.updatedOrder?.deliveryVerification?.deliveredJars ?? 0,
      actualAmountPayable: result.updatedOrder?.deliveryVerification?.actualAmountPayable ?? 0,
      paymentReceived: result.updatedOrder?.deliveryVerification?.paymentReceived ?? 0,
    }).catch(() => null);

    logSecurityAudit("admin_delivery_completed_khata_linked", {
      orderId: currentOrder.id,
      khataCustomerId: result.targetCustomerId,
      billTxId: result.billTxId,
    });

    return Response.json({
      ok: true,
      order: orders[idx],
      orders,
      customers: result.nextCustomers,
    });
  }

  if (action === "delete_order") {
    const delRes = await deleteCanonicalOrder(currentOrder.id);
    if (!delRes.ok) {
      return Response.json({ ok: false, error: delRes.error || "Failed to delete order" }, { status: 502 });
    }
    const nextOrders = orders.filter((o) => o.id !== currentOrder.id);
    await syncReferralOnOrderStatus({ orderId: currentOrder.id, newStatus: "Deleted" }).catch(() => null);
    logSecurityAudit("admin_order_deleted", { orderId: currentOrder.id });
    return Response.json({ ok: true, orders: nextOrders });
  }

  return Response.json({ ok: false, error: "Unsupported order action" }, { status: 400 });
}
