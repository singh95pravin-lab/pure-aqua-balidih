import {
  buildClearDriverCookieHeader,
  buildDriverCookieHeader,
  checkDriverRateLimit,
  clearDriverFailedLogins,
  createDriverSessionToken,
  getDriverClientIp,
  recordDriverFailedLogin,
  verifyDriverPin,
  verifyDriverRequest,
} from "../_auth.js";

export async function GET(request) {
  const session = verifyDriverRequest(request);
  if (!session.valid) {
    return Response.json({ authenticated: false }, { status: 401 });
  }
  return Response.json({ authenticated: true, role: "driver", expiresAt: session.expiresAt });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const action = String(body?.action || "login");
  if (action === "logout") {
    return Response.json(
      { ok: true, authenticated: false },
      { headers: { "Set-Cookie": buildClearDriverCookieHeader() } }
    );
  }

  const ip = getDriverClientIp(request);
  const rate = checkDriverRateLimit(ip);
  if (!rate.allowed) {
    return Response.json(
      { ok: false, error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const check = verifyDriverPin(body?.pin);
  if (!check.configured) {
    return Response.json(
      {
        ok: false,
        error: "Driver authentication is not configured on the server. Set DRIVER_PIN in .env.local or Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  if (!check.valid) {
    recordDriverFailedLogin(ip);
    return Response.json({ ok: false, error: "Galat Driver PIN." }, { status: 401 });
  }

  clearDriverFailedLogins(ip);
  const { token, expiresAt } = createDriverSessionToken();
  return Response.json(
    { ok: true, authenticated: true, role: "driver", expiresAt },
    { headers: { "Set-Cookie": buildDriverCookieHeader(token) } }
  );
}
