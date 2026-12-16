import crypto from "crypto";
import { signDemoOrderToken } from "../create-order/route";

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

  // 2. Direct UPI QR 12-Digit UTR Reference Submission
  if (gateway === "utr") {
    const utr = String(body?.utrNumber || "").replace(/\D/g, "");
    if (!/^\d{12}$/.test(utr) || /^(\d)\1{11}$/.test(utr)) {
      return Response.json(
        { ok: false, verified: false, error: "Sahi 12-digit UPI Transaction / UTR Number daalein." },
        { status: 400 }
      );
    }

    return Response.json({
      ok: true,
      verified: false,
      isDemo: false,
      status: "utr_submitted",
      utrNumber: utr,
      paymentId: `UTR-${utr}`,
      method: "UPI QR (UTR Verification)",
      verifiedAt,
    });
  }

  // 3. Sandbox Demo Checkout Token Verification (when Razorpay keys aren't added yet)
  if (gateway === "demo_test") {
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
