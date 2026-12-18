import crypto from "node:crypto";

export const DRIVER_COOKIE_NAME = "pure_aqua_driver_session";
const DRIVER_TTL_SEC = 12 * 60 * 60; // 12 hours shift

const EPHEMERAL_DRIVER_SECRET = crypto.randomBytes(32).toString("hex");
const DRIVER_LOGIN_FAILURES = new Map();
const MAX_FAILS = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;

function getDriverSecret() {
  return String(process.env.DRIVER_SESSION_SECRET || "").trim() || EPHEMERAL_DRIVER_SECRET;
}

export function getDriverClientIp(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  return fwd.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
}

export function checkDriverRateLimit(ip) {
  const now = Date.now();
  const recent = (DRIVER_LOGIN_FAILURES.get(ip) || []).filter((ts) => now - ts < LOCK_WINDOW_MS);
  if (recent.length === 0) {
    DRIVER_LOGIN_FAILURES.delete(ip);
    return { allowed: true, retryAfterSec: 0 };
  }
  DRIVER_LOGIN_FAILURES.set(ip, recent);
  if (recent.length >= MAX_FAILS) {
    const retryAfterSec = Math.max(1, Math.ceil((LOCK_WINDOW_MS - (now - recent[0])) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordDriverFailedLogin(ip) {
  const now = Date.now();
  const recent = (DRIVER_LOGIN_FAILURES.get(ip) || []).filter((ts) => now - ts < LOCK_WINDOW_MS);
  recent.push(now);
  DRIVER_LOGIN_FAILURES.set(ip, recent);
}

export function clearDriverFailedLogins(ip) {
  DRIVER_LOGIN_FAILURES.delete(ip);
}

function timingSafeMatch(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyDriverPin(candidatePin) {
  const pin = String(candidatePin || "").trim();
  const expectedHash = String(process.env.DRIVER_PIN_HASH || "").trim().toLowerCase();
  const expectedPlain = String(process.env.DRIVER_PIN || "").trim();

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

export function createDriverSessionToken() {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    role: "driver",
    iat: nowSec,
    exp: nowSec + DRIVER_TTL_SEC,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getDriverSecret()).update(encoded).digest("base64url");
  return { token: `${encoded}.${sig}`, expiresAt: payload.exp * 1000 };
}

export function verifyDriverSessionToken(token) {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getDriverSecret()).update(encoded).digest("base64url");
  if (!timingSafeMatch(sig, expectedSig)) return { valid: false };

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload?.role !== "driver" || !payload?.exp || payload.exp < nowSec) {
      return { valid: false };
    }
    return { valid: true, expiresAt: payload.exp * 1000 };
  } catch {
    return { valid: false };
  }
}

export function parseDriverCookie(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === DRIVER_COOKIE_NAME) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return "";
}

export function verifyDriverRequest(request) {
  const token = parseDriverCookie(request);
  return verifyDriverSessionToken(token);
}

export function buildDriverCookieHeader(token, maxAgeSec = DRIVER_TTL_SEC) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${DRIVER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

export function buildClearDriverCookieHeader() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${DRIVER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
