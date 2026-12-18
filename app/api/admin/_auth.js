import crypto from "crypto";

export const SESSION_COOKIE_NAME = "pure_aqua_admin_session";
const SESSION_TTL_SEC = 8 * 60 * 60; // 8 hours

// Ephemeral fallback per server process if ADMIN_SESSION_SECRET is not set (never a static hardcoded string)
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

// Brute-force protection: max 5 failed attempts per 15 min per IP
const LOGIN_FAILURES = new Map();
const MAX_FAILS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

function getSessionSecret() {
  return String(process.env.ADMIN_SESSION_SECRET || "").trim() || EPHEMERAL_SECRET;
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

export function createSessionToken() {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    role: "owner",
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SEC,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return { token: `${encoded}.${sig}`, expiresAt: payload.exp * 1000 };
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
    if (payload?.role !== "owner" || typeof payload?.exp !== "number" || payload.exp <= nowSec) {
      return { valid: false };
    }
    return { valid: true, expiresAt: payload.exp * 1000 };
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
