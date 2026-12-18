import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const DEFAULT_PROJECT_ID = "pure-aqua-balidih";
const PERMISSION_DENIED_GUIDE =
  "Firestore rules locked hain (403 Permission Denied) — Vercel Env Variables mein FIREBASE_SERVICE_ACCOUNT_JSON paste karein.";

let cachedAdminInitError = null;
let cachedRestClient = null;

function encodeSegment(segment) {
  return encodeURIComponent(String(segment || ""));
}

function escapeFieldPath(key) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? key : `\`${String(key).replace(/`/g, "\\`")}\``;
}

export function isPermissionDeniedError(err) {
  if (!err) return false;
  if (err.status === 403 || err.code === 403 || err.code === 7 || err.code === "permission-denied") {
    return true;
  }
  const msg = String(err.message || err).toLowerCase();
  return msg.includes("permission_denied") || msg.includes("permission denied") || msg.includes("missing or insufficient permissions");
}

export function formatFirestoreError(err, fallback = "Firestore operation failed.") {
  if (isPermissionDeniedError(err)) {
    return PERMISSION_DENIED_GUIDE;
  }
  return err?.message || fallback;
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return { nullValue: null };
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.filter((item) => item !== undefined).map((item) => toFirestoreValue(item)),
      },
    };
  }
  if (typeof val === "object") {
    return { mapValue: { fields: toFirestoreFields(val) } };
  }
  return { stringValue: String(val) };
}

function toFirestoreFields(obj) {
  const fields = {};
  if (!obj || typeof obj !== "object") return fields;
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    fields[k] = toFirestoreValue(v);
  }
  return fields;
}

function fromFirestoreValue(val) {
  if (!val || typeof val !== "object") return null;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return String(val.stringValue);
  if ("timestampValue" in val) return String(val.timestampValue);
  if ("referenceValue" in val) return String(val.referenceValue);
  if ("bytesValue" in val) return String(val.bytesValue);
  if ("geoPointValue" in val) return val.geoPointValue;
  if ("arrayValue" in val) {
    const arr = val.arrayValue?.values;
    return Array.isArray(arr) ? arr.map((item) => fromFirestoreValue(item)) : [];
  }
  if ("mapValue" in val) {
    return fromFirestoreFields(val.mapValue?.fields || {});
  }
  return null;
}

function fromFirestoreFields(fields) {
  const out = {};
  if (!fields || typeof fields !== "object") return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = fromFirestoreValue(v);
  }
  return out;
}

function extractDocId(docName = "") {
  const parts = String(docName).split("/");
  return decodeURIComponent(parts[parts.length - 1] || "");
}

function createRestFirestore() {
  const projectId = String(process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID).trim() || DEFAULT_PROJECT_ID;
  const apiKey = String(process.env.FIREBASE_API_KEY || "").trim();
  const baseRoot = `https://firestore.googleapis.com/v1/projects/${encodeSegment(projectId)}/databases/(default)/documents`;
  const docResourcePrefix = `projects/${projectId}/databases/(default)/documents`;

  function buildUrl(path, params = []) {
    const qs = new URLSearchParams();
    if (apiKey) qs.set("key", apiKey);
    for (const [k, v] of params) {
      if (v !== undefined && v !== null) qs.append(k, String(v));
    }
    const query = qs.toString();
    return `${baseRoot}${path}${query ? `?${query}` : ""}`;
  }

  async function restFetch(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    if (res.status === 404) {
      return { notFound: true, status: 404, json: null };
    }

    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      const apiErr = json?.error || {};
      const err = new Error(
        res.status === 403 ? PERMISSION_DENIED_GUIDE : apiErr.message || `Firestore REST error (${res.status})`
      );
      err.status = res.status;
      err.code = apiErr.status || res.status;
      throw err;
    }

    return { notFound: false, status: res.status, json };
  }

  function makeDocRef(collectionName, docId) {
    const safeCol = String(collectionName || "").trim();
    const safeId = String(docId || "").trim();
    const resourceName = `${docResourcePrefix}/${safeCol}/${safeId}`;
    const docPath = `/${encodeSegment(safeCol)}/${encodeSegment(safeId)}`;

    return {
      id: safeId,
      path: `${safeCol}/${safeId}`,
      _collection: safeCol,
      _docId: safeId,
      _resourceName: resourceName,

      async get() {
        const res = await restFetch(buildUrl(docPath), { method: "GET" });
        if (res.notFound || !res.json) {
          return {
            id: safeId,
            exists: false,
            ref: this,
            data: () => undefined,
          };
        }
        const parsed = fromFirestoreFields(res.json.fields || {});
        return {
          id: safeId,
          exists: true,
          ref: this,
          data: () => parsed,
        };
      },

      async set(data, options = {}) {
        const cleanData = data && typeof data === "object" ? data : {};
        const params = [];
        if (options?.merge) {
          for (const key of Object.keys(cleanData)) {
            if (cleanData[key] !== undefined) {
              params.push(["updateMask.fieldPaths", escapeFieldPath(key)]);
            }
          }
          if (params.length === 0) return;
        }
        await restFetch(buildUrl(docPath, params), {
          method: "PATCH",
          body: JSON.stringify({ fields: toFirestoreFields(cleanData) }),
        });
      },

      async update(data) {
        const cleanData = data && typeof data === "object" ? data : {};
        const params = [["currentDocument.exists", "true"]];
        for (const key of Object.keys(cleanData)) {
          if (cleanData[key] !== undefined) {
            params.push(["updateMask.fieldPaths", escapeFieldPath(key)]);
          }
        }
        await restFetch(buildUrl(docPath, params), {
          method: "PATCH",
          body: JSON.stringify({ fields: toFirestoreFields(cleanData) }),
        });
      },

      async delete() {
        await restFetch(buildUrl(docPath), { method: "DELETE" });
      },
    };
  }

  return {
    collection(collectionName) {
      const safeCol = String(collectionName || "").trim();
      const colPath = `/${encodeSegment(safeCol)}`;
      return {
        id: safeCol,
        doc(docId) {
          return makeDocRef(safeCol, docId);
        },
        async get() {
          const docs = [];
          let pageToken = "";
          do {
            const params = [["pageSize", "300"]];
            if (pageToken) params.push(["pageToken", pageToken]);
            const res = await restFetch(buildUrl(colPath, params), { method: "GET" });
            if (res.notFound || !res.json) break;
            const list = Array.isArray(res.json.documents) ? res.json.documents : [];
            for (const rawDoc of list) {
              const id = extractDocId(rawDoc.name);
              const parsed = fromFirestoreFields(rawDoc.fields || {});
              const ref = makeDocRef(safeCol, id);
              docs.push({
                id,
                exists: true,
                ref,
                data: () => parsed,
              });
            }
            pageToken = res.json.nextPageToken || "";
          } while (pageToken);

          return {
            docs,
            empty: docs.length === 0,
            size: docs.length,
          };
        },
      };
    },

    batch() {
      const writes = [];
      return {
        set(ref, data, options = {}) {
          const cleanData = data && typeof data === "object" ? data : {};
          const write = {
            update: {
              name: ref._resourceName,
              fields: toFirestoreFields(cleanData),
            },
          };
          if (options?.merge) {
            const fieldPaths = Object.keys(cleanData)
              .filter((k) => cleanData[k] !== undefined)
              .map((k) => escapeFieldPath(k));
            if (fieldPaths.length === 0) return;
            write.updateMask = { fieldPaths };
          }
          writes.push(write);
        },
        update(ref, data) {
          const cleanData = data && typeof data === "object" ? data : {};
          const fieldPaths = Object.keys(cleanData)
            .filter((k) => cleanData[k] !== undefined)
            .map((k) => escapeFieldPath(k));
          writes.push({
            update: {
              name: ref._resourceName,
              fields: toFirestoreFields(cleanData),
            },
            updateMask: { fieldPaths },
            currentDocument: { exists: true },
          });
        },
        delete(ref) {
          writes.push({ delete: ref._resourceName });
        },
        async commit() {
          if (writes.length === 0) return;
          await restFetch(buildUrl(":commit"), {
            method: "POST",
            body: JSON.stringify({ writes }),
          });
        },
      };
    },
  };
}

function parseServiceAccount() {
  const raw = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "").trim();
  if (!raw) {
    return { configured: false };
  }
  try {
    const jsonText = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const parsed = JSON.parse(jsonText);
    if (typeof parsed?.private_key === "string") {
      parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
    }
    if (!parsed?.project_id || !parsed?.client_email || !parsed?.private_key) {
      return { configured: true, ok: false, error: "FIREBASE_SERVICE_ACCOUNT_JSON is missing required service account fields." };
    }
    return { configured: true, ok: true, credentials: parsed };
  } catch {
    return { configured: true, ok: false, error: "FIREBASE_SERVICE_ACCOUNT_JSON contains invalid JSON." };
  }
}

export function getAdminFirestore() {
  // Mode 1: Preferred Firebase Admin SDK when FIREBASE_SERVICE_ACCOUNT_JSON is configured
  if (getApps().length > 0) {
    return { ok: true, configured: true, mode: "admin", db: getFirestore(getApps()[0]) };
  }

  const parsed = parseServiceAccount();
  if (parsed.configured) {
    if (parsed.ok && !cachedAdminInitError) {
      try {
        const app = initializeApp({
          credential: cert(parsed.credentials),
          projectId: parsed.credentials.project_id,
        });
        return { ok: true, configured: true, mode: "admin", db: getFirestore(app) };
      } catch (err) {
        cachedAdminInitError = err?.message || "Failed to initialize Firebase Admin SDK.";
      }
    }
  }

  // Mode 2: Automatic seamless fallback to server-side Firestore REST API
  if (!cachedRestClient) {
    cachedRestClient = createRestFirestore();
  }
  return { ok: true, configured: true, mode: "rest", db: cachedRestClient };
}
