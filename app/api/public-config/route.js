import {
  DEFAULT_SITE_SETTINGS,
  extractAreaNames,
  normalizeDeliveryAreaRoutes,
} from "../../site-config";
import { getAdminFirestore } from "../../../lib/firebaseAdmin";

export const revalidate = 30;

function pickPublicFields(raw = {}) {
  const merged = { ...DEFAULT_SITE_SETTINGS, ...raw };
  const deliveryAreaRoutes = normalizeDeliveryAreaRoutes(merged.deliveryAreaRoutes, merged.deliveryAreas);
  const deliveryAreas = extractAreaNames(deliveryAreaRoutes);
  return {
    brandTitle: String(merged.brandTitle || "Pure Aqua"),
    ownerName: String(merged.ownerName || "Jeeshan Ali"),
    phone: String(merged.phone || "9798093596").replace(/\D/g, "").slice(-10) || "9798093596",
    upiId: String(merged.upiId || "Q607690620@ybl"),
    offerEnabled: Boolean(merged.offerEnabled),
    offerTag: String(merged.offerTag || ""),
    offerText: String(merged.offerText || ""),
    heroSlogan: String(merged.heroSlogan || DEFAULT_SITE_SETTINGS.heroSlogan),
    servingBadge: String(merged.servingBadge || DEFAULT_SITE_SETTINGS.servingBadge),
    heroSubText: String(merged.heroSubText || DEFAULT_SITE_SETTINGS.heroSubText),
    plantPickupRate: Math.max(1, Number(merged.plantPickupRate) || 10),
    homeDeliveryRate: Math.max(1, Number(merged.homeDeliveryRate) || 20),
    bulkDiscountPercent: Math.min(80, Math.max(0, Number(merged.bulkDiscountPercent ?? 10))),
    bulkDiscountMinJars: Math.max(10, Number(merged.bulkDiscountMinJars) || 100),
    deliveryAreas:
      deliveryAreas.length > 0 ? deliveryAreas : DEFAULT_SITE_SETTINGS.deliveryAreas,
    deliveryAreaRoutes,
    currentVehicleRoute: String(merged.currentVehicleRoute || ""),
    plantAddress: String(merged.plantAddress || DEFAULT_SITE_SETTINGS.plantAddress),
    plantTiming: String(merged.plantTiming || DEFAULT_SITE_SETTINGS.plantTiming),
    footerHelpTitle: String(merged.footerHelpTitle || DEFAULT_SITE_SETTINGS.footerHelpTitle),
    showHeroVideo: merged.showHeroVideo !== false,
    showBulkCalculator: merged.showBulkCalculator !== false,
    showTempoRoute: merged.showTempoRoute !== false,
    fssaiNumber: String(merged.fssaiNumber || "").trim(),
    tempoMode: merged.tempoMode === "manual" ? "manual" : "auto",
    tempoMessage: String(merged.tempoMessage || ""),
    tds: Math.min(500, Math.max(10, Number(merged.tds) || 78)),
  };
}

export async function GET() {
  let stored = null;
  const adminInit = getAdminFirestore();
  if (adminInit.ok) {
    try {
      const doc = await adminInit.db.collection("config").doc("publicSettings").get();
      if (doc.exists) {
        stored = doc.data();
      } else {
        const legacy = await adminInit.db.collection("settings").doc("liveStatus").get();
        if (legacy.exists && typeof legacy.data()?.siteSettingsJson === "string") {
          stored = JSON.parse(legacy.data().siteSettingsJson);
        }
      }
    } catch {
      // Fallback safely to defaults if Firestore read fails
    }
  }

  return Response.json(
    { ok: true, config: pickPublicFields(stored || {}) },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    }
  );
}
