import crypto from "crypto";

function getDemoSecret() {
  return process.env.DEMO_PAYMENT_SECRET || "pure_aqua_balidih_local_gateway_key_v1";
}

export function signDemoOrderToken(orderId, amountPaise) {
  return crypto
    .createHmac("sha256", getDemoSecret())
    .update(`${orderId}|${amountPaise}`)
    .digest("hex");
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const amountInr = Math.round(Number(body?.amountInr || 0));
  if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 500000) {
    return Response.json({ ok: false, error: "Valid payment amount (₹1 – ₹5,00,000) required" }, { status: 400 });
  }

  const amountPaise = amountInr * 100;
  const receipt = String(body?.receiptId || `PA-${Date.now()}`).slice(0, 38);
  const keyId = String(process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || "").trim();
  const hasRazorpay = Boolean(keyId && keySecret && !keyId.includes("XXXX"));

  if (hasRazorpay) {
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const resp = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt,
          notes: {
            customerName: String(body?.customerName || "").slice(0, 60),
            customerPhone: String(body?.customerPhone || "").slice(0, 20),
            source: "Pure Aqua Balidih",
          },
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !data?.id) {
        return Response.json(
          { ok: false, error: data?.error?.description || "Razorpay order creation failed" },
          { status: 502 }
        );
      }

      return Response.json({
        ok: true,
        gateway: "razorpay",
        keyId,
        orderId: data.id,
        amountPaise: data.amount,
        amountInr,
        currency: data.currency || "INR",
      });
    } catch (err) {
      return Response.json(
        { ok: false, error: err?.message || "Failed to connect to Razorpay gateway" },
        { status: 502 }
      );
    }
  }

  // Fallback Sandbox / UTR Verification Order (when Razorpay env keys are not yet configured)
  const orderId = `order_demo_${crypto.randomBytes(6).toString("hex")}`;
  const token = signDemoOrderToken(orderId, amountPaise);

  return Response.json({
    ok: true,
    gateway: "demo_utr",
    orderId,
    amountPaise,
    amountInr,
    currency: "INR",
    token,
  });
}
