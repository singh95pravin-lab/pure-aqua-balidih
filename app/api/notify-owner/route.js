import { saveWebsiteOrderToFirebase } from "../admin/intelligence/tools";

const OWNER_PHONE = "919798093596";

function formatMessage(type, payload) {
  if (type === "feedback") {
    return [
      `⭐ *Pure Aqua Balidih — New Customer Feedback*`,
      `Rating: ${payload.rating}/5`,
      `Name: ${payload.name}`,
      `Area: ${payload.colony}`,
      `Service: ${payload.service}`,
      `Review: "${payload.message}"`,
    ].join("\n");
  }
  return [
    `💧 *Pure Aqua Balidih — NEW ORDER ALERT*`,
    `Order ID: ${payload.id}`,
    `Status: Pending Call Confirmation`,
    `Name: ${payload.customerName}`,
    `Customer Phone: +91 ${payload.phone}`,
    `Mode: ${payload.modeLabel}`,
    `Jars: ${payload.jars} (20L)`,
    `Total Amount: Rs.${payload.amount}`,
    `Slot/Urgency: ${payload.slot}`,
    `Address: ${payload.address}`,
    `Landmark: ${payload.landmark}`,
    `GPS Map: ${payload.gpsLink}`,
  ].join("\n");
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body?.payload) {
    return Response.json(
      { ok: false, error: "Missing order or feedback payload" },
      { status: 400 },
    );
  }

  const type = body.type || "order";
  let firebaseSaved = null;
  if (type === "order") {
    firebaseSaved = await saveWebsiteOrderToFirebase(body.payload).catch((err) => ({
      ok: false,
      error: err?.message || "Order persistence failed",
    }));
  }

  const text = formatMessage(type, body.payload);
  const deliveries = [];
  try {
    if (process.env.CALLMEBOT_APIKEY) {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${OWNER_PHONE}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`;
      const response = await fetch(url);
      deliveries.push({ channel: "callmebot", ok: response.ok, status: response.status });
    }
    if (process.env.OWNER_WEBHOOK_URL) {
      const response = await fetch(process.env.OWNER_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerPhone: `+${OWNER_PHONE}`, type, message: text, payload: body.payload }),
      });
      deliveries.push({ channel: "webhook", ok: response.ok, status: response.status });
    }
    return Response.json({
      ok: true,
      orderSaved: Boolean(firebaseSaved?.ok),
      orderId: firebaseSaved?.order?.id || body.payload?.id || null,
      duplicate: Boolean(firebaseSaved?.duplicate),
      backgroundSent: deliveries.some((delivery) => delivery.ok),
      deliveries,
      ...(deliveries.length ? {} : { reason: "No background API key configured yet" }),
    });
  } catch (error) {
    return Response.json({ ok: true, backgroundSent: false, reason: error.message || "Notification dispatch failed" });
  }
}
