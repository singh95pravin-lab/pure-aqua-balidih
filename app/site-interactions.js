/* ==========================================================================
   PURE AQUA BALIDIH — Clean & Fast Local Ordering App
   ========================================================================== */

import {
  AREA_HI_MAP,
  EVENT_TYPE_HI_MAP,
  HI_PLACEHOLDERS,
  HI_TRANSLATIONS,
  LANG_STORAGE_KEY,
  ROUTE_STATUS_HI_MAP,
  VIDEO_CAPTIONS_HI,
} from '../lib/i18n';

(() => {
  'use strict';

  const STORAGE_KEY = 'pure_aqua_balidih_orders_v3';
  const LAST_ORDER_KEY = 'pure_aqua_last_order_v1';
  const HOME_ADDR_KEY = 'pure_aqua_home_addr_v1';
  const TEMPO_STATUS_KEY = 'pure_aqua_tempo_status_v2';
  const SETTINGS_KEY = 'pure_aqua_site_settings_v1';
  const COOLDOWN_KEY = 'pure_aqua_last_submit_ts';
  const COOLDOWN_MS = 3 * 60 * 1000;
  const OWNER_WHATSAPP = '919798093596';
  const OWNER_UPI_ID = 'Q607690620@ybl';
  const DEFAULT_TDS = 78;
  let remotePublicConfig = null;
  let currentUiLang = 'en';
  function isHindiMode() {
    return currentUiLang === 'hi';
  }

  const DEFAULT_SITE_CONFIG = {
    brandTitle: 'Pure Aqua',
    ownerName: 'Jeeshan Ali',
    phone: '9798093596',
    upiId: 'Q607690620@ybl',
    fssaiNumber: '',
    offerEnabled: false,
    offerTag: '🪔 DIWALI OFFER',
    offerText: 'Diwali Special: 100+ Jars booking par extra chhoot & muft delivery!',
    heroSlogan: 'Saaf Paani, Sahi Daam — Pure Aqua Balidih ka Naam!',
    servingBadge: '📍 Currently Serving in Balidih & Nearby Areas',
    heroSubText:
      'Balidih ke ghar, dukaan aur har tarah ke party-function ke liye rozana fresh aur shuddh 20L RO jar — seedhe plant se bharwayein ya Tempo se ghar mangwayein.',
    plantPickupRate: 10,
    homeDeliveryRate: 20,
    bulkDiscountPercent: 10,
    bulkDiscountMinJars: 100,
    deliveryAreas: [
      'Balidih Basti',
      'Main Road',
      'Railway Colony',
      'Station Road',
      'Kurmidih / Gorabali',
      'BIADA Industrial Area',
      'Kundori / Sector Border'
    ],
    plantAddress: 'Near Balidih Railway Crossing, Main Road, Bokaro 827014',
    plantTiming: 'Morning & Evening Delivery Rounds (Plant khula: 6:00 AM – 11:00 PM)',
    footerHelpTitle: 'Jaldi Paani Chahiye ya Koi Sawaal Hai?',
    showHeroVideo: true,
    showBulkCalculator: true,
    showTempoRoute: true
  };

  function getSiteConfig() {
    let localParsed = {};
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) localParsed = JSON.parse(raw) || {};
    } catch (_) {
      localParsed = {};
    }
    const merged = {
      ...DEFAULT_SITE_CONFIG,
      ...localParsed,
      ...(remotePublicConfig || {})
    };
    return {
      ...merged,
      plantPickupRate: Math.max(1, Number(merged.plantPickupRate) || 10),
      homeDeliveryRate: Math.max(1, Number(merged.homeDeliveryRate) || 20),
      bulkDiscountPercent: Math.min(80, Math.max(0, Number(merged.bulkDiscountPercent ?? 10))),
      bulkDiscountMinJars: Math.max(10, Number(merged.bulkDiscountMinJars) || 100),
      phone: String(merged.phone || '9798093596').replace(/\D/g, '').slice(-10) || '9798093596',
      deliveryAreas:
        Array.isArray(merged.deliveryAreas) && merged.deliveryAreas.length > 0
          ? merged.deliveryAreas
          : [...DEFAULT_SITE_CONFIG.deliveryAreas],
      deliveryAreaRoutes: Array.isArray(merged.deliveryAreaRoutes) ? merged.deliveryAreaRoutes : []
    };
  }

  // App State
  let orders = loadOrders();
  let orderMode = 'delivery'; // 'delivery' | 'bulk'
  let locationMode = 'home'; // 'gps' | 'home'
  let gpsCoordsLink = '';
  let paymentMethod = '📱 UPI';
  let deliveryInstruction = '📞 Aake Call Karna';
  let alertFilter = 'all';
  let pendingDraftOrder = null;

  // DOM References
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  const repeatOrderBanner = document.getElementById('repeatOrderBanner');
  const repeatBannerText = document.getElementById('repeatBannerText');
  const repeatOrderBtn = document.getElementById('repeatOrderBtn');

  const modeDeliveryBtn = document.getElementById('modeDeliveryBtn');
  const modeBulkBtn = document.getElementById('modeBulkBtn');
  const bulkEventFields = document.getElementById('bulkEventFields');
  const eventTypeSelect = document.getElementById('eventType');
  const eventDateInput = document.getElementById('eventDate');

  const orderForm = document.getElementById('orderForm');
  const custNameInput = document.getElementById('custName');
  const custPhoneInput = document.getElementById('custPhone');
  const custColonySelect = document.getElementById('custColony');
  const phoneHint = document.getElementById('phoneHint');
  const jarQtyInput = document.getElementById('jarQty');
  const qtyMinusBtn = document.getElementById('qtyMinusBtn');
  const qtyPlusBtn = document.getElementById('qtyPlusBtn');
  const jarWaterFillGroup = document.getElementById('jarWaterFillGroup');
  const jarFillLabel = document.getElementById('jarFillLabel');
  const locTabGps = document.getElementById('locTabGps');
  const locTabHome = document.getElementById('locTabHome');
  const locGpsPanel = document.getElementById('locGpsPanel');
  const locHomePanel = document.getElementById('locHomePanel');
  const retryGpsBtn = document.getElementById('retryGpsBtn');
  const gpsStatusText = document.getElementById('gpsStatusText');
  const gpsSuccessBox = document.getElementById('gpsSuccessBox');
  const gpsMapPreviewLink = document.getElementById('gpsMapPreviewLink');
  const homeLandmarkInput = document.getElementById('homeLandmarkInput');
  const homeAltPhoneInput = document.getElementById('homeAltPhoneInput');
  const priceCalculationLine = document.getElementById('priceCalculationLine');
  const orderTotalAmount = document.getElementById('orderTotalAmount');
  const upiAdvanceBox = document.getElementById('upiAdvanceBox');
  const orderFeedback = document.getElementById('orderFeedback');
  const orderWhatsappBox = document.getElementById('orderWhatsappBox');
  const orderWhatsappLink = document.getElementById('orderWhatsappLink');

  // Bulk Calculator
  const bulkCalcRange = document.getElementById('bulkCalcRange');
  const bulkCalcInput = document.getElementById('bulkCalcInput');
  const bulkEventDate = document.getElementById('bulkEventDate');
  const toggleGuestEstimatorBtn = document.getElementById('toggleGuestEstimatorBtn');
  const guestEstimatorPanel = document.getElementById('guestEstimatorPanel');
  const guestCountInput = document.getElementById('guestCountInput');
  const guestCalcRecommendation = document.getElementById('guestCalcRecommendation');
  const bulkOriginalPrice = document.getElementById('bulkOriginalPrice');
  const bulkFinalPrice = document.getElementById('bulkFinalPrice');
  const bulkDiscountBadge = document.getElementById('bulkDiscountBadge');
  const bulkDiscountHint = document.getElementById('bulkDiscountHint');
  const bulkSlipWaBtn = document.getElementById('bulkSlipWaBtn');

  // Digital Order Slip Modal
  const orderSlipModal = document.getElementById('orderSlipModal');
  const orderSlipBackdrop = document.getElementById('orderSlipBackdrop');
  const slipOrderIdBadge = document.getElementById('slipOrderIdBadge');
  const orderSlipDetails = document.getElementById('orderSlipDetails');
  const slipTotalAmount = document.getElementById('slipTotalAmount');
  const confirmSlipWaBtn = document.getElementById('confirmSlipWaBtn');
  const editOrderSlipBtn = document.getElementById('editOrderSlipBtn');
  const closeOrderSlipBtn = document.getElementById('closeOrderSlipBtn');
  const slipSummaryView = document.getElementById('slipSummaryView');
  const slipGatewayView = document.getElementById('slipGatewayView');
  const slipPaidSuccessView = document.getElementById('slipPaidSuccessView');
  const payOnlineGatewayBtn = document.getElementById('payOnlineGatewayBtn');
  const gatewayModeBadge = document.getElementById('gatewayModeBadge');
  const gatewayPayAmount = document.getElementById('gatewayPayAmount');
  const gatewayUpiAppLink = document.getElementById('gatewayUpiAppLink');
  const gatewayUtrInput = document.getElementById('gatewayUtrInput');
  const verifyUtrBtn = document.getElementById('verifyUtrBtn');
  const gatewayErrorBox = document.getElementById('gatewayErrorBox');
  const gatewayDemoTestBox = document.getElementById('gatewayDemoTestBox');
  const demoGatewayPayBtn = document.getElementById('demoGatewayPayBtn');
  const backToSlipSummaryBtn = document.getElementById('backToSlipSummaryBtn');
  const paidReceiptBanner = document.getElementById('paidReceiptBanner');
  const paidReceiptTitle = document.getElementById('paidReceiptTitle');
  const paidReceiptSubtitle = document.getElementById('paidReceiptSubtitle');
  const paidReceiptRows = document.getElementById('paidReceiptRows');
  const paidReceiptWaLink = document.getElementById('paidReceiptWaLink');
  const printPaidReceiptBtn = document.getElementById('printPaidReceiptBtn');
  const donePaidReceiptBtn = document.getElementById('donePaidReceiptBtn');
  let activeGatewaySession = null;

  // Live Tempo Status & Lab Modal
  const tempoStatusStrip = document.getElementById('tempoStatusStrip');
  const tempoRadarDot = document.getElementById('tempoRadarDot');
  const tempoStatusText = document.getElementById('tempoStatusText');
  const heroTdsText = document.getElementById('heroTdsText');
  const labModalTdsCell = document.getElementById('labModalTdsCell');
  const toastStack = document.getElementById('toastStack');

  const labReportModal = document.getElementById('labReportModal');
  const labModalBackdrop = document.getElementById('labModalBackdrop');
  const openLabReportBtn = document.getElementById('openLabReportBtn');
  const closeLabModalBtn = document.getElementById('closeLabModalBtn');
  const closeLabModalOkBtn = document.getElementById('closeLabModalOkBtn');

  let currentLiveState = { mode: 'auto', message: '', tds: DEFAULT_TDS };
  let refreshBulkCalculatorFn = null;
  let refreshVideoLangFn = null;
  let closeVoiceOrderModalFn = null;
  let closeParentsPlanModalFn = null;
  let activeQrProfile = null;
  let activeReferralCode = '';

  function applySiteSettingsToDom() {
    const cfg = getSiteConfig();
    const deliveryRate = cfg.homeDeliveryRate;
    const pickupRate = cfg.plantPickupRate;
    const discPct = cfg.bulkDiscountPercent;
    const minBulk = cfg.bulkDiscountMinJars;
    const bulkRate = Math.round(deliveryRate * (1 - discPct / 100));
    const telHref = `tel:+91${cfg.phone}`;
    const displayPhone = `+91 ${cfg.phone}`;
    const ownerUpi = cfg.upiId || OWNER_UPI_ID;

    // 1. Hero Offer Banner
    const offerBanner = document.getElementById('heroOfferBanner');
    const offerTag = document.getElementById('heroOfferTag');
    const offerText = document.getElementById('heroOfferText');
    if (offerBanner) offerBanner.hidden = !cfg.offerEnabled;
    if (offerTag) offerTag.textContent = cfg.offerTag || '🎉 SPECIAL OFFER';
    if (offerText) offerText.textContent = cfg.offerText || '';

    // 2. Hero Texts
    const isHi = isHindiMode();
    const sloganEl = document.getElementById('heroSloganText');
    const locBadgeEl = document.getElementById('heroLocationBadgeText');
    const subTextEl = document.getElementById('heroSubText');
    if (sloganEl && cfg.heroSlogan) {
      sloganEl.textContent =
        isHi && cfg.heroSlogan === DEFAULT_SITE_CONFIG.heroSlogan
          ? HI_TRANSLATIONS.hero_slogan_default
          : cfg.heroSlogan;
    }
    if (locBadgeEl && cfg.servingBadge) {
      locBadgeEl.textContent =
        isHi && cfg.servingBadge === DEFAULT_SITE_CONFIG.servingBadge
          ? HI_TRANSLATIONS.hero_location_default
          : cfg.servingBadge;
    }
    if (subTextEl && cfg.heroSubText) {
      subTextEl.textContent =
        isHi && cfg.heroSubText === DEFAULT_SITE_CONFIG.heroSubText
          ? HI_TRANSLATIONS.hero_sub_default
          : cfg.heroSubText;
    }

    // 3. Phone & Owner Name Links
    const headerPhone = document.getElementById('headerPhoneLink');
    const heroCall = document.getElementById('heroCallBtn');
    const footEmergency = document.getElementById('rateFootnoteEmergencyPhone');
    const footerQuickCall = document.getElementById('footerQuickCallBtn');
    const footerDirectCall = document.getElementById('footerDirectCallLink');
    const fabCall = document.getElementById('fabCallBtn');
    const fabWa = document.getElementById('fabWaBtn');
    if (headerPhone) {
      headerPhone.href = telHref;
      headerPhone.textContent = `📞 ${displayPhone}`;
    }
    if (heroCall) heroCall.href = telHref;
    if (footEmergency) {
      footEmergency.href = telHref;
      footEmergency.textContent = displayPhone;
    }
    if (footerQuickCall) {
      footerQuickCall.href = telHref;
      footerQuickCall.textContent = isHi
        ? `📞 ${cfg.ownerName} को कॉल करें`
        : `📞 ${cfg.ownerName} ko Call Karein`;
    }
    if (footerDirectCall) {
      footerDirectCall.href = telHref;
      footerDirectCall.textContent = displayPhone;
    }
    if (fabCall) fabCall.href = telHref;
    if (fabWa) {
      fabWa.href = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(
        `Namaste ${cfg.ownerName} ji, mujhe ${cfg.brandTitle} 20L water jar mangwana hai.`
      )}`;
    }
    const vFallbackWa = document.getElementById('voiceFallbackWaBtn');
    const vErrWa = document.getElementById('voiceErrorWaLink');
    const defaultVoiceFallbackHref = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(
      `Namaste ${cfg.ownerName} ji, mujhe ${cfg.brandTitle} 20L water jar order karna hai.`
    )}`;
    if (vFallbackWa) vFallbackWa.href = defaultVoiceFallbackHref;
    if (vErrWa) vErrWa.href = defaultVoiceFallbackHref;

    // 4. Rate Cards & Order Tabs
    const rcPlant = document.getElementById('rateCardPlantPrice');
    const rcDel = document.getElementById('rateCardDeliveryPrice');
    const rcBulkChip = document.getElementById('rateCardBulkChip');
    const rcBulkPrice = document.getElementById('rateCardBulkPrice');
    const rcBulkDesc = document.getElementById('rateCardBulkDesc');
    const jarUnit = isHi ? 'जार' : 'jar';
    if (rcPlant) rcPlant.innerHTML = `₹${pickupRate} <span>/ ${jarUnit}</span>`;
    if (rcDel) rcDel.innerHTML = `₹${deliveryRate} <span>/ ${jarUnit}</span>`;
    if (rcBulkChip) {
      if (isHi) {
        rcBulkChip.textContent = discPct > 0 ? `🎉 ${discPct}% छूट • बल्क ऑर्डर` : '🎉 पार्टी और फंक्शन बल्क';
      } else {
        rcBulkChip.textContent = discPct > 0 ? `🎉 ${discPct}% OFF • Bulk Order` : '🎉 Party & Function Bulk';
      }
    }
    if (rcBulkPrice) rcBulkPrice.innerHTML = `₹${bulkRate} <span>/ ${jarUnit}*</span>`;
    if (rcBulkDesc) {
      if (isHi) {
        rcBulkDesc.textContent =
          discPct > 0
            ? `पार्टी, पूजा, भंडारा, ऑफिस या किसी भी फंक्शन के लिए ${minBulk}+ जार पर अपने आप ${discPct}% छूट।`
            : `पार्टी, पूजा, भंडारा, ऑफिस या किसी भी फंक्शन के लिए तेज़ बल्क 20L जार सप्लाई।`;
      } else {
        rcBulkDesc.textContent =
          discPct > 0
            ? `Party, Puja, Bhandara, Office ya kisi bhi Function ke liye ${minBulk}+ Jars par automatic ${discPct}% OFF.`
            : `Party, Puja, Bhandara, Office ya kisi bhi Function ke liye fast Bulk 20L Jar supply.`;
      }
    }
    const rateFootnoteLine = document.getElementById('rateFootnoteLine');
    if (rateFootnoteLine) {
      if (isHi) {
        rateFootnoteLine.innerHTML = `*${minBulk} से कम बल्क जार का रेट ₹${deliveryRate}/जार रहेगा। रात 11 बजे के बाद इमरजेंसी (50+ जार) के लिए सीधे <a href="${telHref}" id="rateFootnoteEmergencyPhone">${displayPhone}</a> पर कॉल करें।`;
      } else {
        rateFootnoteLine.innerHTML = `*${minBulk} se kam bulk jars ka rate ₹${deliveryRate}/jar rahega. Raat 11 PM ke baad emergency (50+ jars) ke liye seedhe <a href="${telHref}" id="rateFootnoteEmergencyPhone">${displayPhone}</a> par call karein.`;
      }
    }
    if (modeDeliveryBtn) {
      modeDeliveryBtn.textContent = isHi
        ? `🚚 घर पर डिलीवरी (₹${deliveryRate}/जार)`
        : `🚚 Ghar Pe Delivery (₹${deliveryRate}/jar)`;
    }
    if (modeBulkBtn) {
      if (isHi) {
        modeBulkBtn.textContent =
          discPct > 0
            ? `🎉 पार्टी / फंक्शन बल्क (${minBulk}+ पर ${discPct}% छूट)`
            : `🎉 पार्टी / फंक्शन बल्क (20+ जार)`;
      } else {
        modeBulkBtn.textContent =
          discPct > 0
            ? `🎉 Party / Function Bulk (${minBulk}+ pe ${discPct}% OFF)`
            : `🎉 Party / Function Bulk (20+ Jars)`;
      }
    }

    // 5. UPI Info Box in Form
    const upiOwnerLine = document.getElementById('upiBoxOwnerLine');
    const upiCode = document.getElementById('upiBoxCode');
    const upiPayLink = document.getElementById('upiBoxPayLink');
    if (upiOwnerLine) {
      upiOwnerLine.innerHTML = isHi
        ? `मालिक: <strong>${escapeHtml(cfg.ownerName)}</strong> • नंबर: <strong>${displayPhone}</strong>`
        : `Owner: <strong>${escapeHtml(cfg.ownerName)}</strong> • No: <strong>${displayPhone}</strong>`;
    }
    if (upiCode) upiCode.textContent = ownerUpi;
    if (upiPayLink) upiPayLink.href = `upi://pay?pa=${encodeURIComponent(ownerUpi)}&pn=${encodeURIComponent(`${cfg.ownerName} ${cfg.brandTitle}`)}&cu=INR`;

    // 6. Delivery Areas Dropdown & Tempo Route Table
    const normalizedRoutes = (
      Array.isArray(cfg.deliveryAreaRoutes) && cfg.deliveryAreaRoutes.length > 0
        ? cfg.deliveryAreaRoutes
        : Array.isArray(cfg.deliveryAreas)
        ? cfg.deliveryAreas
        : []
    )
      .map((item, idx) => {
        if (typeof item === 'string') {
          const name = item.trim();
          return name
            ? {
                id: `area-${idx + 1}`,
                name,
                morningTime: '6:30 – 8:00 AM',
                eveningTime: '4:30 – 6:00 PM',
                routeName: 'Tempo Route',
                active: true
              }
            : null;
        }
        if (!item || typeof item !== 'object') return null;
        const name = String(item.name || item.area || '').trim();
        if (!name) return null;
        const routeName = String(item.routeName || item.vehicle || 'Tempo Route').trim() || 'Tempo Route';
        const isPaused = routeName.toLowerCase() === 'paused' || item.active === false;
        return {
          id: String(item.id || `area-${idx + 1}`),
          name,
          morningTime: String(item.morningTime || item.timing || '6:30 – 8:00 AM').trim() || '6:30 – 8:00 AM',
          eveningTime: String(item.eveningTime || '4:30 – 6:00 PM').trim() || '4:30 – 6:00 PM',
          routeName,
          active: !isPaused
        };
      })
      .filter(Boolean);

    const activeAreaNames = normalizedRoutes
      .filter((r) => r.active)
      .map((r) => r.name);
    const dropdownAreas =
      activeAreaNames.length > 0
        ? activeAreaNames
        : Array.isArray(cfg.deliveryAreas)
        ? cfg.deliveryAreas
        : [];

    if (custColonySelect && dropdownAreas.length > 0) {
      const prevVal = custColonySelect.value;
      custColonySelect.innerHTML = dropdownAreas
        .map((area) => {
          const label = isHi ? AREA_HI_MAP[area] || area : area;
          return `<option value="${escapeHtml(area)}">${escapeHtml(label)}</option>`;
        })
        .join('');
      if (dropdownAreas.includes(prevVal)) custColonySelect.value = prevVal;
    }

    const eventTypeEl = document.getElementById('eventType');
    if (eventTypeEl) {
      Array.from(eventTypeEl.options).forEach((opt) => {
        if (!opt.dataset.enLabel) opt.dataset.enLabel = opt.textContent;
        opt.textContent = isHi ? EVENT_TYPE_HI_MAP[opt.value] || opt.dataset.enLabel : opt.dataset.enLabel;
      });
    }

    const tempoRouteTableBody = document.getElementById('tempoRouteTableBody');
    if (tempoRouteTableBody && normalizedRoutes.length > 0) {
      tempoRouteTableBody.innerHTML = normalizedRoutes
        .map((r) => {
          const statusRaw = r.active ? r.routeName : 'Paused';
          const areaLabel = isHi ? AREA_HI_MAP[r.name] || r.name : r.name;
          const statusLabel = isHi ? ROUTE_STATUS_HI_MAP[statusRaw] || statusRaw : statusRaw;
          return `<tr>
            <td><strong>${escapeHtml(areaLabel)}</strong></td>
            <td>${escapeHtml(r.morningTime)}</td>
            <td>${escapeHtml(r.eveningTime)}</td>
            <td>${escapeHtml(statusLabel)}</td>
          </tr>`;
        })
        .join('');
    }

    // 7. Bulk Calculator Labels
    const bulkStripBadge = document.getElementById('bulkStripBadge');
    const bulkSubText = document.getElementById('bulkSubText');
    const bulkMinRangeLabel = document.getElementById('bulkMinRangeLabel');
    if (bulkStripBadge) {
      if (isHi) {
        bulkStripBadge.textContent = discPct > 0 ? `${minBulk}+ पर ${discPct}% छूट` : `₹${deliveryRate}/जार`;
      } else {
        bulkStripBadge.textContent = discPct > 0 ? `${minBulk}+ pe ${discPct}% OFF` : `₹${deliveryRate}/jar`;
      }
    }
    if (bulkSubText) {
      if (isHi) {
        bulkSubText.innerHTML =
          discPct > 0
            ? `${minBulk} या उससे ज़्यादा जार पर अपने आप <strong>${discPct}% छूट</strong> लग जाएगी।`
            : `फंक्शन या पार्टी के लिए जार की संख्या चुनें (₹${deliveryRate}/जार)।`;
      } else {
        bulkSubText.innerHTML =
          discPct > 0
            ? `${minBulk} ya usse zyada jar par apne aap <strong>${discPct}% OFF</strong> lag jayega.`
            : `Function ya party ke liye jar quantity chunein (₹${deliveryRate}/jar).`;
      }
    }
    if (bulkMinRangeLabel) {
      bulkMinRangeLabel.textContent =
        discPct > 0 ? (isHi ? `${minBulk} (${discPct}% छूट)` : `${minBulk} (${discPct}% OFF)`) : `${minBulk}`;
    }

    // 8. Footer Services & Info
    const fHelp = document.getElementById('footerHelpHeading');
    const fSrvPlant = document.getElementById('footerServicePlant');
    const fSrvDel = document.getElementById('footerServiceDelivery');
    const fSrvBulk = document.getElementById('footerServiceBulk');
    const fAreas = document.getElementById('footerAccAreasText');
    const fPlant = document.getElementById('footerAccPlantText');
    const p15 = document.getElementById('parentsPlan15Price');
    const p30 = document.getElementById('parentsPlan30Price');
    const p15Btn = document.getElementById('parentsPkg15Btn');
    const p30Btn = document.getElementById('parentsPkg30Btn');
    const monthLabel = isHi ? 'महीना' : 'mahina';
    if (p15) p15.innerHTML = `₹${(15 * deliveryRate).toLocaleString('en-IN')} <span>/ ${monthLabel}</span>`;
    if (p30) p30.innerHTML = `₹${(30 * deliveryRate).toLocaleString('en-IN')} <span>/ ${monthLabel}</span>`;
    if (p15Btn) {
      p15Btn.textContent = isHi
        ? `15 जार / महीना (₹${(15 * deliveryRate).toLocaleString('en-IN')})`
        : `15 Jars / Month (₹${(15 * deliveryRate).toLocaleString('en-IN')})`;
    }
    if (p30Btn) {
      p30Btn.textContent = isHi
        ? `30 जार / महीना (₹${(30 * deliveryRate).toLocaleString('en-IN')})`
        : `30 Jars / Month (₹${(30 * deliveryRate).toLocaleString('en-IN')})`;
    }
    if (fHelp && cfg.footerHelpTitle) {
      fHelp.textContent =
        isHi && cfg.footerHelpTitle === DEFAULT_SITE_CONFIG.footerHelpTitle
          ? HI_TRANSLATIONS.footer_help_title
          : cfg.footerHelpTitle;
    }
    if (fSrvPlant) {
      fSrvPlant.innerHTML = isHi
        ? `<strong>₹${pickupRate} प्लांट पिकअप</strong> — प्लांट से खुद 20L जार ले जाएं`
        : `<strong>₹${pickupRate} Plant Pickup</strong> — Plant se khud 20L jar le jayein`;
    }
    if (fSrvDel) {
      fSrvDel.innerHTML = isHi
        ? `<strong>₹${deliveryRate} होम डिलीवरी</strong> — घर के दरवाज़े तक टेम्पो से डिलीवरी`
        : `<strong>₹${deliveryRate} Home Delivery</strong> — Ghar ke gate tak Tempo se delivery`;
    }
    if (fSrvBulk) {
      if (isHi) {
        fSrvBulk.innerHTML =
          discPct > 0
            ? `<strong>पार्टी और फंक्शन बल्क ऑर्डर</strong> — ${minBulk}+ जार पर <strong>${discPct}% छूट</strong> (₹${bulkRate}/जार)`
            : `<strong>पार्टी और फंक्शन बल्क ऑर्डर</strong> — ₹${bulkRate}/जार बल्क सप्लाई`;
      } else {
        fSrvBulk.innerHTML =
          discPct > 0
            ? `<strong>Party &amp; Function Bulk Order</strong> — ${minBulk}+ Jars pe <strong>${discPct}% OFF</strong> (₹${bulkRate}/jar)`
            : `<strong>Party &amp; Function Bulk Order</strong> — ₹${bulkRate}/jar bulk supply`;
      }
    }
    if (fAreas) {
      const areaJoined = dropdownAreas.map((a) => (isHi ? AREA_HI_MAP[a] || a : a)).join(', ');
      fAreas.innerHTML = isHi
        ? `<strong>${escapeHtml(areaJoined)}</strong> में रोज़ाना टेम्पो राउंड।`
        : `<strong>${escapeHtml(cfg.deliveryAreas.join(', '))}</strong> mein rozana Tempo rounds.`;
    }
    if (fPlant) {
      fPlant.innerHTML = isHi
        ? `<strong>प्योर एक्वा RO प्लांट, बालीडीह</strong> (${escapeHtml(cfg.plantAddress)}) | <strong>सुबह और शाम डिलीवरी राउंड (प्लांट खुला: 6:00 AM – 11:00 PM)</strong>`
        : `<strong>${escapeHtml(cfg.brandTitle)} RO Plant, Balidih</strong> (${escapeHtml(cfg.plantAddress)}) | <strong>${escapeHtml(cfg.plantTiming)}</strong>`;
    }

    // 9. Section Visibility Toggles
    const videoCol = document.getElementById('heroVideoCol');
    const bulkSec = document.getElementById('bulk-calculator');
    const bulkWave = document.getElementById('bulkSectionWave');
    const tempoSec = document.getElementById('tempo-route');
    const tempoWave = document.getElementById('tempoSectionWave');
    if (videoCol) videoCol.hidden = !cfg.showHeroVideo;
    if (bulkSec) bulkSec.hidden = !cfg.showBulkCalculator;
    if (bulkWave) bulkWave.hidden = !cfg.showBulkCalculator;
    if (tempoSec) tempoSec.hidden = !cfg.showTempoRoute;
    if (tempoWave) tempoWave.hidden = !cfg.showTempoRoute;

    // 10. Optional FSSAI row in Lab Report Modal
    const labFssaiRow = document.getElementById('labFssaiRow');
    const labFssaiNumber = document.getElementById('labFssaiNumber');
    const cleanFssai = String(cfg.fssaiNumber || '').trim();
    if (labFssaiRow && labFssaiNumber) {
      if (cleanFssai) {
        labFssaiNumber.textContent = cleanFssai;
        labFssaiRow.hidden = false;
      } else {
        labFssaiNumber.textContent = '';
        labFssaiRow.hidden = true;
      }
    }

    updateOrderPricing();
    if (typeof refreshBulkCalculatorFn === 'function') refreshBulkCalculatorFn();
  }

  async function fetchPublicConfigFromServer() {
    try {
      const res = await fetch('/api/public-config', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.config) {
        remotePublicConfig = data.config;
        applySiteSettingsToDom();
      }
      if (data && data.tempo && typeof applyLiveStatus === 'function') {
        applyLiveStatus(data.tempo);
      }
    } catch (_) {
      // Fall back to local/default config silently
    }
  }

  function applyLanguage(lang) {
    const isHi = lang === 'hi';
    currentUiLang = isHi ? 'hi' : 'en';
    document.documentElement.lang = isHi ? 'hi' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!el.dataset.i18nEn) el.dataset.i18nEn = el.textContent;
      if (isHi && HI_TRANSLATIONS[key]) {
        el.textContent = HI_TRANSLATIONS[key];
      } else if (!isHi && el.dataset.i18nEn) {
        el.textContent = el.dataset.i18nEn;
      }
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (!el.dataset.i18nPhEn) el.dataset.i18nPhEn = el.getAttribute('placeholder') || '';
      if (isHi && HI_PLACEHOLDERS[key]) {
        el.setAttribute('placeholder', HI_PLACEHOLDERS[key]);
      } else if (!isHi) {
        el.setAttribute('placeholder', el.dataset.i18nPhEn);
      }
    });
    const toggleBtn = document.getElementById('langToggleBtn');
    if (toggleBtn) {
      toggleBtn.textContent = isHi ? 'Eng / हिंदी' : 'हिंदी / Eng';
      toggleBtn.setAttribute('aria-pressed', isHi ? 'true' : 'false');
    }
    try {
      applySiteSettingsToDom();
      applyLiveStatus(currentLiveState);
      updateOrderPricing();
      refreshBulkCalculatorFn();
      if (typeof refreshVideoLangFn === 'function') refreshVideoLangFn();
    } catch (_) {
      // Ignore if DOM not fully bound yet
    }
  }

  function initLanguageToggle() {
    let saved = 'en';
    try {
      saved = localStorage.getItem(LANG_STORAGE_KEY) === 'hi' ? 'hi' : 'en';
    } catch (_) {
      saved = 'en';
    }
    applyLanguage(saved);
    const toggleBtn = document.getElementById('langToggleBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        let current = 'en';
        try {
          current = localStorage.getItem(LANG_STORAGE_KEY) === 'hi' ? 'hi' : 'en';
        } catch (_) {
          current = 'en';
        }
        const next = current === 'hi' ? 'en' : 'hi';
        try {
          localStorage.setItem(LANG_STORAGE_KEY, next);
        } catch (_) {
          // Ignore storage error
        }
        applyLanguage(next);
      });
    }
  }

  function initPwaSupport() {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration failure on unsupported/dev origins
      });
    }
    let deferredPrompt = null;
    const installBtn = document.getElementById('pwaInstallBtn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.hidden = false;
    });
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice.catch(() => null);
        deferredPrompt = null;
        installBtn.hidden = true;
      });
    }
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      if (installBtn) installBtn.hidden = true;
    });
  }

  function initOrderTracker() {
    const modal = document.getElementById('trackOrderModal');
    const backdrop = document.getElementById('trackOrderBackdrop');
    const closeBtn = document.getElementById('closeTrackOrderBtn');
    const openHdrBtn = document.getElementById('openTrackModalBtn');
    const openBookingBtn = document.getElementById('bookingTrackOrderBtn');
    const form = document.getElementById('trackOrderForm');
    const input = document.getElementById('trackQueryInput');
    const submitBtn = document.getElementById('trackSubmitBtn');
    const resultBox = document.getElementById('trackResultBox');
    if (!modal || !backdrop) return;

    const toggle = (open) => {
      modal.hidden = !open;
      backdrop.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      if (open && input) setTimeout(() => input.focus(), 60);
    };
    if (openHdrBtn) openHdrBtn.addEventListener('click', () => toggle(true));
    if (openBookingBtn) openBookingBtn.addEventListener('click', () => toggle(true));
    if (closeBtn) closeBtn.addEventListener('click', () => toggle(false));
    backdrop.addEventListener('click', () => toggle(false));

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const q = input ? input.value.trim() : '';
        if (!q) {
          if (resultBox) resultBox.innerHTML = '<p class="form-feedback error">Mobile number ya Order ID daalein.</p>';
          return;
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Checking...';
        }
        try {
          const res = await fetch('/api/orders/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: q })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) {
            if (resultBox) resultBox.innerHTML = `<p class="form-feedback error">${escapeHtml(data?.error || 'Order track nahi ho paya.')}</p>`;
          } else if (!Array.isArray(data.orders) || data.orders.length === 0) {
            if (resultBox) resultBox.innerHTML = '<p style="color:#64748b;font-size:0.86rem;text-align:center;padding:10px;">Koi recent order nahi mila. Number ya Order ID check karein.</p>';
          } else if (resultBox) {
            const ordersHtml = data.orders
              .map((o) => {
                const labelMap = {
                  new: 'Order Booked',
                  confirmed: 'Confirmed',
                  out: 'Tempo Nikla',
                  delivered: 'Delivered'
                };
                const stepsHtml = (o.timeline || [])
                  .map((st, idx, arr) => {
                    const displayLabel = labelMap[st.key] || st.label;
                    const isCurrent = Boolean(st.current) && !st.failed;
                    return `
                      <div class="track-stepper-node ${st.done ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''} ${st.failed ? 'is-failed' : ''}">
                        <span class="track-step-dot">${st.done ? (st.failed ? '✕' : '✓') : idx + 1}</span>
                        <span class="track-step-label">${escapeHtml(displayLabel)}</span>
                        ${idx < arr.length - 1 ? '<span class="track-step-line" aria-hidden="true"></span>' : ''}
                      </div>
                    `;
                  })
                  .join('');
                return `
                  <div class="track-order-card">
                    <div class="track-order-head">
                      <strong>#${escapeHtml(o.id)} • ${o.jars} Jar(s) • ₹${Number(o.amount || 0).toLocaleString('en-IN')}</strong>
                      <span>${escapeHtml(o.isoDate || o.createdAt)}</span>
                    </div>
                    <div class="track-stepper">${stepsHtml}</div>
                  </div>
                `;
              })
              .join('');

            const ref = data.referralProgress;
            const refHtml = ref
              ? `
                <div style="margin-top:12px;padding:12px;border-radius:12px;background:#f0f9ff;border:1px solid #bae6fd;font-size:0.82rem;">
                  <div style="font-weight:800;color:#0c4a6e;">🎁 Referral Progress (${escapeHtml(ref.referralCode)})</div>
                  <p style="margin:4px 0 0;color:#334155;">
                    Verified Friends: <strong>${Number(ref.verifiedCount || 0)} / 3</strong>
                    ${ref.pendingCount > 0 ? ` • Pending Delivery: <strong>${Number(ref.pendingCount)}</strong>` : ''}
                    ${ref.freeJarsAvailable > 0 ? ` • <strong style="color:#047857;">🎉 ${ref.freeJarsAvailable} Free Jar Unlocked!</strong>` : ''}
                  </p>
                </div>
              `
              : '';

            resultBox.innerHTML = ordersHtml + refHtml;
          }
        } catch (_) {
          if (resultBox) resultBox.innerHTML = '<p class="form-feedback error">Network error — dobara try karein.</p>';
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = '🔍 Status Dekhein';
          }
        }
      });
    }
  }

  async function initQrAndReferralFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = String(params.get('ref') || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
      if (refParam) {
        activeReferralCode = refParam;
        try {
          localStorage.setItem('pure_aqua_ref_code', refParam);
          localStorage.setItem('pure_aqua_ref_v1', refParam);
        } catch (_) {}
      } else {
        try {
          activeReferralCode =
            localStorage.getItem('pure_aqua_ref_code') || localStorage.getItem('pure_aqua_ref_v1') || '';
        } catch (_) {}
      }
      const refPill = document.getElementById('referralAppliedPill');
      if (refPill && activeReferralCode) {
        refPill.textContent = `🎁 Friend Referral Code Applied (${activeReferralCode})`;
        refPill.hidden = false;
      }

      const qToken = String(params.get('q') || '').trim();
      if (!/^[a-f0-9]{16,64}$/i.test(qToken)) return;

      const res = await fetch(`/api/qr-customer?token=${encodeURIComponent(qToken)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok || !data?.profile) return;

      activeQrProfile = data.profile;
      const banner = document.getElementById('qrQuickOrderBanner');
      const bannerText = document.getElementById('qrQuickBannerText');
      const quickBtn = document.getElementById('qrQuickOrderBtn');
      const qty = Math.max(1, Number(activeQrProfile.defaultJars || 1));

      if (custNameInput && !custNameInput.value) custNameInput.value = activeQrProfile.firstName || '';
      if (custColonySelect && activeQrProfile.area) {
        const matched = Array.from(custColonySelect.options || []).find((o) =>
          o.value.toLowerCase().includes(activeQrProfile.area.toLowerCase())
        );
        if (matched) custColonySelect.value = matched.value;
      }
      if (jarQtyInput) {
        jarQtyInput.value = String(qty);
        updateOrderPricing();
      }
      if (banner && bannerText && quickBtn) {
        bannerText.innerHTML = `💧 Welcome back, <strong>${escapeHtml(activeQrProfile.firstName)}</strong> (${escapeHtml(activeQrProfile.area || 'Balidih')} • ${escapeHtml(activeQrProfile.maskedPhone)})`;
        quickBtn.textContent = `💧 ${qty} Jar Abhi Mangwayein`;
        banner.hidden = false;
        quickBtn.addEventListener('click', async () => {
          quickBtn.disabled = true;
          quickBtn.textContent = 'Booking...';
          const cfg = getSiteConfig();
          const unitRate = cfg.homeDeliveryRate;
          const total = qty * unitRate;
          try {
            const orderRes = await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                order: {
                  qrToken: activeQrProfile.qrToken,
                  customerName: activeQrProfile.firstName,
                  address: activeQrProfile.area || 'Balidih',
                  jars: qty,
                  amount: total,
                  mode: 'delivery',
                  modeLabel: 'QR 1-Tap Delivery',
                  paymentMethod: '💵 Cash',
                  referredBy: activeReferralCode || null,
                }
              })
            });
            const orderData = await orderRes.json().catch(() => ({}));
            if (orderRes.ok && orderData?.ok) {
              showFeedback(orderFeedback, `✅ 1-Tap QR Order #${orderData.orderId} (${qty} Jar • ₹${total}) confirm ho gaya!`);
            } else {
              showFeedback(orderFeedback, orderData?.error || 'QR order failed — neeche form se submit karein.', true);
            }
          } catch (_) {
            showFeedback(orderFeedback, 'Network error — neeche form se submit karein.', true);
          } finally {
            quickBtn.disabled = false;
            quickBtn.textContent = `💧 ${qty} Jar Abhi Mangwayein`;
          }
        });
      }
    } catch (_) {
      // Ignore URL/QR lookup errors
    }
  }

  function init() {
    setDefaultEventDate();
    applySiteSettingsToDom();
    initLiveTempoStrip();
    fetchPublicConfigFromServer();
    initLanguageToggle();
    initPwaSupport();
    initOrderTracker();
    initQrAndReferralFromUrl();
    initPlayableWaterDrop();
    initHeroWaveTitle();
    initPurifyVideoClip();
    initWaterButtonRipples();
    initScrollReveal();
    bindNavigation();
    bindOrderForm();
    renderRepeatOrderBanner();
    bindBulkCalculator();
    bindLabModal();
    bindVoiceOrderModal();
    bindParentsPlanModal();
    bindUpiCopy();
    initFooterAccordions();
    updateOrderPricing();

    window.addEventListener('pureaqua:settings-updated', applySiteSettingsToDom);
    window.addEventListener('storage', (ev) => {
      if (ev.key === SETTINGS_KEY) applySiteSettingsToDom();
      if (ev.key === TEMPO_STATUS_KEY) initLiveTempoStrip();
    });
  }

  function loadOrders() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {
      // Fallback
    }
    return [];
  }

  function saveOrders() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    } catch (_) {
      // Ignore
    }
  }

  function setDefaultEventDate() {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (eventDateInput) {
      eventDateInput.min = iso;
      if (!eventDateInput.value) eventDateInput.value = iso;
    }
    if (bulkEventDate) {
      bulkEventDate.min = iso;
      if (!bulkEventDate.value) bulkEventDate.value = iso;
    }
  }

  function formatCurrentTime() {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  function normalizeIndianPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

    if (!/^[6-9]\d{9}$/.test(digits)) {
      return { valid: false, digits, reason: '6, 7, 8 ya 9 se shuru hone wala 10-digit number daalein.' };
    }
    if (/^(\d)\1{9}$/.test(digits) || new Set(digits).size < 3) {
      return { valid: false, digits, reason: 'Fake / repeated digits allow nahi hain — sahi mobile number daalein.' };
    }
    if ('01234567890123456789'.includes(digits) || '98765432109876543210'.includes(digits)) {
      return { valid: false, digits, reason: 'Sequence number allow nahi hai — sahi mobile number daalein.' };
    }
    return { valid: true, digits, reason: '' };
  }

  // =========================================================================
  // LIVE TEMPO STRIP (AUTO IST CLOCK + LOCAL BROWSER STORAGE SYNC)
  // =========================================================================
  function getAutoIstStatus() {
    const utcMs = Date.now() + new Date().getTimezoneOffset() * 60000;
    const istDate = new Date(utcMs + 5.5 * 3600000);
    const istHour = istDate.getHours();

    const isHi = isHindiMode();
    if (istHour >= 7 && istHour < 11) {
      return {
        text: isHi
          ? '🟢 सुबह का टेम्पो राउंड चल रहा है (7:00 – 11:00 AM) • बालीडीह रूट'
          : '🟢 Morning Round chal raha hai (7:00 – 11:00 AM) • Balidih Route',
        closed: false
      };
    }
    if (istHour >= 16 && istHour < 20) {
      return {
        text: isHi
          ? '🟢 शाम का टेम्पो राउंड चल रहा है (4:00 – 8:00 PM) • बालीडीह रूट'
          : '🟢 Evening Round chal raha hai (4:00 – 8:00 PM) • Balidih Route',
        closed: false
      };
    }
    if (istHour >= 21 || istHour < 6) {
      return {
        text: isHi
          ? '🔴 प्लांट अभी बंद है (रात 9:00 – सुबह 6:00 बजे) • सुबह 6 AM खुलेगा'
          : '🔴 Plant Closed (9:00 PM – 6:00 AM) • Subah 6 AM khulega',
        closed: true
      };
    }
    return {
      text: isHi
        ? '💧 प्लांट खुला है • सुबह (7–11 AM) और शाम (4–8 PM) टेम्पो राउंड'
        : '💧 Plant Khula Hai • Morning (7–11 AM) & Evening (4–8 PM) Round',
      closed: false
    };
  }

  function applyLiveStatus(nextState) {
    const safeState = {
      mode: nextState && nextState.mode === 'manual' ? 'manual' : 'auto',
      message: nextState && typeof nextState.message === 'string' ? nextState.message.trim() : '',
      tds:
        nextState && Number.isFinite(Number(nextState.tds)) && Number(nextState.tds) >= 10
          ? Math.min(500, Math.round(Number(nextState.tds)))
          : DEFAULT_TDS
    };
    currentLiveState = safeState;

    const istNow = getAutoIstStatus();

    const displayText =
      safeState.mode === 'manual' && safeState.message ? safeState.message : istNow.text;
    const isClosed =
      safeState.mode === 'manual' && safeState.message
        ? /band|closed|🔴/i.test(safeState.message)
        : istNow.closed;

    if (tempoStatusStrip) tempoStatusStrip.hidden = false;
    if (tempoStatusText) tempoStatusText.textContent = displayText;
    if (tempoRadarDot) tempoRadarDot.classList.toggle('is-closed', isClosed);

    if (heroTdsText) {
      heroTdsText.textContent = isHindiMode()
        ? `💧 आज का TDS: ${safeState.tds} (मीठा पानी) • UV शुद्ध • सील पैक जार`
        : `💧 Aaj ka TDS: ${safeState.tds} (Meetha Paani) • UV Pure • Sealed Jar`;
    }
    if (labModalTdsCell) {
      labModalTdsCell.innerHTML = `<strong>${safeState.tds} ppm</strong>`;
    }
  }

  // =========================================================================
  // WATER RIPPLE BUTTONS & LIGHTWEIGHT SCROLL REVEAL
  // =========================================================================
  function initWaterButtonRipples() {
    const selector = '.btn-pill, .btn-whatsapp-cta, .btn-repeat-order, .btn-primary, .fab-btn';
    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest(selector);
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      if (!rect.width) return;

      const size = Math.max(rect.width, rect.height) * 0.8;
      const ripple = document.createElement('span');
      ripple.className = 'btn-ripple';
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

      btn.appendChild(ripple);
      setTimeout(() => {
        if (ripple.parentNode) ripple.remove();
      }, 650);
    });
  }

  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal-on-scroll');
    if (!items.length || !('IntersectionObserver' in window)) return;

    document.documentElement.classList.add('has-reveal-ready');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  function initLiveTempoStrip() {
    let saved = null;
    try {
      const raw = localStorage.getItem(TEMPO_STATUS_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (_) {
      saved = null;
    }

    applyLiveStatus(saved || { mode: 'auto', message: '', tds: DEFAULT_TDS });

    // Refresh Auto IST message every minute
    setInterval(() => {
      if (currentLiveState.mode === 'auto') {
        applyLiveStatus(currentLiveState);
      }
    }, 60000);
  }

  // =========================================================================
  // PLAYABLE HEADER WATER DROP (CHHEENTA / SPLASH ON TOUCH OR CLICK)
  // =========================================================================
  function initPlayableWaterDrop() {
    const dropToy = document.getElementById('brandDropToy');
    if (!dropToy) return;

    let lastHoverSplash = 0;

    function triggerSplash(count = 14) {
      const rect = dropToy.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      dropToy.classList.remove('is-splashing');
      void dropToy.offsetWidth;
      dropToy.classList.add('is-splashing');

      const ring = document.createElement('span');
      ring.className = 'splash-ring';
      dropToy.appendChild(ring);
      setTimeout(() => {
        if (ring.parentNode) ring.remove();
      }, 680);

      for (let i = 0; i < count; i += 1) {
        const droplet = document.createElement('span');
        droplet.className = 'splash-droplet';

        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 38 + Math.random() * 68;
        const tx = Math.cos(angle) * speed;
        const ty = Math.sin(angle) * speed + 24;
        const rotDeg = (Math.atan2(ty, tx) * 180) / Math.PI + 90;
        const size = 6 + Math.random() * 6;
        const dur = 500 + Math.random() * 260;

        droplet.style.left = `${cx}px`;
        droplet.style.top = `${cy}px`;
        droplet.style.width = `${size}px`;
        droplet.style.height = `${size * 1.35}px`;
        droplet.style.setProperty('--tx', `${tx.toFixed(1)}px`);
        droplet.style.setProperty('--ty', `${ty.toFixed(1)}px`);
        droplet.style.setProperty('--rot', `${rotDeg.toFixed(0)}deg`);
        droplet.style.setProperty('--dur', `${dur.toFixed(0)}ms`);
        droplet.style.setProperty('--endScale', String((0.15 + Math.random() * 0.35).toFixed(2)));

        document.body.appendChild(droplet);
        setTimeout(() => {
          if (droplet.parentNode) droplet.remove();
        }, dur + 50);
      }
    }

    dropToy.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerSplash(16);
    });

    dropToy.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      triggerSplash(14);
    });

    dropToy.addEventListener('pointerenter', () => {
      const now = Date.now();
      if (now - lastHoverSplash > 280) {
        lastHoverSplash = now;
        triggerSplash(11);
      }
    });

    dropToy.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        triggerSplash(16);
      }
    });
  }

  // =========================================================================
  // INTERACTIVE PER-LETTER COLORFUL WAVE HEADINGS (HERO + BOOKING)
  // =========================================================================
  function attachWaveDance(titleEl, rawText) {
    if (!titleEl) return;

    const palette = ['#0284c7', '#0ea5e9', '#16a34a', '#7c3aed', '#ea580c', '#0891b2'];
    titleEl.textContent = '';
    const charSpans = [];

    rawText.split(/(\s+)/).forEach((token) => {
      if (/^\s+$/.test(token)) {
        titleEl.appendChild(document.createTextNode(token));
        return;
      }
      const wordSpan = document.createElement('span');
      wordSpan.className = 'wave-word';
      for (const ch of token) {
        const chSpan = document.createElement('span');
        chSpan.className = 'wave-char';
        chSpan.textContent = ch;
        chSpan.dataset.charIndex = String(charSpans.length);
        charSpans.push(chSpan);
        wordSpan.appendChild(chSpan);
      }
      titleEl.appendChild(wordSpan);
    });

    function clearWave() {
      charSpans.forEach((el) => {
        el.classList.remove('is-active', 'is-neighbor');
      });
    }

    function activateAtTarget(target, clientX) {
      if (!target) return;
      const idx = parseInt(target.dataset.charIndex, 10);
      const colorOffset = Math.floor(((clientX || idx * 20) / 34) % palette.length);
      clearWave();

      target.style.setProperty('--char-hover-color', palette[colorOffset]);
      target.classList.add('is-active');

      [-1, 1, -2, 2].forEach((offset) => {
        const neighbor = charSpans[idx + offset];
        if (neighbor) {
          neighbor.style.setProperty(
            '--char-neighbor-color',
            palette[(colorOffset + Math.abs(offset)) % palette.length]
          );
          neighbor.classList.add('is-neighbor');
        }
      });
    }

    titleEl.addEventListener('pointermove', (e) => {
      activateAtTarget(e.target.closest('.wave-char'), e.clientX);
    });

    titleEl.addEventListener('pointerdown', (e) => {
      activateAtTarget(e.target.closest('.wave-char'), e.clientX);
      setTimeout(clearWave, 650);
    });

    titleEl.addEventListener('pointerleave', clearWave);
  }

  function initHeroWaveTitle() {
    attachWaveDance(
      document.getElementById('bookingWaveTitle'),
      'Ghar Baithe Paani Mangwayein'
    );
  }

  // =========================================================================
  // REALISTIC WATER PURIFICATION VIDEO CLIP (60FPS CANVAS MOTION REEL)
  // =========================================================================
  function initPurifyVideoClip() {
    const canvas = document.getElementById('purifyVideoCanvas');
    const captionEl = document.getElementById('purifyVideoCaption');
    const progressEl = document.getElementById('purifyVideoProgress');
    const toggleBtn = document.getElementById('purifyPlayToggleBtn');
    if (!canvas || !canvas.getContext) return;

    const ctx = canvas.getContext('2d');
    const stages = [
      {
        src: 'assets/story-plant.webp',
        caption: '1/5 • Customer Ne Order Place Kiya! 📲',
        showBookingCard: true
      },
      {
        src: 'assets/story-plant.webp',
        caption: '2/5 • Pure Aqua Plant Se Fresh Jar Pack! 🏭',
        showBookingCard: false
      },
      {
        src: 'assets/story-tempo.webp',
        caption: '3/5 • Tempo Turant Plant Se Nikal Gaya! 🚚',
        showBookingCard: false
      },
      {
        src: 'assets/story-delivery.webp',
        caption: '4/5 • Ghar Ke Gate Par Safe Delivery! 🏠',
        showBookingCard: false
      },
      {
        src: 'assets/purify-3.webp',
        caption: '5/5 • Customer Khush! 100% Swachh Paani 😊',
        showBookingCard: false
      }
    ];

    const loadedImgs = [];
    stages.forEach((st, idx) => {
      const img = new Image();
      img.src = st.src;
      loadedImgs[idx] = img;
    });

    const bubbles = Array.from({ length: 14 }, (_, i) => ({
      x: (i / 14) * canvas.width + Math.random() * 26,
      y: Math.random() * canvas.height,
      r: 2 + Math.random() * 4,
      speed: 0.45 + Math.random() * 0.75
    }));

    const STAGE_MS = 3800;
    const TOTAL_MS = STAGE_MS * stages.length;
    const FADE_MS = 600;

    let playing = true;
    let elapsedMs = 0;
    let lastTs = performance.now();
    let lastStageIdx = -1;

    function drawCover(img, zoom, panX, alpha) {
      if (!img || !img.complete || !img.naturalWidth) return;
      const cw = canvas.width;
      const ch = canvas.height;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const canvasRatio = cw / ch;
      let drawW;
      let drawH;
      if (imgRatio > canvasRatio) {
        drawH = ch * zoom;
        drawW = drawH * imgRatio;
      } else {
        drawW = cw * zoom;
        drawH = drawW / imgRatio;
      }
      const dx = (cw - drawW) / 2 + panX;
      const dy = (ch - drawH) / 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();
    }

    function drawBookingPopupOverlay(stageProgress) {
      const slideIn = Math.min(1, stageProgress * 3.5);
      const yOffset = (1 - slideIn) * 18;
      const cardW = 350;
      const cardH = 78;
      const x = (canvas.width - cardW) / 2;
      const y = canvas.height / 2 - cardH / 2 - 12 + yOffset;

      ctx.save();
      ctx.globalAlpha = Math.min(1, slideIn);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, cardW, cardH, 14);
      } else {
        ctx.rect(x, y, cardW, cardH);
      }
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#16a34a';
      ctx.stroke();

      ctx.fillStyle = '#16a34a';
      ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('📲 Naya Order Book Hua (WhatsApp)', x + 16, y + 28);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('2 Jars (20L) • Balidih Main Road — ₹40', x + 16, y + 51);

      ctx.fillStyle = '#0284c7';
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🚚 Tempo abhi plant se nikal raha hai...', x + 16, y + 68);
      ctx.restore();
    }

    function renderFrame(now) {
      const frameTime = Number.isFinite(now) ? now : performance.now();
      const rawDelta = frameTime - lastTs;
      const dt = Number.isFinite(rawDelta) ? Math.max(0, Math.min(80, rawDelta)) : 0;
      lastTs = frameTime;
      if (playing) {
        const currentElapsed = Number.isFinite(elapsedMs) ? elapsedMs : 0;
        elapsedMs = (currentElapsed + dt) % TOTAL_MS;
      }

      const normalizedElapsed = Number.isFinite(elapsedMs)
        ? ((elapsedMs % TOTAL_MS) + TOTAL_MS) % TOTAL_MS
        : 0;
      const stageIdx = Math.max(0, Math.min(stages.length - 1, Math.floor(normalizedElapsed / STAGE_MS)));
      const currentStage = stages[stageIdx] || stages[0];
      const stageLocal = normalizedElapsed - stageIdx * STAGE_MS;
      const stageProgress = stageLocal / STAGE_MS;
      const nextIdx = (stageIdx + 1) % stages.length;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const zoomCurr = 1.0 + stageProgress * 0.08;
      const panCurr = (stageIdx % 2 === 0 ? -1 : 1) * stageProgress * 12;
      drawCover(loadedImgs[stageIdx], zoomCurr, panCurr, 1);

      if (stageLocal > STAGE_MS - FADE_MS) {
        const fadeAlpha = (stageLocal - (STAGE_MS - FADE_MS)) / FADE_MS;
        drawCover(loadedImgs[nextIdx], 1.0, 0, fadeAlpha);
      }

      if (currentStage?.showBookingCard) {
        drawBookingPopupOverlay(stageProgress);
      }

      // Soft aqua sheen & shimmering water micro-bubbles overlay
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, 'rgba(14, 165, 233, 0.08)');
      grad.addColorStop(1, 'rgba(6, 24, 41, 0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      bubbles.forEach((b) => {
        if (playing) {
          b.y -= b.speed;
          if (b.y < -10) b.y = canvas.height + 10;
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
        ctx.stroke();
      });

      if (captionEl && currentStage && stageIdx !== lastStageIdx) {
        lastStageIdx = stageIdx;
        captionEl.textContent = isHindiMode()
          ? VIDEO_CAPTIONS_HI[stageIdx] || currentStage.caption
          : currentStage.caption;
      }
      if (progressEl) {
        progressEl.style.width = `${((normalizedElapsed / TOTAL_MS) * 100).toFixed(1)}%`;
      }

      rafId = null;
      if (inViewport && tabVisible) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    let inViewport = true;
    let tabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let rafId = null;

    function scheduleNextFrame() {
      if (inViewport && tabVisible && !rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    }

    function updateVideoLabels() {
      if (toggleBtn) {
        toggleBtn.textContent = playing
          ? isHindiMode()
            ? HI_TRANSLATIONS.video_pause_btn
            : '⏸ Pause'
          : isHindiMode()
          ? HI_TRANSLATIONS.video_play_btn
          : '▶ Play';
      }
      if (captionEl && lastStageIdx >= 0 && stages[lastStageIdx]) {
        captionEl.textContent = isHindiMode()
          ? VIDEO_CAPTIONS_HI[lastStageIdx] || stages[lastStageIdx].caption
          : stages[lastStageIdx].caption;
      }
    }

    refreshVideoLangFn = updateVideoLabels;

    function togglePlay() {
      playing = !playing;
      updateVideoLabels();
      if (playing) scheduleNextFrame();
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(
        (entries) => {
          inViewport = Boolean(entries[0]?.isIntersecting);
          if (inViewport) scheduleNextFrame();
        },
        { threshold: 0.05 }
      );
      obs.observe(canvas);
    }

    document.addEventListener('visibilitychange', () => {
      tabVisible = !document.hidden;
      if (tabVisible) scheduleNextFrame();
    });

    if (toggleBtn) toggleBtn.addEventListener('click', togglePlay);
    canvas.addEventListener('click', togglePlay);

    scheduleNextFrame();
  }

  // =========================================================================
  // NAVIGATION, LIQUID BUBBLE & CLEAR SECTION HIGHLIGHT SCROLL
  // =========================================================================
  function flashTargetSection(sectionId) {
    const sec = document.getElementById(sectionId);
    if (!sec) return;
    const card = sec.querySelector('.card, .short-footer-card, .rate-cards-grid') || sec;
    card.classList.remove('target-flash');
    void card.offsetWidth;
    card.classList.add('target-flash');
    setTimeout(() => card.classList.remove('target-flash'), 1200);
  }

  function bindNavigation() {
    const nav = document.getElementById('desktopNav');
    const bubble = document.getElementById('navLiquidBubble');
    const navLinks = nav ? Array.from(nav.querySelectorAll('a[data-section]')) : [];
    let currentSectionId = 'rates';
    let manualLockUntil = 0;

    function moveBubbleTo(linkEl) {
      if (!nav || !bubble || !linkEl) return;
      const navRect = nav.getBoundingClientRect();
      const linkRect = linkEl.getBoundingClientRect();
      if (!linkRect.width) return;
      bubble.style.left = `${linkRect.left - navRect.left}px`;
      bubble.style.width = `${linkRect.width}px`;
      bubble.classList.add('is-visible');
      navLinks.forEach((l) => l.classList.toggle('bubble-target', l === linkEl));
    }

    function setActiveSection(sectionId) {
      currentSectionId = sectionId;
      let activeLink = null;
      navLinks.forEach((l) => {
        const isMatch = l.getAttribute('data-section') === sectionId;
        l.classList.toggle('active', isMatch);
        if (isMatch) activeLink = l;
      });
      if (activeLink) moveBubbleTo(activeLink);
    }

    navLinks.forEach((link) => {
      link.addEventListener('mouseenter', () => moveBubbleTo(link));
      link.addEventListener('focus', () => moveBubbleTo(link));
      link.addEventListener('click', (e) => {
        const secId = link.getAttribute('data-section');
        const target = document.getElementById(secId);
        if (target) {
          e.preventDefault();
          manualLockUntil = Date.now() + 900;
          setActiveSection(secId);
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(() => flashTargetSection(secId), 260);
        }
      });
    });

    if (nav) {
      nav.addEventListener('mouseleave', () => {
        const currentLink = navLinks.find((l) => l.getAttribute('data-section') === currentSectionId);
        if (currentLink) moveBubbleTo(currentLink);
      });
    }

    // Update active bubble smoothly while scrolling
    const trackedIds = ['rates', 'order', 'bulk-calculator', 'tempo-route', 'footer-contact'];
    window.addEventListener(
      'scroll',
      () => {
        if (Date.now() < manualLockUntil) return;
        const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
        if (nearBottom) {
          setActiveSection('footer-contact');
          return;
        }
        const offsetY = window.scrollY + 130;
        let matched = 'rates';
        trackedIds.forEach((id) => {
          const el = document.getElementById(id);
          if (el && el.offsetTop <= offsetY) matched = id;
        });
        setActiveSection(matched);
      },
      { passive: true }
    );

    window.addEventListener('resize', () => {
      const currentLink = navLinks.find((l) => l.getAttribute('data-section') === currentSectionId);
      if (currentLink) moveBubbleTo(currentLink);
    });

    setTimeout(() => setActiveSection('rates'), 60);

    if (mobileMenuBtn && mobileNav) {
      mobileMenuBtn.addEventListener('click', () => {
        const hidden = mobileNav.hasAttribute('hidden');
        if (hidden) {
          mobileNav.removeAttribute('hidden');
          mobileMenuBtn.setAttribute('aria-expanded', 'true');
        } else {
          mobileNav.setAttribute('hidden', '');
          mobileMenuBtn.setAttribute('aria-expanded', 'false');
        }
      });

      mobileNav.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', () => {
          const secId = link.getAttribute('href').slice(1);
          setTimeout(() => flashTargetSection(secId), 280);
          mobileNav.setAttribute('hidden', '');
          mobileMenuBtn.setAttribute('aria-expanded', 'false');
        });
      });

      const mobileOwner = mobileNav.querySelector('button');
      if (mobileOwner) {
        mobileOwner.addEventListener('click', () => {
          mobileNav.setAttribute('hidden', '');
          mobileMenuBtn.setAttribute('aria-expanded', 'false');
        });
      }
    }

    const heroOrderBtn = document.getElementById('heroOrderNowBtn');
    if (heroOrderBtn) {
      heroOrderBtn.addEventListener('click', (e) => {
        const target = document.getElementById('order');
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(() => flashTargetSection('order'), 280);
        }
      });
    }

    document.querySelectorAll('[data-pick-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-pick-mode');
        setOrderMode(mode);
        const target = document.getElementById('order');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setTimeout(() => flashTargetSection('order'), 280);
        }
      });
    });
  }

  // =========================================================================
  // 1-TAP REPEAT LAST ORDER (LOCALSTORAGE)
  // =========================================================================
  function loadLastOrder() {
    try {
      const raw = localStorage.getItem(LAST_ORDER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.name && parsed.phone && parsed.area && parsed.jars) {
        return parsed;
      }
    } catch (_) {
      // Ignore storage read errors
    }
    return null;
  }

  function saveLastOrder(data) {
    try {
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function renderRepeatOrderBanner() {
    if (!repeatOrderBanner || !repeatBannerText) return;
    const last = loadLastOrder();
    if (!last) {
      repeatOrderBanner.hidden = true;
      return;
    }

    repeatBannerText.innerHTML = `Welcome back <strong>${escapeHtml(last.name)} ji!</strong> Pichli baar aapne <strong>${last.jars} jar</strong> (${escapeHtml(last.area)}) mangwaye the —`;
    repeatOrderBanner.hidden = false;
  }

  function loadSavedHomeAddress() {
    try {
      const raw = localStorage.getItem(HOME_ADDR_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function saveHomeAddress(landmark, altPhone) {
    try {
      localStorage.setItem(HOME_ADDR_KEY, JSON.stringify({ landmark, altPhone }));
    } catch (_) {
      // Ignore
    }
  }

  function applyLastOrder() {
    const last = loadLastOrder();
    if (!last) return;

    setOrderMode(last.mode === 'bulk' ? 'bulk' : 'delivery');
    custNameInput.value = last.name;
    custPhoneInput.value = last.phone;

    const areaExists = Array.from(custColonySelect.options).some((opt) => opt.value === last.area);
    if (areaExists) custColonySelect.value = last.area;

    jarQtyInput.value = String(last.jars);
    if (last.locMode === 'gps' && last.gpsLink) {
      gpsCoordsLink = last.gpsLink;
      setLocationMode('gps', false);
      if (gpsStatusText) gpsStatusText.textContent = 'Pichla GPS location ready hai';
      if (gpsMapPreviewLink && gpsSuccessBox) {
        gpsMapPreviewLink.href = gpsCoordsLink;
        gpsSuccessBox.hidden = false;
      }
    } else {
      setLocationMode('home', false);
      if (homeLandmarkInput && last.landmark) homeLandmarkInput.value = last.landmark;
      if (homeAltPhoneInput && last.altPhone) homeAltPhoneInput.value = last.altPhone;
    }
    if (last.paymentMethod) setPaymentMethod(last.paymentMethod);
    if (last.instruction) setDeliveryInstruction(last.instruction);

    phoneHint.textContent = '✓ Sahi mobile number';
    phoneHint.classList.remove('error-hint');
    updateOrderPricing();

    showFeedback(orderFeedback, '✅ Pichle order ki saari details bhar di gayi hain! Ab niche Order Slip button dabayein.');
    document.getElementById('submitOrderBtn').focus();
  }

  // =========================================================================
  // MINIMAL HINGLISH ORDER FORM, GPS, 20L SVG JAR & DIGITAL SLIP
  // =========================================================================
  function bindOrderForm() {
    if (repeatOrderBtn) {
      repeatOrderBtn.addEventListener('click', applyLastOrder);
    }

    const savedHome = loadSavedHomeAddress();
    if (savedHome) {
      if (homeLandmarkInput && savedHome.landmark && !homeLandmarkInput.value) {
        homeLandmarkInput.value = savedHome.landmark;
      }
      if (homeAltPhoneInput && savedHome.altPhone && !homeAltPhoneInput.value) {
        homeAltPhoneInput.value = savedHome.altPhone;
      }
    }

    modeDeliveryBtn.addEventListener('click', () => setOrderMode('delivery'));
    modeBulkBtn.addEventListener('click', () => setOrderMode('bulk'));

    if (locTabGps) locTabGps.addEventListener('click', () => setLocationMode('gps', true));
    if (locTabHome) locTabHome.addEventListener('click', () => setLocationMode('home', false));
    if (retryGpsBtn) retryGpsBtn.addEventListener('click', captureGpsLocation);

    if (homeLandmarkInput) {
      homeLandmarkInput.addEventListener('input', () => {
        saveHomeAddress(homeLandmarkInput.value.trim(), homeAltPhoneInput ? homeAltPhoneInput.value.trim() : '');
      });
    }
    if (homeAltPhoneInput) {
      homeAltPhoneInput.addEventListener('input', () => {
        saveHomeAddress(homeLandmarkInput ? homeLandmarkInput.value.trim() : '', homeAltPhoneInput.value.trim());
      });
    }

    document.querySelectorAll('.payment-mode-pill[data-payment]').forEach((pill) => {
      pill.addEventListener('click', () => {
        setPaymentMethod(pill.getAttribute('data-payment'));
      });
    });

    document.querySelectorAll('.instruction-pill[data-instruction]').forEach((pill) => {
      pill.addEventListener('click', () => {
        setDeliveryInstruction(pill.getAttribute('data-instruction'));
      });
    });

    custPhoneInput.addEventListener('input', () => {
      const val = custPhoneInput.value.trim();
      if (!val) {
        phoneHint.textContent = '6, 7, 8 ya 9 se shuru hone wala 10-digit number';
        phoneHint.classList.remove('error-hint');
        return;
      }
      const { valid, reason } = normalizeIndianPhone(val);
      phoneHint.textContent = valid ? '✓ Sahi mobile number' : reason;
      phoneHint.classList.toggle('error-hint', !valid);
    });

    qtyMinusBtn.addEventListener('click', () => {
      const min = getMinJars();
      const step = orderMode === 'bulk' ? 10 : 1;
      const cur = parseInt(jarQtyInput.value, 10) || min;
      jarQtyInput.value = Math.max(min, cur - step);
      updateOrderPricing();
    });

    qtyPlusBtn.addEventListener('click', () => {
      const min = getMinJars();
      const step = orderMode === 'bulk' ? 10 : 1;
      const cur = parseInt(jarQtyInput.value, 10) || min;
      jarQtyInput.value = Math.min(1000, cur + step);
      updateOrderPricing();
    });

    jarQtyInput.addEventListener('input', updateOrderPricing);

    orderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleOrderSubmit();
    });

    if (closeOrderSlipBtn) closeOrderSlipBtn.addEventListener('click', closeOrderSlipModal);
    if (editOrderSlipBtn) editOrderSlipBtn.addEventListener('click', closeOrderSlipModal);
    if (orderSlipBackdrop) orderSlipBackdrop.addEventListener('click', closeOrderSlipModal);
    const confirmSlipWaForm = document.getElementById('confirmSlipWaForm');
    if (confirmSlipWaForm) {
      confirmSlipWaForm.addEventListener('submit', () => {
        if (!pendingDraftOrder) return;
        const { order } = pendingDraftOrder;
        const meta = order._rawMeta || {};
        saveLastOrder({
          name: meta.name || order.customerName,
          phone: meta.phone || order.phone,
          area: meta.area || 'Balidih Basti',
          jars: meta.jars || order.jars,
          locMode: meta.locMode || 'home',
          gpsLink: meta.gpsLink || '',
          landmark: meta.landmark || '',
          altPhone: meta.altPhone || '',
          paymentMethod: meta.paymentMethod || order.paymentMethod,
          instruction: meta.instruction || deliveryInstruction,
          mode: meta.mode || order.mode
        });
        try { localStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (_) {}
        const copy = { ...order };
        delete copy._rawMeta;
        orders.unshift(copy);
        saveOrders();
      });
    }
    if (payOnlineGatewayBtn) payOnlineGatewayBtn.addEventListener('click', startOnlinePaymentGateway);
    if (backToSlipSummaryBtn) backToSlipSummaryBtn.addEventListener('click', () => switchSlipView('summary'));
    if (verifyUtrBtn) verifyUtrBtn.addEventListener('click', handleUtrVerification);
    if (demoGatewayPayBtn) demoGatewayPayBtn.addEventListener('click', handleDemoGatewayTestPay);
    if (printPaidReceiptBtn) printPaidReceiptBtn.addEventListener('click', () => window.print());
    if (donePaidReceiptBtn) donePaidReceiptBtn.addEventListener('click', closeOrderSlipModal);
  }

  function setLocationMode(mode, triggerGps) {
    locationMode = mode === 'gps' ? 'gps' : 'home';
    const isGps = locationMode === 'gps';
    if (locTabGps) {
      locTabGps.classList.toggle('active', isGps);
      locTabGps.setAttribute('aria-selected', String(isGps));
    }
    if (locTabHome) {
      locTabHome.classList.toggle('active', !isGps);
      locTabHome.setAttribute('aria-selected', String(!isGps));
    }
    if (locGpsPanel) locGpsPanel.hidden = !isGps;
    if (locHomePanel) locHomePanel.hidden = isGps;

    if (isGps && triggerGps) {
      captureGpsLocation();
    }
  }

  function captureGpsLocation() {
    if (!navigator.geolocation) {
      if (gpsStatusText) gpsStatusText.textContent = 'Is browser mein GPS nahi hai — Ghar/Landmark tab use karein.';
      return;
    }
    if (gpsStatusText) gpsStatusText.textContent = '📍 Live GPS location pakdi ja rahi hai...';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        gpsCoordsLink = `https://maps.google.com/?q=${lat},${lng}`;
        if (gpsStatusText) gpsStatusText.textContent = 'Live GPS location attach ho gayi!';
        if (gpsMapPreviewLink && gpsSuccessBox) {
          gpsMapPreviewLink.href = gpsCoordsLink;
          gpsSuccessBox.hidden = false;
        }
      },
      () => {
        if (gpsStatusText) {
          gpsStatusText.textContent = 'GPS permission nahi mili — area ke hisaab se ya Ghar/Landmark tab se bhejein.';
        }
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }
    );
  }

  function setPaymentMethod(mode) {
    paymentMethod = mode || '📱 UPI';
    document.querySelectorAll('.payment-mode-pill[data-payment]').forEach((pill) => {
      pill.classList.toggle('active', pill.getAttribute('data-payment') === paymentMethod);
    });
  }

  function setDeliveryInstruction(text) {
    deliveryInstruction = text || '📞 Aake Call Karna';
    document.querySelectorAll('.instruction-pill[data-instruction]').forEach((pill) => {
      pill.classList.toggle('active', pill.getAttribute('data-instruction') === deliveryInstruction);
    });
  }

  function getMinJars() {
    return orderMode === 'bulk' ? 20 : 1;
  }

  function setOrderMode(mode) {
    orderMode = mode === 'bulk' ? 'bulk' : 'delivery';
    const isBulk = orderMode === 'bulk';

    modeDeliveryBtn.classList.toggle('active', !isBulk);
    modeDeliveryBtn.setAttribute('aria-selected', String(!isBulk));
    modeBulkBtn.classList.toggle('active', isBulk);
    modeBulkBtn.setAttribute('aria-selected', String(isBulk));

    bulkEventFields.hidden = !isBulk;

    if (isBulk) {
      if ((parseInt(jarQtyInput.value, 10) || 0) < 100) {
        jarQtyInput.value = 100;
      }
    } else if ((parseInt(jarQtyInput.value, 10) || 0) >= 20) {
      jarQtyInput.value = 1;
    }

    jarQtyInput.min = String(getMinJars());
    updateOrderPricing();
  }

  function calculateTotal(qty) {
    const cfg = getSiteConfig();
    const baseRate = cfg.homeDeliveryRate;
    const isBulkDiscount =
      orderMode === 'bulk' && cfg.bulkDiscountPercent > 0 && qty >= cfg.bulkDiscountMinJars;
    const discRate = Math.round(baseRate * (1 - cfg.bulkDiscountPercent / 100));
    const rate = isBulkDiscount ? discRate : baseRate;
    return {
      rate,
      baseRate,
      discountPct: cfg.bulkDiscountPercent,
      total: qty * rate,
      discountApplied: isBulkDiscount,
      savings: isBulkDiscount ? qty * (baseRate - discRate) : 0
    };
  }

  function updateOrderPricing() {
    const min = getMinJars();
    const raw = parseInt(jarQtyInput.value, 10);
    const qty = Number.isNaN(raw) ? min : Math.min(1000, Math.max(min, raw));
    const pricing = calculateTotal(qty);

    const isHi = isHindiMode();
    if (pricing.discountApplied) {
      priceCalculationLine.textContent = isHi
        ? `${qty} जार × ₹${pricing.rate} (${pricing.discountPct}% छूट)`
        : `${qty} Jars × ₹${pricing.rate} (${pricing.discountPct}% OFF)`;
    } else if (orderMode === 'bulk') {
      priceCalculationLine.textContent = isHi
        ? `${qty} जार × ₹${pricing.rate}`
        : `${qty} Jars × ₹${pricing.rate}`;
    } else {
      priceCalculationLine.textContent = isHi
        ? `${qty} जार × ₹${pricing.rate}`
        : `${qty} Jar${qty > 1 ? 's' : ''} × ₹${pricing.rate}`;
    }

    orderTotalAmount.textContent = `₹${pricing.total.toLocaleString('en-IN')}`;
    upiAdvanceBox.hidden = !(orderMode === 'bulk' || qty >= 10);

    // Ease the visual rise so small quantity changes remain visible, while the
    // configured maximum always maps to a completely full jar.
    if (jarWaterFillGroup) {
      const maxQty = Math.max(min, parseInt(jarQtyInput.max, 10) || 1000);
      const ratio = Math.pow(Math.min(1, qty / maxQty), 0.22);
      const translateY = (71 - ratio * 48).toFixed(2);
      // Use SVG user units so the water level remains correct at any rendered size.
      jarWaterFillGroup.setAttribute('transform', `translate(0 ${translateY})`);
    }
    if (jarFillLabel) {
      jarFillLabel.textContent = isHindiMode() ? `20 लीटर × ${qty}` : `20L × ${qty}`;
    }
  }

  function showFeedback(el, msg, isError = false) {
    el.textContent = msg;
    el.classList.toggle('error', isError);
    el.hidden = false;
  }

  function getRemainingCooldown() {
    try {
      const lastTs = parseInt(localStorage.getItem(COOLDOWN_KEY) || '0', 10);
      if (lastTs && Date.now() - lastTs < COOLDOWN_MS) {
        return Math.ceil((COOLDOWN_MS - (Date.now() - lastTs)) / 1000);
      }
    } catch (_) {
      // Ignore
    }
    return 0;
  }

  function extractVoiceOrderDetails(rawText) {
    const text = String(rawText || '').trim();
    const ascii = toAsciiDigits(text);
    const lower = ascii.toLowerCase();
    const cfg = getSiteConfig();

    const qty = extractJarQuantity(text);

    // Extract 10-digit Indian phone if spoken
    let phone = '';
    const phoneMatch = ascii.match(/(?:\+?91[\s-]?)?([6-9]\d{9})/);
    if (phoneMatch) phone = phoneMatch[1];

    // Extract customer name (Hindi / Hinglish / English)
    let customerName = '';
    const namePatterns = [
      /(?:मेरा नाम|नाम)\s+([^\s,।.!?]+(?:\s+[^\s,।.!?]+)?)(?:\s+(?:है|हूं|हूँ)|$|[,।.!?])/i,
      /(?:mera naam|naam|my name is|i am|this is)\s+([a-z\u0900-\u097F]+(?:\s+[a-z\u0900-\u097F]+)?)(?:\s+(?:hai|hu|hoon|bol|speaking|se|from)|$|[,।.!?])/i,
      /^([a-z\u0900-\u097F]+(?:\s+[a-z\u0900-\u097F]+)?)\s+(?:bol raha|bol rahi|बोल रहा|बोल रही)/i,
    ];
    for (let i = 0; i < namePatterns.length; i += 1) {
      const m = text.match(namePatterns[i]);
      if (m && m[1]) {
        const candidate = m[1].trim();
        if (candidate.length >= 2 && !/^(jar|jars|pani|paani|cash|upi|online|दो|एक)$/i.test(candidate)) {
          customerName = candidate;
          break;
        }
      }
    }

    // Extract payment mode
    let paymentMode = '';
    if (/\b(?:cash|नकद)\b|कैश/i.test(text)) {
      paymentMode = 'Cash';
    } else if (/\b(?:upi|phonepe|gpay|paytm|online|qr)\b|ऑनलाइन|यूपीआई/i.test(text)) {
      paymentMode = 'UPI / Online';
    }

    // Extract delivery area from configured deliveryAreas or common Balidih landmarks
    let area = '';
    const areas = Array.isArray(cfg.deliveryAreas) ? cfg.deliveryAreas : [];
    for (let i = 0; i < areas.length; i += 1) {
      const a = String(areas[i] || '').trim();
      if (!a) continue;
      const firstWord = a.toLowerCase().split(/[\s/]+/)[0];
      if (lower.includes(a.toLowerCase()) || (firstWord.length >= 4 && lower.includes(firstWord))) {
        area = a;
        break;
      }
    }
    if (!area) {
      const areaHints = [
        ['balidih', 'Balidih Basti'],
        ['बालीडीह', 'Balidih Basti'],
        ['main road', 'Main Road'],
        ['railway', 'Railway Colony'],
        ['रेलवे', 'Railway Colony'],
        ['station', 'Station Road'],
        ['kurmidih', 'Kurmidih / Gorabali'],
        ['gorabali', 'Kurmidih / Gorabali'],
        ['biada', 'BIADA Industrial Area'],
        ['kundori', 'Kundori / Sector Border'],
      ];
      for (let i = 0; i < areaHints.length; i += 1) {
        if (lower.includes(areaHints[i][0])) {
          area = areaHints[i][1];
          break;
        }
      }
    }

    return { qty, customerName, area, paymentMode, phone };
  }

  function handleOrderSubmit() {
    if (document.getElementById('websiteTrap').value.trim()) return;

    const cooldownSec = getRemainingCooldown();
    if (cooldownSec > 0) {
      const mins = Math.floor(cooldownSec / 60);
      const secs = cooldownSec % 60;
      showFeedback(
        orderFeedback,
        `Spam protection: Kripya ${mins > 0 ? `${mins}m ${secs}s` : `${secs}s`} baad naya order bhejein.`,
        true
      );
      return;
    }

    orderWhatsappBox.hidden = true;
    orderFeedback.hidden = true;

    const name = custNameInput.value.trim();
    const phoneCheck = normalizeIndianPhone(custPhoneInput.value);
    const area = custColonySelect.value;
    const min = getMinJars();
    const qty = Math.min(1000, Math.max(min, parseInt(jarQtyInput.value, 10) || min));
    const homeLandmark = homeLandmarkInput ? homeLandmarkInput.value.trim() : '';
    const altPhoneRaw = homeAltPhoneInput ? homeAltPhoneInput.value.trim() : '';
    const altPhoneCheck = altPhoneRaw ? normalizeIndianPhone(altPhoneRaw) : { valid: true, digits: '' };

    if (!name || name.length < 2) {
      showFeedback(orderFeedback, 'Kripya apna Naam likhein.', true);
      custNameInput.focus();
      return;
    }
    if (!phoneCheck.valid) {
      showFeedback(orderFeedback, phoneCheck.reason || 'Sahi 10-digit Mobile Number daalein.', true);
      custPhoneInput.focus();
      return;
    }
    if (locationMode === 'home' && !homeLandmark) {
      showFeedback(orderFeedback, 'Ghar ka Pata ya Landmark likhein (ya Current GPS tab chunein).', true);
      if (homeLandmarkInput) homeLandmarkInput.focus();
      return;
    }
    if (locationMode === 'home' && altPhoneRaw && !altPhoneCheck.valid) {
      showFeedback(orderFeedback, 'Ghar ke vyakti ka sahi 10-digit mobile number daalein (ya khaali chhodein).', true);
      if (homeAltPhoneInput) homeAltPhoneInput.focus();
      return;
    }
    if (orderMode === 'bulk' && !eventDateInput.value) {
      showFeedback(orderFeedback, 'Function ki tareekh (Date) chunein.', true);
      eventDateInput.focus();
      return;
    }

    const pricing = calculateTotal(qty);
    const isBulk = orderMode === 'bulk';
    const modeLabel = isBulk
      ? (pricing.discountApplied ? 'Bulk (10% OFF)' : 'Party / Function Bulk')
      : '₹20 Delivery';
    const slotText = isBulk
      ? `${eventTypeSelect.value} (${eventDateInput.value})`
      : deliveryInstruction;

    const resolvedAddress =
      locationMode === 'home'
        ? `${area} — ${homeLandmark}${altPhoneCheck.digits ? ` (Ghar No: ${altPhoneCheck.digits})` : ''}`
        : `${area} (Live GPS)`;

    const resolvedGps =
      locationMode === 'gps' && gpsCoordsLink
        ? gpsCoordsLink
        : `https://maps.google.com/?q=${encodeURIComponent(`${area}, Balidih, Bokaro`)}`;

    const order = {
      id: `PA-${Math.floor(10000 + Math.random() * 90000)}`,
      customerName: name,
      phone: phoneCheck.digits,
      mode: orderMode,
      modeLabel,
      address: resolvedAddress,
      landmark: `${paymentMethod} • ${deliveryInstruction}`,
      slot: slotText,
      gpsLink: resolvedGps,
      jars: qty,
      amount: pricing.total,
      status: 'pending_call',
      referredBy: activeReferralCode || null,
      qrToken: activeQrProfile?.qrToken || null,
      createdAt: formatCurrentTime(),
      _rawMeta: {
        name,
        phone: phoneCheck.digits,
        area,
        jars: qty,
        locMode: locationMode,
        gpsLink: locationMode === 'gps' ? gpsCoordsLink : '',
        landmark: homeLandmark,
        altPhone: altPhoneCheck.digits,
        paymentMethod,
        instruction: deliveryInstruction,
        mode: orderMode,
        pricing
      }
    };

    if (locationMode === 'home' && homeLandmark) {
      saveHomeAddress(homeLandmark, altPhoneCheck.digits);
    }

    const cfg = getSiteConfig();
    const activeWaNum = `91${cfg.phone}`;
    const waLines = [
      `Namaste ${cfg.ownerName} ji (${cfg.brandTitle} Balidih)!`,
      `Order ID: #${order.id}`,
      ``,
      `Naam: ${order.customerName}`,
      `Mobile: +91 ${order.phone}`,
      `Area: ${area}`,
      locationMode === 'gps'
        ? `Location (GPS): ${resolvedGps}`
        : `Ghar Pata / Landmark: ${homeLandmark}${altPhoneCheck.digits ? ` (Ghar No: +91 ${altPhoneCheck.digits})` : ''}`,
      `Kitne Jar: ${order.jars} Jar (20L)`,
      `Total Bill: ₹${order.amount.toLocaleString('en-IN')}${pricing.discountApplied ? ` (${pricing.discountPct}% Bulk Discount)` : ''}`,
      `Payment / Chhutta: ${paymentMethod}`,
      `Delivery Tareeka: ${deliveryInstruction}`,
      ...(isBulk ? [`Function: ${eventTypeSelect.value} (${eventDateInput.value})`] : [])
    ];
    const waUrl = `https://wa.me/${activeWaNum}?text=${encodeURIComponent(waLines.join('\n'))}`;

    pendingDraftOrder = { order, waUrl };
    openOrderSlipModal(order, waUrl);
  }

  function populateHiddenFormFields(formEl, fields) {
    if (!formEl) return;
    Object.entries(fields || {}).forEach(([k, v]) => {
      const inp = formEl.elements ? formEl.elements.namedItem(k) : null;
      if (inp) inp.value = v === undefined || v === null ? '' : String(v);
    });
  }

  function openOrderSlipModal(order, waUrl) {
    if (!orderSlipModal || !orderSlipBackdrop) return;
    if (slipOrderIdBadge) slipOrderIdBadge.textContent = `#${order.id}`;
    if (slipTotalAmount) slipTotalAmount.textContent = `₹${order.amount.toLocaleString('en-IN')}`;
    populateHiddenFormFields(document.getElementById('confirmSlipWaForm'), {
      id: order.id,
      customerName: order.customerName,
      phone: order.phone,
      mode: order.mode,
      modeLabel: order.modeLabel,
      address: order.address,
      landmark: order.landmark,
      slot: order.slot,
      gpsLink: order.gpsLink,
      jars: order.jars,
      amount: order.amount,
      paymentMethod: order._rawMeta?.paymentMethod || order.paymentMethod || 'Cash on Delivery',
      referralCode: activeReferralCode || '',
    });

    const meta = order._rawMeta;
    const locSummary =
      meta.locMode === 'gps'
        ? meta.gpsLink
          ? `<a href="${escapeHtml(meta.gpsLink)}" target="_blank" rel="noopener noreferrer">📍 Live Google Map Pin</a>`
          : `${escapeHtml(meta.area)} (GPS Area)`
        : `${escapeHtml(meta.landmark)}${meta.altPhone ? ` (Alt: +91 ${escapeHtml(meta.altPhone)})` : ''}`;

    if (orderSlipDetails) {
      orderSlipDetails.innerHTML = `
        <div class="slip-row"><span>Naam</span><strong>${escapeHtml(order.customerName)}</strong></div>
        <div class="slip-row"><span>Mobile</span><strong>+91 ${escapeHtml(order.phone)}</strong></div>
        <div class="slip-row"><span>Area</span><strong>${escapeHtml(meta.area)}</strong></div>
        <div class="slip-row"><span>Location</span><strong>${locSummary}</strong></div>
        <div class="slip-row"><span>Quantity</span><strong>${order.jars} Jar (20L) • ${escapeHtml(order.modeLabel)}</strong></div>
        <div class="slip-row"><span>Payment / Chhutta</span><strong>${escapeHtml(meta.paymentMethod)}</strong></div>
        <div class="slip-row"><span>Instruction</span><strong>${escapeHtml(meta.instruction)}</strong></div>
      `;
    }

    if (payOnlineGatewayBtn) {
      payOnlineGatewayBtn.textContent = `💳 Pay ₹${order.amount.toLocaleString('en-IN')} Online (Instant Verified)`;
    }
    const refShareBtn = document.getElementById('referralWaShareBtn');
    if (refShareBtn) {
      const last4 = String(order.phone || '').replace(/\D/g, '').slice(-4) || 'FRIEND';
      const inviteUrl = `${window.location.origin}/?ref=${encodeURIComponent(last4)}`;
      const inviteMsg = `Pure Aqua Balidih se shuddh 20L RO paani ghar mangwayein (sirf ₹20/jar)! Mere referral link se apna pehla order book karein: ${inviteUrl}`;
      refShareBtn.href = `https://wa.me/?text=${encodeURIComponent(inviteMsg)}`;
    }
    switchSlipView('summary');

    orderSlipModal.hidden = false;
    orderSlipBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function switchSlipView(view) {
    if (slipSummaryView) slipSummaryView.hidden = view !== 'summary';
    if (slipGatewayView) slipGatewayView.hidden = view !== 'gateway';
    if (slipPaidSuccessView) slipPaidSuccessView.hidden = view !== 'success';
  }

  function loadRazorpayCheckoutScript() {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  async function startOnlinePaymentGateway() {
    if (!pendingDraftOrder) return;
    const { order } = pendingDraftOrder;
    const cfg = getSiteConfig();

    if (payOnlineGatewayBtn) {
      payOnlineGatewayBtn.disabled = true;
      payOnlineGatewayBtn.textContent = '⏳ Secure Gateway khul raha hai...';
    }

    try {
      const resp = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInr: order.amount,
          receiptId: order.id,
          customerName: order.customerName,
          customerPhone: order.phone
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Payment gateway initialize nahi ho paaya.');
      }

      activeGatewaySession = data;

      // Real Razorpay Checkout when Razorpay API keys exist on server
      if (data.gateway === 'razorpay' && data.keyId) {
        const loaded = await loadRazorpayCheckoutScript();
        if (!loaded || typeof window.Razorpay !== 'function') {
          throw new Error('Razorpay Checkout load nahi hua. Internet check karein.');
        }

        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amountPaise,
          currency: data.currency || 'INR',
          name: `${cfg.brandTitle} Balidih`,
          description: `Order #${order.id} (${order.jars} × 20L RO Jars)`,
          order_id: data.orderId,
          prefill: {
            name: order.customerName,
            contact: `+91${order.phone}`
          },
          theme: { color: '#0284c7' },
          handler: async (rzpResponse) => {
            try {
              const vResp = await fetch('/api/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  gateway: 'razorpay',
                  razorpay_order_id: rzpResponse.razorpay_order_id,
                  razorpay_payment_id: rzpResponse.razorpay_payment_id,
                  razorpay_signature: rzpResponse.razorpay_signature,
                  localOrderId: order.id
                })
              });
              const vData = await vResp.json();
              if (!vResp.ok || !vData.verified) {
                throw new Error(vData.error || 'Signature verification failed!');
              }
              finalizeSlipOrder(vData);
            } catch (err) {
              if (gatewayErrorBox) {
                gatewayErrorBox.textContent = `❌ ${err.message}`;
                gatewayErrorBox.hidden = false;
              }
              switchSlipView('gateway');
            }
          }
        });
        rzp.on('payment.failed', (failEvt) => {
          alert(`Payment Failed: ${failEvt?.error?.description || 'Transaction unsuccessful'}`);
        });
        rzp.open();
        return;
      }

      // Fallback Safe Gateway View (Real QR + 12-Digit UTR + Sandbox Server Verification)
      if (gatewayModeBadge) {
        gatewayModeBadge.textContent = '🔒 Secure UPI QR Verification • Razorpay Sandbox Mode';
      }
      if (gatewayPayAmount) gatewayPayAmount.textContent = `₹${order.amount.toLocaleString('en-IN')}`;
      if (gatewayUpiAppLink) {
        const upi = cfg.upiId || OWNER_UPI_ID;
        gatewayUpiAppLink.href = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(
          `${cfg.ownerName} ${cfg.brandTitle}`
        )}&am=${order.amount}&cu=INR&tn=${encodeURIComponent(`Pure Aqua Order ${order.id}`)}`;
      }
      if (gatewayUtrInput) gatewayUtrInput.value = '';
      if (gatewayErrorBox) gatewayErrorBox.hidden = true;
      if (gatewayDemoTestBox) gatewayDemoTestBox.hidden = false;
      switchSlipView('gateway');
    } catch (err) {
      alert(err.message || 'Payment gateway error');
    } finally {
      if (payOnlineGatewayBtn) {
        payOnlineGatewayBtn.disabled = false;
        payOnlineGatewayBtn.textContent = `💳 Pay ₹${order.amount.toLocaleString('en-IN')} Online (Instant Verified)`;
      }
    }
  }

  async function handleUtrVerification() {
    if (!pendingDraftOrder) return;
    const { order } = pendingDraftOrder;
    const utr = gatewayUtrInput ? gatewayUtrInput.value.replace(/\D/g, '') : '';
    if (gatewayErrorBox) gatewayErrorBox.hidden = true;

    try {
      const resp = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: 'utr',
          utrNumber: utr,
          orderId: order.id,
          localOrderId: order.id,
          amount: order.amount,
          amountInr: order.amount
        })
      });
      const vData = await resp.json();
      if (!resp.ok || !vData.ok) {
        if (gatewayErrorBox) {
          gatewayErrorBox.textContent = `⚠️ ${vData.error || 'Sahi 12-digit UTR number daalein.'}`;
          gatewayErrorBox.hidden = false;
        }
        return;
      }
      finalizeSlipOrder(vData);
    } catch (_) {
      if (gatewayErrorBox) {
        gatewayErrorBox.textContent = '⚠️ Network error — UTR verify nahi ho paaya.';
        gatewayErrorBox.hidden = false;
      }
    }
  }

  async function handleDemoGatewayTestPay() {
    if (!pendingDraftOrder || !activeGatewaySession) return;
    const { order } = pendingDraftOrder;
    try {
      const resp = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gateway: 'demo_test',
          orderId: activeGatewaySession.orderId,
          amountPaise: activeGatewaySession.amountPaise,
          token: activeGatewaySession.token,
          localOrderId: order.id
        })
      });
      const vData = await resp.json();
      if (!resp.ok || !vData.verified) {
        if (gatewayErrorBox) {
          gatewayErrorBox.textContent = `❌ ${vData.error || 'Test gateway verify fail hua.'}`;
          gatewayErrorBox.hidden = false;
        }
        return;
      }
      finalizeSlipOrder(vData);
    } catch (_) {
      if (gatewayErrorBox) {
        gatewayErrorBox.textContent = '⚠️ Network error while testing gateway.';
        gatewayErrorBox.hidden = false;
      }
    }
  }

  function closeOrderSlipModal() {
    if (orderSlipModal) orderSlipModal.hidden = true;
    if (orderSlipBackdrop) orderSlipBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function sendOrderSilentlyInBackground(orderPayload) {
    const json = JSON.stringify(orderPayload);
    let sent = false;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        sent = navigator.sendBeacon('/api/orders', new Blob([json], { type: 'application/json' }));
      }
    } catch (_) {
      sent = false;
    }
    if (!sent) {
      try {
        fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: json,
          keepalive: true
        }).catch(() => null);
      } catch (_) {
        // Ignore silent background error
      }
    }
  }

  function submitServerWhatsAppRedirectForm(fields) {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '/api/orders/whatsapp-redirect';
    form.style.display = 'none';
    Object.entries(fields || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === '') return;
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = k;
      input.value = String(v);
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  }

  function finalizeSlipOrder(paymentResult = null, options = {}) {
    if (!pendingDraftOrder) return;
    const { order, waUrl } = pendingDraftOrder;
    const meta = order._rawMeta || {};
    delete order._rawMeta;

    const cfg = getSiteConfig();
    const isGatewayPaid = Boolean(paymentResult && (paymentResult.status === 'paid_verified' || paymentResult.status === 'paid_demo'));
    const isUtrSubmitted = Boolean(
      paymentResult &&
      (paymentResult.status === 'utr_pending_owner_check' || paymentResult.status === 'utr_submitted')
    );

    if (paymentResult) {
      order.paymentStatus = paymentResult.status;
      order.paymentId = paymentResult.paymentId || '';
      order.utrNumber = paymentResult.utrNumber || '';
      order.gatewayOrderId = paymentResult.orderId || '';
      order.paymentMethod = paymentResult.method || 'UPI Online';
      order.verifiedAt = paymentResult.verifiedAt || formatCurrentTime();
      if (isGatewayPaid) order.status = 'ready_tempo';
    } else {
      order.paymentStatus = 'cash_pending';
      order.paymentId = '';
    }

    if (activeReferralCode) {
      order.referralCode = activeReferralCode;
      order.referredBy = activeReferralCode;
    }

    let finalWaUrl = waUrl;
    if (paymentResult) {
      const payLabel =
        paymentResult.status === 'paid_verified'
          ? '✅ ONLINE PAYMENT VERIFIED (Razorpay)'
          : paymentResult.status === 'paid_demo'
          ? '🧪 GATEWAY TEST PAYMENT SUCCESSFUL'
          : `🟡 UPI UTR SUBMITTED (UTR: ${paymentResult.utrNumber})`;
      const paidLines = [
        `Namaste ${cfg.ownerName} ji (${cfg.brandTitle} Balidih)!`,
        payLabel,
        `Order ID: #${order.id}`,
        `Payment ID: ${order.paymentId}`,
        `Naam: ${order.customerName}`,
        `Mobile: +91 ${order.phone}`,
        `Area: ${meta.area || order.address}`,
        `Jars: ${order.jars} Jar (20L)`,
        `Amount Paid: ₹${order.amount.toLocaleString('en-IN')}`,
        `Verified Time: ${order.verifiedAt}`
      ];
      finalWaUrl = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(paidLines.join('\n'))}`;
    }

    saveLastOrder({
      name: meta.name || order.customerName,
      phone: meta.phone || order.phone,
      area: meta.area || 'Balidih Basti',
      jars: meta.jars || order.jars,
      locMode: meta.locMode || 'home',
      gpsLink: meta.gpsLink || '',
      landmark: meta.landmark || '',
      altPhone: meta.altPhone || '',
      paymentMethod: meta.paymentMethod || order.paymentMethod,
      instruction: meta.instruction || deliveryInstruction,
      mode: meta.mode || order.mode
    });
    renderRepeatOrderBanner();

    try {
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch (_) {
      // Ignore
    }

    orders.unshift(order);
    saveOrders();
    spawnLiveToast(order);

    if (!paymentResult && options?.useServerRedirect) {
      submitServerWhatsAppRedirectForm({
        id: order.id,
        customerName: order.customerName,
        phone: order.phone,
        mode: order.mode,
        modeLabel: order.modeLabel,
        address: order.address,
        landmark: order.landmark,
        slot: order.slot,
        gpsLink: order.gpsLink,
        jars: order.jars,
        amount: order.amount,
        paymentMethod: order.paymentMethod,
        referralCode: activeReferralCode || '',
      });
      return;
    }

    sendOrderSilentlyInBackground({
      order,
      referralCode: activeReferralCode || undefined
    });
    notifyOwnerBackend('order', order);

    if (paymentResult) {
      if (paidReceiptBanner) paidReceiptBanner.classList.toggle('is-pending-utr', isUtrSubmitted);
      if (paidReceiptTitle) {
        paidReceiptTitle.textContent =
          paymentResult.status === 'paid_verified'
            ? 'Payment Successful & Verified!'
            : paymentResult.status === 'paid_demo'
            ? 'Gateway Test Payment Successful!'
            : 'UTR Submit Ho Gaya — Owner PhonePe Check Pending';
      }
      if (paidReceiptSubtitle) {
        paidReceiptSubtitle.textContent = isUtrSubmitted
          ? '🟡 Confirmation ke baad Paid Receipt milegi. Owner PhonePe/Paytm check karke approve karenge.'
          : 'Payment cryptographically verified ho chuki hai. Order dispatch ke liye ready hai!';
      }
      if (paidReceiptRows) {
        paidReceiptRows.innerHTML = `
          <div class="slip-row"><span>Payment Status</span><strong>${
            isUtrSubmitted ? '🟡 Owner PhonePe Check Pending' : paymentResult.status === 'paid_demo' ? '🧪 Verified (Test)' : '✅ PAID & VERIFIED'
          }</strong></div>
          <div class="slip-row"><span>Payment Ref ID</span><strong>${escapeHtml(order.paymentId)}</strong></div>
          <div class="slip-row"><span>Order ID</span><strong>#${escapeHtml(order.id)}</strong></div>
          <div class="slip-row"><span>Customer</span><strong>${escapeHtml(order.customerName)}</strong></div>
          <div class="slip-row"><span>Amount</span><strong>₹${order.amount.toLocaleString('en-IN')} (${escapeHtml(order.paymentMethod)})</strong></div>
          <div class="slip-row"><span>Time</span><strong>${escapeHtml(order.verifiedAt)}</strong></div>
        `;
      }
      if (paidReceiptWaLink) paidReceiptWaLink.href = finalWaUrl;
      switchSlipView('success');
      showFeedback(
        orderFeedback,
        `✅ Order #${order.id} • ${order.paymentId} (${isUtrSubmitted ? 'UTR Submitted' : 'Payment Verified'})!`
      );
      orderWhatsappLink.href = finalWaUrl;
      orderWhatsappBox.hidden = false;
    } else {
      closeOrderSlipModal();
      showFeedback(
        orderFeedback,
        `✅ Order #${order.id} Save Ho Gaya! Total: ₹${order.amount.toLocaleString('en-IN')}. WhatsApp par message bhejein.`
      );
      orderWhatsappLink.href = finalWaUrl;
      orderWhatsappBox.hidden = false;
    }

    pendingDraftOrder = null;
    orderForm.reset();
    setDefaultEventDate();
    setOrderMode('delivery');
    jarQtyInput.value = '1';
    setPaymentMethod('📱 UPI');
    setDeliveryInstruction('📞 Aake Call Karna');
    if (locationMode === 'home') {
      const savedHome = loadSavedHomeAddress();
      if (savedHome) {
        if (homeLandmarkInput && savedHome.landmark) homeLandmarkInput.value = savedHome.landmark;
        if (homeAltPhoneInput && savedHome.altPhone) homeAltPhoneInput.value = savedHome.altPhone;
      }
    }
    updateOrderPricing();
  }

  // =========================================================================
  // SHAADI / PARTY BULK CALCULATOR (AUTOMATIC 10% OFF ON 100+ JARS)
  // =========================================================================
  function bindBulkCalculator() {
    if (!bulkCalcRange || !bulkCalcInput || !bulkSlipWaBtn) return;
    let wasDiscountApplied = false;
    let guestSeason = 'garmi';

    function updateBulkCalc(rawVal) {
      const cfg = getSiteConfig();
      const baseRate = cfg.homeDeliveryRate;
      const discPct = cfg.bulkDiscountPercent;
      const minJars = cfg.bulkDiscountMinJars;

      const parsed = parseInt(rawVal, 10);
      const qty = Number.isNaN(parsed) ? minJars : Math.min(500, Math.max(20, parsed));

      bulkCalcRange.value = String(qty);
      bulkCalcInput.value = String(qty);

      const originalPrice = qty * baseRate;
      const hasDiscount = discPct > 0 && qty >= minJars;
      const discountedRate = Math.round(baseRate * (1 - discPct / 100));
      const finalPrice = hasDiscount ? qty * discountedRate : originalPrice;
      const savedAmount = originalPrice - finalPrice;

      const isHi = isHindiMode();
      if (hasDiscount) {
        bulkOriginalPrice.textContent = `₹${originalPrice.toLocaleString('en-IN')}`;
        bulkOriginalPrice.hidden = false;
        bulkDiscountBadge.textContent = isHi
          ? `🎉 ${discPct}% बल्क छूट लागू! आपने ₹${savedAmount.toLocaleString('en-IN')} बचाए!`
          : `🎉 ${discPct}% Bulk Discount Applied! Aapne ₹${savedAmount.toLocaleString('en-IN')} bachaye!`;
        bulkDiscountBadge.hidden = false;
        bulkDiscountHint.hidden = true;

        if (!wasDiscountApplied) {
          bulkDiscountBadge.classList.remove('is-celebrating');
          void bulkDiscountBadge.offsetWidth;
          bulkDiscountBadge.classList.add('is-celebrating');
        }
      } else {
        bulkOriginalPrice.hidden = true;
        bulkDiscountBadge.hidden = true;
        bulkDiscountBadge.classList.remove('is-celebrating');
        bulkDiscountHint.hidden = discPct <= 0;
        if (discPct > 0) {
          bulkDiscountHint.textContent = isHi
            ? `${minJars}+ जार चुनें — तुरंत ${discPct}% छूट (₹${discountedRate}/जार) पाएं।`
            : `${minJars}+ jars chunein — turant ${discPct}% OFF (₹${discountedRate}/jar) payein.`;
        }
      }
      wasDiscountApplied = hasDiscount;

      bulkFinalPrice.textContent = `₹${finalPrice.toLocaleString('en-IN')}`;

      const dateVal = bulkEventDate && bulkEventDate.value ? bulkEventDate.value : 'Jald hi';
      const slipLines = [
        `Namaste ${cfg.ownerName} ji (${cfg.brandTitle} Balidih)!`,
        `Mujhe Function / Party Bulk Order ka Rate & Date confirm karna hai:`,
        ``,
        `Kitne Jar: ${qty} Jars (20L)`,
        ...(hasDiscount
          ? [
              `Asli Rate: ₹${originalPrice.toLocaleString('en-IN')}`,
              `${discPct}% Bulk Discount Rate: ₹${finalPrice.toLocaleString('en-IN')} (Bachat: ₹${savedAmount.toLocaleString('en-IN')})`
            ]
          : [`Estimated Price: ₹${finalPrice.toLocaleString('en-IN')}`]),
        `Function ki Tareekh: ${dateVal}`,
        `Kripya advance & date confirm karein.`
      ];
      const lastBulk = loadLastOrder();
      populateHiddenFormFields(document.getElementById('bulkSlipWaForm'), {
        id: `PA-${Math.floor(10000 + Math.random() * 90000)}`,
        customerName: (custNameInput && custNameInput.value.trim()) || (lastBulk && lastBulk.name) || 'Bulk Inquiry',
        phone: (custPhoneInput && custPhoneInput.value.trim()) || (lastBulk && lastBulk.phone) || '',
        mode: 'bulk',
        modeLabel: 'Bulk Calculator',
        address: (custColonySelect && custColonySelect.value) || (lastBulk && lastBulk.area) || 'Balidih',
        slot: dateVal,
        jars: qty,
        amount: finalPrice,
        paymentMethod: 'Advance / Inquiry',
        orderSource: 'bulk_calculator',
        waText: slipLines.join('\n'),
      });
    }

    refreshBulkCalculatorFn = () => updateBulkCalc(bulkCalcInput.value || getSiteConfig().bulkDiscountMinJars);

    function applyGuestEstimate() {
      if (!guestCountInput || !guestCalcRecommendation) return;
      const guests = Math.min(3000, Math.max(30, parseInt(guestCountInput.value, 10) || 200));
      const factor = guestSeason === 'garmi' ? 0.16 : 0.1;
      const rawJars = Math.ceil((guests * factor) / 5) * 5;
      const recJars = Math.min(500, Math.max(20, rawJars));
      const isHi = isHindiMode();
      const seasonLabel = guestSeason === 'garmi' ? (isHi ? 'गर्मी' : 'Garmi') : (isHi ? 'सर्दी' : 'Sardi');
      guestCalcRecommendation.textContent = isHi
        ? `💡 ${guests} मेहमानों (${seasonLabel}) के लिए लगभग ${recJars} जार लगते हैं — स्लाइडर सेट हो गया!`
        : `💡 ${guests} mehmaanon (${seasonLabel}) ke liye approx ${recJars} jars lagte hain — slider set ho gaya!`;
      updateBulkCalc(recJars);
    }

    if (toggleGuestEstimatorBtn && guestEstimatorPanel) {
      toggleGuestEstimatorBtn.addEventListener('click', () => {
        const opening = guestEstimatorPanel.hidden;
        guestEstimatorPanel.hidden = !opening;
        toggleGuestEstimatorBtn.setAttribute('aria-expanded', String(opening));
        if (opening) applyGuestEstimate();
      });
    }

    if (guestCountInput) {
      guestCountInput.addEventListener('input', applyGuestEstimate);
    }

    document.querySelectorAll('.guest-season-pill[data-season]').forEach((pill) => {
      pill.addEventListener('click', () => {
        guestSeason = pill.getAttribute('data-season') === 'sardi' ? 'sardi' : 'garmi';
        document.querySelectorAll('.guest-season-pill[data-season]').forEach((p) => {
          p.classList.toggle('active', p === pill);
        });
        applyGuestEstimate();
      });
    });

    bulkCalcRange.addEventListener('input', () => updateBulkCalc(bulkCalcRange.value));
    bulkCalcInput.addEventListener('input', () => updateBulkCalc(bulkCalcInput.value));
    bulkCalcInput.addEventListener('blur', () => updateBulkCalc(bulkCalcInput.value));
    if (bulkEventDate) {
      bulkEventDate.addEventListener('change', () => updateBulkCalc(bulkCalcInput.value));
    }

    updateBulkCalc(bulkCalcInput.value || 100);
  }

  // =========================================================================
  // ROCK-SOLID VOICE ORDER (WEB SPEECH API + HINGLISH/ENGLISH + WHATSAPP)
  // =========================================================================
  const VOICE_WORD_NUMBERS = {
    ek: 1, one: 1, a: 1, 'एक': 1,
    do: 2, two: 2, 'दो': 2,
    teen: 3, three: 3, 'तीन': 3,
    char: 4, chaar: 4, four: 4, 'चार': 4,
    paanch: 5, panch: 5, five: 5, 'पांच': 5, 'पाँच': 5,
    chhah: 6, chhe: 6, che: 6, six: 6, 'छह': 6, 'छे': 6,
    saat: 7, sat: 7, seven: 7, 'सात': 7,
    aath: 8, ath: 8, eight: 8, 'आठ': 8,
    nau: 9, nine: 9, 'नौ': 9,
    das: 10, dus: 10, ten: 10, 'दस': 10,
    gyarah: 11, eleven: 11, 'ग्यारह': 11,
    barah: 12, twelve: 12, 'बारह': 12,
    pandrah: 15, fifteen: 15, 'पंद्रह': 15, 'पन्द्रह': 15,
    bees: 20, bis: 20, twenty: 20, 'बीस': 20,
    pachas: 50, fifty: 50, 'पचास': 50,
    sau: 100, hundred: 100, 'सौ': 100
  };

  function toAsciiDigits(text) {
    return String(text || '').replace(/[०-९]/g, (ch) => String('०१२३४५६७८९'.indexOf(ch)));
  }

  function extractJarQuantity(rawText) {
    const normalized = toAsciiDigits(rawText).toLowerCase().trim();
    if (!normalized) return 0;

    // 1. Numeric digits directly before jar/pani/water/bottle/can
    const digitUnitMatch = normalized.match(/\b(\d{1,3})\s*(?:jar|jars|jarr|pani|paani|water|bottle|bottles|botal|can|cans|जार|पानी)\b/i);
    if (digitUnitMatch) {
      const n = parseInt(digitUnitMatch[1], 10);
      if (n >= 1 && n <= 1000) return n;
    }

    // 2. Hindi/Hinglish/English word right before jar/pani/water/bottle/can
    const wordKeys = Object.keys(VOICE_WORD_NUMBERS).join('|');
    const wordUnitRegex = new RegExp(`(?:^|\\s)(${wordKeys})\\s+(?:jar|jars|jarr|pani|paani|water|bottle|bottles|botal|can|cans|जार|पानी)(?:\\s|$|[.,!?])`, 'i');
    const wordUnitMatch = normalized.match(wordUnitRegex);
    if (wordUnitMatch && VOICE_WORD_NUMBERS[wordUnitMatch[1]]) {
      return VOICE_WORD_NUMBERS[wordUnitMatch[1]];
    }

    // 3. Fallback: standalone word number or 1-3 digit number (excluding 10-digit phone numbers)
    const strippedPhones = normalized.replace(/(?:\+?91[\s-]?)?[6-9]\d{9}/g, ' ');
    const standaloneDigit = strippedPhones.match(/\b(\d{1,3})\b/);
    if (standaloneDigit) {
      const n = parseInt(standaloneDigit[1], 10);
      if (n >= 1 && n <= 500) return n;
    }

    const tokens = strippedPhones.split(/[\s,।.!?]+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i += 1) {
      if (VOICE_WORD_NUMBERS[tokens[i]]) return VOICE_WORD_NUMBERS[tokens[i]];
    }

    return 0;
  }

  function bindVoiceOrderModal() {
    const backdrop = document.getElementById('voiceOrderBackdrop');
    const modal = document.getElementById('voiceOrderModal');
    const closeBtn = document.getElementById('closeVoiceOrderBtn');
    const inlineOpenBtn = document.getElementById('openVoiceOrderBtn');
    const fabOpenBtn = document.getElementById('fabVoiceBtn');

    const langBar = document.getElementById('voiceLangBar');
    const langHiBtn = document.getElementById('voiceLangHiBtn');
    const langEnBtn = document.getElementById('voiceLangEnBtn');

    const unsupportedBox = document.getElementById('voiceUnsupportedBox');
    const unsupportedTitle = document.getElementById('voiceUnsupportedTitle');
    const unsupportedDesc = document.getElementById('voiceUnsupportedDesc');
    const fallbackWaBtn = document.getElementById('voiceFallbackWaBtn');

    const idleBox = document.getElementById('voiceIdleBox');
    const startBtn = document.getElementById('voiceStartBtn');
    const envNote = document.getElementById('voiceEnvNote');

    const listeningBox = document.getElementById('voiceListeningBox');
    const livePreview = document.getElementById('voiceLivePreview');
    const stopBtn = document.getElementById('voiceStopBtn');

    const errorBox = document.getElementById('voiceErrorBox');
    const errorTextEl = document.getElementById('voiceErrorText');
    const retryBtn = document.getElementById('voiceRetryBtn');
    const errorWaLink = document.getElementById('voiceErrorWaLink');

    const resultBox = document.getElementById('voiceResultBox');
    const transcriptInput = document.getElementById('voiceTranscriptInput');
    const jarHighlight = document.getElementById('voiceJarHighlight');
    const jarHighlightText = document.getElementById('voiceJarHighlightText');
    const fillFormBtn = document.getElementById('voiceFillFormBtn');
    const confirmWaBtn = document.getElementById('voiceConfirmWaBtn');
    const reRecordBtn = document.getElementById('voiceReRecordBtn');

    if (!modal || !backdrop) return;

    let voiceLang = 'hi-IN';
    let activeRecognition = null;
    let activeMediaRecorder = null;
    let activeMediaStream = null;
    let recordedChunks = [];
    let recordedMime = 'audio/webm';
    let recognitionSeq = 0;
    let sessionManualStop = false;
    let sessionHadFatalError = false;
    let finalTranscript = '';
    let latestInterim = '';

    function getSpeechCtor() {
      if (typeof window === 'undefined') return null;
      return window.SpeechRecognition || window.webkitSpeechRecognition || null;
    }

    function isLocalOrHttps() {
      if (typeof window === 'undefined') return true;
      const host = String(window.location.hostname || '').toLowerCase();
      if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return true;
      return window.location.protocol === 'https:' || window.isSecureContext === true;
    }

    function buildVoiceWaHref(spokenText) {
      const cfg = getSiteConfig();
      const details = extractVoiceOrderDetails(spokenText);
      const qty = details.qty;
      const cleanOrder = String(spokenText || '').trim();
      const lines = [
        `Namaste ${cfg.ownerName} ji!`,
        `Mera *Voice Order (${cfg.brandTitle} Balidih)*:`,
        details.customerName ? `*Name:* ${details.customerName}` : '',
        details.phone ? `*Phone:* ${details.phone}` : '',
        qty > 0 ? `*Jars:* ${qty} Jar(s) (Est. ₹${(qty * cfg.homeDeliveryRate).toLocaleString('en-IN')})` : '',
        details.area ? `*Area:* ${details.area}` : '',
        details.paymentMode ? `*Payment:* ${details.paymentMode}` : '',
        cleanOrder ? `*Spoken Details:* "${cleanOrder}"` : 'Mujhe 20L RO Water Jar order karna hai.',
        `Kripya confirm karein.`
      ].filter(Boolean);
      return `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(lines.join('\n'))}`;
    }

    function syncTranscriptHelpers() {
      if (!transcriptInput) return;
      const currentText = transcriptInput.value.trim();
      const details = extractVoiceOrderDetails(currentText);
      const qty = details.qty;
      const cfg = getSiteConfig();

      if (jarHighlight && jarHighlightText) {
        const badges = [];
        if (qty > 0) {
          const est = qty * (qty >= cfg.bulkDiscountMinJars && cfg.bulkDiscountPercent > 0
            ? Math.round(cfg.homeDeliveryRate * (1 - cfg.bulkDiscountPercent / 100))
            : cfg.homeDeliveryRate);
          badges.push(`💧 ${qty} Jar${qty > 1 ? 's' : ''} (Est. ₹${est.toLocaleString('en-IN')})`);
        }
        if (details.customerName) badges.push(`👤 ${details.customerName}`);
        if (details.area) badges.push(`📍 ${details.area}`);
        if (details.paymentMode) badges.push(`💳 ${details.paymentMode}`);

        if (badges.length > 0) {
          jarHighlight.hidden = false;
          jarHighlightText.textContent = badges.join(' • ');
        } else {
          jarHighlight.hidden = true;
        }
      }

      const voiceForm = document.getElementById('voiceConfirmWaForm');
      if (voiceForm) {
        const spoken = String(currentText || '').trim();
        const details = extractVoiceOrderDetails(spoken);
        const last = loadLastOrder();
        const phone = (custPhoneInput && custPhoneInput.value.trim()) || (last && last.phone) || '';
        const name = (custNameInput && custNameInput.value.trim()) || (last && last.name) || 'Voice Customer';
        const cfg = getSiteConfig();
        const qty = details.qty || 1;
        populateHiddenFormFields(voiceForm, {
          id: `PA-${Math.floor(10000 + Math.random() * 90000)}`,
          customerName: name,
          phone,
          mode: 'delivery',
          modeLabel: 'Voice Order',
          address: details.area || (last && last.area) || 'Balidih',
          jars: qty,
          amount: qty * cfg.homeDeliveryRate,
          paymentMethod: details.paymentMode || 'Cash on Delivery',
          orderSource: 'voice',
          referralCode: activeReferralCode || '',
          waText: spoken ? `Namaste ${cfg.ownerName} ji! Voice Order: ${spoken}` : '',
        });
      }
    }

    function setVoiceView(viewName) {
      if (unsupportedBox) unsupportedBox.hidden = viewName !== 'unsupported';
      if (idleBox) idleBox.hidden = viewName !== 'idle';
      if (listeningBox) listeningBox.hidden = viewName !== 'listening';
      if (errorBox) errorBox.hidden = viewName !== 'error';
      if (resultBox) resultBox.hidden = viewName !== 'result';
      if (langBar) langBar.hidden = viewName === 'unsupported';
    }

    function updateLangPills() {
      const isHi = voiceLang === 'hi-IN';
      if (langHiBtn) {
        langHiBtn.classList.toggle('active', isHi);
        langHiBtn.setAttribute('aria-pressed', String(isHi));
      }
      if (langEnBtn) {
        langEnBtn.classList.toggle('active', !isHi);
        langEnBtn.setAttribute('aria-pressed', String(!isHi));
      }
      if (envNote) {
        envNote.textContent = isHi
          ? 'Hindi / Hinglish mode active (hi-IN) • Tez aur saaf pehchan'
          : 'Indian English mode active (en-IN) • Clear English recognition';
      }
    }

    function showVoiceError(msg) {
      const cfg = getSiteConfig();
      if (errorTextEl) errorTextEl.textContent = msg;
      if (errorWaLink) {
        errorWaLink.href = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(
          `Namaste ${cfg.ownerName} ji, mujhe ${cfg.brandTitle} 20L water jar order karna hai.`
        )}`;
      }
      setVoiceView('error');
    }

    function stopMediaCapture() {
      if (activeMediaRecorder && activeMediaRecorder.state !== 'inactive') {
        try {
          activeMediaRecorder.stop();
        } catch (_) {
          // Ignore stop error
        }
      }
      if (activeMediaStream) {
        activeMediaStream.getTracks().forEach((t) => t.stop());
        activeMediaStream = null;
      }
    }

    function abortActiveRecognition() {
      recognitionSeq += 1;
      if (activeRecognition) {
        const toStop = activeRecognition;
        activeRecognition = null;
        try {
          toStop.abort();
        } catch (_) {
          // Ignore abort cleanup error
        }
      }
      stopMediaCapture();
    }

    function openVoiceModal() {
      const SpeechCtor = getSpeechCtor();
      const hasMedia = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      const secureOk = isLocalOrHttps();
      const cfg = getSiteConfig();
      const waFallback = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(
        `Namaste ${cfg.ownerName} ji, mujhe ${cfg.brandTitle} 20L water jar order karna hai.`
      )}`;
      if (fallbackWaBtn) fallbackWaBtn.href = waFallback;
      if (errorWaLink) errorWaLink.href = waFallback;

      updateLangPills();
      backdrop.hidden = false;
      modal.hidden = false;
      document.body.style.overflow = 'hidden';

      if (!SpeechCtor && !hasMedia) {
        if (unsupportedTitle) unsupportedTitle.textContent = 'Direct WhatsApp se Voice Order Bhejein';
        if (unsupportedDesc) {
          unsupportedDesc.textContent =
            'Aapka browser direct mic speech support nahi karta — neeche button dabayein aur seedhe WhatsApp par voice note bhej dein!';
        }
        setVoiceView('unsupported');
        return;
      }

      if (!secureOk) {
        if (unsupportedTitle) unsupportedTitle.textContent = 'HTTPS Zaroori Hai';
        if (unsupportedDesc) {
          unsupportedDesc.textContent =
            'Mic sirf HTTPS link ya localhost par chalta hai. Abhi aap seedhe WhatsApp par voice note bhej sakte hain!';
        }
        setVoiceView('unsupported');
        return;
      }

      setVoiceView('idle');
    }

    function closeVoiceModal() {
      sessionManualStop = true;
      abortActiveRecognition();
      modal.hidden = true;
      backdrop.hidden = true;
      document.body.style.overflow = '';
    }
    closeVoiceOrderModalFn = closeVoiceModal;

    async function transcribeFallbackAudio(chunks, mime) {
      if (!chunks || chunks.length === 0) return '';
      try {
        const blob = new Blob(chunks, { type: mime || 'audio/webm' });
        if (blob.size < 400) return '';
        const fd = new FormData();
        fd.append('audio', blob, 'customer-order.webm');
        const res = await fetch('/api/voice-transcribe', { method: 'POST', body: fd });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json && json.ok && json.transcript) {
          return String(json.transcript).trim();
        }
      } catch (_) {
        // Ignore network error
      }
      return '';
    }

    async function startListening() {
      const SpeechCtor = getSpeechCtor();
      const hasMedia = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      if (!SpeechCtor && !hasMedia) {
        setVoiceView('unsupported');
        return;
      }
      if (!isLocalOrHttps()) {
        showVoiceError('Mic permission allow karein (HTTPS / localhost par hi mic chalta hai).');
        return;
      }

      abortActiveRecognition();

      const mySeq = ++recognitionSeq;
      sessionManualStop = false;
      sessionHadFatalError = false;
      finalTranscript = '';
      latestInterim = '';
      recordedChunks = [];

      if (livePreview) livePreview.textContent = 'Sun raha hoon... boliye (jab tak Stop nahi dabayenge mic chalta rahega)';
      setVoiceView('listening');

      // 1. Start MediaRecorder in parallel so even if Google Speech is blocked on mobile, audio is captured
      if (hasMedia && typeof MediaRecorder !== 'undefined') {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (mySeq !== recognitionSeq) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          activeMediaStream = stream;
          const recorder = new MediaRecorder(stream);
          recordedMime = recorder.mimeType || 'audio/webm';
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
          };
          recorder.start(250);
          activeMediaRecorder = recorder;
        } catch (err) {
          if (!SpeechCtor) {
            showVoiceError('Mic permission allow karein browser settings se.');
            return;
          }
        }
      }

      // 2. Start continuous SpeechRecognition with auto-restart across 10s silence pauses
      if (SpeechCtor) {
        const launchRecognition = () => {
          if (mySeq !== recognitionSeq || sessionManualStop || sessionHadFatalError) return;
          let recognition;
          try {
            recognition = new SpeechCtor();
          } catch (_) {
            return;
          }

          recognition.lang = voiceLang;
          recognition.interimResults = true;
          recognition.continuous = true;
          recognition.maxAlternatives = 1;
          activeRecognition = recognition;
          let segmentFinal = '';

          recognition.onresult = (event) => {
            if (mySeq !== recognitionSeq) return;
            let interim = '';
            let built = '';
            for (let i = 0; i < event.results.length; i += 1) {
              const piece = event.results[i][0] ? event.results[i][0].transcript : '';
              if (event.results[i].isFinal) {
                built += (built ? ' ' : '') + piece;
              } else {
                interim += (interim ? ' ' : '') + piece;
              }
            }
            segmentFinal = built.trim();
            latestInterim = interim.trim();
            const combined = [finalTranscript, segmentFinal, latestInterim].filter(Boolean).join(' ').trim();
            if (livePreview) {
              livePreview.textContent = combined || 'Sun raha hoon... boliye';
            }
          };

          recognition.onerror = (event) => {
            if (mySeq !== recognitionSeq) return;
            const code = event && event.error ? event.error : '';
            if (code === 'aborted' && sessionManualStop) return;
            // Ignore no-speech timeout so mic stays ON until user clicks Stop
            if (code === 'no-speech') return;
            // If Google Speech Service is blocked or network fails on phone, keep MediaRecorder running!
            if ((code === 'service-not-allowed' || code === 'network') && activeMediaRecorder) {
              if (livePreview) {
                livePreview.textContent = 'Recording audio... apna order bolein aur jab ho jaye toh Stop dabayein.';
              }
              return;
            }
            if (code === 'not-allowed') {
              sessionHadFatalError = true;
              abortActiveRecognition();
              showVoiceError('Mic permission allow karein browser settings se.');
            }
          };

          recognition.onend = () => {
            if (mySeq !== recognitionSeq) return;
            if (segmentFinal) {
              finalTranscript = [finalTranscript, segmentFinal].filter(Boolean).join(' ').trim();
              segmentFinal = '';
            }
            activeRecognition = null;
            if (!sessionManualStop && !sessionHadFatalError) {
              window.setTimeout(() => {
                if (mySeq === recognitionSeq && !sessionManualStop && !sessionHadFatalError) {
                  launchRecognition();
                }
              }, 180);
            }
          };

          try {
            recognition.start();
          } catch (_) {
            activeRecognition = null;
          }
        };

        launchRecognition();
      }
    }

    async function stopListening() {
      sessionManualStop = true;
      if (activeRecognition) {
        try {
          activeRecognition.stop();
        } catch (_) {
          // Ignore
        }
        activeRecognition = null;
      }

      const chunksCopy = recordedChunks.slice();
      const mimeCopy = recordedMime;
      if (activeMediaRecorder && activeMediaRecorder.state !== 'inactive') {
        await new Promise((resolve) => {
          const rec = activeMediaRecorder;
          const prevStop = rec.onstop;
          rec.onstop = () => {
            if (typeof prevStop === 'function') prevStop();
            resolve();
          };
          try {
            rec.stop();
          } catch (_) {
            resolve();
          }
        });
      }
      if (activeMediaStream) {
        activeMediaStream.getTracks().forEach((t) => t.stop());
        activeMediaStream = null;
      }

      let combined = [finalTranscript, latestInterim].filter(Boolean).join(' ').trim();
      if (!combined && recordedChunks.length > 0) {
        if (livePreview) livePreview.textContent = 'Aawaz samajh raha hoon...';
        combined = await transcribeFallbackAudio(recordedChunks.length ? recordedChunks : chunksCopy, mimeCopy);
      }

      if (transcriptInput) {
        transcriptInput.value = combined;
      }
      syncTranscriptHelpers();
      setVoiceView('result');
    }

    function switchVoiceLanguage(nextLang) {
      if (voiceLang === nextLang) return;
      voiceLang = nextLang;
      updateLangPills();
      if (activeRecognition) {
        startListening();
      }
    }

    if (inlineOpenBtn) inlineOpenBtn.addEventListener('click', openVoiceModal);
    if (fabOpenBtn) fabOpenBtn.addEventListener('click', openVoiceModal);
    if (closeBtn) closeBtn.addEventListener('click', closeVoiceModal);
    backdrop.addEventListener('click', closeVoiceModal);

    if (langHiBtn) langHiBtn.addEventListener('click', () => switchVoiceLanguage('hi-IN'));
    if (langEnBtn) langEnBtn.addEventListener('click', () => switchVoiceLanguage('en-IN'));

    if (startBtn) startBtn.addEventListener('click', startListening);
    if (retryBtn) retryBtn.addEventListener('click', startListening);
    if (reRecordBtn) reRecordBtn.addEventListener('click', startListening);
    if (stopBtn) stopBtn.addEventListener('click', stopListening);

    if (transcriptInput) {
      transcriptInput.addEventListener('input', syncTranscriptHelpers);
    }

    if (fillFormBtn) {
      fillFormBtn.addEventListener('click', () => {
        const details = extractVoiceOrderDetails(transcriptInput ? transcriptInput.value : '');
        const qty = details.qty;
        if (qty > 0 && jarQtyInput) {
          if (qty >= 20 && orderMode !== 'bulk') setOrderMode('bulk');
          else if (qty < 20 && orderMode !== 'delivery') setOrderMode('delivery');
          jarQtyInput.value = String(Math.min(1000, qty));
          updateOrderPricing();
        }
        if (details.customerName && custNameInput) custNameInput.value = details.customerName;
        if (details.phone && custPhoneInput) custPhoneInput.value = details.phone;
        if (details.area && custColonySelect) {
          const matchedOpt = Array.from(custColonySelect.options || []).find((o) =>
            o.value.toLowerCase().includes(details.area.toLowerCase())
          );
          if (matchedOpt) custColonySelect.value = matchedOpt.value;
        }
        if (details.paymentMode && typeof setPaymentMethod === 'function') {
          setPaymentMethod(details.paymentMode === 'Cash' ? '💵 Cash' : '📱 UPI');
        }
        if (details.paymentMode && homeLandmarkInput && !homeLandmarkInput.value.trim()) {
          homeLandmarkInput.value = `Payment: ${details.paymentMode}`;
        }
        closeVoiceModal();
        const orderSection = document.getElementById('order');
        if (orderSection) orderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const summaryParts = [];
        if (details.customerName) summaryParts.push(details.customerName);
        if (qty > 0) summaryParts.push(`${qty} Jar`);
        if (details.area) summaryParts.push(details.area);
        if (details.paymentMode) summaryParts.push(details.paymentMode);
        showFeedback(
          orderFeedback,
          summaryParts.length > 0
            ? `🎤 Voice Order se (${summaryParts.join(' • ')}) form mein bhar diya gaya hai! Verify karke submit karein.`
            : '🎤 Form khul gaya hai — apni details verify karein.'
        );
      });
    }
  }

  // =========================================================================
  // BOOK FOR PARENTS (MONTHLY PLAN) + SERVER API SAVE + UPI/WHATSAPP ADVANCE
  // =========================================================================
  const PARENTS_PLAN_STORAGE_KEY = 'pure_aqua_parents_plans_v1';

  async function saveParentsPlanToFirebase(planRecord) {
    try {
      const res = await fetch('/api/parents-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(planRecord)
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  function bindParentsPlanModal() {
    const backdrop = document.getElementById('parentsPlanBackdrop');
    const modal = document.getElementById('parentsPlanModal');
    const closeBtn = document.getElementById('closeParentsPlanBtn');
    const doneBtn = document.getElementById('doneParentsPlanBtn');
    const formView = document.getElementById('parentsPlanFormView');
    const confirmView = document.getElementById('parentsPlanConfirmView');
    const form = document.getElementById('parentsPlanForm');
    const pkg15Btn = document.getElementById('parentsPkg15Btn');
    const pkg30Btn = document.getElementById('parentsPkg30Btn');
    const parentNameInput = document.getElementById('parentName');
    const parentAddressInput = document.getElementById('parentAddress');
    const parentPhoneInput = document.getElementById('parentPhone');
    const payerNameInput = document.getElementById('payerName');
    const errorEl = document.getElementById('parentsPlanError');
    const submitBtn = document.getElementById('submitParentsPlanBtn');
    const savedIdEl = document.getElementById('parentsPlanSavedId');
    const summaryEl = document.getElementById('parentsPlanConfirmSummary');
    const upiPayLink = document.getElementById('parentsUpiPayLink');
    const waConfirmLink = document.getElementById('parentsWaConfirmLink');

    if (!modal || !backdrop || !form) return;

    let selectedPkg = 15;

    function selectPackage(jars) {
      selectedPkg = jars === 30 ? 30 : 15;
      if (pkg15Btn) pkg15Btn.classList.toggle('active', selectedPkg === 15);
      if (pkg30Btn) pkg30Btn.classList.toggle('active', selectedPkg === 30);
    }

    function openModal(jars) {
      selectPackage(jars);
      if (errorEl) {
        errorEl.hidden = true;
        errorEl.textContent = '';
      }
      if (formView) formView.hidden = false;
      if (confirmView) confirmView.hidden = true;
      backdrop.hidden = false;
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (parentNameInput) parentNameInput.focus();
    }

    function closeModal() {
      modal.hidden = true;
      backdrop.hidden = true;
      document.body.style.overflow = '';
    }
    closeParentsPlanModalFn = closeModal;

    document.querySelectorAll('.parents-book-btn[data-parents-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const jars = parseInt(btn.getAttribute('data-parents-plan'), 10);
        openModal(jars);
      });
    });

    if (pkg15Btn) pkg15Btn.addEventListener('click', () => selectPackage(15));
    if (pkg30Btn) pkg30Btn.addEventListener('click', () => selectPackage(30));
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (doneBtn) doneBtn.addEventListener('click', closeModal);
    backdrop.addEventListener('click', closeModal);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const parentName = parentNameInput ? parentNameInput.value.trim() : '';
      const parentAddress = parentAddressInput ? parentAddressInput.value.trim() : '';
      const rawPhone = parentPhoneInput ? parentPhoneInput.value.trim() : '';
      const payerName = payerNameInput ? payerNameInput.value.trim() : '';

      const showErr = (msg) => {
        if (!errorEl) return;
        errorEl.textContent = msg;
        errorEl.hidden = false;
      };

      if (parentName.length < 2) return showErr("Kripya Parent's Name likhein.");
      if (parentAddress.length < 4) return showErr('Kripya Village / Ghar ka poora pata likhein.');
      const phoneCheck = normalizeIndianPhone(rawPhone);
      if (!phoneCheck.valid) return showErr(phoneCheck.reason);
      if (payerName.length < 2) return showErr("Kripya apna (Payer's) naam likhein.");

      if (errorEl) errorEl.hidden = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving to Firebase...';
      }

      const cfg = getSiteConfig();
      const amount = selectedPkg * cfg.homeDeliveryRate;
      const planId = `PP-${Math.floor(100 + Math.random() * 899)}`;
      const now = new Date();
      const isoDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      const record = {
        id: planId,
        packageJars: selectedPkg,
        amount,
        parentName,
        parentAddress,
        parentPhone: phoneCheck.digits,
        payerName,
        isoDate,
        createdAt: now.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })
      };

      try {
        const savedRaw = localStorage.getItem(PARENTS_PLAN_STORAGE_KEY);
        const existing = savedRaw ? JSON.parse(savedRaw) : [];
        const nextLocal = [record, ...(Array.isArray(existing) ? existing : [])];
        localStorage.setItem(PARENTS_PLAN_STORAGE_KEY, JSON.stringify(nextLocal));
      } catch (_) {
        // Ignore storage error
      }

      const firebaseOk = await saveParentsPlanToFirebase(record);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '✓ Save & Proceed to Advance UPI / WhatsApp';
      }

      const ownerUpi = cfg.upiId || OWNER_UPI_ID;
      const upiHref = `upi://pay?pa=${encodeURIComponent(ownerUpi)}&pn=${encodeURIComponent(`${cfg.ownerName} ${cfg.brandTitle}`)}&am=${amount}&cu=INR&tn=${encodeURIComponent(`Parents Plan ${planId} (${selectedPkg} Jars)`)}`;
      const waText = [
        `*${cfg.brandTitle} Balidih — Parents Monthly Plan Booking* 🏡💧`,
        `Booking ID: *#${planId}*`,
        `• Plan: *${selectedPkg} Jars / Month* (₹${amount.toLocaleString('en-IN')} Advance)`,
        `• Parent Name: *${parentName}*`,
        `• Village / Address: ${parentAddress}`,
        `• Delivery Phone: +91 ${phoneCheck.digits}`,
        `• Booked & Paid By: *${payerName}*`,
        ``,
        `UPI ID for Advance: ${ownerUpi}`,
        `Kripya monthly regular delivery start karein!`
      ].join('\n');
      const waHref = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(waText)}`;

      if (savedIdEl) savedIdEl.textContent = `#${planId}`;
      if (summaryEl) {
        summaryEl.textContent = `${selectedPkg} Jars/Month (₹${amount.toLocaleString('en-IN')}) for ${parentName} — ${
          firebaseOk ? 'Firebase mein save ho gaya! Ab UPI ya WhatsApp se advance confirm karein.' : 'Save ho gaya! Ab UPI ya WhatsApp se advance confirm karein.'
        }`;
      }
      if (upiPayLink) upiPayLink.href = upiHref;
      if (waConfirmLink) waConfirmLink.href = waHref;

      if (formView) formView.hidden = true;
      if (confirmView) confirmView.hidden = false;
    });
  }

  function bindLabModal() {
    const labDateEl = document.getElementById('labReportDate');
    if (labDateEl) {
      labDateEl.textContent = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    }

    const toggleLab = (open) => {
      labReportModal.hidden = !open;
      labModalBackdrop.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
    };

    if (openLabReportBtn) openLabReportBtn.addEventListener('click', () => toggleLab(true));
    if (closeLabModalBtn) closeLabModalBtn.addEventListener('click', () => toggleLab(false));
    if (closeLabModalOkBtn) closeLabModalOkBtn.addEventListener('click', () => toggleLab(false));
    if (labModalBackdrop) labModalBackdrop.addEventListener('click', () => toggleLab(false));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeOrderSlipModal();
        if (typeof closeVoiceOrderModalFn === 'function') closeVoiceOrderModalFn();
        if (typeof closeParentsPlanModalFn === 'function') closeParentsPlanModalFn();
        toggleLab(false);
      }
    });
  }

  function initFooterAccordions() {
    const container = document.getElementById('footerAccordions');
    if (!container) return;

    container.querySelectorAll('.footer-acc-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('.footer-acc-item');
        if (!item) return;
        const willOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', willOpen);
        trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        const icon = trigger.querySelector('.footer-acc-icon');
        if (icon) icon.textContent = willOpen ? '−' : '+';
      });
    });
  }

  function bindUpiCopy() {
    ['copyOrderUpiBtn', 'copyPlantUpiBtn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.addEventListener('click', async () => {
        const upi = getSiteConfig().upiId || OWNER_UPI_ID;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(upi);
          }
          const old = btn.textContent;
          btn.textContent = 'Copied ✓';
          setTimeout(() => {
            btn.textContent = old;
          }, 1600);
        } catch (_) {
          alert(`UPI ID: ${upi}`);
        }
      });
    });
  }

  function notifyOwnerBackend(type, payload) {
    const json = JSON.stringify({ type, payload });
    let sent = false;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        sent = navigator.sendBeacon('/api/notify-owner', new Blob([json], { type: 'application/json' }));
      }
    } catch (_) {
      sent = false;
    }
    if (!sent) {
      try {
        fetch('/api/notify-owner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: json,
          keepalive: true
        }).catch(() => null);
      } catch (_) {}
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('pureaqua:ready', init, { once: true });
})();
