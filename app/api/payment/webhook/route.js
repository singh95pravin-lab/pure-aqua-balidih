import crypto from "crypto";
import { getAdminFirestore } from "../../../../lib/firebaseAdmin";
import { invalidateFirebaseSnapshotCache } from "../../admin/intelligence/tools";

export async function POST(request) {
  const secret = String(process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const rawBody = await request.text();

  if (!secret) {
    return Response.json({ ok: false, error: "Webhook secret not configured" }, { status: 501 });
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const bufA = Buffer.from(expected, "utf8");
  const bufB = Buffer.from(signature, "utf8");
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return Response.json({ ok: false, error: "Invalid webhook signature" }, { status: 400 });
  }

  let event = null;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return Response.json({ ok: false, error: "Malformed webhook JSON" }, { status: 400 });
  }

  const eventName = event?.event || "unknown";
  const paymentEntity = event?.payload?.payment?.entity || {};
  const paymentId = paymentEntity?.id || null;
  const orderId = paymentEntity?.notes?.receiptId || paymentEntity?.notes?.orderId || paymentEntity?.order_id || null;
  let orderUpdated = false;

  if (eventName === "payment.captured" && paymentId) {
    const adminInit = getAdminFirestore();
    if (adminInit.ok) {
      try {
        const db = adminInit.db;
        const ordersSnap = await db.collection("orders").get();
        const matchDoc = ordersSnap.docs.find((d) => {
          const o = d.data() || {};
          return (
            d.id === orderId ||
            o.id === orderId ||
            o.razorpayOrderId === paymentEntity?.order_id ||
            o.paymentId === paymentId
          );
        });
        if (matchDoc) {
          const existing = matchDoc.data() || {};
          await matchDoc.ref.set(
            {
              paymentStatus: "paid_verified",
              paymentId,
              verifiedBy: "razorpay_webhook",
              verifiedAt: new Date().toISOString(),
              statusHistory: [
                ...(Array.isArray(existing.statusHistory) ? existing.statusHistory : []),
                {
                  status: existing.status || "New",
                  at: new Date().toISOString(),
                  by: "razorpay_webhook",
                  note: `Payment captured (${paymentId})`,
                },
              ],
            },
            { merge: true }
          );
          invalidateFirebaseSnapshotCache();
          orderUpdated = true;

          // Trigger Owner WhatsApp/Webhook alert when payment.captured is verified
          const ownerPhone = String(process.env.OWNER_WHATSAPP || "919798093596").replace(/\D/g, "");
          const callmebotKey = String(process.env.CALLMEBOT_APIKEY || "").trim();
          const webhookUrl = String(process.env.OWNER_WEBHOOK_URL || "").trim();
          const alertText = `✅ Razorpay Payment Verified! Order #${existing.id || matchDoc.id} • ₹${existing.amount || 0} (${existing.customerName || "Customer"}) • ID: ${paymentId}`;
          if (callmebotKey) {
            fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(ownerPhone)}&text=${encodeURIComponent(alertText)}&apikey=${encodeURIComponent(callmebotKey)}`).catch(() => null);
          }
          if (webhookUrl) {
            fetch(webhookUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type: "payment_verified", orderId: existing.id || matchDoc.id, paymentId, text: alertText }),
            }).catch(() => null);
          }
        }
      } catch {
        // Non-fatal: webhook still acknowledges receipt
      }
    }
  }

  return Response.json({
    ok: true,
    receivedEvent: eventName,
    paymentId,
    orderUpdated,
  });
}
