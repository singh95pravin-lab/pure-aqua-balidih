import {
  createSaltedPinHash,
  decryptDriverPin,
  encryptDriverPin,
  getClientIp,
  getSecurityConfigFromFirestore,
  logSecurityAudit,
  saveSecurityConfigToFirestore,
  verifyDriverPinAsync,
  verifyOwnerPinAsync,
  verifyOwnerRequest,
  verifySaltedPin,
} from "../_auth";

export async function GET(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  const sec = (await getSecurityConfigFromFirestore({ bypassCache: true })) || {};
  const ownerSource = sec.ownerPinHash && sec.ownerPinSalt ? "firestore" : "env";
  const driverPinPlain = sec.driverPinEncrypted ? decryptDriverPin(sec.driverPinEncrypted) : "";

  return Response.json({
    ok: true,
    ownerSource,
    driverPinEnabled: Boolean(sec.driverPinEnabled),
    driverPinConfigured: Boolean(sec.driverPinHash && sec.driverPinSalt),
    driverPinPlain,
    updatedAt: sec.updatedAt || null,
  });
}

export async function POST(request) {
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

  const ip = getClientIp(request);
  const action = String(body?.action || "");

  if (action === "change_owner_pin") {
    const currentPin = String(body?.currentPin || "").trim();
    const newPin = String(body?.newPin || "").trim();
    const confirmPin = String(body?.confirmPin || "").trim();

    if (!/^\d{4,8}$/.test(newPin)) {
      return Response.json({ ok: false, error: "New Owner PIN 4 se 8 digits ka hona chahiye." }, { status: 400 });
    }
    if (newPin !== confirmPin) {
      return Response.json({ ok: false, error: "New PIN aur Confirm PIN match nahi kar rahe." }, { status: 400 });
    }

    const currentCheck = await verifyOwnerPinAsync(currentPin);
    if (!currentCheck.valid) {
      return Response.json({ ok: false, error: "Current Owner PIN galat hai." }, { status: 403 });
    }

    const sec = (await getSecurityConfigFromFirestore({ bypassCache: true })) || {};
    const driverConflict = await verifyDriverPinAsync(newPin);
    const driverHashConflict =
      sec.driverPinHash && sec.driverPinSalt && verifySaltedPin(newPin, sec.driverPinHash, sec.driverPinSalt);
    if ((driverConflict.enabled && driverConflict.valid) || driverHashConflict) {
      return Response.json(
        { ok: false, error: "Owner PIN aur Driver PIN same nahi ho sakte." },
        { status: 400 }
      );
    }

    const { salt, hash } = createSaltedPinHash(newPin);
    const saved = await saveSecurityConfigToFirestore({
      ownerPinHash: hash,
      ownerPinSalt: salt,
    });
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error }, { status: 502 });
    }

    logSecurityAudit("owner_pin_changed", { ip });
    return Response.json({ ok: true, ownerSource: "firestore", updatedAt: saved.updatedAt });
  }

  if (action === "update_driver_pin") {
    const driverPin = String(body?.driverPin || "").trim();
    const enabled = Boolean(body?.enabled);

    if (!/^\d{4,6}$/.test(driverPin)) {
      return Response.json({ ok: false, error: "Driver PIN 4 se 6 digits ka hona chahiye." }, { status: 400 });
    }

    const ownerConflict = await verifyOwnerPinAsync(driverPin);
    if (ownerConflict.valid) {
      return Response.json(
        { ok: false, error: "Driver PIN, Owner PIN se alag hona chahiye." },
        { status: 400 }
      );
    }

    const { salt, hash } = createSaltedPinHash(driverPin);
    const saved = await saveSecurityConfigToFirestore({
      driverPinEnabled: enabled,
      driverPinHash: hash,
      driverPinSalt: salt,
      driverPinEncrypted: encryptDriverPin(driverPin),
    });
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error }, { status: 502 });
    }

    logSecurityAudit("driver_pin_updated", { ip, enabled });
    return Response.json({
      ok: true,
      driverPinEnabled: enabled,
      driverPinPlain: driverPin,
      updatedAt: saved.updatedAt,
    });
  }

  if (action === "toggle_driver_access") {
    const enabled = Boolean(body?.enabled);
    const sec = (await getSecurityConfigFromFirestore()) || {};
    if (enabled && !(sec.driverPinHash && sec.driverPinSalt)) {
      return Response.json(
        { ok: false, error: "Pehle ek 4–6 digit Driver PIN set karein." },
        { status: 400 }
      );
    }
    const saved = await saveSecurityConfigToFirestore({ driverPinEnabled: enabled });
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error }, { status: 502 });
    }
    logSecurityAudit("driver_access_toggled", { ip, enabled });
    return Response.json({ ok: true, driverPinEnabled: enabled, updatedAt: saved.updatedAt });
  }

  if (action === "revoke_driver_pin") {
    const saved = await saveSecurityConfigToFirestore({
      driverPinEnabled: false,
      driverPinHash: "",
      driverPinSalt: "",
      driverPinEncrypted: "",
    });
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error }, { status: 502 });
    }
    logSecurityAudit("driver_pin_revoked", { ip });
    return Response.json({ ok: true, driverPinEnabled: false, driverPinPlain: "", updatedAt: saved.updatedAt });
  }

  return Response.json({ ok: false, error: "Unsupported security action." }, { status: 400 });
}
