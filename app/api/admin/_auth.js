import crypto from "node:crypto";
import { formatFirestoreError, getAdminFirestore } from "../../../lib/firebaseAdmin.js";

export const SESSION_COOKIE_NAME = "pure_aqua_admin_session";
const SESSION_TTL_SEC = 8 * 60 * 60; // 8 hours

// Ephemeral fallback per server process if ADMIN_SESSION_SECRET is not set
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

// Brute-force protection: max 5 failed attempts per 15 min per IP
const LOGIN_FAILURES = new Map();
const MAX_FAILS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

let securityConfigCache = { ts: 0, value: null };
const SECURITY_CACHE_TTL_MS = 60_000;

function getSessionSecret() {
  return String(process.env.ADMIN_SESSION_SECRET || "").trim() || EPHEMERAL_SECRET;
}

function getBoxKey() {
  const seed = String(
    process.env.ADMIN_SESSION_SECRET ||
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
      process.env.ADMIN_PIN ||
      EPHEMERAL_SECRET
  );
  return crypto.createHash("sha256").update(`${seed}|pure_aqua_driver_pin_box`).digest();
}

export function encryptDriverPin(plainPin) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getBoxKey(), iv);
  const enc = Buffer.concat([cipher.update(String(plainPin), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
}

export function decryptDriverPin(payload) {
  if (!payload || typeof payload !== "string") return "";
  try {
    const [ivB64, tagB64, encB64] = payload.split(".");
    if (!ivB64 || !tagB64 || !encB64) return "";
    const decipher = crypto.createDecipheriv("aes-256-gcm", getBoxKey(), Buffer.from(ivB64, "base64url"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const dec = Buffer.concat([decipher.update(Buffer.from(encB64, "base64url")), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return "";
  }
}

export function invalidateSecurityConfigCache() {
  securityConfigCache = { ts: 0, value: null };
}

export async function getSecurityConfigFromFirestore(options = {}) {
  const bypassCache = Boolean(options?.bypassCache);
  const now = Date.now();
  if (!bypassCache && securityConfigCache.value && now - securityConfigCache.ts < SECURITY_CACHE_TTL_MS) {
    return securityConfigCache.value;
  }
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) return null;
  try {
    const doc = await Promise.race([
      adminInit.db.collection("config").doc("security").get(),
      new Promise((resolve) => setTimeout(() => resolve(null), 4500)),
    ]);
    if (!doc) return securityConfigCache.value || null;
    const data = doc.exists ? doc.data() : null;
    securityConfigCache = { ts: now, value: data || {} };
    return securityConfigCache.value;
  } catch {
    return null;
  }
}

export async function saveSecurityConfigToFirestore(patch) {
  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return { ok: false, error: adminInit.error || "Firestore is not available." };
  }
  try {
    const nextPatch = {
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await adminInit.db.collection("config").doc("security").set(nextPatch, { merge: true });
    invalidateSecurityConfigCache();
    return { ok: true, updatedAt: nextPatch.updatedAt };
  } catch (err) {
    return { ok: false, error: formatFirestoreError(err, "Failed to save security config.") };
  }
}

export function getClientIp(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
}

export function checkLoginRateLimit(ip) {
  const now = Date.now();
  const record = LOGIN_FAILURES.get(ip);
  if (!record) return { allowed: true, retryAfterSec: 0 };
  const recent = record.filter((ts) => now - ts < LOCK_WINDOW_MS);
  if (recent.length === 0) {
    LOGIN_FAILURES.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }
  LOGIN_FAILURES.set(ip, recent);
  if (recent.length >= MAX_FAILS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((LOCK_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLogin(ip) {
  const now = Date.now();
  const recent = (LOGIN_FAILURES.get(ip) || []).filter((ts) => now - ts < LOCK_WINDOW_MS);
  recent.push(now);
  LOGIN_FAILURES.set(ip, recent);
}

export function clearFailedLogins(ip) {
  LOGIN_FAILURES.delete(ip);
}

function timingSafeMatch(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createSaltedPinHash(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(pin), salt, 32).toString("hex");
  return { salt, hash };
}

export function verifySaltedPin(pin, expectedHash, salt) {
  if (!expectedHash || !salt) return false;
  const candidate = crypto.scryptSync(String(pin), String(salt), 32).toString("hex");
  return timingSafeMatch(candidate, String(expectedHash));
}

export function verifyOwnerPin(candidatePin) {
  const pin = String(candidatePin || "").trim();
  const expectedHash = String(process.env.ADMIN_PIN_HASH || "").trim().toLowerCase();
  const expectedPlain = String(process.env.ADMIN_PIN || "").trim();

  if (!expectedHash && !expectedPlain) {
    return { configured: false, valid: false };
  }
  if (!pin || pin.length < 4 || pin.length > 32) {
    return { configured: true, valid: false };
  }
  if (expectedHash) {
    const candidateHash = crypto.createHash("sha256").update(pin).digest("hex");
    return { configured: true, valid: timingSafeMatch(candidateHash, expectedHash) };
  }
  return { configured: true, valid: timingSafeMatch(pin, expectedPlain) };
}

export async function verifyOwnerPinAsync(candidatePin) {
  const pin = String(candidatePin || "").trim();
  const sec = await getSecurityConfigFromFirestore();
  if (sec && sec.ownerPinHash && sec.ownerPinSalt) {
    if (!pin || pin.length < 4 || pin.length > 32) {
      return { configured: true, valid: false, source: "firestore" };
    }
    return {
      configured: true,
      valid: verifySaltedPin(pin, sec.ownerPinHash, sec.ownerPinSalt),
      source: "firestore",
    };
  }
  const envCheck = verifyOwnerPin(pin);
  return { ...envCheck, source: "env" };
}

export async function verifyDriverPinAsync(candidatePin) {
  const pin = String(candidatePin || "").trim();
  const sec = await getSecurityConfigFromFirestore();
  if (!sec || !sec.driverPinEnabled) {
    return { enabled: false, valid: false };
  }
  if (!pin || pin.length < 4 || pin.length > 32) {
    return { enabled: true, valid: false };
  }
  if (sec.driverPinHash && sec.driverPinSalt) {
    return {
      enabled: true,
      valid: verifySaltedPin(pin, sec.driverPinHash, sec.driverPinSalt),
    };
  }
  const envDriver = String(process.env.DRIVER_PIN || "").trim();
  if (envDriver) {
    return { enabled: true, valid: timingSafeMatch(pin, envDriver) };
  }
  return { enabled: true, valid: false };
}

export function createSessionToken(role = "owner") {
  const safeRole = role === "driver" ? "driver" : "owner";
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    role: safeRole,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SEC,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return { token: `${encoded}.${sig}`, role: safeRole, expiresAt: payload.exp * 1000 };
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  if (!timingSafeMatch(sig, expectedSig)) return { valid: false };

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      (payload?.role !== "owner" && payload?.role !== "driver") ||
      typeof payload?.exp !== "number" ||
      payload.exp <= nowSec
    ) {
      return { valid: false };
    }
    return { valid: true, role: payload.role, expiresAt: payload.exp * 1000 };
  } catch {
    return { valid: false };
  }
}

export function parseCookies(request) {
  const raw = request.headers.get("cookie") || "";
  const map = {};
  raw.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      map[k] = decodeURIComponent(v);
    }
  });
  return map;
}

export function verifyAdminRequest(request) {
  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  return verifySessionToken(token);
}

export function verifyOwnerRequest(request) {
  const session = verifyAdminRequest(request);
  if (!session.valid) {
    return { valid: false, status: 401, error: "Unauthorized" };
  }
  if (session.role !== "owner") {
    return { valid: false, status: 403, error: "Forbidden: Owner access required" };
  }
  return session;
}

export function verifyDriverOrOwnerRequest(request) {
  const session = verifyAdminRequest(request);
  if (!session.valid) {
    return { valid: false, status: 401, error: "Unauthorized" };
  }
  return session;
}

export function buildSessionCookieHeader(request, token, maxAgeSec = SESSION_TTL_SEC) {
  const proto = request.headers.get("x-forwarded-proto") || "";
  const host = request.headers.get("host") || "";
  const isLocalhost = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const isSecure = (process.env.NODE_ENV === "production" && !isLocalhost) || proto === "https";
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}${
    isSecure ? "; Secure" : ""
  }`;
}

export function logSecurityAudit(event, meta = {}) {
  console.info(
    JSON.stringify({
      ts: new Date().toISOString(),
      scope: "pure_aqua_admin_security",
      event,
      ...meta,
    })
  );
}
