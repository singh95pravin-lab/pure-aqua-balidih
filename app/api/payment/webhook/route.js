import crypto from "crypto";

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

  return Response.json({
    ok: true,
    receivedEvent: event?.event || "unknown",
    paymentId: event?.payload?.payment?.entity?.id || null,
  });
}
