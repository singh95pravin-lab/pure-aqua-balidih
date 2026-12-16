export async function GET() {
  const keyId = String(process.env.RAZORPAY_KEY_ID || "").trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || "").trim();
  const configured = Boolean(keyId && keySecret && !keyId.includes("XXXX"));
  const isLive = configured && keyId.startsWith("rzp_live_");

  return Response.json({
    ok: true,
    configured,
    mode: configured ? (isLive ? "razorpay_live" : "razorpay_test") : "demo_utr",
    keyPrefix: configured ? `${keyId.slice(0, 12)}...` : null,
  });
}
