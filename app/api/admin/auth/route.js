import {
  buildSessionCookieHeader,
  checkLoginRateLimit,
  clearFailedLogins,
  createSessionToken,
  getClientIp,
  getSecurityConfigFromFirestore,
  logSecurityAudit,
  recordFailedLogin,
  verifyAdminRequest,
  verifyDriverPinAsync,
  verifyOwnerPinAsync,
  verifyOwnerRequest,
} from "../_auth";

export async function GET(request) {
  const session = verifyAdminRequest(request);
  const envConfigured = Boolean(
    String(process.env.ADMIN_PIN_HASH || "").trim() || String(process.env.ADMIN_PIN || "").trim()
  );
  const sec = envConfigured ? null : await getSecurityConfigFromFirestore();
  const pinConfigured =
    envConfigured || Boolean(sec && sec.ownerPinHash && sec.ownerPinSalt);

  if (!session.valid) {
    return Response.json({ ok: true, authenticated: false, pinConfigured });
  }
  return Response.json({
    ok: true,
    authenticated: true,
    role: session.role,
    pinConfigured,
    expiresAt: session.expiresAt,
  });
}

export async function POST(request) {
  const ip = getClientIp(request);
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const action = String(body?.action || "login");

  if (action === "logout") {
    logSecurityAudit("admin_logout", { ip });
    return Response.json(
      { ok: true, authenticated: false },
      {
        headers: {
          "Set-Cookie": buildSessionCookieHeader(request, "", 0),
        },
      }
    );
  }

  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    logSecurityAudit("admin_rate_limited", { ip, action, retryAfterSec: limit.retryAfterSec });
    return Response.json(
      {
        ok: false,
        error: `Too many failed attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minute(s).`,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  if (action === "verify_pin") {
    const ownerSession = verifyOwnerRequest(request);
    if (!ownerSession.valid) {
      return Response.json({ ok: false, error: ownerSession.error }, { status: ownerSession.status });
    }
    const check = await verifyOwnerPinAsync(body?.pin);
    if (!check.configured) {
      return Response.json(
        { ok: false, error: "Server ADMIN_PIN is not configured." },
        { status: 503 }
      );
    }
    if (!check.valid) {
      recordFailedLogin(ip);
      logSecurityAudit("admin_sensitive_pin_failed", { ip });
      return Response.json({ ok: false, verified: false, error: "Invalid owner PIN." }, { status: 403 });
    }
    clearFailedLogins(ip);
    logSecurityAudit("admin_sensitive_pin_verified", { ip });
    return Response.json({ ok: true, verified: true });
  }

  // Dual-role Login: Owner PIN first, then Driver PIN (if enabled)
  const ownerCheck = await verifyOwnerPinAsync(body?.pin);
  if (ownerCheck.configured && ownerCheck.valid) {
    clearFailedLogins(ip);
    const { token, expiresAt } = createSessionToken("owner");
    logSecurityAudit("admin_login_success", { ip, role: "owner", source: ownerCheck.source });
    return Response.json(
      { ok: true, authenticated: true, role: "owner", expiresAt },
      { headers: { "Set-Cookie": buildSessionCookieHeader(request, token) } }
    );
  }

  const driverCheck = await verifyDriverPinAsync(body?.pin);
  if (driverCheck.enabled && driverCheck.valid) {
    clearFailedLogins(ip);
    const { token, expiresAt } = createSessionToken("driver");
    logSecurityAudit("admin_login_success", { ip, role: "driver" });
    return Response.json(
      { ok: true, authenticated: true, role: "driver", expiresAt },
      { headers: { "Set-Cookie": buildSessionCookieHeader(request, token) } }
    );
  }

  if (!ownerCheck.configured && !driverCheck.enabled) {
    return Response.json(
      {
        ok: false,
        error: "Admin authentication is not configured on the server. Set ADMIN_PIN in .env.local or Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  recordFailedLogin(ip);
  logSecurityAudit("admin_login_failed", { ip });
  return Response.json({ ok: false, error: "Galat PIN. Sahi Owner ya Driver PIN daalein." }, { status: 401 });
}
