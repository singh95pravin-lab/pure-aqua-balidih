import { verifyDriverOrOwnerRequest } from "../../_auth.js";
import { completeDriverStop } from "../../../../../lib/driverCompletion.js";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const session = verifyDriverOrOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const res = await completeDriverStop({
    stopId: body?.stopId,
    stopType: body?.stopType || "order",
    jarsGiven: body?.jarsGiven,
    emptyReturned: body?.emptyReturned,
    damagedJars: body?.damagedJars,
    cashOrUpiReceived: body?.cashOrUpiReceived,
    paymentMode: body?.paymentMode,
    area: body?.area,
    customerName: body?.customerName,
    role: session.role || "driver",
  });

  if (!res.ok) {
    return Response.json({ ok: false, error: res.error }, { status: res.status || 400 });
  }

  return Response.json(res, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PATCH(request) {
  return POST(request);
}

export async function DELETE(request) {
  const session = verifyDriverOrOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "driver") {
    return Response.json(
      { ok: false, error: "Submitted entries are locked. Only Owner can edit." },
      { status: 403 }
    );
  }
  return Response.json({ ok: false, error: "Method not allowed" }, { status: 405 });
}
