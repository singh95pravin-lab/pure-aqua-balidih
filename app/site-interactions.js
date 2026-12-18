/* ==========================================================================
   PURE AQUA BALIDIH — Clean & Fast Local Ordering App
   ========================================================================== */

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
  const OWNER_PIN = '2026';
  const DEFAULT_TDS = 78;

  const DEFAULT_SITE_CONFIG = {
    brandTitle: 'Pure Aqua',
    ownerName: 'Jeeshan Ali',
    phone: '9798093596',
    upiId: 'Q607690620@ybl',
    adminPin: '2026',
    offerEnabled: false,
    offerTag: '🪔 DIWALI OFFER',
    offerText: 'Diwali Special: 100+ Jars booking par extra chhoot & muft delivery!',
    heroSlogan: 'Saaf Paani, Sahi Daam — Pure Aqua Balidih ka Naam!',
    servingBadge: '📍 Currently Serving in Balidih & Nearby Areas',
    heroSubText:
      'Balidih ke ghar, dukaan aur har tarah ke party-function ke liye rozana fresh aur thanda 20L RO jar — seedhe plant se bharwayein ya Tempo se ghar mangwayein.',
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
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_SITE_CONFIG };
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SITE_CONFIG,
        ...parsed,
        plantPickupRate: Math.max(1, Number(parsed?.plantPickupRate) || 10),
        homeDeliveryRate: Math.max(1, Number(parsed?.homeDeliveryRate) || 20),
        bulkDiscountPercent: Math.min(80, Math.max(0, Number(parsed?.bulkDiscountPercent ?? 10))),
        bulkDiscountMinJars: Math.max(10, Number(parsed?.bulkDiscountMinJars) || 100),
        phone: String(parsed?.phone || '9798093596').replace(/\D/g, '').slice(-10) || '9798093596',
        deliveryAreas:
          Array.isArray(parsed?.deliveryAreas) && parsed.deliveryAreas.length > 0
            ? parsed.deliveryAreas
            : [...DEFAULT_SITE_CONFIG.deliveryAreas]
      };
    } catch (_) {
      return { ...DEFAULT_SITE_CONFIG };
    }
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

  // Secret Owner Live Control, PIN Lock & Lab Modal
  const tempoStatusStrip = document.getElementById('tempoStatusStrip');
  const tempoRadarDot = document.getElementById('tempoRadarDot');
  const tempoStatusText = document.getElementById('tempoStatusText');
  const heroTdsText = document.getElementById('heroTdsText');
  const labModalTdsCell = document.getElementById('labModalTdsCell');
  const secretCopyrightTrigger = document.getElementById('secretCopyrightTrigger');

  const ownerPinModal = document.getElementById('ownerPinModal');
  const ownerPinBackdrop = document.getElementById('ownerPinBackdrop');
  const ownerPinForm = document.getElementById('ownerPinForm');
  const ownerPinInput = document.getElementById('ownerPinInput');
  const ownerPinError = document.getElementById('ownerPinError');
  const closeOwnerPinBtn = document.getElementById('closeOwnerPinBtn');

  const ownerDrawer = document.getElementById('ownerDrawer');
  const ownerDrawerBackdrop = document.getElementById('ownerDrawerBackdrop');
  const closeOwnerDrawerBtn = document.getElementById('closeOwnerDrawerBtn');
  const tabAlertsCount = document.getElementById('tabAlertsCount');
  const alertsTabPanel = document.getElementById('alertsTabPanel');
  const khataTabPanel = document.getElementById('khataTabPanel');
  const tempoTabPanel = document.getElementById('tempoTabPanel');

  const liveModeBadge = document.getElementById('firebaseConnBadge');
  const liveModeAutoBtn = document.getElementById('liveModeAutoBtn');
  const liveModeManualBtn = document.getElementById('liveModeManualBtn');
  const istAutoPreviewBox = document.getElementById('istAutoPreviewBox');
  const istCurrentPreviewText = document.getElementById('istCurrentPreviewText');
  const manualLiveControls = document.getElementById('manualLiveControls');
  const ownerTempoInput = document.getElementById('ownerTempoInput');
  const ownerTdsInput = document.getElementById('ownerTdsInput');
  const saveTempoStatusBtn = document.getElementById('saveTempoStatusBtn');
  const tempoControlFeedback = document.getElementById('tempoControlFeedback');

  const ownerOrdersFeed = document.getElementById('ownerOrdersFeed');
  const khataTotalJars = document.getElementById('khataTotalJars');
  const khataTotalRevenue = document.getElementById('khataTotalRevenue');
  const khataDeliveryJars = document.getElementById('khataDeliveryJars');
  const khataPickupJars = document.getElementById('khataPickupJars');
  const khataTableBody = document.getElementById('khataTableBody');
  const toastStack = document.getElementById('toastStack');

  const labReportModal = document.getElementById('labReportModal');
  const labModalBackdrop = document.getElementById('labModalBackdrop');
  const openLabReportBtn = document.getElementById('openLabReportBtn');
  const closeLabModalBtn = document.getElementById('closeLabModalBtn');
  const closeLabModalOkBtn = document.getElementById('closeLabModalOkBtn');

  let currentLiveState = { mode: 'auto', message: '', tds: DEFAULT_TDS };
  let editorLiveMode = 'auto';
  let refreshBulkCalculatorFn = null;
  let closeVoiceOrderModalFn = null;
  let closeParentsPlanModalFn = null;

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
    const sloganEl = document.getElementById('heroSloganText');
    const locBadgeEl = document.getElementById('heroLocationBadgeText');
    const subTextEl = document.getElementById('heroSubText');
    if (sloganEl && cfg.heroSlogan) sloganEl.textContent = cfg.heroSlogan;
    if (locBadgeEl && cfg.servingBadge) locBadgeEl.textContent = cfg.servingBadge;
    if (subTextEl && cfg.heroSubText) subTextEl.textContent = cfg.heroSubText;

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
      footerQuickCall.textContent = `📞 ${cfg.ownerName} ko Call Karein`;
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
    if (rcPlant) rcPlant.innerHTML = `₹${pickupRate} <span>/ jar</span>`;
    if (rcDel) rcDel.innerHTML = `₹${deliveryRate} <span>/ jar</span>`;
    if (rcBulkChip) {
      rcBulkChip.textContent = discPct > 0 ? `🎉 ${discPct}% OFF • Bulk Order` : '🎉 Party & Function Bulk';
    }
    if (rcBulkPrice) rcBulkPrice.innerHTML = `₹${bulkRate} <span>/ jar*</span>`;
    if (rcBulkDesc) {
      rcBulkDesc.textContent =
        discPct > 0
          ? `Party, Puja, Bhandara, Office ya kisi bhi Function ke liye ${minBulk}+ Jars par automatic ${discPct}% OFF.`
          : `Party, Puja, Bhandara, Office ya kisi bhi Function ke liye fast Bulk 20L Jar supply.`;
    }
    if (modeDeliveryBtn) modeDeliveryBtn.textContent = `🚚 Ghar Pe Delivery (₹${deliveryRate}/jar)`;
    if (modeBulkBtn) {
      modeBulkBtn.textContent =
        discPct > 0
          ? `🎉 Party / Function Bulk (${minBulk}+ pe ${discPct}% OFF)`
          : `🎉 Party / Function Bulk (20+ Jars)`;
    }

    // 5. UPI Info Box in Form
    const upiOwnerLine = document.getElementById('upiBoxOwnerLine');
    const upiCode = document.getElementById('upiBoxCode');
    const upiPayLink = document.getElementById('upiBoxPayLink');
    if (upiOwnerLine) upiOwnerLine.innerHTML = `Owner: <strong>${escapeHtml(cfg.ownerName)}</strong> • No: <strong>${displayPhone}</strong>`;
    if (upiCode) upiCode.textContent = ownerUpi;
    if (upiPayLink) upiPayLink.href = `upi://pay?pa=${encodeURIComponent(ownerUpi)}&pn=${encodeURIComponent(`${cfg.ownerName} ${cfg.brandTitle}`)}&cu=INR`;

    // 6. Delivery Areas Dropdown
    if (custColonySelect && Array.isArray(cfg.deliveryAreas)) {
      const prevVal = custColonySelect.value;
      custColonySelect.innerHTML = cfg.deliveryAreas
        .map((area) => `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`)
        .join('');
      if (cfg.deliveryAreas.includes(prevVal)) custColonySelect.value = prevVal;
    }

    // 7. Bulk Calculator Labels
    const bulkStripBadge = document.getElementById('bulkStripBadge');
    const bulkSubText = document.getElementById('bulkSubText');
    const bulkMinRangeLabel = document.getElementById('bulkMinRangeLabel');
    if (bulkStripBadge) {
      bulkStripBadge.textContent = discPct > 0 ? `${minBulk}+ pe ${discPct}% OFF` : `₹${deliveryRate}/jar`;
    }
    if (bulkSubText) {
      bulkSubText.innerHTML =
        discPct > 0
          ? `${minBulk} ya usse zyada jar par apne aap <strong>${discPct}% OFF</strong> lag jayega.`
          : `Function ya party ke liye jar quantity chunein (₹${deliveryRate}/jar).`;
    }
    if (bulkMinRangeLabel) {
      bulkMinRangeLabel.textContent = discPct > 0 ? `${minBulk} (${discPct}% OFF)` : `${minBulk}`;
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
    if (p15) p15.innerHTML = `₹${(15 * deliveryRate).toLocaleString('en-IN')} <span>/ mahina</span>`;
    if (p30) p30.innerHTML = `₹${(30 * deliveryRate).toLocaleString('en-IN')} <span>/ mahina</span>`;
    if (p15Btn) p15Btn.textContent = `15 Jars / Month (₹${(15 * deliveryRate).toLocaleString('en-IN')})`;
    if (p30Btn) p30Btn.textContent = `30 Jars / Month (₹${(30 * deliveryRate).toLocaleString('en-IN')})`;
    if (fHelp && cfg.footerHelpTitle) fHelp.textContent = cfg.footerHelpTitle;
    if (fSrvPlant) fSrvPlant.innerHTML = `<strong>₹${pickupRate} Plant Pickup</strong> — Plant se khud 20L jar le jayein`;
    if (fSrvDel) fSrvDel.innerHTML = `<strong>₹${deliveryRate} Home Delivery</strong> — Ghar ke gate tak Tempo se delivery`;
    if (fSrvBulk) {
      fSrvBulk.innerHTML =
        discPct > 0
          ? `<strong>Party &amp; Function Bulk Order</strong> — ${minBulk}+ Jars pe <strong>${discPct}% OFF</strong> (₹${bulkRate}/jar)`
          : `<strong>Party &amp; Function Bulk Order</strong> — ₹${bulkRate}/jar bulk supply`;
    }
    if (fAreas) {
      fAreas.innerHTML = `<strong>${escapeHtml(cfg.deliveryAreas.join(', '))}</strong> mein rozana Tempo rounds.`;
    }
    if (fPlant) {
      fPlant.innerHTML = `<strong>${escapeHtml(cfg.brandTitle)} RO Plant, Balidih</strong> (${escapeHtml(cfg.plantAddress)}) | <strong>${escapeHtml(cfg.plantTiming)}</strong>`;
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

    updateOrderPricing();
    if (typeof refreshBulkCalculatorFn === 'function') refreshBulkCalculatorFn();
  }

  function init() {
    setDefaultEventDate();
    applySiteSettingsToDom();
    initLiveTempoStrip();
    initPlayableWaterDrop();
    initHeroWaveTitle();
    initPurifyVideoClip();
    initWaterButtonRipples();
    initScrollReveal();
    bindNavigation();
    bindOrderForm();
    renderRepeatOrderBanner();
    bindBulkCalculator();
    bindSecretOwnerEntry();
    bindOwnerDashboard();
    bindLabModal();
    bindVoiceOrderModal();
    bindParentsPlanModal();
    bindUpiCopy();
    initFooterAccordions();
    updateOrderPricing();
    renderOwnerDashboard();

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

    if (istHour >= 7 && istHour < 11) {
      return {
        text: '🟢 Morning Round chal raha hai (7:00 – 11:00 AM) • Balidih Route',
        closed: false
      };
    }
    if (istHour >= 16 && istHour < 20) {
      return {
        text: '🟢 Evening Round chal raha hai (4:00 – 8:00 PM) • Balidih Route',
        closed: false
      };
    }
    if (istHour >= 21 || istHour < 6) {
      return {
        text: '🔴 Plant Closed (9:00 PM – 6:00 AM) • Subah 6 AM khulega',
        closed: true
      };
    }
    return {
      text: '💧 Plant Khula Hai • Morning (7–11 AM) & Evening (4–8 PM) Round',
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
    if (istCurrentPreviewText) {
      istCurrentPreviewText.textContent = `Abhi IST ke hisaab se: ${istNow.text}`;
    }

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
      heroTdsText.textContent = `💧 Aaj ka TDS: ${safeState.tds} (Meetha Paani) • UV Pure • Sealed Jar`;
    }
    if (labModalTdsCell) {
      labModalTdsCell.innerHTML = `<strong>${safeState.tds} ppm</strong>`;
    }
    if (liveModeBadge) {
      liveModeBadge.textContent =
        safeState.mode === 'manual'
          ? '🟢 Manual Live Status Active (Saved on this device)'
          : '🟢 Auto IST Schedule Active';
      liveModeBadge.classList.add('is-connected');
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
    syncLiveControlEditor();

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
        src: 'assets/story-plant.jpg',
        caption: '1/5 • Customer Ne Order Place Kiya! 📲',
        showBookingCard: true
      },
      {
        src: 'assets/story-plant.jpg',
        caption: '2/5 • Pure Aqua Plant Se Fresh Jar Pack! 🏭',
        showBookingCard: false
      },
      {
        src: 'assets/story-tempo.jpg',
        caption: '3/5 • Tempo Turant Plant Se Nikal Gaya! 🚚',
        showBookingCard: false
      },
      {
        src: 'assets/story-delivery.jpg',
        caption: '4/5 • Ghar Ke Gate Par Safe Delivery! 🏠',
        showBookingCard: false
      },
      {
        src: 'assets/purify-3.jpg',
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
        captionEl.textContent = currentStage.caption;
      }
      if (progressEl) {
        progressEl.style.width = `${((normalizedElapsed / TOTAL_MS) * 100).toFixed(1)}%`;
      }

      window.requestAnimationFrame(renderFrame);
    }

    function togglePlay() {
      playing = !playing;
      if (toggleBtn) toggleBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
    }

    if (toggleBtn) toggleBtn.addEventListener('click', togglePlay);
    canvas.addEventListener('click', togglePlay);

    window.requestAnimationFrame(renderFrame);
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
    if (confirmSlipWaBtn) confirmSlipWaBtn.addEventListener('click', () => finalizeSlipOrder(null));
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

    if (pricing.discountApplied) {
      priceCalculationLine.textContent = `${qty} Jars × ₹${pricing.rate} (${pricing.discountPct}% OFF)`;
    } else if (orderMode === 'bulk') {
      priceCalculationLine.textContent = `${qty} Jars × ₹${pricing.rate}`;
    } else {
      priceCalculationLine.textContent = `${qty} Jar${qty > 1 ? 's' : ''} × ₹${pricing.rate}`;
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
      jarFillLabel.textContent = `20L × ${qty}`;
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
      id: `PA-${Math.floor(100 + Math.random() * 899)}`,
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

  function openOrderSlipModal(order, waUrl) {
    if (!orderSlipModal || !orderSlipBackdrop) return;
    if (slipOrderIdBadge) slipOrderIdBadge.textContent = `#${order.id}`;
    if (slipTotalAmount) slipTotalAmount.textContent = `₹${order.amount.toLocaleString('en-IN')}`;
    if (confirmSlipWaBtn) confirmSlipWaBtn.href = waUrl;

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
          localOrderId: order.id,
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

  function finalizeSlipOrder(paymentResult = null) {
    if (!pendingDraftOrder) return;
    const { order, waUrl } = pendingDraftOrder;
    const meta = order._rawMeta || {};
    delete order._rawMeta;

    const cfg = getSiteConfig();
    const isGatewayPaid = Boolean(paymentResult && (paymentResult.status === 'paid_verified' || paymentResult.status === 'paid_demo'));
    const isUtrSubmitted = Boolean(paymentResult && paymentResult.status === 'utr_submitted');

    if (paymentResult) {
      order.paymentStatus = paymentResult.status;
      order.paymentId = paymentResult.paymentId || '';
      order.gatewayOrderId = paymentResult.orderId || '';
      order.paymentMethod = paymentResult.method || 'UPI Online';
      order.verifiedAt = paymentResult.verifiedAt || formatCurrentTime();
      if (isGatewayPaid) order.status = 'ready_tempo';
    } else {
      order.paymentStatus = 'cash_pending';
      order.paymentId = '';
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
    renderOwnerDashboard();
    spawnLiveToast(order);
    notifyOwnerBackend('order', order);

    if (paymentResult) {
      if (paidReceiptBanner) paidReceiptBanner.classList.toggle('is-pending-utr', isUtrSubmitted);
      if (paidReceiptTitle) {
        paidReceiptTitle.textContent =
          paymentResult.status === 'paid_verified'
            ? 'Payment Successful & Verified!'
            : paymentResult.status === 'paid_demo'
            ? 'Gateway Test Payment Successful!'
            : 'UTR Submitted! Verification Pending';
      }
      if (paidReceiptSubtitle) {
        paidReceiptSubtitle.textContent = isUtrSubmitted
          ? 'Aapka 12-digit UTR save ho gaya hai. Owner check karke dispatch karenge.'
          : 'Payment cryptographically verified ho chuki hai. Order dispatch ke liye ready hai!';
      }
      if (paidReceiptRows) {
        paidReceiptRows.innerHTML = `
          <div class="slip-row"><span>Payment Status</span><strong>${
            isUtrSubmitted ? '🟡 UTR Submitted' : paymentResult.status === 'paid_demo' ? '🧪 Verified (Test)' : '✅ PAID & VERIFIED'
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

      if (hasDiscount) {
        bulkOriginalPrice.textContent = `₹${originalPrice.toLocaleString('en-IN')}`;
        bulkOriginalPrice.hidden = false;
        bulkDiscountBadge.textContent = `🎉 ${discPct}% Bulk Discount Applied! Aapne ₹${savedAmount.toLocaleString('en-IN')} bachaye!`;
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
          bulkDiscountHint.textContent = `${minJars}+ jars chunein — turant ${discPct}% OFF (₹${discountedRate}/jar) payein.`;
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
      bulkSlipWaBtn.href = `https://wa.me/91${cfg.phone}?text=${encodeURIComponent(slipLines.join('\n'))}`;
    }

    refreshBulkCalculatorFn = () => updateBulkCalc(bulkCalcInput.value || getSiteConfig().bulkDiscountMinJars);

    function applyGuestEstimate() {
      if (!guestCountInput || !guestCalcRecommendation) return;
      const guests = Math.min(3000, Math.max(30, parseInt(guestCountInput.value, 10) || 200));
      const factor = guestSeason === 'garmi' ? 0.16 : 0.1;
      const rawJars = Math.ceil((guests * factor) / 5) * 5;
      const recJars = Math.min(500, Math.max(20, rawJars));
      const seasonLabel = guestSeason === 'garmi' ? 'Garmi' : 'Sardi';
      guestCalcRecommendation.textContent = `💡 ${guests} mehmaanon (${seasonLabel}) ke liye approx ${recJars} jars lagte hain — slider set ho gaya!`;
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
  // SECRET 5-TAP OWNER LOGIN (PIN 2026), LIVE CONTROL & LAB MODAL
  // =========================================================================
  function openPinModal() {
    if (!ownerPinModal || !ownerPinBackdrop) return;
    if (ownerPinError) ownerPinError.hidden = true;
    if (ownerPinInput) ownerPinInput.value = '';
    ownerPinModal.hidden = false;
    ownerPinBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      if (ownerPinInput) ownerPinInput.focus();
    }, 60);
  }

  function closePinModal() {
    if (ownerPinModal) ownerPinModal.hidden = true;
    if (ownerPinBackdrop) ownerPinBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function bindSecretOwnerEntry() {
    if (secretCopyrightTrigger) {
      let tapCount = 0;
      let tapTimer = null;

      secretCopyrightTrigger.addEventListener('click', () => {
        tapCount += 1;
        if (tapTimer) clearTimeout(tapTimer);
        if (tapCount >= 5) {
          tapCount = 0;
          openPinModal();
          return;
        }
        tapTimer = setTimeout(() => {
          tapCount = 0;
        }, 2200);
      });
    }

    if (closeOwnerPinBtn) closeOwnerPinBtn.addEventListener('click', closePinModal);
    if (ownerPinBackdrop) ownerPinBackdrop.addEventListener('click', closePinModal);

    if (ownerPinForm) {
      ownerPinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const entered = ownerPinInput ? ownerPinInput.value.trim() : '';
        const expectedPin = String(getSiteConfig().adminPin || OWNER_PIN);
        if (entered !== expectedPin) {
          if (ownerPinError) {
            ownerPinError.textContent = '❌ Galat PIN! Sahi 4-digit PIN daalein.';
            ownerPinError.hidden = false;
          }
          if (ownerPinModal) {
            ownerPinModal.classList.remove('pin-shake');
            void ownerPinModal.offsetWidth;
            ownerPinModal.classList.add('pin-shake');
          }
          if (ownerPinInput) {
            ownerPinInput.value = '';
            ownerPinInput.focus();
          }
          return;
        }
        closePinModal();
        openOwnerDrawer('tempo');
      });
    }
  }

  function setEditorLiveMode(mode) {
    editorLiveMode = mode === 'manual' ? 'manual' : 'auto';
    const isManual = editorLiveMode === 'manual';
    if (liveModeAutoBtn) {
      liveModeAutoBtn.classList.toggle('active', !isManual);
      liveModeAutoBtn.setAttribute('aria-selected', String(!isManual));
    }
    if (liveModeManualBtn) {
      liveModeManualBtn.classList.toggle('active', isManual);
      liveModeManualBtn.setAttribute('aria-selected', String(isManual));
    }
    if (istAutoPreviewBox) istAutoPreviewBox.hidden = isManual;
    if (manualLiveControls) manualLiveControls.hidden = !isManual;
  }

  function syncLiveControlEditor() {
    setEditorLiveMode(currentLiveState.mode);
    if (ownerTempoInput && currentLiveState.message) {
      ownerTempoInput.value = currentLiveState.message;
    }
    if (ownerTdsInput) {
      ownerTdsInput.value = String(currentLiveState.tds || DEFAULT_TDS);
    }
  }

  function switchOwnerTab(targetTab) {
    document.querySelectorAll('.drawer-tab').forEach((b) => {
      const active = b.getAttribute('data-tab') === targetTab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    alertsTabPanel.hidden = targetTab !== 'alerts';
    khataTabPanel.hidden = targetTab !== 'khata';
    if (tempoTabPanel) tempoTabPanel.hidden = targetTab !== 'tempo';
  }

  function bindOwnerDashboard() {
    closeOwnerDrawerBtn.addEventListener('click', closeOwnerDrawer);
    ownerDrawerBackdrop.addEventListener('click', closeOwnerDrawer);

    document.querySelectorAll('.drawer-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        switchOwnerTab(tabBtn.getAttribute('data-tab'));
      });
    });

    if (liveModeAutoBtn) liveModeAutoBtn.addEventListener('click', () => setEditorLiveMode('auto'));
    if (liveModeManualBtn) liveModeManualBtn.addEventListener('click', () => setEditorLiveMode('manual'));

    document.querySelectorAll('.tempo-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setEditorLiveMode('manual');
        if (ownerTempoInput) ownerTempoInput.value = btn.getAttribute('data-msg') || '';
      });
    });

    if (saveTempoStatusBtn) {
      saveTempoStatusBtn.addEventListener('click', () => {
        const msg = ownerTempoInput ? ownerTempoInput.value.trim() : '';
        const tdsVal = ownerTdsInput ? parseInt(ownerTdsInput.value, 10) : DEFAULT_TDS;
        const safeTds = Number.isFinite(tdsVal) && tdsVal >= 10 ? Math.min(500, tdsVal) : DEFAULT_TDS;

        if (editorLiveMode === 'manual' && !msg) {
          showFeedback(tempoControlFeedback, 'Manual Live Mode mein koi preset chunein ya message likhein.', true);
          if (ownerTempoInput) ownerTempoInput.focus();
          return;
        }

        const nextPayload = {
          mode: editorLiveMode,
          message: editorLiveMode === 'manual' ? msg : '',
          tds: safeTds
        };

        try {
          localStorage.setItem(TEMPO_STATUS_KEY, JSON.stringify(nextPayload));
        } catch (_) {
          // Ignore
        }
        applyLiveStatus(nextPayload);
        showFeedback(
          tempoControlFeedback,
          `✅ Saved & Updated! (${editorLiveMode === 'auto' ? 'Auto IST Mode' : 'Manual Mode'} • TDS: ${safeTds})`
        );
      });
    }

    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        alertFilter = chip.getAttribute('data-filter');
        document.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderOrdersFeed();
      });
    });

    ownerOrdersFeed.addEventListener('click', (e) => {
      const confirmBtn = e.target.closest('[data-confirm-call]');
      if (confirmBtn) return updateOrderStatus(confirmBtn.getAttribute('data-confirm-call'), 'ready_tempo');

      const deliveredBtn = e.target.closest('[data-mark-delivered]');
      if (deliveredBtn) return updateOrderStatus(deliveredBtn.getAttribute('data-mark-delivered'), 'delivered');

      const rejectBtn = e.target.closest('[data-reject-fake]');
      if (rejectBtn) {
        const id = rejectBtn.getAttribute('data-reject-fake');
        orders = orders.filter((o) => o.id !== id);
        saveOrders();
        renderOwnerDashboard();
      }
    });

  }

  function updateOrderStatus(id, nextStatus) {
    orders = orders.map((o) => (o.id === id ? { ...o, status: nextStatus } : o));
    saveOrders();
    renderOwnerDashboard();
  }

  function openOwnerDrawer(initialTab = 'alerts') {
    switchOwnerTab(typeof initialTab === 'string' ? initialTab : 'alerts');
    ownerDrawer.hidden = false;
    ownerDrawerBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeOwnerDrawer() {
    ownerDrawer.hidden = true;
    ownerDrawerBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function renderOwnerDashboard() {
    const active = orders.filter((o) => o.status !== 'delivered').length;
    if (tabAlertsCount) tabAlertsCount.textContent = active;
    renderOrdersFeed();
    renderDigitalKhata();
  }

  function getStatusMeta(status) {
    if (status === 'pending_call') return { cls: 'pending_call', label: '🟡 Call Baaki' };
    if (status === 'ready_tempo') return { cls: 'ready_tempo', label: '🔵 Tempo Ready' };
    return { cls: 'delivered', label: '✅ Delivered' };
  }

  function renderOrdersFeed() {
    const list = orders.filter((o) => alertFilter === 'all' || o.status === alertFilter);
    if (!list.length) {
      ownerOrdersFeed.innerHTML = `<p style="color:#64748b;text-align:center;padding:20px;">Is filter mein koi order nahi hai.</p>`;
      return;
    }

    ownerOrdersFeed.innerHTML = list
      .map((o) => {
        const meta = getStatusMeta(o.status);
        const payBadge =
          o.paymentStatus === 'paid_verified'
            ? `<span class="pay-status-chip is-paid">💚 PAID (${escapeHtml(o.paymentId)})</span>`
            : o.paymentStatus === 'paid_demo'
            ? `<span class="pay-status-chip is-paid">🧪 TEST PAID (${escapeHtml(o.paymentId)})</span>`
            : o.paymentStatus === 'utr_submitted'
            ? `<span class="pay-status-chip is-utr">🟡 UTR: ${escapeHtml(o.paymentId)}</span>`
            : '';
        return `
          <article class="order-alert-card">
            <div class="order-card-top">
              <span class="mode-pill">${escapeHtml(o.modeLabel)}</span>
              <span class="status-badge ${meta.cls}">${meta.label}</span>
            </div>
            <strong>${escapeHtml(o.customerName)}</strong> <small style="color:#64748b;">(${escapeHtml(o.id)} • ${escapeHtml(o.createdAt)})</small>
            ${payBadge ? `<div style="margin-top:6px;">${payBadge}</div>` : ''}
            <p class="order-meta">
              <strong>Pata:</strong> ${escapeHtml(o.address)}<br/>
              <strong>Landmark:</strong> ${escapeHtml(o.landmark)}<br/>
              <strong>Samay:</strong> ${escapeHtml(o.slot)}<br/>
              <strong>Order:</strong> ${o.jars} Jars • ₹${o.amount.toLocaleString('en-IN')}
            </p>
            <div class="order-contact-actions">
              <a href="tel:+91${escapeHtml(o.phone)}" class="btn-mini-contact">📞 Call (${escapeHtml(o.phone)})</a>
              <a href="${escapeHtml(o.gpsLink)}" target="_blank" rel="noopener noreferrer" class="btn-mini-contact">📍 Map ↗</a>
            </div>
            ${
              o.status !== 'delivered'
                ? `<div class="order-action-row">
                    ${o.status === 'pending_call' ? `<button type="button" class="btn-confirm-call" data-confirm-call="${escapeHtml(o.id)}">✓ Confirm Call</button>` : ''}
                    <button type="button" class="btn-mark-delivered" data-mark-delivered="${escapeHtml(o.id)}">Mark Delivered</button>
                    <button type="button" class="btn-reject-fake" data-reject-fake="${escapeHtml(o.id)}">Hatayein</button>
                  </div>`
                : ''
            }
          </article>
        `;
      })
      .join('');
  }

  function renderDigitalKhata() {
    let totalJars = 0;
    let totalRev = 0;
    let pickupJars = 0;
    let deliveryJars = 0;

    orders.forEach((o) => {
      totalJars += o.jars;
      totalRev += o.amount;
      if (o.mode === 'pickup') pickupJars += o.jars;
      else deliveryJars += o.jars;
    });

    khataTotalJars.textContent = totalJars;
    khataTotalRevenue.textContent = `₹${totalRev.toLocaleString('en-IN')}`;
    khataPickupJars.textContent = pickupJars;
    khataDeliveryJars.textContent = deliveryJars;

    khataTableBody.innerHTML = orders
      .map((o) => {
        const meta = getStatusMeta(o.status);
        return `
          <tr>
            <td><strong>${escapeHtml(o.customerName)}</strong><br/><small>${escapeHtml(o.phone)}</small></td>
            <td>${escapeHtml(o.modeLabel)}</td>
            <td>${o.jars}</td>
            <td>₹${o.amount.toLocaleString('en-IN')}</td>
            <td><span class="status-badge ${meta.cls}">${meta.label}</span></td>
          </tr>
        `;
      })
      .join('');
  }

  function spawnLiveToast(order) {
    const toast = document.createElement('div');
    toast.className = 'live-toast';
    toast.innerHTML = `
      <div class="toast-head">
        <strong>✅ Order Saved (#${escapeHtml(order.id)})</strong>
        <span>${escapeHtml(order.createdAt)}</span>
      </div>
      <div>${escapeHtml(order.customerName)} • ${order.jars} Jars (₹${order.amount.toLocaleString('en-IN')})</div>
    `;
    toastStack.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 5500);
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

      if (confirmWaBtn) {
        confirmWaBtn.href = buildVoiceWaHref(currentText);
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
        const nameField = document.getElementById('customerName');
        const phoneField = document.getElementById('customerPhone');
        const addressField = document.getElementById('customerAddress');
        const landmarkField = document.getElementById('customerLandmark');
        if (details.customerName && nameField) nameField.value = details.customerName;
        if (details.phone && phoneField) phoneField.value = details.phone;
        if (details.area && addressField) {
          const matchedOpt = Array.from(addressField.options || []).find((o) =>
            o.value.toLowerCase().includes(details.area.toLowerCase())
          );
          if (matchedOpt) addressField.value = matchedOpt.value;
        }
        if (details.paymentMode && landmarkField && !landmarkField.value.trim()) {
          landmarkField.value = `Payment: ${details.paymentMode}`;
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
  // BOOK FOR PARENTS (MONTHLY PLAN) + FIREBASE SAVE + UPI/WHATSAPP ADVANCE
  // =========================================================================
  const PARENTS_PLAN_STORAGE_KEY = 'pure_aqua_parents_plans_v1';
  const FIREBASE_PROJECT_ID = 'pure-aqua-balidih';
  const FIREBASE_API_KEY = 'AIzaSyBzz97oGxIOQAb3wKWUnqgEoTYVfQjr-sc';

  async function saveParentsPlanToFirebase(planRecord) {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/settings/liveStatus`;
    try {
      let existingList = [];
      try {
        const getRes = await fetch(`${docUrl}?key=${encodeURIComponent(FIREBASE_API_KEY)}`, { cache: 'no-store' });
        if (getRes.ok) {
          const doc = await getRes.json();
          const raw = doc && doc.fields && doc.fields.parentPlansJson && doc.fields.parentPlansJson.stringValue;
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) existingList = parsed;
          }
        }
      } catch (_) {
        // Proceed with local record if read fails
      }

      const nextList = [planRecord, ...existingList].slice(0, 100);
      const patchUrl =
        `${docUrl}?updateMask.fieldPaths=parentPlansJson&updateMask.fieldPaths=adminUpdatedAt` +
        `&key=${encodeURIComponent(FIREBASE_API_KEY)}`;

      const patchRes = await fetch(patchUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            parentPlansJson: { stringValue: JSON.stringify(nextList) },
            adminUpdatedAt: { stringValue: new Date().toISOString() }
          }
        })
      });
      return patchRes.ok;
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
        closePinModal();
        closeOwnerDrawer();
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

  async function notifyOwnerBackend(type, payload) {
    try {
      const resp = await fetch('/api/notify-owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, payload })
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch (_) {
      return null;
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
