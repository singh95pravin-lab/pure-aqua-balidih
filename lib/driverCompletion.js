import { getAdminFirestore, formatFirestoreError } from "./firebaseAdmin";
import { cleanPhone10, getIstTodayIso, updateCanonicalOrder } from "./ordersStore";
import { syncReferralOnOrderStatus } from "./referrals";
import {
  fetchAuthorizedFirebaseSnapshot,
  saveAdminFieldToFirebase,
  invalidateFirebaseSnapshotCache,
} from "../app/api/admin/intelligence/tools";

function formatIstStamp() {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());
}

function cleanId(raw) {
  return String(raw || "").trim().replace(/^#/, "").toUpperCase();
}

export async function completeDriverStop({
  stopId,
  stopType = "order",
  jarsGiven = 0,
  emptyReturned = 0,
  damagedJars = 0,
  cashOrUpiReceived = 0,
  paymentMode = "Cash",
  area = "",
  customerName = "",
  role = "driver",
}) {
  const { ok, db, error } = getAdminFirestore();
  if (!ok || !db) {
    return { ok: false, status: 500, error: error || "Firestore unavailable" };
  }

  const rawStopId = String(stopId || "").trim();
  if (!rawStopId) {
    return { ok: false, status: 400, error: "stopId is required." };
  }

  const todayIso = getIstTodayIso();
  const nowIso = new Date().toISOString();
  const isDriver = role === "driver";
  const jarsOut = Math.max(0, Number(jarsGiven) || 0);
  const emptyIn = Math.max(0, Number(emptyReturned) || 0);
  const damaged = Math.max(0, Number(damagedJars) || 0);
  const paidAmt = Math.max(0, Number(cashOrUpiReceived) || 0);
  const modeClean = String(paymentMode || "Cash").trim() || "Cash";

  try {
    const dispatchDocId = `DSP-DRV-${todayIso}`;
    const dispatchRef = db.collection("daily_dispatches").doc(dispatchDocId);
    const dispatchSnap = await dispatchRef.get();
    const dispatchData = dispatchSnap.exists ? dispatchSnap.data() || {} : {};
    const existingStopRecords =
      dispatchData.stopRecords && typeof dispatchData.stopRecords === "object"
        ? dispatchData.stopRecords
        : {};
    const existingSubmittedIds = Array.isArray(dispatchData.submittedStopIds)
      ? dispatchData.submittedStopIds
      : [];

    const existingStopRecord = existingStopRecords[rawStopId] || null;
    if (
      isDriver &&
      (existingStopRecord?.driverLocked || existingSubmittedIds.includes(rawStopId))
    ) {
      return {
        ok: false,
        status: 403,
        error: "Submitted entries are locked. Only Owner can edit.",
      };
    }

    let orderResult = null;
    let khataSynced = false;

    if (stopType === "order") {
      const orderId = cleanId(rawStopId);
      const orderRef = db.collection("orders").doc(orderId);
      const orderSnap = await orderRef.get();
      if (!orderSnap.exists) {
        return { ok: false, status: 404, error: `Order #${orderId} not found.` };
      }

      const orderData = orderSnap.data() || {};
      if (
        isDriver &&
        (orderData.driverLocked === true ||
          orderData.status === "Delivered" ||
          Boolean(orderData.driverCompleted))
      ) {
        return {
          ok: false,
          status: 403,
          error: "Submitted entries are locked. Only Owner can edit.",
        };
      }

      const orderTotal = Math.max(
        0,
        Number(orderData.amount || 0) || jarsOut * (Number(orderData.pricePerJar || 20) || 20)
      );
      const remainingDue = Math.max(0, orderTotal - paidAmt);
      const paymentStatus =
        remainingDue <= 0 ? "Paid" : paidAmt > 0 ? "Partial" : "Udhaar";

      const driverCompleted = {
        jarsGiven: jarsOut,
        emptyReturned: emptyIn,
        damagedJars: damaged,
        cashOrUpiReceived: paidAmt,
        paymentMode: modeClean,
        completedAt: nowIso,
        submittedBy: isDriver ? "driver" : "owner",
        driverLocked: isDriver,
      };

      const prevHistory = Array.isArray(orderData.statusHistory)
        ? orderData.statusHistory
        : [];
      const nextHistory = [
        ...prevHistory,
        {
          status: "Delivered",
          at: nowIso,
          by: isDriver ? "driver" : "owner",
        },
      ];

      let khataTxId = orderData.khataTxId || `ORD-${orderId}`;
      let khataCustomerId = orderData.khataCustomerId || "";

      // Idempotent Khata sync
      try {
        const snapshot = await fetchAuthorizedFirebaseSnapshot({ bypassCache: true });
        const rawKhata = snapshot?.khataCustomersJson;
        let customers = [];
        if (Array.isArray(rawKhata)) {
          customers = rawKhata;
        } else if (typeof rawKhata === "string" && rawKhata.trim()) {
          const parsed = JSON.parse(rawKhata);
          if (Array.isArray(parsed)) customers = parsed;
        }

        const phone10 = cleanPhone10(orderData.phone);
        let custIdx = customers.findIndex(
          (c) => phone10 && cleanPhone10(c.phone) === phone10
        );
        if (custIdx === -1) {
          const newCust = {
            id: `CUST-${Date.now()}`,
            name: String(orderData.customerName || customerName || "Customer").trim(),
            phone: phone10 || String(orderData.phone || "").trim(),
            area: String(orderData.area || area || "").trim(),
            totalBilled: 0,
            totalPaid: 0,
            balance: 0,
            jarsHeld: 0,
            transactions: [],
            createdAtIso: nowIso,
          };
          customers.push(newCust);
          custIdx = customers.length - 1;
        }

        const cust = { ...customers[custIdx] };
        const txs = Array.isArray(cust.transactions) ? [...cust.transactions] : [];
        const billTxId = `ORD-${orderId}`;
        const payTxId = `ORD-PAY-${orderId}`;

        const hasBill = txs.some((t) => t.id === billTxId || t.orderId === orderId);
        let changed = false;

        if (!hasBill) {
          txs.unshift({
            id: billTxId,
            orderId,
            type: "bill",
            amount: orderTotal,
            jarsGiven: jarsOut,
            emptyReturned: emptyIn,
            note: `Website Order #${orderId} (${isDriver ? "Driver" : "Owner"} Delivery)`,
            date: formatIstStamp(),
            isoDate: todayIso,
            createdAtIso: nowIso,
            submittedBy: isDriver ? "driver" : "owner",
            driverLocked: isDriver,
          });
          cust.totalBilled = Number(cust.totalBilled || 0) + orderTotal;
          cust.jarsHeld = Math.max(
            0,
            Number(cust.jarsHeld || 0) + jarsOut - emptyIn
          );
          changed = true;
        }

        if (paidAmt > 0 && !txs.some((t) => t.id === payTxId)) {
          txs.unshift({
            id: payTxId,
            orderId,
            type: "payment",
            amount: paidAmt,
            mode: modeClean,
            note: `Order #${orderId} Payment (${modeClean})`,
            date: formatIstStamp(),
            isoDate: todayIso,
            createdAtIso: nowIso,
            submittedBy: isDriver ? "driver" : "owner",
            driverLocked: isDriver,
          });
          cust.totalPaid = Number(cust.totalPaid || 0) + paidAmt;
          changed = true;
        }

        if (changed) {
          cust.transactions = txs;
          cust.balance = Math.max(
            0,
            Number(cust.totalBilled || 0) - Number(cust.totalPaid || 0)
          );
          customers[custIdx] = cust;
          await saveAdminFieldToFirebase(
            "khataCustomersJson",
            JSON.stringify(customers)
          );
        }
        khataTxId = billTxId;
        khataCustomerId = cust.id || "";
        khataSynced = true;
      } catch (khataErr) {
        console.error("[DRIVER_KHATA_SYNC_NON_FATAL]", khataErr);
      }

      orderResult = await updateCanonicalOrder(orderId, {
        status: "Delivered",
        deliveredBy: isDriver ? "driver" : "owner",
        submittedBy: isDriver ? "driver" : "owner",
        submittedAt: nowIso,
        deliveredAt: nowIso,
        deliveredJars: jarsOut,
        emptyReturned: emptyIn,
        damagedJars: damaged,
        paymentReceived: paidAmt,
        paymentMethod: modeClean,
        remainingDue,
        paymentStatus,
        driverLocked: isDriver ? true : Boolean(orderData.driverLocked),
        driverCompleted,
        statusHistory: nextHistory,
        khataLinked: khataSynced || Boolean(orderData.khataLinked),
        khataTxId,
        khataCustomerId,
      });

      try {
        await syncReferralOnOrderStatus({
          orderId,
          newStatus: "Delivered",
          deliveredJars: jarsOut,
          actualAmountPayable: orderTotal,
          paymentReceived: paidAmt,
        });
      } catch (refErr) {
        console.error("[DRIVER_REFERRAL_SYNC_NON_FATAL]", refErr);
      }
    } else if (stopType === "parents_plan" || stopType === "parent_plan") {
      const planRef = db.collection("parent_plans").doc(rawStopId);
      const planSnap = await planRef.get();
      if (planSnap.exists) {
        const planData = planSnap.data() || {};
        if (
          isDriver &&
          planData.driverLocked === true &&
          (String(planData.lastDriverCompletedIso || "") === todayIso ||
            String(planData.lastDeliveredDate || "") === todayIso)
        ) {
          return {
            ok: false,
            status: 403,
            error: "Submitted entries are locked. Only Owner can edit.",
          };
        }
        await planRef.set(
          {
            lastDeliveredAt: nowIso,
            lastDeliveredDate: todayIso,
            lastDriverCompletedIso: todayIso,
            driverLocked: isDriver ? true : Boolean(planData.driverLocked),
            driverCompleted: {
              jarsGiven: jarsOut,
              emptyReturned: emptyIn,
              damagedJars: damaged,
              cashOrUpiReceived: paidAmt,
              paymentMode: modeClean,
              completedAt: nowIso,
              submittedBy: isDriver ? "driver" : "owner",
              driverLocked: isDriver,
            },
          },
          { merge: true }
        );
      }
    }

    const stopRecord = {
      stopId: rawStopId,
      stopType,
      customerName: String(customerName || "").trim(),
      area: String(area || "").trim(),
      jarsGiven: jarsOut,
      emptyReturned: emptyIn,
      damagedJars: damaged,
      cashOrUpiReceived: paidAmt,
      paymentMode: modeClean,
      submittedBy: isDriver ? "driver" : "owner",
      submittedAt: nowIso,
      driverLocked: isDriver,
    };

    const nextStopRecords = {
      ...existingStopRecords,
      [rawStopId]: stopRecord,
    };
    const nextSubmittedIds = Array.from(
      new Set([...existingSubmittedIds, rawStopId])
    );

    const allRecords = Object.values(nextStopRecords);
    const totalJarsOut = allRecords.reduce(
      (s, r) => s + (Number(r?.jarsGiven) || 0),
      0
    );
    const totalEmptyIn = allRecords.reduce(
      (s, r) => s + (Number(r?.emptyReturned) || 0),
      0
    );
    const totalDamaged = allRecords.reduce(
      (s, r) => s + (Number(r?.damagedJars) || 0),
      0
    );
    const totalCashCollected = allRecords.reduce(
      (s, r) => s + (Number(r?.cashOrUpiReceived) || 0),
      0
    );

    await dispatchRef.set(
      {
        id: dispatchDocId,
        isoDate: todayIso,
        driverLocked: isDriver ? true : Boolean(dispatchData.driverLocked),
        submittedStopIds: nextSubmittedIds,
        stopRecords: nextStopRecords,
        totalJarsOut,
        totalEmptyIn,
        totalDamaged,
        totalCashCollected,
        updatedAtIso: nowIso,
      },
      { merge: true }
    );

    invalidateFirebaseSnapshotCache();

    return {
      ok: true,
      status: 200,
      stopId: rawStopId,
      stopType,
      driverLocked: isDriver,
      order: orderResult?.order || null,
      khataSynced,
      stopRecord,
    };
  } catch (err) {
    console.error("[COMPLETE_DRIVER_STOP_ERROR]", err);
    return {
      ok: false,
      status: 500,
      error: formatFirestoreError(err, "Failed to complete driver stop."),
    };
  }
}
