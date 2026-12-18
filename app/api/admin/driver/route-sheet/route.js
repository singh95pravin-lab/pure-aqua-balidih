import { verifyDriverOrOwnerRequest } from "../../_auth.js";
import { getIstTodayIso, listCanonicalOrders } from "../../../../../lib/ordersStore.js";
import { fetchAuthorizedFirebaseSnapshot } from "../../intelligence/tools.js";

export const dynamic = "force-dynamic";

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

const ACTIVE_ORDER_STATUSES = new Set([
  "New",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "pending_call",
  "ready_tempo",
]);

export async function GET(request) {
  const session = verifyDriverOrOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const [snap, ordersRes] = await Promise.all([
    fetchAuthorizedFirebaseSnapshot({ bypassCache: true }),
    listCanonicalOrders(),
  ]);
  if (!snap.ok && !ordersRes.ok) {
    return Response.json({ ok: false, error: snap.error || ordersRes.error || "Unable to load route sheet." }, { status: 502 });
  }

  const todayIso = getIstTodayIso();
  const skipMap = new Map();
  (snap.skipDeliveries || []).forEach((s) => {
    const p = cleanPhone10(s.phone);
    if (p) skipMap.set(p, s.reason || "Skipped today");
  });

  const stops = [];
  const activeOrders = ordersRes.ok ? ordersRes.orders : snap.websiteOrders || [];

  activeOrders.forEach((o) => {
    if (!ACTIVE_ORDER_STATUSES.has(String(o.status || "New"))) return;
    const phone = cleanPhone10(o.phone);
    stops.push({
      stopId: o.id,
      stopType: "order",
      customerName: o.customerName || "Customer",
      area: o.address || "Balidih",
      landmark: o.landmark || "",
      phone,
      jars: Number(o.jars || 1),
      gpsLink: o.gpsLink || "",
      status: o.status || "New",
      isSkippedToday: skipMap.has(phone),
      skipReason: skipMap.get(phone) || "",
      driverCompleted: o.driverCompleted || null,
    });
  });

  (snap.parentPlans || []).forEach((p) => {
    const phone = cleanPhone10(p.parentPhone);
    stops.push({
      stopId: p.id,
      stopType: "parents_plan",
      customerName: p.parentName || "Parents Plan",
      area: p.parentAddress || "Balidih",
      landmark: `Parents Plan (${p.jarsPerMonth || 15}/mo)`,
      phone,
      jars: 1,
      gpsLink: "",
      status: "Regular Plan",
      isSkippedToday: skipMap.has(phone),
      skipReason: skipMap.get(phone) || "",
      driverCompleted: p.lastDriverCompletedIso === todayIso ? p.driverCompleted : null,
    });
  });

  const groupedMap = new Map();
  stops.forEach((st) => {
    const mohalla = String(st.area || "Balidih").split(",")[0].trim() || "Balidih";
    if (!groupedMap.has(mohalla)) groupedMap.set(mohalla, []);
    groupedMap.get(mohalla).push(st);
  });

  const groups = Array.from(groupedMap.entries()).map(([mohalla, items]) => ({
    mohalla,
    stops: items,
  }));

  return Response.json(
    {
      ok: true,
      todayIso,
      totalStops: stops.length,
      skippedCount: stops.filter((s) => s.isSkippedToday).length,
      groups,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
