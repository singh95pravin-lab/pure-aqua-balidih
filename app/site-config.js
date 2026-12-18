export const SETTINGS_STORAGE_KEY = "pure_aqua_site_settings_v1";

export const DEFAULT_DELIVERY_AREA_ROUTES = [
  {
    id: "area-1",
    name: "Balidih Basti",
    morningTime: "6:30 – 8:00 AM",
    eveningTime: "4:30 – 6:00 PM",
    routeName: "Tempo Route",
    active: true,
  },
  {
    id: "area-2",
    name: "Main Road",
    morningTime: "6:30 – 8:00 AM",
    eveningTime: "4:30 – 6:00 PM",
    routeName: "Tempo Route",
    active: true,
  },
  {
    id: "area-3",
    name: "Railway Colony",
    morningTime: "8:00 – 9:15 AM",
    eveningTime: "6:00 – 7:15 PM",
    routeName: "Tempo Route",
    active: true,
  },
  {
    id: "area-4",
    name: "Station Road",
    morningTime: "8:00 – 9:15 AM",
    eveningTime: "6:00 – 7:15 PM",
    routeName: "Tempo Route",
    active: true,
  },
  {
    id: "area-5",
    name: "Kurmidih / Gorabali",
    morningTime: "7:30 – 9:30 AM",
    eveningTime: "5:30 – 7:45 PM",
    routeName: "Tempo Route",
    active: true,
  },
  {
    id: "area-6",
    name: "BIADA Industrial Area",
    morningTime: "9:15 – 10:30 AM",
    eveningTime: "7:15 – 8:30 PM",
    routeName: "Tempo Route",
    active: true,
  },
  {
    id: "area-7",
    name: "Kundori / Sector Border",
    morningTime: "7:30 – 9:30 AM",
    eveningTime: "5:30 – 7:45 PM",
    routeName: "Tempo Route",
    active: true,
  },
];

const DEFAULT_BY_NAME = new Map(
  DEFAULT_DELIVERY_AREA_ROUTES.map((item) => [item.name.toLowerCase(), item])
);

export function normalizeDeliveryAreaRoutes(rawRoutes, rawAreas) {
  const source =
    Array.isArray(rawRoutes) && rawRoutes.length > 0
      ? rawRoutes
      : Array.isArray(rawAreas) && rawAreas.length > 0
      ? rawAreas
      : DEFAULT_DELIVERY_AREA_ROUTES;

  const normalized = source
    .map((item, idx) => {
      if (typeof item === "string") {
        const name = item.trim();
        if (!name) return null;
        const def = DEFAULT_BY_NAME.get(name.toLowerCase());
        return {
          id: def?.id || `area-${idx + 1}`,
          name,
          morningTime: def?.morningTime || "6:30 – 8:00 AM",
          eveningTime: def?.eveningTime || "4:30 – 6:00 PM",
          routeName: def?.routeName || "Tempo Route",
          active: true,
        };
      }
      if (!item || typeof item !== "object") return null;
      const name = String(item.name ?? item.area ?? "").trim();
      if (!name) return null;
      const def = DEFAULT_BY_NAME.get(name.toLowerCase());
      const routeName = String(item.routeName ?? item.vehicle ?? def?.routeName ?? "Tempo Route").trim() || "Tempo Route";
      const isPaused = routeName.toLowerCase() === "paused";
      const active = item.active === undefined ? !isPaused : Boolean(item.active) && !isPaused;
      return {
        id: String(item.id || def?.id || `area-${idx + 1}`),
        name,
        morningTime: String(item.morningTime ?? item.timing ?? def?.morningTime ?? "6:30 – 8:00 AM").trim() || "6:30 – 8:00 AM",
        eveningTime: String(item.eveningTime ?? def?.eveningTime ?? "4:30 – 6:00 PM").trim() || "4:30 – 6:00 PM",
        routeName,
        active,
      };
    })
    .filter(Boolean);

  return normalized.length > 0
    ? normalized
    : DEFAULT_DELIVERY_AREA_ROUTES.map((item) => ({ ...item }));
}

export function extractAreaNames(routes) {
  const list = Array.isArray(routes) ? routes : [];
  const activeNames = list
    .filter((r) => r && r.active !== false && String(r.routeName || "").toLowerCase() !== "paused")
    .map((r) => (typeof r === "string" ? r.trim() : String(r.name || r.area || "").trim()))
    .filter(Boolean);
  if (activeNames.length > 0) return activeNames;
  return list
    .map((r) => (typeof r === "string" ? r.trim() : String(r?.name || r?.area || "").trim()))
    .filter(Boolean);
}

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
  deliveryAreas: DEFAULT_DELIVERY_AREA_ROUTES.map((r) => r.name),
  deliveryAreaRoutes: DEFAULT_DELIVERY_AREA_ROUTES.map((r) => ({ ...r })),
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
    const routes = normalizeDeliveryAreaRoutes(parsed?.deliveryAreaRoutes, parsed?.deliveryAreas);
    const areas = extractAreaNames(routes);
    const merged = {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      deliveryAreaRoutes: routes,
      deliveryAreas: areas.length > 0 ? areas : [...DEFAULT_SITE_SETTINGS.deliveryAreas],
    };
    delete merged.adminPin;
    return merged;
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export function saveSiteSettings(nextSettings) {
  const routes = normalizeDeliveryAreaRoutes(nextSettings?.deliveryAreaRoutes, nextSettings?.deliveryAreas);
  const areas = extractAreaNames(routes);
  const clean = {
    ...DEFAULT_SITE_SETTINGS,
    ...nextSettings,
    deliveryAreaRoutes: routes,
    deliveryAreas: areas.length > 0 ? areas : [...DEFAULT_SITE_SETTINGS.deliveryAreas],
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
