"use client";

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBzz97oGxIOQAb3wKWUnqgEoTYVfQjr-sc",
  authDomain: "pure-aqua-balidih.firebaseapp.com",
  projectId: "pure-aqua-balidih",
  storageBucket: "pure-aqua-balidih.firebasestorage.app",
  messagingSenderId: "234696357366",
  appId: "1:234696357366:web:db5780c5f0b832ec8e83d7",
};

const DOC_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/settings/liveStatus`;

function safeJsonParse(raw, fallback = null) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function fetchFirebaseAdminSnapshot() {
  try {
    const res = await fetch(`${DOC_URL}?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`, {
      method: "GET",
      cache: "no-store",
    });

    if (res.status === 404) {
      return { ok: true, empty: true, khataCustomers: null, dailyDispatches: null, siteSettings: null };
    }
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }

    const doc = await res.json();
    const fields = doc?.fields || {};
    const khataCustomers = safeJsonParse(fields.khataCustomersJson?.stringValue, null);
    const dailyDispatches = safeJsonParse(fields.dailyDispatchesJson?.stringValue, null);
    const siteSettings = safeJsonParse(fields.siteSettingsJson?.stringValue, null);

    return {
      ok: true,
      empty: false,
      khataCustomers: Array.isArray(khataCustomers) ? khataCustomers : null,
      dailyDispatches: Array.isArray(dailyDispatches) ? dailyDispatches : null,
      siteSettings: siteSettings && typeof siteSettings === "object" ? siteSettings : null,
      updatedAt: fields.adminUpdatedAt?.stringValue || "",
    };
  } catch (err) {
    return { ok: false, error: err?.message || "Network error" };
  }
}

export async function saveFirebaseAdminField(fieldName, value) {
  try {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    const nowIso = new Date().toISOString();
    const url =
      `${DOC_URL}?updateMask.fieldPaths=${encodeURIComponent(fieldName)}` +
      `&updateMask.fieldPaths=adminUpdatedAt&key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;

    const res = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          [fieldName]: { stringValue: serialized },
          adminUpdatedAt: { stringValue: nowIso },
        },
      }),
    });

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    return { ok: true, updatedAt: nowIso };
  } catch (err) {
    return { ok: false, error: err?.message || "Network error" };
  }
}
