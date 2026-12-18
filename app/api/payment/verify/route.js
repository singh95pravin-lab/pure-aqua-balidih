import crypto from "crypto";
import { getAdminFirestore } from "../../../../lib/firebaseAdmin";
import { signDemoOrderToken } from "../create-order/route";

function isFakeSequentialOrRepeatedUtr(utr) {
  if (!/^\d{12}$/.test(utr)) return true;
  if (/^(\d)\1{11}$/.test(utr)) return true; // e.g. 111111111111, 000000000000
  if (/^(\d\d)\1{5}$/.test(utr)) return true; // e.g. 121212121212
  const asc = "0123456789012345678901";
  const desc = "9876543210987654321098";
  if (asc.includes(utr) || desc.includes(utr)) return true; // e.g. 123456789012, 987654321098
  return false;
}

function safeCompareHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, verified: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const gateway = String(body?.gateway || "");
  const verifiedAt = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  // 1. Live / Test Razorpay Cryptographic Signature Verification
  if (gateway === "razorpay") {
    const keyId = String(process.env.RAZORPAY_KEY_ID || "").trim();
    const keySecret = String(process.env.RAZORPAY_KEY_SECRET || "").trim();
    const orderId = String(body?.razorpay_order_id || "").trim();
    const paymentId = String(body?.razorpay_payment_id || "").trim();
    const signature = String(body?.razorpay_signature || "").trim();

    if (!keySecret || !orderId || !paymentId || !signature) {
      return Response.json(
        { ok: false, verified: false, error: "Incomplete Razorpay payment credentials" },
        { status: 400 }
      );
    }

    const expectedSig = crypto
      .createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    if (!safeCompareHex(expectedSig, signature)) {
      return Response.json(
        { ok: false, verified: false, error: "Security check failed: Invalid Razorpay signature!" },
        { status: 400 }
      );
    }

    // Confirm captured/authorized status directly from Razorpay API
    let methodLabel = "UPI / Online";
    if (keyId) {
      try {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const rzpResp = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
          headers: { Authorization: `Basic ${auth}` },
        });
        if (rzpResp.ok) {
          const pData = await rzpResp.json();
          if (pData?.status && pData.status !== "captured" && pData.status !== "authorized") {
            return Response.json(
              { ok: false, verified: false, error: `Payment status is ${pData.status}, not captured.` },
              { status: 400 }
            );
          }
          if (pData?.method) methodLabel = String(pData.method).toUpperCase();
        }
      } catch {
        // Signature already cryptographically verified above
      }
    }

    return Response.json({
      ok: true,
      verified: true,
      isDemo: false,
      status: "paid_verified",
      paymentId,
      orderId,
      method: methodLabel,
      verifiedAt,
    });
  }

  // 2. Direct UPI QR 12-Digit UTR Reference Submission (Strict Fraud + Duplicate Blocker)
  if (gateway === "utr") {
    const utr = String(body?.utrNumber || "").replace(/\D/g, "");
    const orderId = String(body?.orderId || "").trim().slice(0, 40) || `ORD-${Date.now()}`;
    const amount = Math.max(0, Math.round(Number(body?.amount || 0)));

    if (isFakeSequentialOrRepeatedUtr(utr)) {
      return Response.json(
        { ok: false, verified: false, error: "Sahi 12-digit UPI Transaction / UTR Number daalein (fake ya sequential number allowed nahi hai)." },
        { status: 400 }
      );
    }

    const adminInit = getAdminFirestore();
    if (adminInit.ok) {
      try {
        const db = adminInit.db;
        const utrRef = db.collection("used_utrs").doc(utr);
        const existingUtr = await utrRef.get();
        if (existingUtr.exists && existingUtr.data()?.status !== "rejected") {
          return Response.json(
            {
              ok: false,
              verified: false,
              error: "Ye UTR number pehle use ho chuka hai — naya valid UTR daalein.",
            },
            { status: 409 }
          );
        }

        await utrRef.set({
          utr,
          orderId,
          amount,
          status: "pending",
          submittedAt: new Date().toISOString(),
        });
      } catch (err) {
        return Response.json(
          { ok: false, verified: false, error: err?.message || "UTR verification storage error." },
          { status: 502 }
        );
      }
    }

    return Response.json({
      ok: true,
      verified: false,
      isDemo: false,
      status: "utr_pending_owner_check",
      utrNumber: utr,
      paymentId: `UTR-${utr}`,
      method: "UPI QR (Owner Verification Pending)",
      verifiedAt,
    });
  }

  // 3. Sandbox Demo Checkout Token Verification (blocked in production)
  if (gateway === "demo_test") {
    if (process.env.NODE_ENV === "production") {
      return Response.json(
        { ok: false, verified: false, error: "Test payment simulation is disabled in production." },
        { status: 403 }
      );
    }
    const orderId = String(body?.orderId || "").trim();
    const amountPaise = Math.round(Number(body?.amountPaise || 0));
    const token = String(body?.token || "").trim();
    const expectedToken = signDemoOrderToken(orderId, amountPaise);

    if (!orderId || !amountPaise || !safeCompareHex(expectedToken, token)) {
      return Response.json(
        { ok: false, verified: false, error: "Demo gateway token verification failed." },
        { status: 400 }
      );
    }

    return Response.json({
      ok: true,
      verified: true,
      isDemo: true,
      status: "paid_demo",
      paymentId: `pay_demo_${crypto.randomBytes(5).toString("hex")}`,
      orderId,
      method: "Sandbox UPI Test",
      verifiedAt,
    });
  }

  return Response.json({ ok: false, verified: false, error: "Unsupported payment gateway mode" }, { status: 400 });
}
