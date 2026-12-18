import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

let cachedInitError = null;

function parseServiceAccount() {
  const raw = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!raw) {
    return { ok: false, error: "FIREBASE_SERVICE_ACCOUNT_JSON is not configured on the server." };
  }
  try {
    const jsonText = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const parsed = JSON.parse(jsonText);
    if (!parsed?.project_id || !parsed?.client_email || !parsed?.private_key) {
      return { ok: false, error: "FIREBASE_SERVICE_ACCOUNT_JSON is missing required service account fields." };
    }
    return { ok: true, credentials: parsed };
  } catch {
    return { ok: false, error: "FIREBASE_SERVICE_ACCOUNT_JSON contains invalid JSON." };
  }
}

export function getAdminFirestore() {
  if (getApps().length > 0) {
    return { ok: true, configured: true, db: getFirestore(getApps()[0]) };
  }
  if (cachedInitError) {
    return { ok: false, configured: false, error: cachedInitError };
  }

  const parsed = parseServiceAccount();
  if (!parsed.ok) {
    return { ok: false, configured: false, error: parsed.error };
  }

  try {
    const app = initializeApp({
      credential: cert(parsed.credentials),
      projectId: parsed.credentials.project_id,
    });
    return { ok: true, configured: true, db: getFirestore(app) };
  } catch (err) {
    cachedInitError = err?.message || "Failed to initialize Firebase Admin SDK.";
    return { ok: false, configured: false, error: cachedInitError };
  }
}
