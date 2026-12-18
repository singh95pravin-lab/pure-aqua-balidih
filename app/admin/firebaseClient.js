"use client";

// All admin Firebase reads & writes are proxied through the authenticated server API (/api/admin/data)
// so no database credentials or direct Firestore endpoints are exposed in admin client code.

export async function fetchFirebaseAdminSnapshot() {
  try {
    const res = await fetch("/api/admin/data", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }

    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      empty: Boolean(data?.empty),
      khataCustomers: Array.isArray(data?.khataCustomers) ? data.khataCustomers : null,
      archivedCustomers: Array.isArray(data?.archivedCustomers) ? data.archivedCustomers : null,
      dailyDispatches: Array.isArray(data?.dailyDispatches) ? data.dailyDispatches : null,
      skipDeliveries: Array.isArray(data?.skipDeliveries) ? data.skipDeliveries : [],
      siteSettings: data?.siteSettings && typeof data.siteSettings === "object" ? data.siteSettings : null,
      updatedAt: data?.updatedAt || "",
    };
  } catch (err) {
    return { ok: false, error: err?.message || "Network error" };
  }
}

export async function saveFirebaseAdminField(fieldName, value) {
  try {
    const res = await fetch("/api/admin/data", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fieldName, value }),
    });

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return { ok: Boolean(data?.ok), updatedAt: data?.updatedAt || "" };
  } catch (err) {
    return { ok: false, error: err?.message || "Network error" };
  }
}
