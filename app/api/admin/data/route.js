import { logSecurityAudit, verifyOwnerRequest } from "../_auth";
import { listCanonicalOrders } from "../../../../lib/ordersStore.js";
import { fetchAuthorizedFirebaseSnapshot, saveAdminFieldToFirebase } from "../intelligence/tools";

export const dynamic = "force-dynamic";

const ALLOWED_FIELDS = new Set([
  "khataCustomersJson",
  "archivedCustomersJson",
  "dailyDispatchesJson",
  "websiteOrdersJson",
  "siteSettingsJson",
]);

export async function GET(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  const [snap, ordersRes] = await Promise.all([
    fetchAuthorizedFirebaseSnapshot({ bypassCache: true }),
    listCanonicalOrders(),
  ]);
  if (!snap.ok) {
    return Response.json({ ok: false, error: snap.error || "Firebase error" }, { status: 502 });
  }

  return Response.json(
    {
      ok: true,
      empty: snap.source === "firebase_empty",
      khataCustomers: snap.customers,
      archivedCustomers: snap.archivedCustomers || [],
      dailyDispatches: snap.dispatches,
      websiteOrders: ordersRes.ok ? ordersRes.orders : snap.websiteOrders || [],
      skipDeliveries: snap.skipDeliveries || [],
      siteSettings: snap.siteSettings,
      updatedAt: snap.updatedAt || "",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const fieldName = String(body?.fieldName || "").trim();
  if (!ALLOWED_FIELDS.has(fieldName)) {
    return Response.json({ ok: false, error: "Forbidden field name" }, { status: 403 });
  }

  if (body?.value === undefined) {
    return Response.json({ ok: false, error: "Missing value" }, { status: 400 });
  }

  const res = await saveAdminFieldToFirebase(fieldName, body.value);
  if (!res.ok) {
    return Response.json({ ok: false, error: res.error || "Failed to persist data" }, { status: 502 });
  }

  logSecurityAudit("admin_data_updated", { fieldName });
  return Response.json({ ok: true, updatedAt: res.updatedAt });
}
