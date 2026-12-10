/* ==========================================================================
   PURE AQUA — BALIDIH, JHARKHAND
   Verified Order Flow, Anti-Fake Protection, Monthly Khata & Owner Dashboard
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'pure_aqua_balidih_orders_v2';
  const REJECTED_COUNT_KEY = 'pure_aqua_rejected_count_v2';
  const FEEDBACK_KEY = 'pure_aqua_feedbacks_v1';
  const COOLDOWN_KEY = 'pure_aqua_last_submit_ts';
  const COOLDOWN_MS = 25000;
  const OWNER_WHATSAPP = '919798093596';
  const OWNER_UPI_ID = 'Q607690620@ybl';

  // Pure Aqua Plant approx coordinates in Balidih, Bokaro, Jharkhand
  const BALIDIH_PLANT_COORDS = { lat: 23.6693, lng: 86.0825 };
  const DELIVERY_ZONE_KM = 8;

  const INITIAL_DEMO_ORDERS = [
    {
      id: 'PA-2041',
      customerName: 'Sanjay Mahato',
      phone: '9835144210',
      mode: 'delivery',
      modeLabel: '₹20 Delivery',
      address: 'H.No 14, Balidih Basti Main Road',
      landmark: 'Near Durga Mandir Chowk',
      slot: 'Morning Tempo (6:30 AM – 10:30 AM)',
      gpsLink: 'https://maps.google.com/?q=23.6704,86.0841',
      jars: 2,
      amount: 40,
      status: 'pending_call',
      createdAt: '08:15 AM'
    },
    {
      id: 'PA-2042',
      customerName: 'Rakesh Kumar',
      phone: '9431177820',
      mode: 'pickup',
      modeLabel: '₹10 Pickup',
      address: 'Self-Pickup at Pure Aqua Plant, Balidih',
      landmark: 'Near Balidih Railway Crossing',
      slot: 'Evening (5:00 PM – 9:00 PM)',
      gpsLink: 'https://maps.google.com/?q=23.6693,86.0825',
      jars: 3,
      amount: 30,
      status: 'ready_tempo',
      createdAt: '11:40 AM'
    },
    {
      id: 'PA-2043',
      customerName: 'Neha Singh (Regular)',
      phone: '9934022918',
      mode: 'skip',
      modeLabel: 'Skip Today',
      address: 'Qtr No. B-42, Railway Colony',
      landmark: 'Opposite Station Road Park',
      slot: 'Morning Tempo (Skipped)',
      gpsLink: 'https://maps.google.com/?q=23.6678,86.0799',
      jars: 0,
      amount: 0,
      status: 'delivered',
      createdAt: '07:05 AM'
    },
    {
      id: 'PA-2044',
      customerName: 'Tiwari Marriage Hall',
      phone: '9123488109',
      mode: 'bulk',
      modeLabel: 'Event Bulk',
      address: 'Tiwari Utsav Vatika, Kurmidih',
      landmark: 'Near Kurmidih Panchayat Bhawan',
      slot: 'Event Date: 2026-12-14',
      gpsLink: 'https://maps.google.com/?q=23.6751,86.0912',
      jars: 150,
      amount: 3000,
      status: 'pending_call',
      createdAt: '01:20 PM'
    }
  ];

  // Baseline Monthly Khata data for regular customers in Balidih
  const BASE_MONTHLY_KHATA = {
    '9835144210': {
      name: 'Sanjay Mahato',
      colony: 'Balidih Basti & Main Road',
      monthlyJars: 42,
      rate: 20,
      paidAmount: 600,
      emptyJarsPending: 2
    },
    '9934022918': {
      name: 'Neha Singh',
      colony: 'Railway Colony & Station Road',
      monthlyJars: 28,
      rate: 20,
      paidAmount: 400,
      emptyJarsPending: 1
    },
    '9431177820': {
      name: 'Rakesh Kumar',
      colony: 'Self-Pickup Regular (Balidih)',
      monthlyJars: 35,
      rate: 10,
      paidAmount: 350,
      emptyJarsPending: 0
    }
  };

  const OWNER_MASTER_ID = 'PUREAQUA-MASTER';
  const OWNER_MASTER_PIN = '8074';

  // App State
  let orders = loadOrders();
  let rejectedFakeCount = loadRejectedCount();
  let bookingMode = 'delivery'; // 'delivery' | 'emergency'
  let deliveryUrgency = 'next_round'; // 'next_round' | 'urgent_missed'
  let alertFilter = 'all'; // 'all' | 'pending_call' | 'ready_tempo' | 'delivered'
  let capturedGps = null; // { link, lat, lng, distanceKm }
  let pendingVerificationPayload = null;
  let activeOtp = '';
  let activeCaptchaAnswer = 0;
  let khataPendingPhone = '';
  let khataPendingOtp = '';

  // DOM Elements
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  // Booking Form
  const modeDeliveryBtn = document.getElementById('modeDeliveryBtn');
  const modeEmergencyBtn = document.getElementById('modeEmergencyBtn');
  const regularToggleBox = document.getElementById('regularToggleBox');
  const needNextRoundBtn = document.getElementById('needNextRoundBtn');
  const needUrgentMissedBtn = document.getElementById('needUrgentMissedBtn');
  const deliveryFieldsWrap = document.getElementById('deliveryFieldsWrap');
  const tempoSlotGroup = document.getElementById('tempoSlotGroup');
  const dailyPriceBox = document.getElementById('dailyPriceBox');
  const dailyJarQty = document.getElementById('dailyJarQty');
  const qtyMinusBtn = document.getElementById('qtyMinusBtn');
  const qtyPlusBtn = document.getElementById('qtyPlusBtn');
  const priceFormulaText = document.getElementById('priceFormulaText');
  const dailyTotalDisplay = document.getElementById('dailyTotalDisplay');
  const dailyBulkRuleBanner = document.getElementById('dailyBulkRuleBanner');
  const dailySubmitBtn = document.getElementById('dailySubmitBtn');
  const dailyBookingForm = document.getElementById('dailyBookingForm');
  const dailyFormFeedback = document.getElementById('dailyFormFeedback');
  const dailyWhatsappProofBox = document.getElementById('dailyWhatsappProofBox');
  const dailyWhatsappSendBtn = document.getElementById('dailyWhatsappSendBtn');
  const custPhoneInput = document.getElementById('custPhone');
  const phoneValidationHint = document.getElementById('phoneValidationHint');

  // GPS Detection
  const detectGpsBtn = document.getElementById('detectGpsBtn');
  const gpsStatusText = document.getElementById('gpsStatusText');
  const gpsResultBox = document.getElementById('gpsResultBox');
  const gpsZoneWarning = document.getElementById('gpsZoneWarning');

  // Private Monthly Khata Widget
  const khataCustomerModeBtn = document.getElementById('khataCustomerModeBtn');
  const khataMasterModeBtn = document.getElementById('khataMasterModeBtn');
  const khataCustomerPanel = document.getElementById('khataCustomerPanel');
  const khataMasterPanel = document.getElementById('khataMasterPanel');
  const monthlyKhataForm = document.getElementById('monthlyKhataForm');
  const khataLookupPhone = document.getElementById('khataLookupPhone');
  const khataOtpStep = document.getElementById('khataOtpStep');
  const khataOtpNotice = document.getElementById('khataOtpNotice');
  const khataOtpVerifyForm = document.getElementById('khataOtpVerifyForm');
  const khataOtpInput = document.getElementById('khataOtpInput');
  const khataMasterForm = document.getElementById('khataMasterForm');
  const masterIdInput = document.getElementById('masterIdInput');
  const masterPinInput = document.getElementById('masterPinInput');
  const monthlyKhataResult = document.getElementById('monthlyKhataResult');

  // Bulk Calculator & Event Enquiry
  const calcGuests = document.getElementById('calcGuests');
  const calcGuestsLabel = document.getElementById('calcGuestsLabel');
  const calcDuration = document.getElementById('calcDuration');
  const calcRecommendedJars = document.getElementById('calcRecommendedJars');
  const calcEstimatedCost = document.getElementById('calcEstimatedCost');
  const applyCalcToEnquiryBtn = document.getElementById('applyCalcToEnquiryBtn');

  const eventDateInput = document.getElementById('eventDate');
  const eventJarsRange = document.getElementById('eventJarsRange');
  const eventJarsInput = document.getElementById('eventJars');
  const eventJarsLabel = document.getElementById('eventJarsLabel');
  const eventEnquiryForm = document.getElementById('eventEnquiryForm');
  const eventFormFeedback = document.getElementById('eventFormFeedback');
  const eventWhatsappProofBox = document.getElementById('eventWhatsappProofBox');
  const eventWhatsappSendBtn = document.getElementById('eventWhatsappSendBtn');

  // Owner Dashboard Drawer
  const ownerDrawer = document.getElementById('ownerDrawer');
  const ownerDrawerBackdrop = document.getElementById('ownerDrawerBackdrop');
  const openOwnerDashboardBtn = document.getElementById('openOwnerDashboardBtn');
  const mobileOpenOwnerBtn = document.getElementById('mobileOpenOwnerBtn');
  const footerOpenOwnerBtn = document.getElementById('footerOpenOwnerBtn');
  const stickyOwnerBtn = document.getElementById('stickyOwnerBtn');
  const closeOwnerDrawerBtn = document.getElementById('closeOwnerDrawerBtn');
  const pendingAlertCount = document.getElementById('pendingAlertCount');
  const stickyAlertCount = document.getElementById('stickyAlertCount');
  const tabAlertsCount = document.getElementById('tabAlertsCount');
  const rejectedCounterBar = document.getElementById('rejectedCounterBar');
  const ownerOrdersFeed = document.getElementById('ownerOrdersFeed');
  const alertsTabPanel = document.getElementById('alertsTabPanel');
  const khataTabPanel = document.getElementById('khataTabPanel');
  const khataTotalJars = document.getElementById('khataTotalJars');
  const khataTotalRevenue = document.getElementById('khataTotalRevenue');
  const khataPickupJars = document.getElementById('khataPickupJars');
  const khataDeliveryJars = document.getElementById('khataDeliveryJars');
  const khataTableBody = document.getElementById('khataTableBody');
  const resetDemoDataBtn = document.getElementById('resetDemoDataBtn');
  const toastStack = document.getElementById('toastStack');

  // Modals (Lab, Emergency, OTP Verification)
  const labReportModal = document.getElementById('labReportModal');
  const labModalBackdrop = document.getElementById('labModalBackdrop');
  const openLabReportBtn = document.getElementById('openLabReportBtn');
  const closeLabModalBtn = document.getElementById('closeLabModalBtn');
  const closeLabModalOkBtn = document.getElementById('closeLabModalOkBtn');

  const emergencyModal = document.getElementById('emergencyModal');
  const emergencyModalBackdrop = document.getElementById('emergencyModalBackdrop');
  const openEmergencyLogBtn = document.getElementById('openEmergencyLogBtn');
  const closeEmergencyModalBtn = document.getElementById('closeEmergencyModalBtn');
  const emergencyOrderForm = document.getElementById('emergencyOrderForm');

  const otpVerifyModal = document.getElementById('otpVerifyModal');
  const otpModalBackdrop = document.getElementById('otpModalBackdrop');
  const closeOtpModalBtn = document.getElementById('closeOtpModalBtn');
  const otpTargetPhone = document.getElementById('otpTargetPhone');
  const otpDemoCodeDisplay = document.getElementById('otpDemoCodeDisplay');
  const resendOtpBtn = document.getElementById('resendOtpBtn');
  const otpVerifyForm = document.getElementById('otpVerifyForm');
  const otpInput = document.getElementById('otpInput');
  const humanCaptchaQuestion = document.getElementById('humanCaptchaQuestion');
  const humanCaptchaInput = document.getElementById('humanCaptchaInput');
  const otpErrorFeedback = document.getElementById('otpErrorFeedback');

  // =========================================================================
  // INITIALIZATION
  // =========================================================================
  function init() {
    initHeroWaveTitle();
    initHeroCarousel();
    initPlayableWaterDrop();
    setDefaultEventDate();
    setupRevealObserver();
    initScrollParallax();
    bindNavigation();
    bindDailyBooking();
    bindGpsDetection();
    bindMonthlyKhataWidget();
    bindEventCalculatorAndForm();
    bindOwnerDashboard();
    bindModals();
    initUpiCopyButtons();
    initFeedbackSystem();
    updateBookingUI();
    calculateEventJars();
    syncEventJarsDisplay(Number(eventJarsInput.value) || 100);
    renderOwnerDashboard();
  }

  function loadOrders() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {
      // Fallback to initial orders
    }
    return [...INITIAL_DEMO_ORDERS];
  }

  function saveOrders() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function loadRejectedCount() {
    try {
      return parseInt(localStorage.getItem(REJECTED_COUNT_KEY) || '0', 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  function saveRejectedCount() {
    try {
      localStorage.setItem(REJECTED_COUNT_KEY, String(rejectedFakeCount));
    } catch (_) {
      // Ignore
    }
  }

  function setDefaultEventDate() {
    if (!eventDateInput) return;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    eventDateInput.min = iso;
    if (!eventDateInput.value) eventDateInput.value = iso;
  }

  function formatCurrentTime() {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  function generateOrderId() {
    return `PA-${Math.floor(2100 + Math.random() * 7800)}`;
  }

  // Strict 10-digit Indian mobile validation
  function normalizeIndianPhone(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    const valid = /^[6-9]\d{9}$/.test(digits);
    return { valid, digits };
  }

  function checkSpamCooldown() {
    try {
      const last = parseInt(localStorage.getItem(COOLDOWN_KEY) || '0', 10);
      const elapsed = Date.now() - last;
      if (last && elapsed < COOLDOWN_MS) {
        return Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      }
    } catch (_) {
      // Ignore
    }
    return 0;
  }

  function recordSubmissionTimestamp() {
    try {
      localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch (_) {
      // Ignore
    }
  }

  function buildWhatsappOrderUrl(order) {
    const lines = [
      `*Pure Aqua Balidih — Verified Order*`,
      `Order ID: ${order.id}`,
      `Status: Pending Call Confirmation`,
      `Name: ${order.customerName}`,
      `Phone: +91 ${order.phone}`,
      `Mode: ${order.modeLabel}`,
      `Jars: ${order.jars} (20L)`,
      `Total: ₹${order.amount.toLocaleString('en-IN')}`,
      `Slot: ${order.slot}`,
      `Address: ${order.address}`,
      `Landmark: ${order.landmark}`,
      `GPS Map: ${order.gpsLink}`
    ];
    return `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  // =========================================================================
  // INTERACTIVE HERO WAVE LETTERS & COLOR SHIFT ON HOVER
  // =========================================================================
  function initHeroWaveTitle() {
    const titleEl = document.getElementById('heroWaveTitle');
    if (!titleEl) return;

    const palette = ['#38bdf8', '#22d3ee', '#34d399', '#fde047', '#f472b6', '#ffffff'];
    const segments = [
      { text: 'Har Boond Mein ', accent: false },
      { text: 'Shuddhata', accent: true },
      { text: ' — Pure RO Water at Your Doorstep or Plant', accent: false }
    ];

    titleEl.textContent = '';
    const charSpans = [];

    segments.forEach((seg) => {
      const words = seg.text.split(/(\s+)/);
      words.forEach((token) => {
        if (/^\s+$/.test(token)) {
          titleEl.appendChild(document.createTextNode(token));
          return;
        }
        const wordSpan = document.createElement('span');
        wordSpan.className = 'wave-word';
        for (const ch of token) {
          const chSpan = document.createElement('span');
          chSpan.className = 'wave-char' + (seg.accent ? ' is-aqua-accent' : '');
          chSpan.textContent = ch;
          const idx = charSpans.length;
          chSpan.dataset.charIndex = String(idx);
          charSpans.push(chSpan);
          wordSpan.appendChild(chSpan);
        }
        titleEl.appendChild(wordSpan);
      });
    });

    function clearWave() {
      charSpans.forEach((el) => {
        el.classList.remove('is-active', 'is-neighbor');
      });
    }

    titleEl.addEventListener('pointermove', (e) => {
      const target = e.target.closest('.wave-char');
      if (!target) return;
      const idx = parseInt(target.dataset.charIndex, 10);
      const colorOffset = Math.floor((e.clientX / 36) % palette.length);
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
    });

    titleEl.addEventListener('pointerleave', clearWave);
  }

  // =========================================================================
  // SCROLL REVEAL & PARALLAX MOTION
  // =========================================================================
  function setupRevealObserver() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    // Add subtle stagger delay for cards inside grids
    document.querySelectorAll('.events-gallery, .pipeline-grid, .route-list').forEach((grid) => {
      grid.querySelectorAll('.reveal, .route-item').forEach((child, idx) => {
        child.style.transitionDelay = `${Math.min(idx * 90, 360)}ms`;
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    items.forEach((el) => observer.observe(el));
  }

  function initScrollParallax() {
    const orbs = document.querySelectorAll('.hero-bg-orbs .orb');
    if (!orbs.length) return;
    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const y = window.scrollY || 0;
          orbs.forEach((orb, idx) => {
            const speed = (idx + 1) * 0.08;
            orb.style.transform = `translate3d(0, ${Math.min(y * speed, 90)}px, 0)`;
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  // =========================================================================
  // PLAYABLE HEADER WATER DROPLET (CHHEENTA / SPLASH INTERACTION)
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
        const speed = 42 + Math.random() * 72;
        const tx = Math.cos(angle) * speed;
        const ty = Math.sin(angle) * speed + 28; // natural downward gravity arc
        const rotDeg = (Math.atan2(ty, tx) * 180) / Math.PI + 90;
        const size = 6 + Math.random() * 6;
        const dur = 520 + Math.random() * 280;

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

    dropToy.addEventListener('pointerenter', () => {
      const now = Date.now();
      if (now - lastHoverSplash > 260) {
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

  function initHeroCarousel() {
    const carousel = document.getElementById('heroCarousel');
    const deck = document.getElementById('heroFolderDeck');
    const prevBtn = document.getElementById('heroPrevSlide');
    const nextBtn = document.getElementById('heroNextSlide');
    const dotsWrap = document.getElementById('heroCarouselDots');
    if (!carousel || !deck) return;

    const cards = Array.from(deck.querySelectorAll('.deck-card'));
    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll('.c-dot')) : [];
    const total = cards.length;
    if (total <= 1) return;

    // Center + 4 half-peeking folder corners (clockwise)
    const positionClasses = ['pos-center', 'pos-tr', 'pos-br', 'pos-bl', 'pos-tl'];
    let current = 0;
    let timer = null;

    function goTo(index) {
      current = (index + total) % total;
      cards.forEach((card, cardIdx) => {
        positionClasses.forEach((cls) => card.classList.remove(cls));
        const relativePos = (cardIdx - current + total) % total;
        card.classList.add(positionClasses[relativePos]);
      });
      dots.forEach((dot, idx) => dot.classList.toggle('active', idx === current));
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(() => goTo(current + 1), 5000);
    }

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    cards.forEach((card, idx) => {
      card.addEventListener('click', () => {
        goTo(idx);
        startAuto();
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        goTo(current - 1);
        startAuto();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        goTo(current + 1);
        startAuto();
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const target = parseInt(dot.getAttribute('data-slide') || '0', 10);
        goTo(target);
        startAuto();
      });
    });

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);

    goTo(0);
    startAuto();
  }

  function initNavLiquidBubble() {
    const nav = document.getElementById('desktopNav');
    const bubble = document.getElementById('navLiquidBubble');
    if (!nav || !bubble) return;

    const links = Array.from(nav.querySelectorAll('a'));
    const moveBubbleTo = (linkEl) => {
      const navRect = nav.getBoundingClientRect();
      const linkRect = linkEl.getBoundingClientRect();
      bubble.style.left = `${linkRect.left - navRect.left - 4}px`;
      bubble.style.width = `${linkRect.width + 8}px`;
      bubble.classList.add('is-visible');
    };

    links.forEach((link) => {
      link.addEventListener('mouseenter', () => moveBubbleTo(link));
      link.addEventListener('focus', () => moveBubbleTo(link));
    });

    nav.addEventListener('mouseleave', () => {
      bubble.classList.remove('is-visible');
    });
  }

  function bindNavigation() {
    initNavLiquidBubble();
    if (mobileMenuBtn && mobileNav) {
      mobileMenuBtn.addEventListener('click', () => {
        const isHidden = mobileNav.hasAttribute('hidden');
        if (isHidden) {
          mobileNav.removeAttribute('hidden');
          mobileMenuBtn.setAttribute('aria-expanded', 'true');
        } else {
          mobileNav.setAttribute('hidden', '');
          mobileMenuBtn.setAttribute('aria-expanded', 'false');
        }
      });

      mobileNav.querySelectorAll('a, button').forEach((link) => {
        link.addEventListener('click', () => {
          mobileNav.setAttribute('hidden', '');
          mobileMenuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    document.querySelectorAll('[data-select-mode]').forEach((card) => {
      const activate = () => {
        const mode = card.getAttribute('data-select-mode');
        setBookingMode(mode);
        const target = document.getElementById('daily-booking');
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      };
      card.addEventListener('click', activate);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  // =========================================================================
  // GPS DETECTION (BALIDIH ZONE CHECK)
  // =========================================================================
  function bindGpsDetection() {
    if (!detectGpsBtn) return;

    detectGpsBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        gpsStatusText.textContent = 'Geolocation is not supported by this browser.';
        return;
      }

      detectGpsBtn.disabled = true;
      gpsStatusText.textContent = 'Detecting exact GPS coordinates...';
      gpsZoneWarning.hidden = true;

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          detectGpsBtn.disabled = false;
          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          const distanceKm = calcDistanceKm(
            BALIDIH_PLANT_COORDS.lat,
            BALIDIH_PLANT_COORDS.lng,
            lat,
            lng
          );
          const link = `https://maps.google.com/?q=${lat},${lng}`;
          capturedGps = { lat, lng, distanceKm, link };

          gpsStatusText.textContent = 'Exact GPS location captured ✓';
          gpsResultBox.innerHTML = `📍 Captured (${lat}, ${lng}) — <a href="${link}" target="_blank" rel="noopener noreferrer">Open Google Maps Pin ↗</a>`;
          gpsResultBox.hidden = false;

          if (distanceKm > DELIVERY_ZONE_KM) {
            gpsZoneWarning.textContent = `⚠️ You appear to be ~${distanceKm.toFixed(1)} km from Balidih Plant (outside our standard ${DELIVERY_ZONE_KM} km Tempo delivery zone). Home delivery requires owner confirmation, or choose Self-Pickup (₹10/jar).`;
            gpsZoneWarning.hidden = false;
          }
        },
        (err) => {
          detectGpsBtn.disabled = false;
          gpsStatusText.textContent =
            err.code === 1
              ? 'Location permission denied. Please enter exact Address & Landmark below.'
              : 'Could not detect GPS signal. Enter exact Address & Landmark below.';
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });
  }

  function calcDistanceKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  // =========================================================================
  // TEMPO HOME DELIVERY / EMERGENCY 50+ ORDER FORM
  // =========================================================================
  function bindDailyBooking() {
    modeDeliveryBtn.addEventListener('click', () => setBookingMode('delivery'));
    modeEmergencyBtn.addEventListener('click', () => setBookingMode('emergency'));

    needNextRoundBtn.addEventListener('click', () => {
      deliveryUrgency = 'next_round';
      updateBookingUI();
    });

    needUrgentMissedBtn.addEventListener('click', () => {
      deliveryUrgency = 'urgent_missed';
      updateBookingUI();
    });

    custPhoneInput.addEventListener('input', () => {
      const val = custPhoneInput.value.trim();
      if (!val) {
        phoneValidationHint.textContent = 'Must start with 6, 7, 8, or 9 (10 digits)';
        phoneValidationHint.classList.remove('error-hint');
        return;
      }
      const { valid } = normalizeIndianPhone(val);
      phoneValidationHint.textContent = valid
        ? '✓ Valid 10-digit Indian mobile number'
        : 'Enter a valid 10-digit Indian mobile starting with 6-9';
      phoneValidationHint.classList.toggle('error-hint', !valid);
    });

    qtyMinusBtn.addEventListener('click', () => {
      const minJars = bookingMode === 'emergency' ? 50 : 1;
      const current = parseInt(dailyJarQty.value, 10) || minJars;
      dailyJarQty.value = Math.max(minJars, current - (bookingMode === 'emergency' ? 5 : 1));
      updatePriceCalculator();
    });

    qtyPlusBtn.addEventListener('click', () => {
      const minJars = bookingMode === 'emergency' ? 50 : 1;
      const current = parseInt(dailyJarQty.value, 10) || minJars;
      dailyJarQty.value = Math.min(500, current + (bookingMode === 'emergency' ? 5 : 1));
      updatePriceCalculator();
    });

    dailyJarQty.addEventListener('input', updatePriceCalculator);

    dailyBookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleDailyBookingSubmit();
    });
  }

  function setBookingMode(mode) {
    bookingMode = mode === 'emergency' ? 'emergency' : 'delivery';

    if (bookingMode === 'emergency') {
      const current = parseInt(dailyJarQty.value, 10) || 2;
      if (current < 50) dailyJarQty.value = 50;
      document.getElementById('tempoSlot').value = 'Late-Night Urgent Dispatch (11:00 PM+)';
    } else if (parseInt(dailyJarQty.value, 10) >= 50 && bookingMode === 'delivery') {
      dailyJarQty.value = 2;
    }

    updateBookingUI();
  }

  function updateBookingUI() {
    const isEmergency = bookingMode === 'emergency';

    modeDeliveryBtn.classList.toggle('active', !isEmergency);
    modeDeliveryBtn.setAttribute('aria-selected', String(!isEmergency));
    modeEmergencyBtn.classList.toggle('active', isEmergency);
    modeEmergencyBtn.setAttribute('aria-selected', String(isEmergency));

    deliveryFieldsWrap.hidden = false;
    regularToggleBox.hidden = isEmergency;

    needNextRoundBtn.classList.toggle('active', deliveryUrgency === 'next_round');
    needUrgentMissedBtn.classList.toggle('active', deliveryUrgency === 'urgent_missed');

    tempoSlotGroup.hidden = false;
    dailyPriceBox.style.display = 'flex';
    dailyJarQty.min = isEmergency ? '50' : '1';

    if (isEmergency) {
      dailySubmitBtn.textContent = 'Verify & Request Emergency 50+ Jars';
    } else if (deliveryUrgency === 'urgent_missed') {
      dailySubmitBtn.textContent = 'Verify & Book Urgent Tempo Missed Delivery (₹20/jar)';
    } else {
      dailySubmitBtn.textContent = 'Verify & Book ₹20/Jar Home Delivery (Aaj Chahiye)';
    }

    updatePriceCalculator();
  }

  function updatePriceCalculator() {
    const minJars = bookingMode === 'emergency' ? 50 : 1;
    const qty = Math.min(500, Math.max(minJars, parseInt(dailyJarQty.value, 10) || minJars));
    const unitRate = 20;
    const total = unitRate * qty;
    const modeText = bookingMode === 'emergency' ? 'Emergency 50+ Jars' : 'Tempo Home Delivery';
    priceFormulaText.textContent = `₹${unitRate} × ${qty} jar${qty > 1 ? 's' : ''} (${modeText})`;
    dailyTotalDisplay.textContent = `₹${total.toLocaleString('en-IN')}`;

    const showBulkRule = qty >= 10 || bookingMode === 'emergency';
    dailyBulkRuleBanner.hidden = !showBulkRule;
  }

  function showFeedback(el, message, isError = false) {
    el.textContent = message;
    el.classList.toggle('error', isError);
    el.hidden = false;
  }

  function handleDailyBookingSubmit() {
    // 1. Hidden Honeypot check
    const trap = document.getElementById('companyWebsiteTrap').value.trim();
    if (trap) return;

    // 2. Cooldown check
    const waitSeconds = checkSpamCooldown();
    if (waitSeconds > 0) {
      showFeedback(
        dailyFormFeedback,
        `⏳ Please wait ${waitSeconds}s before submitting another booking from this device.`,
        true
      );
      return;
    }

    dailyWhatsappProofBox.hidden = true;

    const name = document.getElementById('custName').value.trim();
    const phoneCheck = normalizeIndianPhone(custPhoneInput.value);
    const colony = document.getElementById('custColony').value;
    const slot = document.getElementById('tempoSlot').value;
    const address = document.getElementById('custAddress').value.trim();
    const landmark = document.getElementById('custLandmark').value.trim();
    const minJars = bookingMode === 'emergency' ? 50 : 1;
    const qty = Math.min(500, Math.max(minJars, parseInt(dailyJarQty.value, 10) || minJars));

    if (!name || name.length < 2) {
      showFeedback(dailyFormFeedback, 'Please enter your Full Name.', true);
      return;
    }

    if (!phoneCheck.valid) {
      showFeedback(
        dailyFormFeedback,
        'Strict Validation: Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
        true
      );
      return;
    }

    if (!address || !landmark) {
      showFeedback(
        dailyFormFeedback,
        'Please enter both your Exact Address and a Nearby Landmark in Balidih.',
        true
      );
      return;
    }

    if (bookingMode === 'emergency' && qty < 50) {
      showFeedback(dailyFormFeedback, 'Emergency Late-Night delivery requires minimum 50 jars.', true);
      return;
    }

    const urgencyTag =
      bookingMode === 'delivery' && deliveryUrgency === 'urgent_missed'
        ? '⚡ Tempo Missed (Urgent 1–2 Hr)'
        : '🚚 Aaj Chahiye (Next Tempo Round)';

    // Build Order Payload for Step A (Anti-Fake OTP & Human Verification)
    const unitRate = 20;
    const orderDraft = {
      id: generateOrderId(),
      customerName: name,
      phone: phoneCheck.digits,
      mode: bookingMode,
      modeLabel: bookingMode === 'emergency' ? '50+ Emergency' : '₹20 Delivery',
      address: `${colony} — ${address}`,
      landmark,
      slot: bookingMode === 'emergency' ? slot : `${slot} • ${urgencyTag}`,
      gpsLink: capturedGps
        ? capturedGps.link
        : 'https://maps.google.com/?q=Balidih,Bokaro,Jharkhand',
      jars: qty,
      amount: qty * unitRate,
      status: 'pending_call',
      createdAt: formatCurrentTime()
    };

    openOtpVerificationModal(orderDraft, 'daily');
  }

  // =========================================================================
  // STEP A: ANTI-FAKE OTP & HUMAN CAPTCHA MODAL
  // =========================================================================
  function openOtpVerificationModal(orderDraft, sourceForm) {
    pendingVerificationPayload = { orderDraft, sourceForm };
    regenerateOtpAndCaptcha();

    otpTargetPhone.textContent = `+91 ${orderDraft.phone}`;
    otpInput.value = '';
    humanCaptchaInput.value = '';
    otpErrorFeedback.hidden = true;

    otpVerifyModal.hidden = false;
    otpModalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeOtpModal() {
    otpVerifyModal.hidden = true;
    otpModalBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function regenerateOtpAndCaptcha() {
    activeOtp = String(Math.floor(1000 + Math.random() * 9000));
    const a = Math.floor(2 + Math.random() * 7);
    const b = Math.floor(1 + Math.random() * 8);
    activeCaptchaAnswer = a + b;
    otpDemoCodeDisplay.textContent = activeOtp;
    humanCaptchaQuestion.textContent = `${a} + ${b} = ?`;
  }

  // =========================================================================
  // PRIVATE MONTHLY KHATA (CUSTOMER OTP LOCK + OWNER MASTER ID)
  // =========================================================================
  function bindMonthlyKhataWidget() {
    if (!monthlyKhataForm) return;

    khataCustomerModeBtn.addEventListener('click', () => {
      khataCustomerModeBtn.classList.add('active');
      khataMasterModeBtn.classList.remove('active');
      khataCustomerPanel.hidden = false;
      khataMasterPanel.hidden = true;
      monthlyKhataResult.hidden = true;
    });

    khataMasterModeBtn.addEventListener('click', () => {
      khataMasterModeBtn.classList.add('active');
      khataCustomerModeBtn.classList.remove('active');
      khataMasterPanel.hidden = false;
      khataCustomerPanel.hidden = true;
      khataOtpStep.hidden = true;
      monthlyKhataResult.hidden = true;
    });

    monthlyKhataForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const check = normalizeIndianPhone(khataLookupPhone.value);
      if (!check.valid) {
        monthlyKhataResult.innerHTML = `<p style="color:#b91c1c;margin:0;font-weight:600;">Apna valid 10-digit registered mobile number daalein.</p>`;
        monthlyKhataResult.hidden = false;
        khataOtpStep.hidden = true;
        return;
      }

      khataPendingPhone = check.digits;
      khataPendingOtp = String(Math.floor(1000 + Math.random() * 9000));
      khataOtpInput.value = '';
      khataOtpNotice.innerHTML = `🔒 Private OTP sent to <strong>+91 ${escapeHtml(khataPendingPhone)}</strong> (Demo SMS Code: <code class="otp-code-pill">${khataPendingOtp}</code>) — Sirf aap apna khata dekh sakte hain.`;
      khataOtpStep.hidden = false;
      monthlyKhataResult.hidden = true;
    });

    khataOtpVerifyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!khataPendingPhone || khataOtpInput.value.trim() !== khataPendingOtp) {
        monthlyKhataResult.innerHTML = `<p style="color:#b91c1c;margin:0;font-weight:600;">❌ Galat Private OTP! Apne mobile par aaya 4-digit OTP daalein.</p>`;
        monthlyKhataResult.hidden = false;
        return;
      }
      khataOtpStep.hidden = true;
      renderSingleCustomerKhata(khataPendingPhone);
    });

    khataMasterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const idVal = masterIdInput.value.trim().toUpperCase();
      const pinVal = masterPinInput.value.trim();

      if (idVal !== OWNER_MASTER_ID || pinVal !== OWNER_MASTER_PIN) {
        monthlyKhataResult.innerHTML = `<p style="color:#b91c1c;margin:0;font-weight:600;">🚫 Access Denied! Galat Owner Master ID ya PIN.</p>`;
        monthlyKhataResult.hidden = false;
        return;
      }
      renderOwnerMasterKhataView();
    });
  }

  function computeCustomerKhataRecord(phone) {
    const base = BASE_MONTHLY_KHATA[phone];
    const matchingOrders = orders.filter((o) => o.phone === phone && o.mode !== 'skip');
    if (!base && matchingOrders.length === 0) return null;

    const sessionJars = matchingOrders.reduce((acc, o) => {
      const isInitialDemo = INITIAL_DEMO_ORDERS.some((d) => d.id === o.id);
      return isInitialDemo ? acc : acc + o.jars;
    }, 0);
    const sessionBill = matchingOrders.reduce((acc, o) => {
      const isInitialDemo = INITIAL_DEMO_ORDERS.some((d) => d.id === o.id);
      return isInitialDemo ? acc : acc + o.amount;
    }, 0);

    const customerName = base ? base.name : matchingOrders[0].customerName;
    const colony = base ? base.colony : matchingOrders[0].address;
    const totalJars = (base ? base.monthlyJars : 0) + sessionJars;
    const totalBill = (base ? base.monthlyJars * base.rate : 0) + sessionBill;
    const paidAmount = base ? base.paidAmount : 0;
    const balanceDue = Math.max(0, totalBill - paidAmount);
    const emptyPending = (base ? base.emptyJarsPending : 0) + (sessionJars > 0 ? 1 : 0);

    return { phone, customerName, colony, totalJars, totalBill, paidAmount, balanceDue, emptyPending };
  }

  function renderSingleCustomerKhata(phone) {
    const rec = computeCustomerKhataRecord(phone);

    if (!rec) {
      monthlyKhataResult.innerHTML = `
        <div class="khata-preview-header">
          <strong>No Monthly Khata Found for +91 ${escapeHtml(phone)}</strong>
          <button type="button" class="btn-lock-khata" id="lockKhataViewBtn">🔒 Lock</button>
        </div>
        <p style="margin:0;font-size:0.86rem;color:#4b6584;">Is number par abhi koi monthly khata active nahi hai. Apna verified order book karein ya WhatsApp par activation request karein.</p>
      `;
      monthlyKhataResult.hidden = false;
      bindLockKhataButton();
      return;
    }

    const waSummary = encodeURIComponent(
      `Pure Aqua Private Monthly Khata\nCustomer: ${rec.customerName} (+91 ${rec.phone})\nMonthly Jars Taken: ${rec.totalJars}\nTotal Bill: ₹${rec.totalBill}\nBalance Due: ₹${rec.balanceDue}\nEmpty Jars Pending Return: ${rec.emptyPending}`
    );

    monthlyKhataResult.innerHTML = `
      <div class="khata-preview-header">
        <div>
          <strong>🔓 ${escapeHtml(rec.customerName)} (+91 ${escapeHtml(rec.phone)})</strong> • <span style="color:#0284c7;font-size:0.84rem;">${escapeHtml(rec.colony)}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="https://wa.me/${OWNER_WHATSAPP}?text=${waSummary}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
            💬 Share on WhatsApp
          </a>
          <button type="button" class="btn-lock-khata" id="lockKhataViewBtn">🔒 Lock Khata</button>
        </div>
      </div>
      <div class="khata-preview-grid">
        <div class="khata-metric-box">
          <span>Monthly Jars Taken</span>
          <strong>${rec.totalJars} Jars</strong>
        </div>
        <div class="khata-metric-box">
          <span>Total Monthly Bill</span>
          <strong>₹${rec.totalBill.toLocaleString('en-IN')}</strong>
        </div>
        <div class="khata-metric-box">
          <span>Balance Due (Paid ₹${rec.paidAmount})</span>
          <strong style="color:#b45309;">₹${rec.balanceDue.toLocaleString('en-IN')}</strong>
        </div>
        <div class="khata-metric-box">
          <span>Empty Jars Pending Return</span>
          <strong>${rec.emptyPending} Jar${rec.emptyPending === 1 ? '' : 's'}</strong>
        </div>
      </div>
    `;
    monthlyKhataResult.hidden = false;
    bindLockKhataButton();
  }

  function renderOwnerMasterKhataView() {
    const allPhones = new Set([
      ...Object.keys(BASE_MONTHLY_KHATA),
      ...orders.filter((o) => o.mode !== 'skip').map((o) => o.phone)
    ]);

    const records = Array.from(allPhones)
      .map((p) => computeCustomerKhataRecord(p))
      .filter(Boolean);

    monthlyKhataResult.innerHTML = `
      <div class="khata-preview-header">
        <div>
          <strong>👑 Owner Master Khata View (${records.length} Customers)</strong>
        </div>
        <button type="button" class="btn-lock-khata" id="lockKhataViewBtn">🔒 Lock Master View</button>
      </div>
      <div class="master-khata-list">
        ${records
          .map(
            (r) => `
          <div class="master-khata-row">
            <div>
              <strong>${escapeHtml(r.customerName)}</strong> (+91 ${escapeHtml(r.phone)})<br/>
              <small style="color:#4b6584;">${escapeHtml(r.colony)}</small>
            </div>
            <div style="text-align:right;font-size:0.84rem;">
              <strong>${r.totalJars} Jars</strong> • Bill: <strong>₹${r.totalBill.toLocaleString('en-IN')}</strong> • Due: <strong style="color:#b45309;">₹${r.balanceDue}</strong> • Empty Return: <strong>${r.emptyPending}</strong>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    monthlyKhataResult.hidden = false;
    bindLockKhataButton();
  }

  function bindLockKhataButton() {
    const btn = document.getElementById('lockKhataViewBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        khataPendingPhone = '';
        khataPendingOtp = '';
        khataOtpInput.value = '';
        masterPinInput.value = '';
        monthlyKhataResult.hidden = true;
      });
    }
  }

  // =========================================================================
  // SHAADI, PARTY & EVENT CALCULATOR + ENQUIRY FORM
  // =========================================================================
  function bindEventCalculatorAndForm() {
    calcGuests.addEventListener('input', calculateEventJars);
    calcDuration.addEventListener('change', calculateEventJars);

    applyCalcToEnquiryBtn.addEventListener('click', () => {
      const recommended = parseInt(calcRecommendedJars.dataset.jars || '45', 10);
      syncEventJarsDisplay(recommended);
      document.getElementById('eventEnquiryForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    eventJarsRange.addEventListener('input', () => {
      syncEventJarsDisplay(parseInt(eventJarsRange.value, 10) || 50);
    });

    eventJarsInput.addEventListener('input', () => {
      syncEventJarsDisplay(parseInt(eventJarsInput.value, 10) || 20);
    });

    eventEnquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleEventEnquirySubmit();
    });
  }

  function calculateEventJars() {
    const guests = parseInt(calcGuests.value, 10) || 250;
    const duration = parseInt(calcDuration.value, 10) || 8;
    calcGuestsLabel.textContent = `${guests.toLocaleString('en-IN')} Guests`;

    const litersPerGuestMap = { 4: 1.1, 8: 1.5, 14: 2.2, 24: 3.2 };
    const litersPerGuest = litersPerGuestMap[duration] || 1.5;
    const rawJars = Math.ceil((guests * litersPerGuest * 1.1) / 20);
    const recommended = Math.max(20, Math.ceil(rawJars / 5) * 5);
    const estCost = recommended * 20;

    calcRecommendedJars.textContent = `${recommended} Jars`;
    calcRecommendedJars.dataset.jars = String(recommended);
    calcEstimatedCost.textContent = `₹${estCost.toLocaleString('en-IN')}`;
  }

  function syncEventJarsDisplay(value) {
    const clamped = Math.min(1000, Math.max(10, value));
    eventJarsInput.value = clamped;
    eventJarsRange.value = Math.min(300, Math.max(20, clamped));
    eventJarsLabel.textContent = `${clamped} Jars (₹${(clamped * 20).toLocaleString('en-IN')})`;
  }

  function handleEventEnquirySubmit() {
    const waitSeconds = checkSpamCooldown();
    if (waitSeconds > 0) {
      showFeedback(
        eventFormFeedback,
        `⏳ Please wait ${waitSeconds}s before submitting another enquiry.`,
        true
      );
      return;
    }

    eventWhatsappProofBox.hidden = true;

    const eventType = document.getElementById('eventType').value;
    const eventDate = document.getElementById('eventDate').value;
    const venue = document.getElementById('eventVenue').value.trim();
    const jars = Math.max(10, parseInt(eventJarsInput.value, 10) || 100);
    const name = document.getElementById('eventContactName').value.trim();
    const phoneCheck = normalizeIndianPhone(document.getElementById('eventPhone').value);

    if (!eventDate || !venue || !name || !phoneCheck.valid) {
      showFeedback(
        eventFormFeedback,
        'Please enter Event Date, Venue in/around Balidih, Organizer Name, and a valid 10-digit Indian Mobile Number.',
        true
      );
      return;
    }

    const orderDraft = {
      id: generateOrderId(),
      customerName: name,
      phone: phoneCheck.digits,
      mode: 'bulk',
      modeLabel: 'Event Bulk',
      address: venue,
      landmark: eventType,
      slot: `Event Date: ${eventDate}`,
      gpsLink: capturedGps ? capturedGps.link : 'https://maps.google.com/?q=Balidih,Bokaro,Jharkhand',
      jars,
      amount: jars * 20,
      status: 'pending_call',
      createdAt: formatCurrentTime()
    };

    openOtpVerificationModal(orderDraft, 'event');
  }

  // =========================================================================
  // OWNER CONFIRMATION & DISPATCH DASHBOARD + DIGITAL KHATA
  // =========================================================================
  function bindOwnerDashboard() {
    [openOwnerDashboardBtn, mobileOpenOwnerBtn, footerOpenOwnerBtn, stickyOwnerBtn].forEach((btn) => {
      if (btn) btn.addEventListener('click', openOwnerDrawer);
    });

    closeOwnerDrawerBtn.addEventListener('click', closeOwnerDrawer);
    ownerDrawerBackdrop.addEventListener('click', closeOwnerDrawer);

    document.querySelectorAll('.drawer-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.getAttribute('data-tab');
        document.querySelectorAll('.drawer-tab').forEach((b) => {
          const active = b === tabBtn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        alertsTabPanel.hidden = target !== 'alerts';
        khataTabPanel.hidden = target !== 'khata';
      });
    });

    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        alertFilter = chip.getAttribute('data-filter');
        document.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
        renderOrdersFeed();
      });
    });

    ownerOrdersFeed.addEventListener('click', (e) => {
      const confirmBtn = e.target.closest('[data-confirm-call]');
      if (confirmBtn) {
        updateOrderStatus(confirmBtn.getAttribute('data-confirm-call'), 'ready_tempo');
        return;
      }

      const deliveredBtn = e.target.closest('[data-mark-delivered]');
      if (deliveredBtn) {
        updateOrderStatus(deliveredBtn.getAttribute('data-mark-delivered'), 'delivered');
        return;
      }

      const rejectBtn = e.target.closest('[data-reject-fake]');
      if (rejectBtn) {
        rejectFakeOrder(rejectBtn.getAttribute('data-reject-fake'));
      }
    });

    resetDemoDataBtn.addEventListener('click', () => {
      orders = [...INITIAL_DEMO_ORDERS];
      rejectedFakeCount = 0;
      saveOrders();
      saveRejectedCount();
      renderOwnerDashboard();
    });
  }

  function openOwnerDrawer() {
    ownerDrawer.hidden = false;
    ownerDrawerBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeOwnerDrawer() {
    ownerDrawer.hidden = true;
    ownerDrawerBackdrop.hidden = true;
    document.body.style.overflow = '';
  }

  function pushNewOrder(order) {
    orders.unshift(order);
    saveOrders();
    renderOwnerDashboard();
    spawnLiveToast(order);
  }

  function updateOrderStatus(orderId, nextStatus) {
    orders = orders.map((order) =>
      order.id === orderId ? { ...order, status: nextStatus } : order
    );
    saveOrders();
    renderOwnerDashboard();
  }

  function rejectFakeOrder(orderId) {
    orders = orders.filter((order) => order.id !== orderId);
    rejectedFakeCount += 1;
    saveOrders();
    saveRejectedCount();
    renderOwnerDashboard();
  }

  function renderOwnerDashboard() {
    const activePending = orders.filter(
      (o) => o.status === 'pending_call' || o.status === 'ready_tempo'
    ).length;
    pendingAlertCount.textContent = activePending;
    stickyAlertCount.textContent = activePending;
    tabAlertsCount.textContent = activePending;

    if (rejectedFakeCount > 0) {
      rejectedCounterBar.textContent = `🛡️ Anti-Fake Protection: ${rejectedFakeCount} unverified/fake booking${rejectedFakeCount > 1 ? 's' : ''} rejected & removed.`;
      rejectedCounterBar.hidden = false;
    } else {
      rejectedCounterBar.hidden = true;
    }

    renderOrdersFeed();
    renderDigitalKhata();
  }

  function getStatusMeta(status) {
    if (status === 'pending_call') {
      return { cls: 'pending_call', label: '🟡 Pending Call Confirmation' };
    }
    if (status === 'ready_tempo') {
      return { cls: 'ready_tempo', label: '🟢 Verified & Ready for Tempo' };
    }
    return { cls: 'delivered', label: '✅ Delivered' };
  }

  function renderOrdersFeed() {
    const filtered = orders.filter((order) => {
      if (alertFilter === 'all') return true;
      return order.status === alertFilter;
    });

    if (filtered.length === 0) {
      ownerOrdersFeed.innerHTML = `<p style="color:#4b6584;text-align:center;padding:20px;">No orders in this filter.</p>`;
      return;
    }

    ownerOrdersFeed.innerHTML = filtered
      .map((order) => {
        const isEmergency = order.mode === 'emergency';
        const isDelivered = order.status === 'delivered';
        const statusMeta = getStatusMeta(order.status);
        const amountLabel =
          order.mode === 'skip'
            ? 'Skip Today Notice'
            : `${order.jars} Jars • ₹${order.amount.toLocaleString('en-IN')}`;
        const customerWaUrl = `https://wa.me/91${order.phone}?text=${encodeURIComponent(
          `Namaste ${order.customerName}, calling from Pure Aqua Balidih regarding your order ${order.id} (${order.jars} jars, ₹${order.amount}). Please confirm dispatch.`
        )}`;

        return `
          <article class="order-alert-card ${isEmergency ? 'is-emergency' : ''} ${isDelivered ? 'is-delivered' : ''}">
            <div class="order-card-top">
              <span class="mode-pill ${escapeHtml(order.mode)}">${escapeHtml(order.modeLabel)}</span>
              <span class="status-badge ${statusMeta.cls}">${statusMeta.label}</span>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
              <strong>${escapeHtml(order.customerName)}</strong>
              <span class="order-time">${escapeHtml(order.id)} • ${escapeHtml(order.createdAt)}</span>
            </div>

            <p class="order-meta">
              <strong>Address:</strong> ${escapeHtml(order.address)}<br/>
              <strong>Landmark:</strong> ${escapeHtml(order.landmark)}<br/>
              <strong>Slot:</strong> ${escapeHtml(order.slot)}<br/>
              <strong>Order:</strong> ${amountLabel}
            </p>

            <div class="order-contact-actions">
              <a href="tel:+91${escapeHtml(order.phone)}" class="btn-mini-contact">📞 Call Now (${escapeHtml(order.phone)})</a>
              <a href="${customerWaUrl}" target="_blank" rel="noopener noreferrer" class="btn-mini-contact wa">💬 WhatsApp</a>
              <a href="${escapeHtml(order.gpsLink)}" target="_blank" rel="noopener noreferrer" class="btn-mini-contact gps">📍 GPS Map ↗</a>
            </div>

            ${
              !isDelivered
                ? `
              <div class="order-action-row">
                ${
                  order.status === 'pending_call'
                    ? `<button type="button" class="btn-confirm-call" data-confirm-call="${escapeHtml(order.id)}">✓ Call &amp; Confirm Order</button>`
                    : ''
                }
                <button type="button" class="btn-mark-delivered" data-mark-delivered="${escapeHtml(order.id)}">Mark Delivered</button>
                <button type="button" class="btn-reject-fake" data-reject-fake="${escapeHtml(order.id)}">Flag / Reject Fake Order</button>
              </div>
            `
                : ''
            }
          </article>
        `;
      })
      .join('');
  }

  function renderDigitalKhata() {
    let totalJars = 0;
    let totalRevenue = 0;
    let pickupJars = 0;
    let deliveryAndBulkJars = 0;

    orders.forEach((order) => {
      if (order.mode === 'skip') return;
      totalJars += order.jars;
      totalRevenue += order.amount;
      if (order.mode === 'pickup') {
        pickupJars += order.jars;
      } else {
        deliveryAndBulkJars += order.jars;
      }
    });

    khataTotalJars.textContent = totalJars;
    khataTotalRevenue.textContent = `₹${totalRevenue.toLocaleString('en-IN')}`;
    khataPickupJars.textContent = pickupJars;
    khataDeliveryJars.textContent = deliveryAndBulkJars;

    khataTableBody.innerHTML = orders
      .map((order) => {
        const meta = getStatusMeta(order.status);
        return `
        <tr>
          <td><strong>${escapeHtml(order.customerName)}</strong><br/><small>${escapeHtml(order.phone)}</small></td>
          <td><span class="mode-pill ${escapeHtml(order.mode)}">${escapeHtml(order.modeLabel)}</span></td>
          <td>${order.mode === 'skip' ? '—' : order.jars}</td>
          <td>${order.mode === 'skip' ? '₹0' : `₹${order.amount.toLocaleString('en-IN')}`}</td>
          <td><span class="status-badge ${meta.cls}">${meta.label}</span></td>
        </tr>
      `;
      })
      .join('');
  }

  function spawnLiveToast(order) {
    const toast = document.createElement('div');
    toast.className = `live-toast ${order.mode === 'emergency' ? 'toast-emergency' : ''}`;
    const summary =
      order.mode === 'skip'
        ? `${order.customerName} sent a Skip Today notice.`
        : `${order.customerName} (${order.id}) • ${order.jars} jars (₹${order.amount.toLocaleString('en-IN')}) — Pending Call Confirmation`;

    toast.innerHTML = `
      <div class="toast-head">
        <strong>🔔 NEW OWNER ORDER ALERT</strong>
        <span>${escapeHtml(order.createdAt)}</span>
      </div>
      <p>${escapeHtml(summary)}</p>
      <button type="button" class="toast-view-btn">Open Owner Confirmation →</button>
    `;

    toast.querySelector('.toast-view-btn').addEventListener('click', () => {
      toast.remove();
      openOwnerDrawer();
    });

    toastStack.appendChild(toast);
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 7500);
  }

  // =========================================================================
  // MODALS (FSSAI LAB REPORT, EMERGENCY 50+ & OTP VERIFICATION)
  // =========================================================================
  function bindModals() {
    openLabReportBtn.addEventListener('click', () => toggleModal(labReportModal, labModalBackdrop, true));
    closeLabModalBtn.addEventListener('click', () => toggleModal(labReportModal, labModalBackdrop, false));
    closeLabModalOkBtn.addEventListener('click', () => toggleModal(labReportModal, labModalBackdrop, false));
    labModalBackdrop.addEventListener('click', () => toggleModal(labReportModal, labModalBackdrop, false));

    openEmergencyLogBtn.addEventListener('click', () => toggleModal(emergencyModal, emergencyModalBackdrop, true));
    closeEmergencyModalBtn.addEventListener('click', () => toggleModal(emergencyModal, emergencyModalBackdrop, false));
    emergencyModalBackdrop.addEventListener('click', () => toggleModal(emergencyModal, emergencyModalBackdrop, false));

    closeOtpModalBtn.addEventListener('click', closeOtpModal);
    otpModalBackdrop.addEventListener('click', closeOtpModal);
    resendOtpBtn.addEventListener('click', () => {
      regenerateOtpAndCaptcha();
      otpErrorFeedback.hidden = true;
    });

    otpVerifyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!pendingVerificationPayload) return;

      const enteredOtp = otpInput.value.trim();
      const enteredCaptcha = parseInt(humanCaptchaInput.value.trim(), 10);

      if (enteredOtp !== activeOtp) {
        showFeedback(otpErrorFeedback, 'Invalid 4-digit OTP. Please enter the code shown above.', true);
        return;
      }

      if (enteredCaptcha !== activeCaptchaAnswer) {
        showFeedback(otpErrorFeedback, 'Incorrect Human Check math answer. Please try again.', true);
        return;
      }

      const { orderDraft, sourceForm } = pendingVerificationPayload;
      pendingVerificationPayload = null;
      recordSubmissionTimestamp();
      closeOtpModal();
      pushNewOrder(orderDraft);

      const waUrl = buildWhatsappOrderUrl(orderDraft);
      const confirmationMsg = `Order Received! (${orderDraft.id}) Status: Pending Call Confirmation. Opening WhatsApp to alert Jeeshan Ali (+91 97980 93596) — please tap Send if it opens, and our Pure Aqua team will call you shortly.`;

      // 1. Trigger Vercel background WhatsApp notification (/api/notify-owner)
      notifyOwnerBackend('order', orderDraft).then((res) => {
        if (res && res.backgroundSent) {
          const targetBox = sourceForm === 'daily' ? dailyFormFeedback : eventFormFeedback;
          showFeedback(
            targetBox,
            `✅ Order Received (${orderDraft.id}) & Instant WhatsApp Alert Sent to Jeeshan Ali (+91 97980 93596)! Status: Pending Call Confirmation.`
          );
        }
      });

      // 2. Immediately launch customer WhatsApp pre-filled to +91 97980 93596
      try {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      } catch (_) {
        // Fallback button remains visible below
      }

      if (sourceForm === 'daily') {
        showFeedback(dailyFormFeedback, confirmationMsg);
        dailyWhatsappSendBtn.href = waUrl;
        dailyWhatsappProofBox.hidden = false;
        dailyBookingForm.reset();
        dailyJarQty.value = bookingMode === 'emergency' ? 50 : 2;
        capturedGps = null;
        gpsResultBox.hidden = true;
        gpsZoneWarning.hidden = true;
        gpsStatusText.textContent = 'Optional: Pin exact gate for Tempo driver';
        updateBookingUI();
      } else if (sourceForm === 'event') {
        showFeedback(eventFormFeedback, confirmationMsg);
        eventWhatsappSendBtn.href = waUrl;
        eventWhatsappProofBox.hidden = false;
        eventEnquiryForm.reset();
        setDefaultEventDate();
        syncEventJarsDisplay(100);
      } else if (sourceForm === 'emergency_modal') {
        showFeedback(eventFormFeedback, confirmationMsg);
        eventWhatsappSendBtn.href = waUrl;
        eventWhatsappProofBox.hidden = false;
        emergencyOrderForm.reset();
        document.getElementById('emgJars').value = 60;
        openOwnerDrawer();
      }
    });

    emergencyOrderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('emgName').value.trim();
      const phoneCheck = normalizeIndianPhone(document.getElementById('emgPhone').value);
      const jars = parseInt(document.getElementById('emgJars').value, 10) || 50;
      const upiRef = document.getElementById('emgUpiRef').value.trim() || 'Phone Call + UPI Advance Required';
      const venue = document.getElementById('emgVenue').value.trim();

      if (!name || !phoneCheck.valid || jars < 50 || !venue) {
        alert('Please enter valid Contact Name, 10-digit Indian Mobile Number, Venue, and minimum 50 Jars.');
        return;
      }

      const orderDraft = {
        id: generateOrderId(),
        customerName: name,
        phone: phoneCheck.digits,
        mode: 'emergency',
        modeLabel: '50+ Emergency',
        address: venue,
        landmark: `UPI Ref: ${upiRef}`,
        slot: 'Late-Night Emergency (11:00 PM+)',
        gpsLink: capturedGps ? capturedGps.link : 'https://maps.google.com/?q=Balidih,Bokaro,Jharkhand',
        jars,
        amount: jars * 20,
        status: 'pending_call',
        createdAt: formatCurrentTime()
      };

      toggleModal(emergencyModal, emergencyModalBackdrop, false);
      openOtpVerificationModal(orderDraft, 'emergency_modal');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeOwnerDrawer();
        closeOtpModal();
        toggleModal(labReportModal, labModalBackdrop, false);
        toggleModal(emergencyModal, emergencyModalBackdrop, false);
      }
    });
  }

  // =========================================================================
  // UPI COPY BUTTONS & CUSTOMER FEEDBACK / RATING SYSTEM
  // =========================================================================
  function initUpiCopyButtons() {
    ['copyEmergencyUpiBtn', 'copyModalUpiBtn'].forEach((btnId) => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(OWNER_UPI_ID);
          }
          const prev = btn.textContent;
          btn.textContent = 'Copied ✓';
          setTimeout(() => {
            btn.textContent = prev;
          }, 1800);
        } catch (_) {
          alert(`UPI ID: ${OWNER_UPI_ID}`);
        }
      });
    });
  }

  function initFeedbackSystem() {
    const form = document.getElementById('customerFeedbackForm');
    const starBtns = Array.from(document.querySelectorAll('#starRatingPicker .star-btn'));
    const ratingLabelText = document.getElementById('ratingLabelText');
    const feedbackList = document.getElementById('customerFeedbackList');
    const avgRatingBadge = document.getElementById('avgRatingBadge');
    const feedbackStatus = document.getElementById('feedbackFormStatus');
    if (!form || !feedbackList) return;

    const DEFAULT_FEEDBACKS = [
      {
        name: 'Imran Ansari',
        colony: 'Balidih Main Road',
        service: '₹20 Tempo Home Delivery',
        rating: 5,
        message: 'Jeeshan bhai ki service bahut fast hai. Tempo nikal gaya tha toh website se book kiya, 45 min mein thanda jar ghar aa gaya!',
        date: 'Today'
      },
      {
        name: 'Pooja Kumari',
        colony: 'Railway Colony',
        service: '₹10 Plant Self-Pickup',
        rating: 5,
        message: 'Plant par bahut saaf-safai rehti hai. RO water ka taste bilkul meetha hai aur ₹10 mein jar turant bhar jaata hai.',
        date: 'Yesterday'
      },
      {
        name: 'Vikash Tiwari',
        colony: 'Kurmidih, Balidih',
        service: 'Shaadi / Event Bulk Supply',
        rating: 5,
        message: 'Shaadi mein 150 jars time par pahunche. PhonePe QR par advance payment ke baad ekdum tension-free delivery mili.',
        date: '2 days ago'
      }
    ];

    let selectedRating = 5;
    let feedbacks = loadFeedbacks();

    const ratingLabels = {
      1: '1 / 5 • Sudhar ki zaroorat',
      2: '2 / 5 • Theek-thak',
      3: '3 / 5 • Achha hai',
      4: '4 / 5 • Bahut Badhiya!',
      5: '5 / 5 • Zabardast!'
    };

    function loadFeedbacks() {
      try {
        const saved = localStorage.getItem(FEEDBACK_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length) return parsed;
        }
      } catch (_) {
        // Fallback
      }
      return [...DEFAULT_FEEDBACKS];
    }

    function saveFeedbacks() {
      try {
        localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedbacks));
      } catch (_) {
        // Ignore
      }
    }

    function paintStars(rating) {
      selectedRating = rating;
      starBtns.forEach((btn) => {
        const val = parseInt(btn.getAttribute('data-rating') || '5', 10);
        btn.classList.toggle('active', val <= rating);
      });
      if (ratingLabelText) ratingLabelText.textContent = ratingLabels[rating] || '5 / 5';
    }

    function renderFeedbacks() {
      const avg = feedbacks.reduce((sum, f) => sum + (Number(f.rating) || 5), 0) / feedbacks.length;
      if (avgRatingBadge) {
        avgRatingBadge.textContent = `⭐ ${avg.toFixed(1)} / 5 (${feedbacks.length} Reviews)`;
      }

      feedbackList.innerHTML = feedbacks
        .map((f) => {
          const stars = '★'.repeat(f.rating) + '☆'.repeat(Math.max(0, 5 - f.rating));
          return `
            <article class="feedback-item">
              <div class="feedback-item-top">
                <strong>${escapeHtml(f.name)} • <small style="color:#4b6584;font-weight:500;">${escapeHtml(f.colony)}</small></strong>
                <span class="fb-stars" aria-label="${f.rating} out of 5 stars">${stars}</span>
              </div>
              <span class="fb-service-chip">${escapeHtml(f.service)} • ${escapeHtml(f.date)}</span>
              <p>"${escapeHtml(f.message)}"</p>
            </article>
          `;
        })
        .join('');
    }

    starBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        paintStars(parseInt(btn.getAttribute('data-rating') || '5', 10));
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('fbName').value.trim();
      const colony = document.getElementById('fbColony').value.trim();
      const service = document.getElementById('fbService').value;
      const message = document.getElementById('fbMessage').value.trim();

      if (!name || !colony || !message) {
        showFeedback(feedbackStatus, 'Please enter your Name, Area/Colony, and Feedback message.', true);
        return;
      }

      const entry = {
        name,
        colony,
        service,
        rating: selectedRating,
        message,
        date: formatCurrentTime()
      };

      feedbacks.unshift(entry);
      saveFeedbacks();
      renderFeedbacks();
      form.reset();
      paintStars(5);
      showFeedback(feedbackStatus, `🙏 Dhanyavaad ${name}! Aapka ${entry.rating}★ feedback Jeeshan Ali (+91 97980 93596) ko WhatsApp alert ke saath bhej diya gaya.`);

      const fbWaText = encodeURIComponent(
        `⭐ *Pure Aqua Balidih — New Customer Feedback*\nRating: ${entry.rating}/5\nName: ${entry.name}\nArea: ${entry.colony}\nService: ${entry.service}\nReview: "${entry.message}"`
      );
      const fbWaUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${fbWaText}`;
      const fbWaBox = document.getElementById('feedbackWhatsappProofBox');
      const fbWaBtn = document.getElementById('feedbackWhatsappSendBtn');
      if (fbWaBox && fbWaBtn) {
        fbWaBtn.href = fbWaUrl;
        fbWaBox.hidden = false;
      }

      notifyOwnerBackend('feedback', entry);
      try {
        window.open(fbWaUrl, '_blank', 'noopener,noreferrer');
      } catch (_) {
        // Fallback link remains visible
      }

      const toast = document.createElement('div');
      toast.className = 'live-toast';
      toast.innerHTML = `
        <div class="toast-head">
          <strong>⭐ NEW CUSTOMER FEEDBACK (${entry.rating}/5)</strong>
          <span>${escapeHtml(entry.date)}</span>
        </div>
        <p>${escapeHtml(name)} (${escapeHtml(colony)}): "${escapeHtml(message.slice(0, 90))}"</p>
      `;
      toastStack.appendChild(toast);
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 6500);
    });

    paintStars(5);
    renderFeedbacks();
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

  function toggleModal(modal, backdrop, open) {
    modal.hidden = !open;
    backdrop.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
