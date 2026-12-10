/**
 * Vercel Serverless Function: /api/notify-owner
 * Sends instant background WhatsApp notifications to Owner Jeeshan Ali (+91 97980 93596)
 * whenever a customer submits an order or feedback on Pure Aqua Balidih.
 *
 * Configure in Vercel Project Environment Variables:
 *   CALLMEBOT_APIKEY   -> Free WhatsApp API key from CallMeBot for +919798093596
 *   OWNER_WEBHOOK_URL  -> Optional webhook URL (Make / Zapier / n8n / Custom WhatsApp API)
 */

const OWNER_PHONE = '919798093596';

function formatMessage(type, payload) {
  if (type === 'feedback') {
    return [
      `⭐ *Pure Aqua Balidih — New Customer Feedback*`,
      `Rating: ${payload.rating}/5`,
      `Name: ${payload.name}`,
      `Area: ${payload.colony}`,
      `Service: ${payload.service}`,
      `Review: "${payload.message}"`
    ].join('\n');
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
    `GPS Map: ${payload.gpsLink}`
  ].join('\n');
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }));
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (_) {
      body = null;
    }
  }

  if (!body || !body.payload) {
    res.statusCode = 400;
    res.end(JSON.stringify({ ok: false, error: 'Missing order or feedback payload' }));
    return;
  }

  const text = formatMessage(body.type || 'order', body.payload);
  const callmebotKey = process.env.CALLMEBOT_APIKEY;
  const webhookUrl = process.env.OWNER_WEBHOOK_URL;
  const deliveries = [];

  try {
    if (callmebotKey) {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${OWNER_PHONE}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(callmebotKey)}`;
      const resp = await fetch(url);
      deliveries.push({ channel: 'callmebot', ok: resp.ok, status: resp.status });
    }

    if (webhookUrl) {
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerPhone: `+${OWNER_PHONE}`,
          type: body.type || 'order',
          message: text,
          payload: body.payload
        })
      });
      deliveries.push({ channel: 'webhook', ok: resp.ok, status: resp.status });
    }

    const backgroundSent = deliveries.some((d) => d.ok);
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        ok: true,
        backgroundSent,
        deliveries,
        reason: deliveries.length === 0 ? 'No background API key configured yet' : undefined
      })
    );
  } catch (err) {
    res.statusCode = 200;
    res.end(
      JSON.stringify({
        ok: true,
        backgroundSent: false,
        reason: err && err.message ? err.message : 'Notification dispatch failed'
      })
    );
  }
};
