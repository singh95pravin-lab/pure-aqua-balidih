export const SETTINGS_STORAGE_KEY = "pure_aqua_site_settings_v1";

export const DEFAULT_SITE_SETTINGS = {
  brandTitle: "Pure Aqua",
  ownerName: "Jeeshan Ali",
  phone: "9798093596",
  upiId: "Q607690620@ybl",
  fssaiNumber: "",

  // Hero Offer Banner (Admin can toggle & write any festival/promo offer)
  offerEnabled: false,
  offerTag: "🪔 DIWALI OFFER",
  offerText: "Diwali Special: 100+ Jars booking par extra chhoot & muft delivery!",

  // Hero Texts
  heroSlogan: "Saaf Paani, Sahi Daam — Pure Aqua Balidih ka Naam!",
  servingBadge: "📍 Currently Serving in Balidih & Nearby Areas",
  heroSubText:
    "Balidih ke ghar, dukaan aur har tarah ke party-function ke liye rozana fresh aur shuddh 20L RO jar — seedhe plant se bharwayein ya Tempo se ghar mangwayein.",

  // Live Rates & Discount % Control
  plantPickupRate: 10,
  homeDeliveryRate: 20,
  bulkDiscountPercent: 10,
  bulkDiscountMinJars: 100,

  // Areas & Footer Info
  deliveryAreas: [
    "Balidih Basti",
    "Main Road",
    "Railway Colony",
    "Station Road",
    "Kurmidih / Gorabali",
    "BIADA Industrial Area",
    "Kundori / Sector Border",
  ],
  plantAddress: "Near Balidih Railway Crossing, Main Road, Bokaro 827014",
  plantTiming: "Morning & Evening Delivery Rounds (Plant khula: 6:00 AM – 11:00 PM)",
  footerHelpTitle: "Jaldi Paani Chahiye ya Koi Sawaal Hai?",

  // Section Visibility Toggles
  showHeroVideo: true,
  showBulkCalculator: true,
  showTempoRoute: true,
};

export function loadSiteSettings() {
  if (typeof window === "undefined") return { ...DEFAULT_SITE_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SITE_SETTINGS };
    const parsed = JSON.parse(raw);
    const merged = {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      deliveryAreas:
        Array.isArray(parsed?.deliveryAreas) && parsed.deliveryAreas.length > 0
          ? parsed.deliveryAreas
          : [...DEFAULT_SITE_SETTINGS.deliveryAreas],
    };
    delete merged.adminPin;
    return merged;
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export function saveSiteSettings(nextSettings) {
  const clean = {
    ...DEFAULT_SITE_SETTINGS,
    ...nextSettings,
    plantPickupRate: Math.max(1, Number(nextSettings?.plantPickupRate) || 10),
    homeDeliveryRate: Math.max(1, Number(nextSettings?.homeDeliveryRate) || 20),
    bulkDiscountPercent: Math.min(80, Math.max(0, Number(nextSettings?.bulkDiscountPercent ?? 10))),
    bulkDiscountMinJars: Math.max(10, Number(nextSettings?.bulkDiscountMinJars) || 100),
    phone: String(nextSettings?.phone || "9798093596").replace(/\D/g, "").slice(-10) || "9798093596",
  };
  delete clean.adminPin;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(clean));
      window.dispatchEvent(new CustomEvent("pureaqua:settings-updated", { detail: clean }));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}

export function getDiscountedJarPrice(settings = DEFAULT_SITE_SETTINGS) {
  const base = Math.max(1, Number(settings.homeDeliveryRate) || 20);
  const pct = Math.min(80, Math.max(0, Number(settings.bulkDiscountPercent ?? 10)));
  return Math.round(base * (1 - pct / 100));
}
