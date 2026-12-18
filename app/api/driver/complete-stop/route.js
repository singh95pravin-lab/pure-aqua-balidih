import { verifyDriverRequest } from "../_auth.js";
import { getAdminFirestore } from "../../../../lib/firebaseAdmin.js";
import {
  fetchAuthorizedFirebaseSnapshot,
  getTodayIso,
  invalidateFirebaseSnapshotCache,
} from "../../admin/intelligence/tools.js";

export async function POST(request) {
  const session = verifyDriverRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const stopId = String(body?.stopId || "").trim();
  const stopType = String(body?.stopType || "order");
  const jarsGiven = Math.max(0, Math.round(Number(body?.jarsGiven || 0)));
  const emptyReturned = Math.max(0, Math.round(Number(body?.emptyReturned || 0)));
  const cashOrUpiReceived = Math.max(0, Math.round(Number(body?.cashOrUpiReceived || 0)));
  const paymentMode = String(body?.paymentMode || "Cash").trim().slice(0, 24);

  if (!stopId) {
    return Response.json({ ok: false, error: "stopId is required." }, { status: 400 });
  }

  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return Response.json({ ok: false, error: adminInit.error || "Database not configured" }, { status: 502 });
  }

  const db = adminInit.db;
  const todayIso = getTodayIso();
  const nowIso = new Date().toISOString();
  const completionRecord = {
    jarsGiven,
    emptyReturned,
    cashOrUpiReceived,
    paymentMode,
    completedBy: "driver",
    atIso: nowIso,
  };

  try {
    if (stopType === "order") {
      await db.collection("orders").doc(stopId).set(
        {
          status: "Out for Delivery",
          driverCompleted: completionRecord,
        },
        { merge: true }
      );
    } else if (stopType === "parents_plan") {
      await db.collection("parent_plans").doc(stopId).set(
        {
          lastDriverCompletedIso: todayIso,
          driverCompleted: completionRecord,
        },
        { merge: true }
      );
    }

    // Feed directly into today's Daily Dispatch Tally (DSP-DRV-YYYY-MM-DD)
    const dispatchId = `DSP-DRV-${todayIso}`;
    const snap = await fetchAuthorizedFirebaseSnapshot({ bypassCache: true });
    const existingDispatch = (snap.dispatches || []).find((d) => d.id === dispatchId);

    const prevOut = Number(existingDispatch?.totalJarsOut || 0);
    const prevRet = Number(existingDispatch?.emptyJarsReturned || 0);
    const prevCash = Number(existingDispatch?.cashCollected || 0);

    await db.collection("daily_dispatches").doc(dispatchId).set(
      {
        id: dispatchId,
        date: todayIso,
        driverName: "Tempo Driver Route",
        routeArea: String(body?.area || "Balidih Mohalla Route"),
        totalJarsOut: prevOut + jarsGiven,
        emptyJarsReturned: prevRet + emptyReturned,
        cashCollected: prevCash + cashOrUpiReceived,
        notes: `Auto-synced from /driver (${body?.customerName || stopId}: +${jarsGiven} jars, -${emptyReturned} empty, ₹${cashOrUpiReceived} ${paymentMode})`,
        updatedAtIso: nowIso,
      },
      { merge: true }
    );

    invalidateFirebaseSnapshotCache();
    return Response.json({
      ok: true,
      stopId,
      dispatchId,
      driverCompleted: completionRecord,
    });
  } catch (err) {
    return Response.json({ ok: false, error: err?.message || "Failed to save stop completion." }, { status: 502 });
  }
}
