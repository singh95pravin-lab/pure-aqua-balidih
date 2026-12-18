import { logSecurityAudit, verifyOwnerRequest } from "../_auth.js";
import { formatFirestoreError, getAdminFirestore } from "../../../../lib/firebaseAdmin.js";
import { listAllReferralProfiles } from "../../../../lib/referrals.js";

function buildKpis(profiles = []) {
  const totalReferrers = profiles.length;
  const pendingVerification = profiles.reduce((s, p) => s + Number(p.pendingCount || 0), 0);
  const totalVerified = profiles.reduce((s, p) => s + Number(p.verifiedCount || 0), 0);
  const freeJarsReady = profiles.reduce((s, p) => s + Number(p.freeJarsAvailable || 0), 0);
  return {
    totalReferrers,
    pendingVerification,
    totalVerified,
    freeJarsReady,
  };
}

export async function GET(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  const res = await listAllReferralProfiles();
  if (!res.ok) {
    return Response.json({ ok: false, error: res.error || "Failed to load referrals" }, { status: 502 });
  }

  return Response.json({
    ok: true,
    profiles: res.profiles,
    kpis: buildKpis(res.profiles),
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

  const action = String(body?.action || "");
  const code = String(body?.code || "").trim().toUpperCase();
  if (!code) {
    return Response.json({ ok: false, error: "Missing referral code" }, { status: 400 });
  }

  const adminInit = getAdminFirestore();
  if (!adminInit.ok) {
    return Response.json({ ok: false, error: "Firestore unavailable" }, { status: 502 });
  }

  try {
    const docRef = adminInit.db.collection("referrals").doc(code);
    const snap = await docRef.get();
    if (!snap.exists) {
      return Response.json({ ok: false, error: "Referrer profile not found" }, { status: 404 });
    }

    const profile = { code, ...snap.data() };
    const list = Array.isArray(profile.referrals) ? [...profile.referrals] : [];
    const nowIso = new Date().toISOString();

    if (action === "mark_free_jar_given") {
      const verifiedCount = list.filter((r) => r.status === "verified").length;
      const redeemedFreeJars = Math.max(0, Number(profile.redeemedFreeJars || 0));
      const available = verifiedCount - redeemedFreeJars * 3;
      if (available < 3) {
        return Response.json(
          { ok: false, error: "Abhi 3 verified referrals poore nahi hue hain." },
          { status: 400 }
        );
      }

      const nextRedeemed = redeemedFreeJars + 1;
      const nextHistory = [
        {
          id: `RED-${Date.now().toString().slice(-6)}`,
          redeemedAt: nowIso,
          jars: 1,
          by: "owner",
        },
        ...(Array.isArray(profile.redemptionHistory) ? profile.redemptionHistory : []),
      ];

      await docRef.set(
        {
          redeemedFreeJars: nextRedeemed,
          redemptionHistory: nextHistory,
          freeJarsAvailable: Math.max(0, Math.floor((verifiedCount - nextRedeemed * 3) / 3)),
          updatedAt: nowIso,
        },
        { merge: true }
      );

      logSecurityAudit("admin_referral_free_jar_given", { code, nextRedeemed });
      const updated = await listAllReferralProfiles();
      return Response.json({
        ok: true,
        profiles: updated.profiles,
        kpis: buildKpis(updated.profiles),
      });
    }

    if (action === "reject_referral") {
      const referralId = String(body?.referralId || "").trim();
      const orderId = String(body?.orderId || "").trim().toUpperCase();
      const idx = list.findIndex(
        (r) => (referralId && r.id === referralId) || (orderId && String(r.orderId || "").toUpperCase() === orderId)
      );
      if (idx < 0) {
        return Response.json({ ok: false, error: "Referral entry not found" }, { status: 404 });
      }

      list[idx] = {
        ...list[idx],
        status: "rejected",
        reason: String(body?.reason || "flagged_fake_by_owner").slice(0, 120),
      };

      const verifiedCount = list.filter((r) => r.status === "verified").length;
      const pendingCount = list.filter((r) => r.status === "pending_delivery").length;
      const redeemedFreeJars = Math.max(0, Number(profile.redeemedFreeJars || 0));

      await docRef.set(
        {
          referrals: list,
          verifiedCount,
          pendingCount,
          freeJarsAvailable: Math.max(0, Math.floor((verifiedCount - redeemedFreeJars * 3) / 3)),
          updatedAt: nowIso,
        },
        { merge: true }
      );

      logSecurityAudit("admin_referral_rejected", { code, referralId: list[idx].id });
      const updated = await listAllReferralProfiles();
      return Response.json({
        ok: true,
        profiles: updated.profiles,
        kpis: buildKpis(updated.profiles),
      });
    }

    return Response.json({ ok: false, error: "Unsupported referral action" }, { status: 400 });
  } catch (err) {
    return Response.json({ ok: false, error: formatFirestoreError(err, "Referral update failed") }, { status: 502 });
  }
}
