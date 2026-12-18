export default function HomeExperience() {
  return (
    <div className="legacy-site">
      
        
        <div className="tempo-status-strip" id="tempoStatusStrip" role="region" aria-label="Live Tempo Status">
          <div className="container tempo-strip-inner">
            <span className="live-radar-dot" id="tempoRadarDot" aria-hidden="true"></span>
            <span id="tempoStatusText">Rozana Tempo: Subah 7:00–11:00 AM &amp; Shaam 4:00–8:00 PM • Call karein</span>
          </div>
        </div>
      
        
        <header className="site-header" id="top">
          <div className="nav-bubbles-layer" aria-hidden="true">
            <span className="nav-bubble b1"></span>
            <span className="nav-bubble b2"></span>
            <span className="nav-bubble b3"></span>
            <span className="nav-bubble b4"></span>
            <span className="nav-bubble b5"></span>
            <span className="nav-bubble b6"></span>
            <span className="nav-bubble b7"></span>
            <span className="nav-bubble b8"></span>
          </div>
      
          <div className="container header-inner">
            <a href="#top" className="brand" aria-label="Pure Aqua Balidih Home">
              <span className="brand-drop" id="brandDropToy" role="button" tabIndex="0" title="Touch ya click karke paani ka chheenta dekhein!" aria-label="Pure Aqua playable water drop">
                <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <radialGradient id="dropBodyGrad" cx="38%" cy="32%" r="68%">
                      <stop offset="0%" stopColor="#E0F7FF">
                      <stop offset="32%" stopColor="#38BDF8">
                      <stop offset="75%" stopColor="#0284C7">
                      <stop offset="100%" stopColor="#0C4A6E">
                    </stop></stop></stop></stop></radialGradient>
                    <linearGradient id="dropRimGrad" x1="22" y1="3" x2="22" y2="40" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#BAE6FD">
                      <stop offset="1" stopColor="#0EA5E9" stopOpacity="0.6">
                    </stop></stop></linearGradient>
                    <linearGradient id="dropShineGrad" x1="14" y1="14" x2="20" y2="30" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FFFFFF" stopOpacity="0.95">
                      <stop stopColor="#FFFFFF" stopOpacity="0">
                    </stop></stop></linearGradient>
                  </defs>
                  <path d="M22 3.5C22 3.5 8.5 19.2 8.5 27.2C8.5 34.545 14.544 40.5 22 40.5C29.456 40.5 35.5 34.545 35.5 27.2C35.5 19.2 22 3.5 22 3.5Z" fill="url(#dropBodyGrad)" stroke="url(#dropRimGrad)" strokeWidth="1.4">
                  <ellipse cx="17" cy="23.5" rx="3.2" ry="6.2" transform="rotate(-18 17 23.5)" fill="url(#dropShineGrad)">
                  <circle cx="15.5" cy="17.2" r="1.4" fill="#FFFFFF" opacity="0.92">
                  <path d="M16.5 33.5C18.2 35.4 20.6 36.4 23.2 36.2" stroke="#BAE6FD" strokeWidth="1.8" strokeLinecap="round" opacity="0.85">
                </path></circle></ellipse></path></svg>
              </span>
              <span className="brand-text">
                <span className="brand-name brand-light-wave" aria-label="Pure Aqua">
                  <span className="brand-char brand-c-pure" style={{ "--char-i": "0" }}>P</span><span className="brand-char brand-c-pure" style={{ "--char-i": "1" }}>u</span><span className="brand-char brand-c-pure" style={{ "--char-i": "2" }}>r</span><span className="brand-char brand-c-pure" style={{ "--char-i": "3" }}>e</span><span className="brand-char-gap" aria-hidden="true"> </span><span className="brand-char brand-c-aqua" style={{ "--char-i": "4" }}>A</span><span className="brand-char brand-c-aqua" style={{ "--char-i": "5" }}>q</span><span className="brand-char brand-c-aqua" style={{ "--char-i": "6" }}>u</span><span className="brand-char brand-c-aqua" style={{ "--char-i": "7" }}>a</span>
                  <span className="brand-water-underline" aria-hidden="true"></span>
                </span>
              </span>
            </a>
      
            <nav className="desktop-nav" id="desktopNav" aria-label="Primary Navigation">
              <span className="nav-liquid-bubble" id="navLiquidBubble" aria-hidden="true"></span>
              <a href="#rates" className="nav-link active" data-section="rates">Rates</a>
              <a href="#order" className="nav-link" data-section="order">Order Karein</a>
              <a href="#bulk-calculator" className="nav-link" data-section="bulk-calculator">Bulk Order</a>
              <a href="#tempo-route" className="nav-link" data-section="tempo-route">Tempo Timing</a>
              <a href="#footer-contact" className="nav-link" data-section="footer-contact">Pata &amp; Call</a>
            </nav>
      
            <div className="header-actions">
              <a href="tel:+919798093596" id="headerPhoneLink" className="btn btn-outline btn-sm hide-xs btn-header-phone">📞 +91 9798093596</a>
              <a href="#order" className="btn btn-primary btn-sm hide-xs">Order Karein</a>
              <button type="button" className="mobile-menu-btn" id="mobileMenuBtn" aria-label="Menu Kholein" aria-expanded="false">
                <span></span><span></span><span></span>
              </button>
            </div>
          </div>
      
          
          <div className="mobile-nav" id="mobileNav" hidden={true}>
            <a href="#rates">Rates (₹10 / ₹20 / Bulk)</a>
            <a href="#order">Ghar Delivery Order</a>
            <a href="#bulk-calculator">Bulk Order Calculator (10% OFF)</a>
            <a href="#tempo-route">Balidih Tempo Timing</a>
            <a href="#footer-contact">Plant Pata &amp; Phone</a>
          </div>
        </header>
      
        <main>
          
          <section className="hero-section" id="rates">
            
            <div className="hero-bubbles-layer" aria-hidden="true">
              <span className="hero-bubble hb1"></span>
              <span className="hero-bubble hb2"></span>
              <span className="hero-bubble hb3"></span>
              <span className="hero-bubble hb4"></span>
              <span className="hero-bubble hb5"></span>
              <span className="hero-bubble hb6"></span>
              <span className="hero-bubble hb7"></span>
              <span className="hero-bubble hb8"></span>
              <span className="hero-bubble hb9"></span>
              <span className="hero-bubble hb10"></span>
              <span className="hero-bubble hb11"></span>
              <span className="hero-bubble hb12"></span>
            </div>
      
            <div className="container hero-container">
              <div className="hero-top-grid">
                <div className="hero-header hero-left-col">
                  <div className="trust-badge">
                    <span id="heroTdsText">💧 Aaj ka TDS: 78 (Meetha Paani) • UV Pure • Sealed Jar</span>
                    <button type="button" className="trust-lab-link" id="openLabReportBtn">Lab Report</button>
                  </div>

                  {/* Admin-Controlled Hero Festival / Offer Strip */}
                  <div className="hero-offer-banner" id="heroOfferBanner" hidden={true}>
                    <span className="hero-offer-tag" id="heroOfferTag">🪔 DIWALI OFFER</span>
                    <span className="hero-offer-msg" id="heroOfferText">Diwali Special: 100+ Jars booking par extra chhoot &amp; muft delivery!</span>
                  </div>
      
                  <div className="slogan-bounce-badge">
                    <h1 className="hero-slogan-text" id="heroSloganText">Saaf Paani, Sahi Daam — Pure Aqua Balidih ka Naam!</h1>
                  </div>
      
                  <div className="dashed-location-badge" id="heroLocationBadgeText">
                    📍 Currently Serving in Balidih &amp; Nearby Areas
                  </div>
      
                  <p className="hero-sub" id="heroSubText">
                    Balidih ke ghar, dukaan aur har tarah ke party-function ke liye rozana fresh aur thanda 20L RO jar — seedhe plant se bharwayein ya Tempo se ghar mangwayein.
                  </p>
      
                  
                  <div className="hero-cta-row">
                    <a href="tel:+919798093596" id="heroCallBtn" className="btn-pill btn-pill-call">
                      📞 ORDER ON CALL
                    </a>
                    <a href="#order" className="btn-pill btn-pill-order" id="heroOrderNowBtn">
                      💧 ORDER NOW
                    </a>
                  </div>
                </div>
      
                
                <div className="hero-video-col" id="heroVideoCol">
                  <div className="hero-video-card" id="purifyVideoCard">
                    <div className="video-top-overlay">
                      <span className="video-live-pill"><span className="v-dot"></span> Order → Delivery Live</span>
                      <button type="button" className="video-toggle-btn" id="purifyPlayToggleBtn" aria-label="Video Play ya Pause karein">⏸ Pause</button>
                    </div>
                    <canvas id="purifyVideoCanvas" width="640" height="400" aria-label="Pure Aqua order to doorstep delivery clip"></canvas>
                    <div className="video-bottom-bar">
                      <div className="video-caption-text" id="purifyVideoCaption">1/5 • Customer Ne Order Place Kiya! 📲</div>
                      <div className="video-progress-track">
                        <div className="video-progress-fill" id="purifyVideoProgress"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
      
              
              <div className="rate-cards-grid" aria-label="Pure Aqua 20L Jar Plans">
                <article className="rate-card rate-card-plant glass-product-card">
                  <div className="rate-top">
                    <span className="rate-chip chip-teal">🏭 Plant Pickup</span>
                    <div className="rate-price price-teal" id="rateCardPlantPrice">₹10 <span>/ jar</span></div>
                  </div>
                  <div className="slide-product-row">
                    <img src="assets/hero-plant.jpg" alt="Pure Aqua Plant Counter Balidih" className="slide-thumb" loading="lazy" />
                    <div>
                      <h2 className="rate-title-teal">Plant se Khud Le Jayein</h2>
                      <p>Apna khali jar lekar subah 6 AM se raat 11 PM tak plant aayein. Koi booking nahi chahiye.</p>
                    </div>
                  </div>
                  <a href="#footer-contact" className="rate-action action-teal">Plant ka Pata Dekhein →</a>
                </article>
      
                <article className="rate-card rate-card-featured glass-product-card">
                  <div className="rate-top">
                    <span className="rate-chip chip-blue">🚚 Home Delivery</span>
                    <div className="rate-price price-blue" id="rateCardDeliveryPrice">₹20 <span>/ jar</span></div>
                  </div>
                  <div className="slide-product-row">
                    <img src="assets/hero-chilled-jars.jpg" alt="20L Doorstep Tempo Delivery" className="slide-thumb" loading="lazy" />
                    <div>
                      <h2 className="rate-title-blue">Ghar Pe Delivery</h2>
                      <p>Tempo chhoot gaya ya aaj jar chahiye? 10 second mein form bharein, gaadi gate pe aayegi.</p>
                    </div>
                  </div>
                  <button type="button" className="rate-action rate-action-btn action-blue" data-pick-mode="delivery">Abhi Order Karein →</button>
                </article>
      
                <article className="rate-card rate-card-bulk glass-product-card">
                  <div className="rate-top">
                    <span className="rate-chip chip-indigo" id="rateCardBulkChip">🎉 10% OFF • Bulk Order</span>
                    <div className="rate-price price-indigo" id="rateCardBulkPrice">₹18 <span>/ jar*</span></div>
                  </div>
                  <div className="slide-product-row">
                    <img src="assets/event-wedding.jpg" alt="Party aur Function Bulk Jars" className="slide-thumb" loading="lazy" />
                    <div>
                      <h2 className="rate-title-indigo">Party &amp; Function Bulk</h2>
                      <p id="rateCardBulkDesc">Party, Puja, Bhandara, Office ya kisi bhi Function ke liye 100+ Jars par automatic 10% OFF.</p>
                    </div>
                  </div>
                  <button type="button" className="rate-action rate-action-btn action-indigo" data-pick-mode="bulk">Bulk Booking Karein →</button>
                </article>
              </div>
      
              <p className="rate-footnote" id="rateFootnoteLine">
                *100 se kam bulk jars ka rate ₹20/jar rahega. Raat 11 PM ke baad emergency (50+ jars) ke liye seedhe <a href="tel:+919798093596" id="rateFootnoteEmergencyPhone">+91 9798093596</a> par call karein.
              </p>
            </div>
      
            
            <div className="hero-waves-wrap" aria-hidden="true">
              <svg className="wave-layer wave-back" viewBox="0 0 2880 110" preserveAspectRatio="none">
                <path d="M0,48 C240,5 480,92 720,48 C960,5 1200,92 1440,48 C1680,5 1920,92 2160,48 C2400,5 2640,92 2880,48 L2880,110 L0,110 Z" fill="rgba(56, 189, 248, 0.42)">
              </path></svg>
              <svg className="wave-layer wave-mid" viewBox="0 0 2880 110" preserveAspectRatio="none">
                <path d="M0,58 C240,95 480,18 720,58 C960,95 1200,18 1440,58 C1680,95 1920,18 2160,58 C2400,95 2640,18 2880,58 L2880,110 L0,110 Z" fill="rgba(125, 211, 252, 0.55)">
              </path></svg>
              <svg className="wave-layer wave-front" viewBox="0 0 2880 110" preserveAspectRatio="none">
                <path d="M0,66 C240,34 480,98 720,66 C960,34 1200,98 1440,66 C1680,34 1920,98 2160,66 C2400,34 2640,98 2880,66 L2880,110 L0,110 Z" fill="#e8f4fd">
              </path></svg>
            </div>
          </section>
      
          
          <section className="section booking-highlight-section" id="order">
            <div className="container compact-container">
              <div className="section-head reveal-on-scroll">
                <span className="highlight-kicker">⚡ 10 Second Mein Order • Sabse Aasan Booking</span>
                <h2 className="booking-wave-heading" id="bookingWaveTitle">Ghar Baithe Paani Mangwayein</h2>
                <p>Naam, mobile aur area chunein — seedhe WhatsApp par order bhejein, Tempo aapke paas aa jayega.</p>
              </div>
      
              <div className="card order-card order-card-featured reveal-on-scroll">
                <div className="order-card-banner">
                  <span>💧 20L Fresh RO Jar Booking</span>
                  <span className="banner-chip">⚡ Fast Balidih Delivery</span>
                </div>
                <div className="order-card-body">
                
                <div className="repeat-order-banner" id="repeatOrderBanner" hidden={true}>
                  <div className="repeat-banner-text" id="repeatBannerText"></div>
                  <button type="button" className="btn-repeat-order" id="repeatOrderBtn">1 Click mein Repeat Karein →</button>
                </div>
      
                
                <div className="order-tabs" role="tablist" aria-label="Order ka Type Chunein">
                  <button type="button" className="order-tab active" id="modeDeliveryBtn" data-mode="delivery" role="tab" aria-selected="true">
                    🚚 Ghar Pe Delivery (₹20/jar)
                  </button>
                  <button type="button" className="order-tab" id="modeBulkBtn" data-mode="bulk" role="tab" aria-selected="false">
                    🎉 Party / Function Bulk (100+ pe 10% OFF)
                  </button>
                </div>

                <div className="voice-order-inline-bar">
                  <span className="voice-inline-hint">🎙️ Type karne ka mann nahi?</span>
                  <button type="button" className="btn-voice-inline" id="openVoiceOrderBtn">
                    <span className="voice-mic-dot" aria-hidden="true">🎤</span>
                    <span>Bol kar Order karein</span>
                  </button>
                </div>
      
                <form id="orderForm" className="clean-form" noValidate={true}>
                  
                  <div className="hp-trap" aria-hidden="true">
                    <label htmlFor="websiteTrap">Leave empty</label>
                    <input type="text" id="websiteTrap" tabIndex="-1" autoComplete="off" />
                  </div>
      
                  
                  <div className="form-row" id="bulkEventFields" hidden={true}>
                    <div className="form-group">
                      <label htmlFor="eventType">Kya Function / Event Hai? *</label>
                      <select id="eventType">
                        <option value="Party / Family Function">Party / Family Function</option>
                        <option value="Puja / Bhandara / Samagam">Puja / Bhandara / Samagam</option>
                        <option value="Shaadi / Barat / Reception">Shaadi / Barat / Reception</option>
                        <option value="Office / School / Dukaan">Office / School / Dukaan</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="eventDate">Function ki Tareekh *</label>
                      <input type="date" id="eventDate" />
                    </div>
                  </div>
      
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="custName">Naam *</label>
                      <input type="text" id="custName" placeholder="Apna naam likhein (jaise: Amit Kumar)" required={true} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="custPhone">Mobile Number *</label>
                      <input type="tel" id="custPhone" placeholder="10-digit WhatsApp number" maxLength="14" required={true} />
                      <small className="field-hint" id="phoneHint">6, 7, 8 ya 9 se shuru hone wala 10-digit number</small>
                    </div>
                  </div>
      
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="custColony">Apna Area *</label>
                      <select id="custColony">
                        <option value="Balidih Basti">Balidih Basti</option>
                        <option value="Main Road">Main Road</option>
                        <option value="Railway Colony">Railway Colony</option>
                        <option value="Station Road">Station Road</option>
                        <option value="Kurmidih / Gorabali">Kurmidih / Gorabali</option>
                        <option value="BIADA Industrial Area">BIADA Industrial Area</option>
                        <option value="Kundori / Sector Border">Kundori / Sector Border</option>
                      </select>
                    </div>
      
                    <div className="form-group jar-qty-group">
                      <label htmlFor="jarQty">Kitne Jar Chahiye?</label>
                      <div className="qty-visual-row">
                        <div className="qty-inline-wrap">
                          <div className="stepper">
                            <button type="button" className="stepper-btn" id="qtyMinusBtn" aria-label="Jar kam karein">−</button>
                            <input type="number" id="jarQty" min="1" max="1000" defaultValue="1" />
                            <button type="button" className="stepper-btn" id="qtyPlusBtn" aria-label="Jar badhayein">+</button>
                          </div>
                          <div className="inline-price-badge">
                            <span id="priceCalculationLine">1 Jar × ₹20</span>
                            <strong id="orderTotalAmount">₹20</strong>
                          </div>
                        </div>
      
                        
                        <div className="jar-visualizer" title="Jar quantity ke saath paani ka level badalta hai">
                          <svg className="jar-svg" viewBox="0 0 64 78" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                            <defs>
                              <linearGradient id="jarShellGrad" x1="12" y1="24" x2="53" y2="65" gradientUnits="userSpaceOnUse">
                                <stop stopColor="#fff" stopOpacity=".88" />
                                <stop offset=".42" stopColor="#dff6ff" stopOpacity=".38" />
                                <stop offset="1" stopColor="#8dd8f2" stopOpacity=".58" />
                              </linearGradient>
                              <linearGradient id="jarWaterGrad" x1="32" y1="20" x2="32" y2="72" gradientUnits="userSpaceOnUse">
                                <stop stopColor="#087fbd" />
                                <stop offset=".4" stopColor="#055b9e" />
                                <stop offset="1" stopColor="#022f5d" />
                              </linearGradient>
                              <linearGradient id="jarNeckGrad" x1="21" y1="12" x2="43" y2="21" gradientUnits="userSpaceOnUse">
                                <stop stopColor="#e5faff" />
                                <stop offset="1" stopColor="#77c7e8" />
                              </linearGradient>
                              <clipPath id="jarBodyClip">
                                <path d="M27 18h10c4 4 9 7 14 11 2 2 3 5 3 9v28c0 5-3 8-8 8H18c-5 0-8-3-8-8V38c0-4 1-7 3-9 5-4 10-7 14-11Z" />
                              </clipPath>
                            </defs>

                            <ellipse cx="32" cy="75" rx="20" ry="1.8" fill="#0b6c9b" fillOpacity=".15" />
                            <path d="M26 3.5h12a1 1 0 0 1 1 1V8H25V4.5a1 1 0 0 1 1-1Z" fill="#0879b5" stroke="#056397" strokeWidth=".7" />
                            <path d="M25 6.2h14v1.3H25z" fill="#70d5ff" fillOpacity=".72" />
                            <path d="M27 8h10v10H27z" fill="url(#jarNeckGrad)" stroke="#64b8d9" strokeWidth=".8" />
                            <path d="M27 17.5h10c4 4 9 7 15 11 3 2 4 6 4 10v3H8v-3c0-4 1-8 4-10 6-4 11-7 15-11Z" fill="url(#jarShellGrad)" stroke="#65b9d7" strokeWidth=".8" />

                            <g clipPath="url(#jarBodyClip)">
                              <path d="M12 21h40v53H12z" fill="url(#jarShellGrad)" />
                              <g className="jar-water-fill-group" id="jarWaterFillGroup" transform="translate(0 65)">
                                <g className="jar-water-wave jar-water-wave-back">
                                  <path d="M-48 2C-40 0-32 0-24 2S-8 4 0 2 16 0 24 2 40 4 48 2 64 0 72 2 88 4 96 2 112 0 120 2 136 4 144 2 160 0 168 2 184 4 192 2V76H-48Z" fill="#0878b8" fillOpacity=".55" />
                                  <path d="M-48 2C-40 0-32 0-24 2S-8 4 0 2 16 0 24 2 40 4 48 2 64 0 72 2 88 4 96 2 112 0 120 2 136 4 144 2 160 0 168 2 184 4 192 2" fill="none" stroke="#8de1ff" strokeOpacity=".6" strokeWidth=".8" />
                                </g>
                                <g className="jar-water-wave jar-water-wave-front">
                                  <path d="M-48 0C-40-3-32-3-24 0S-8 3 0 0 16-3 24 0 40 3 48 0 64-3 72 0 88 3 96 0 112-3 120 0 136 3 144 0 160-3 168 0 184 3 192 0V76H-48Z" fill="url(#jarWaterGrad)" fillOpacity=".94" />
                                  <path d="M-48 0C-40-3-32-3-24 0S-8 3 0 0 16-3 24 0 40 3 48 0 64-3 72 0 88 3 96 0 112-3 120 0 136 3 144 0 160-3 168 0 184 3 192 0" fill="none" stroke="#c4f3ff" strokeOpacity=".8" strokeWidth="1" />
                                </g>
                                <circle className="jar-micro-bubble mb1" cx="24" cy="20" r="1.1" fill="#fff" fillOpacity=".8" />
                                <circle className="jar-micro-bubble mb2" cx="39" cy="35" r="1.5" fill="#fff" fillOpacity=".65" />
                                <circle className="jar-micro-bubble mb3" cx="28" cy="47" r=".9" fill="#fff" fillOpacity=".75" />
                              </g>
                            </g>

                            <path d="M27 18h10c4 4 9 7 14 11 2 2 3 5 3 9v28c0 5-3 8-8 8H18c-5 0-8-3-8-8V38c0-4 1-7 3-9 5-4 10-7 14-11Z" fill="url(#jarShellGrad)" fillOpacity=".12" stroke="#4aa9cf" strokeWidth="1.5" />
                            <path d="M9 36c0-1 1-2 3-2h40c2 0 3 1 3 2v3c0 2-1 3-3 3H12c-2 0-3-1-3-3v-3Z" fill="#a8e9ff" fillOpacity=".55" stroke="#4ca9cf" strokeOpacity=".8" strokeWidth="1" />
                            <path d="M11 44h42M12 47h40" stroke="#e5faff" strokeOpacity=".56" strokeWidth=".8" />
                            <path d="M10 63c0-1 1-2 3-2h38c2 0 3 1 3 2v3c0 2-1 3-3 3H13c-2 0-3-1-3-3v-3Z" fill="#a8e9ff" fillOpacity=".48" stroke="#4ca9cf" strokeOpacity=".72" strokeWidth="1" />
                            <path d="M14 70c3 2 6 3 10 3h16c4 0 7-1 10-3" stroke="#e8faff" strokeOpacity=".72" strokeWidth="1.2" />
                            <path d="M15 34v26" stroke="#fff" strokeOpacity=".84" strokeWidth="2.4" strokeLinecap="round" />
                            <path d="M47 34v24" stroke="#fff" strokeOpacity=".48" strokeWidth="1.2" strokeLinecap="round" />
                            <path d="M11 50h3m-3 7h3m36-7h3m-3 7h3" stroke="#2686ac" strokeOpacity=".42" strokeWidth=".8" />
                          </svg>
                          <span className="jar-fill-label" id="jarFillLabel">20L × 1</span>
                        </div>
                      </div>
                    </div>
                  </div>
      
                  
                  <div className="location-smart-box">
                    <span className="field-label">Delivery Location Kaise Bhejna Hai?</span>
                    <div className="loc-tabs" role="tablist" aria-label="Location Mode">
                      <button type="button" className="loc-tab" id="locTabGps" data-loc-mode="gps" role="tab" aria-selected="false">
                        📍 Abhi Yahin (Current GPS)
                      </button>
                      <button type="button" className="loc-tab active" id="locTabHome" data-loc-mode="home" role="tab" aria-selected="true">
                        🏠 Ghar / Kisi Aur Ke Liye
                      </button>
                    </div>
      
                    
                    <div className="loc-panel" id="locGpsPanel" hidden={true}>
                      <div className="gps-row">
                        <button type="button" className="btn btn-outline btn-sm" id="retryGpsBtn">📍 Live GPS Dobara Pakdein</button>
                        <span className="gps-status" id="gpsStatusText">GPS location check ho raha hai...</span>
                      </div>
                      <div className="gps-feedback" id="gpsSuccessBox" hidden={true}>
                        ✅ Live Google Maps Pin Ready: <a href="#" target="_blank" rel="noopener noreferrer" id="gpsMapPreviewLink">Map Dekhein →</a>
                      </div>
                    </div>
      
                    
                    <div className="loc-panel" id="locHomePanel">
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="homeLandmarkInput">Ghar ka Pata / Landmark *</label>
                          <input type="text" id="homeLandmarkInput" placeholder="Jaise: Durga Mandir ke paas, H.No 14" />
                        </div>
                        <div className="form-group">
                          <label htmlFor="homeAltPhoneInput">Ghar pe maujood vyakti ka phone (Optional)</label>
                          <input type="tel" id="homeAltPhoneInput" placeholder="10-digit alt number (optional)" maxLength="14" />
                        </div>
                      </div>
                    </div>
                  </div>
      
                  
                  <div className="instruction-block">
                    <span className="field-label">Payment / Chhutta Mode:</span>
                    <div className="pill-group payment-mode-group" role="group" aria-label="Payment ya Chhutta">
                      <button type="button" className="choice-pill payment-mode-pill active" data-payment="📱 UPI">📱 UPI</button>
                      <button type="button" className="choice-pill payment-mode-pill" data-payment="💵 Exact Cash">💵 Exact Cash</button>
                      <button type="button" className="choice-pill payment-mode-pill" data-payment="💸 ₹500 Note (Chhutta)">💸 ₹500 Note (Chhutta)</button>
                    </div>
                  </div>
      
                  
                  <div className="instruction-block">
                    <span className="field-label">Delivery ka Tareeka (Chunein):</span>
                    <div className="pill-group" role="group" aria-label="Delivery Instructions">
                      <button type="button" className="choice-pill instruction-pill active" data-instruction="📞 Aake Call Karna">📞 Aake Call Karna</button>
                      <button type="button" className="choice-pill instruction-pill" data-instruction="🚪 Gate Pe Rakh Dena">🚪 Gate Pe Rakh Dena</button>
                      <button type="button" className="choice-pill instruction-pill" data-instruction="🏪 Dukan Pe Dena">🏪 Dukan Pe Dena</button>
                    </div>
                  </div>
      
                  
                  <div className="upi-advance-box" id="upiAdvanceBox" hidden={true}>
                    <img src="assets/phonepe-qr.jpg" alt="PhonePe Scan and Pay QR - Jeeshan Ali" loading="lazy" />
                    <div className="upi-advance-info">
                      <strong>PhonePe / GPay / Paytm Advance (Bulk Order ke liye)</strong>
                      <p id="upiBoxOwnerLine">Owner: <strong>Jeeshan Ali</strong> • No: <strong>+91 9798093596</strong></p>
                      <div className="upi-actions-inline">
                        <code id="upiBoxCode">Q607690620@ybl</code>
                        <button type="button" className="btn-mini-copy" id="copyOrderUpiBtn">Copy UPI</button>
                        <a href="upi://pay?pa=Q607690620@ybl&pn=Jeeshan%20Ali%20Pure%20Aqua&cu=INR" id="upiBoxPayLink" className="btn-mini-upi">Pay App Kholein</a>
                      </div>
                    </div>
                  </div>
      
                  <button type="submit" className="btn btn-whatsapp-cta btn-block btn-lg" id="submitOrderBtn">
                    💬 Order Slip Dekhein &amp; WhatsApp Bhejein
                  </button>
      
                  <div className="form-trust-lines">
                    <p>ℹ️ Naye customer ka order 10-second verification call ke baad hi dispatch hoga.</p>
                    <p>🛡️ 100% Saaf &amp; Hygienic Jar • Har Baar Naya Fresh Cap</p>
                  </div>
      
                  <div className="form-feedback" id="orderFeedback" role="status" aria-live="polite" hidden={true}></div>
      
                  <div className="wa-confirm-box" id="orderWhatsappBox" hidden={true}>
                    <p>Agar WhatsApp apne aap nahi khula, toh yahan tap karke turant bhejein:</p>
                    <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-block" id="orderWhatsappLink">
                      💬 WhatsApp par Jeeshan Ali ko Bhejein
                    </a>
                  </div>
                </form>
                </div>
              </div>
            </div>
          </section>
      
          
          <div className="section-wave-bridge wave-to-aqua" id="bulkSectionWave" aria-hidden="true">
            <svg className="section-wave-svg wave-drift-slow" viewBox="0 0 2880 80" preserveAspectRatio="none">
              <path d="M0,36 C240,70 480,6 720,36 C960,70 1200,6 1440,36 C1680,70 1920,6 2160,36 C2400,70 2640,6 2880,36 L2880,80 L0,80 Z" fill="rgba(14, 165, 233, 0.24)">
            </path></svg>
            <svg className="section-wave-svg wave-drift-fast" viewBox="0 0 2880 80" preserveAspectRatio="none">
              <path d="M0,48 C240,14 480,76 720,48 C960,14 1200,76 1440,48 C1680,14 1920,76 2160,48 C2400,14 2640,76 2880,48 L2880,80 L0,80 Z" fill="#e1f2fe">
            </path></svg>
          </div>
      
          
          <section className="section water-bg-section" id="bulk-calculator">
            <div className="container compact-container">
              <div className="card card-water-styled bulk-calc-card reveal-on-scroll">
                <div className="card-aqua-strip">
                  <span>🎉 Bulk Order Rate Calculator</span>
                  <span className="banner-chip" id="bulkStripBadge">100+ pe 10% OFF</span>
                </div>
                <div className="card-inner-pad">
                <p className="muted-text" id="bulkSubText" style={{ marginBottom: "10px" }}>100 ya usse zyada jar par apne aap <strong>10% OFF</strong> lag jayega.</p>
      
                <div className="bulk-calc-controls">
                  <div className="bulk-qty-head">
                    <label htmlFor="bulkCalcRange">Kitne Jar Chahiye? (20 – 500)</label>
                    <div className="bulk-num-wrap">
                      <input type="number" id="bulkCalcInput" min="20" max="500" defaultValue="100" aria-label="Kitne Jar Chahiye" />
                      <span>Jars</span>
                    </div>
                  </div>
      
                  <input type="range" id="bulkCalcRange" min="20" max="500" step="5" defaultValue="100" className="bulk-slider" />
                  <div className="bulk-range-scale">
                    <span>20</span>
                    <span id="bulkMinRangeLabel">100 (10% OFF)</span>
                    <span>250</span>
                    <span>500</span>
                  </div>
      
                  <div className="bulk-date-row">
                    <label htmlFor="bulkEventDate">Function ki Tareekh (Date):</label>
                    <input type="date" id="bulkEventDate" />
                  </div>
      
                  
                  <div className="guest-estimator-wrap">
                    <button type="button" className="guest-toggle-btn" id="toggleGuestEstimatorBtn" aria-expanded="false">
                      👥 Andaza nahi hai? Mehmanon ki ginti daalein <span className="guest-toggle-arrow">▾</span>
                    </button>
                    <div className="guest-estimator-panel" id="guestEstimatorPanel" hidden={true}>
                      <div className="guest-est-grid">
                        <div className="form-group">
                          <label htmlFor="guestCountInput">Kitne Mehmaan (Guests) Aayenge?</label>
                          <input type="number" id="guestCountInput" min="30" max="3000" step="10" defaultValue="200" placeholder="Jaise: 250" />
                        </div>
                        <div className="form-group">
                          <span className="field-label">Mausam Chunein:</span>
                          <div className="pill-group compact-pill-group">
                            <button type="button" className="choice-pill guest-season-pill active" data-season="garmi">☀️ Garmi</button>
                            <button type="button" className="choice-pill guest-season-pill" data-season="sardi">❄️ Sardi</button>
                          </div>
                        </div>
                      </div>
                      <p className="guest-est-result" id="guestCalcRecommendation">💡 200 mehmaanon (Garmi) ke liye approx 35 jars — slider set ho gaya!</p>
                    </div>
                  </div>
                </div>
      
                <div className="bulk-price-box">
                  <div className="bulk-price-row">
                    <span>Total Rate:</span>
                    <div className="bulk-price-numbers">
                      <s className="bulk-old-price" id="bulkOriginalPrice">₹2,000</s>
                      <strong className="bulk-final-price" id="bulkFinalPrice">₹1,800</strong>
                    </div>
                  </div>
                  <div className="bulk-discount-badge" id="bulkDiscountBadge">
                    🎉 10% Bulk Discount Applied! Aapne ₹200 bachaye!
                  </div>
                  <div className="bulk-discount-hint" id="bulkDiscountHint" hidden={true}>
                    100+ jars chunein — turant 10% OFF (₹18/jar) payein.
                  </div>
                </div>
      
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block" id="bulkSlipWaBtn">
                  💬 WhatsApp Pe Date &amp; Rate Confirm Karein
                </a>
                <p className="bulk-advance-note">⚠️ Shaadi/Party ki pakki booking sirf Advance (UPI/Cash) ke baad hi confirm hogi.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Book for Parents (Monthly Plan) */}
          <section className="section parents-plan-section" id="parents-plan">
            <div className="container compact-container">
              <div className="card card-water-styled reveal-on-scroll">
                <div className="card-aqua-strip">
                  <span>🏡 Book for Parents (Monthly Plan)</span>
                  <span className="banner-chip">City se Ghar Booking</span>
                </div>
                <div className="card-inner-pad">
                  <p className="muted-text" style={{ marginBottom: "14px" }}>
                    Shahar mein rehte hain? Apne mata-pita ke liye ghar/gaon mein regular 20L RO jar book karein — bina tension time par delivery.
                  </p>

                  <div className="parents-plan-grid">
                    <article className="parents-pkg-card">
                      <div className="parents-pkg-top">
                        <span className="parents-pkg-badge">Har 2 Din Mein 1 Jar</span>
                        <strong className="parents-pkg-price" id="parentsPlan15Price">₹300 <span>/ mahina</span></strong>
                      </div>
                      <h3>15 Jars / Month</h3>
                      <p>Chhote parivar ya 2–3 logon ke ghar ke liye best monthly water plan.</p>
                      <button type="button" className="btn btn-outline btn-block btn-sm parents-book-btn" data-parents-plan="15">
                        🏡 Book 15 Jars Plan →
                      </button>
                    </article>

                    <article className="parents-pkg-card is-popular">
                      <div className="parents-pkg-top">
                        <span className="parents-pkg-badge is-blue">Rozana 1 Fresh Jar</span>
                        <strong className="parents-pkg-price" id="parentsPlan30Price">₹600 <span>/ mahina</span></strong>
                      </div>
                      <h3>30 Jars / Month</h3>
                      <p>Daily 20L RO jar supply — aap bahar se UPI advance pay karein, hum roz pahunchayenge.</p>
                      <button type="button" className="btn btn-primary btn-block btn-sm parents-book-btn" data-parents-plan="30">
                        💧 Book 30 Jars Plan →
                      </button>
                    </article>
                  </div>
                </div>
              </div>
            </div>
          </section>
      
          
          <div className="section-wave-bridge wave-to-alt" id="tempoSectionWave" aria-hidden="true">
            <svg className="section-wave-svg wave-drift-fast" viewBox="0 0 2880 80" preserveAspectRatio="none">
              <path d="M0,34 C240,70 480,10 720,34 C960,70 1200,10 1440,34 C1680,70 1920,10 2160,34 C2400,70 2640,10 2880,34 L2880,80 L0,80 Z" fill="rgba(56, 189, 248, 0.25)">
            </path></svg>
            <svg className="section-wave-svg wave-drift-slow" viewBox="0 0 2880 80" preserveAspectRatio="none">
              <path d="M0,48 C240,16 480,74 720,48 C960,16 1200,74 1440,48 C1680,16 1920,74 2160,48 C2400,16 2640,74 2880,48 L2880,80 L0,80 Z" fill="#e7f4fd">
            </path></svg>
          </div>
      
          
          <section className="section water-bg-alt" id="tempo-route">
            <div className="container compact-container">
              <div className="purity-guarantees-strip reveal-on-scroll" aria-label="Pure Aqua Quality Highlights">
                <span className="purity-chip">❄️ Chilled &amp; Normal Jar</span>
                <span className="purity-chip">🛡️ Hygienic Sealed Cap</span>
                <span className="purity-chip">⚡ Fast 30–45 Min Tempo</span>
              </div>
              <div className="card card-water-styled reveal-on-scroll">
                <div className="card-aqua-strip">
                  <span>🚚 Tempo Route &amp; Timing</span>
                  <span className="banner-chip">Balidih Rozana Service</span>
                </div>
                <div className="card-inner-pad">
                <p className="muted-text">Balidih mein subah aur shaam delivery ka samay:</p>
      
                <div className="route-table-wrap">
                  <table className="route-table">
                    <thead>
                      <tr>
                        <th>Area / Mohalla</th>
                        <th>Subah</th>
                        <th>Shaam</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>Balidih Basti &amp; Main Road</strong></td>
                        <td>6:30 – 8:00 AM</td>
                        <td>4:30 – 6:00 PM</td>
                      </tr>
                      <tr>
                        <td><strong>Railway Colony &amp; Station Rd</strong></td>
                        <td>8:00 – 9:15 AM</td>
                        <td>6:00 – 7:15 PM</td>
                      </tr>
                      <tr>
                        <td><strong>Kurmidih, Gorabali &amp; Kundori</strong></td>
                        <td>7:30 – 9:30 AM</td>
                        <td>5:30 – 7:45 PM</td>
                      </tr>
                      <tr>
                        <td><strong>BIADA Area &amp; Dukaan</strong></td>
                        <td>9:15 – 10:30 AM</td>
                        <td>7:15 – 8:30 PM</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      
        
        <footer className="site-footer" id="footer-contact">
          
          <div className="footer-wave-divider" aria-hidden="true">
            <svg viewBox="0 0 1440 110" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M0,44 C240,104 480,4 720,48 C960,92 1200,14 1440,56 L1440,110 L0,110 Z" fill="rgba(56, 189, 248, 0.28)">
              <path d="M0,62 C280,12 560,102 840,52 C1100,8 1280,74 1440,36 L1440,110 L0,110 Z" fill="rgba(14, 165, 233, 0.42)">
              <path d="M0,74 C220,30 460,96 740,62 C1020,28 1240,86 1440,48 L1440,110 L0,110 Z" fill="#0c4a6e">
            </path></path></path></svg>
          </div>
      
          <div className="footer-ocean-body">
            <div className="container footer-wide-container">
              
              <div className="footer-help-glass reveal-on-scroll">
                <div className="footer-help-copy">
                  <span className="footer-help-tag">💧 Instant Support • Balidih</span>
                  <h3 id="footerHelpHeading">Jaldi Paani Chahiye ya Koi Sawaal Hai?</h3>
                </div>
                <a href="tel:+919798093596" id="footerQuickCallBtn" className="btn-footer-call-glow">
                  📞 Jeeshan Ali ko Call Karein
                </a>
              </div>
      
              
              <div className="footer-accordions reveal-on-scroll" id="footerAccordions">
                <div className="footer-acc-item is-open">
                  <button type="button" className="footer-acc-trigger" aria-expanded="true" aria-controls="footerAccServices">
                    <span className="footer-acc-title">💧 Hamari Services</span>
                    <span className="footer-acc-icon" aria-hidden="true">−</span>
                  </button>
                  <div className="footer-acc-panel" id="footerAccServices">
                    <div className="footer-acc-content">
                      <ul className="footer-acc-list">
                        <li id="footerServicePlant"><strong>₹10 Plant Pickup</strong> — Plant se khud 20L jar le jayein</li>
                        <li id="footerServiceDelivery"><strong>₹20 Home Delivery</strong> — Ghar ke gate tak Tempo se delivery</li>
                        <li id="footerServiceBulk"><strong>Party &amp; Function Bulk Order</strong> — 100+ Jars pe <strong>10% OFF</strong> (₹18/jar)</li>
                        <li><strong>Monthly Khata</strong> — Rozana customers ke liye aasan hisaab</li>
                      </ul>
                    </div>
                  </div>
                </div>
      
                <div className="footer-acc-item">
                  <button type="button" className="footer-acc-trigger" aria-expanded="false" aria-controls="footerAccAreas">
                    <span className="footer-acc-title">🚚 Delivery Areas</span>
                    <span className="footer-acc-icon" aria-hidden="true">+</span>
                  </button>
                  <div className="footer-acc-panel" id="footerAccAreas">
                    <div className="footer-acc-content">
                      <p id="footerAccAreasText">
                        <strong>Balidih Basti, Main Road, Railway Colony &amp; Nearby Areas</strong> — Kurmidih, Gorabali, Kundori aur BIADA Area mein rozana Tempo rounds.
                      </p>
                    </div>
                  </div>
                </div>
      
                <div className="footer-acc-item">
                  <button type="button" className="footer-acc-trigger" aria-expanded="false" aria-controls="footerAccPlant">
                    <span className="footer-acc-title">📍 Plant Address &amp; Timing</span>
                    <span className="footer-acc-icon" aria-hidden="true">+</span>
                  </button>
                  <div className="footer-acc-panel" id="footerAccPlant">
                    <div className="footer-acc-content">
                      <p id="footerAccPlantText">
                        <strong>Pure Aqua RO Plant, Balidih</strong> (Near Balidih Railway Crossing, Main Road, Bokaro 827014) | <strong>Morning &amp; Evening Delivery Rounds</strong> (Plant khula: 6:00 AM – 11:00 PM)
                      </p>
                      <p className="footer-acc-phone">
                        Direct Call: <a href="tel:+919798093596" id="footerDirectCallLink">+91 9798093596</a>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
      
              
              <div className="footer-payments reveal-on-scroll" aria-label="Accepted Payment Methods">
                <span className="footer-payments-label">We Accept:</span>
                <div className="footer-payment-badges">
                  <span className="payment-pill pay-phonepe">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="11" fill="#5F259F">
                      <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800" fontFamily="sans-serif">पे</text>
                    </circle></svg>
                    <span>PhonePe</span>
                  </span>
      
                  <span className="payment-pill pay-paytm">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2" y="5" width="20" height="14" rx="3.5" fill="#002970">
                      <path d="M2 13.5 C7 10 15 10 22 13.5 L22 15.5 C22 17.4 20.4 19 18.5 19 L5.5 19 C3.6 19 2 17.4 2 15.5 Z" fill="#00BAF2">
                      <circle cx="17.5" cy="9.5" r="1.4" fill="#FFFFFF">
                    </circle></path></rect></svg>
                    <span><b className="paytm-pay">Pay</b><b className="paytm-tm">tm</b></span>
                  </span>
      
                  <span className="payment-pill pay-gpay">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.4z" fill="#4285F4">
                      <path d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.6C4.6 19.8 8 22 12 22z" fill="#34A853">
                      <path d="M6.2 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H2.9C2.3 8.9 2 10.4 2 12s.3 3.1.9 4.4l3.3-2.6z" fill="#FBBC05">
                      <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.6l3.3 2.6c.8-2.5 3.1-4.3 5.8-4.3z" fill="#EA4335">
                    </path></path></path></path></svg>
                    <span>GPay</span>
                  </span>
      
                  <span className="payment-pill pay-upi">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <polygon points="4,4 14,12 4,20 7.5,12" fill="#F37021">
                      <polygon points="10,4 20,12 10,20 13.5,12" fill="#0B8043">
                    </polygon></polygon></svg>
                    <span>Any UPI</span>
                  </span>
      
                  <span className="payment-pill pay-cash">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2" y="5" width="20" height="14" rx="2.8" fill="#16A34A">
                      <rect x="4" y="7" width="16" height="10" rx="1.6" fill="none" stroke="#DCFCE7" strokeWidth="1.2">
                      <text x="12" y="15.3" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">₹</text>
                    </rect></rect></svg>
                    <span>Cash</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
      
          
          <div className="footer-copyright-bar">
            <div className="container">
              <a className="copyright-sub" href="/admin">Owner admin panel</a>
              <p className="copyright-main" id="secretCopyrightTrigger">© 2026 Pure Aqua Balidih. All Rights Reserved.</p>
              <p className="copyright-sub">💧 Saaf Paani, Sahi Daam — Proudly Serving Balidih</p>
            </div>
          </div>
        </footer>
      
        
        <div className="floating-fab-stack" aria-label="Direct Call, Voice Order aur WhatsApp">
          <button type="button" id="fabVoiceBtn" className="fab-btn fab-voice" aria-label="Bol kar Order karein">
            <span>🎤</span>
            <span>Bol kar Order</span>
          </button>
          <a href="tel:+919798093596" id="fabCallBtn" className="fab-btn fab-call" aria-label="Jeeshan Ali ko Call karein">
            <span>📞</span>
            <span>Call Now</span>
          </a>
          <a href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20mangwana%20hai." id="fabWaBtn" target="_blank" rel="noopener noreferrer" className="fab-btn fab-wa" aria-label="WhatsApp par message karein">
            <span>💬</span>
            <span>WhatsApp</span>
          </a>
        </div>
      
        
        <div className="toast-stack" id="toastStack" aria-live="assertive"></div>
      
        
        <div className="modal-backdrop" id="ownerPinBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-pin-lock" id="ownerPinModal" role="dialog" aria-modal="true" aria-labelledby="ownerPinTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow">PURE AQUA BALIDIH • PRIVATE ACCESS</span>
              <h3 id="ownerPinTitle">🔒 Owner Login</h3>
            </div>
            <button type="button" className="drawer-close" id="closeOwnerPinBtn" aria-label="Band karein">✕</button>
          </div>
          <form className="modal-body" id="ownerPinForm" noValidate={true}>
            <p className="muted-text" style={{ margin: "0 0 12px" }}>Live Control &amp; Khata kholne ke liye apna 4-digit PIN daalein:</p>
            <div className="form-group">
              <label htmlFor="ownerPinInput">4-Digit Owner PIN *</label>
              <input type="password" id="ownerPinInput" className="pin-input-box" inputMode="numeric" maxLength="4" pattern="[0-9]{4}" placeholder="••••" autoComplete="off" required={true} />
            </div>
            <div className="form-feedback error" id="ownerPinError" role="alert" hidden={true}></div>
            <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: "14px" }}>🔓 Unlock Owner Panel</button>
          </form>
        </div>
      
        
        <div className="drawer-backdrop" id="ownerDrawerBackdrop" hidden={true}></div>
        <aside className="owner-drawer" id="ownerDrawer" role="dialog" aria-modal="true" aria-labelledby="ownerDrawerTitle" hidden={true}>
          <div className="drawer-header">
            <div>
              <span className="drawer-eyebrow">Owner: Jeeshan Ali • Pure Aqua Balidih</span>
              <h2 id="ownerDrawerTitle">Live Control &amp; Khata</h2>
            </div>
            <button type="button" className="drawer-close" id="closeOwnerDrawerBtn" aria-label="Band karein">✕</button>
          </div>
      
          <div className="drawer-tabs" role="tablist">
            <button type="button" className="drawer-tab active" data-tab="tempo" role="tab" aria-selected="true">
              📡 Live Control
            </button>
            <button type="button" className="drawer-tab" data-tab="alerts" role="tab" aria-selected="false">
              Orders <span className="tab-pill" id="tabAlertsCount">0</span>
            </button>
            <button type="button" className="drawer-tab" data-tab="khata" role="tab" aria-selected="false">
              Khata
            </button>
          </div>
      
          
          <div className="drawer-body" id="tempoTabPanel">
            <div className="tempo-control-card">
              <div className="firebase-conn-badge is-connected" id="firebaseConnBadge">🟢 Local Live Control Active (Instant Save)</div>
      
              <div className="field-label" style={{ marginTop: "12px" }}>Status Mode Chunein:</div>
              <div className="live-mode-toggle" role="tablist" aria-label="Live Status Mode">
                <button type="button" className="live-mode-btn active" id="liveModeAutoBtn" data-live-mode="auto" role="tab" aria-selected="true">
                  ⏱️ Auto Mode (IST Time)
                </button>
                <button type="button" className="live-mode-btn" id="liveModeManualBtn" data-live-mode="manual" role="tab" aria-selected="false">
                  ✏️ Manual Live Mode
                </button>
              </div>
      
              <div className="ist-auto-preview-box" id="istAutoPreviewBox">
                <strong>Auto IST Schedule:</strong>
                <p>7–11 AM: Morning Round • 4–8 PM: Evening Round • 9 PM–6 AM: Plant Closed</p>
                <small id="istCurrentPreviewText">Live preview loading...</small>
              </div>
      
              <div id="manualLiveControls" hidden={true}>
                <div className="tempo-presets-wrap" style={{ marginTop: "12px" }}>
                  <span className="field-label">Quick Presets (1 Tap):</span>
                  <div className="pill-group">
                    <button type="button" className="choice-pill tempo-preset-btn" data-msg="🟢 Tempo Main Road pe hai">🟢 Tempo Main Road pe hai</button>
                    <button type="button" className="choice-pill tempo-preset-btn" data-msg="🟢 Railway Colony route pe hai">🟢 Railway Colony route pe hai</button>
                    <button type="button" className="choice-pill tempo-preset-btn" data-msg="🔴 Aaj Plant Band Hai">🔴 Aaj Plant Band Hai</button>
                  </div>
                </div>
      
                <div className="form-group" style={{ margin: "12px 0" }}>
                  <label htmlFor="ownerTempoInput">Custom Live Message:</label>
                  <input type="text" id="ownerTempoInput" placeholder="Jaise: 🟢 Tempo Kurmidih route pe hai" />
                </div>
              </div>
      
              <div className="form-group" style={{ margin: "12px 0 14px" }}>
                <label htmlFor="ownerTdsInput">Aaj ka TDS Number (Hero &amp; Lab Report):</label>
                <input type="number" id="ownerTdsInput" min="10" max="500" defaultValue="78" placeholder="78" />
              </div>
      
              <div className="tempo-control-actions">
                <button type="button" className="btn btn-whatsapp-cta btn-block" id="saveTempoStatusBtn">🚀 Save &amp; Update Live</button>
              </div>
      
              <div className="form-feedback" id="tempoControlFeedback" role="status" aria-live="polite" hidden={true}></div>
            </div>
          </div>
      
          <div className="drawer-body" id="alertsTabPanel" hidden={true}>
            <div className="alert-filters">
              <button type="button" className="filter-chip active" data-filter="all">Sabhi</button>
              <button type="button" className="filter-chip" data-filter="pending_call">Call Baaki</button>
              <button type="button" className="filter-chip" data-filter="ready_tempo">Tempo Ready</button>
              <button type="button" className="filter-chip" data-filter="delivered">Delivered</button>
            </div>
            <div className="orders-feed" id="ownerOrdersFeed"></div>
          </div>
      
          <div className="drawer-body" id="khataTabPanel" hidden={true}>
            <div className="khata-summary-grid">
              <div className="khata-stat"><span>Aaj ke Jars</span><strong id="khataTotalJars">0</strong></div>
              <div className="khata-stat"><span>Aaj ki Kamai</span><strong id="khataTotalRevenue">₹0</strong></div>
              <div className="khata-stat"><span>Delivery Jars</span><strong id="khataDeliveryJars">0</strong></div>
              <div className="khata-stat"><span>Pickup Jars</span><strong id="khataPickupJars">0</strong></div>
            </div>
      
            <div className="khata-section-head">
              <h3>Aaj ka Ledger</h3>
            </div>
      
            <div className="khata-table-wrap">
              <table className="khata-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>Jars</th>
                    <th>Bill</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody id="khataTableBody"></tbody>
              </table>
            </div>
          </div>
        </aside>
      
        
        <div className="modal-backdrop" id="labModalBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-lab-cert" id="labReportModal" role="dialog" aria-modal="true" aria-labelledby="labModalTitle" hidden={true}>
          <div className="lab-cert-header">
            <div>
              <span className="lab-cert-eyebrow">CERTIFIED DRINKING WATER TEST REPORT • BIS IS 14543</span>
              <h3 id="labModalTitle">Pure Aqua RO Plant — Quality Certificate</h3>
            </div>
            <button type="button" className="drawer-close" id="closeLabModalBtn" aria-label="Band karein">✕</button>
          </div>
          <div className="modal-body">
            <div className="lab-cert-meta">
              <div><span>Lab Ref No.</span><strong>JH-BOK/PA-078</strong></div>
              <div><span>Test Date</span><strong id="labReportDate">Today</strong></div>
              <div><span>FSSAI Reg.</span><strong>21124056000842</strong></div>
              <div className="lab-stamp-wrap"><span className="lab-cert-stamp">✔ CERTIFIED SAFE</span></div>
            </div>
      
            <table className="lab-table">
              <thead>
                <tr>
                  <th>Test Parameter</th>
                  <th>Pure Aqua</th>
                  <th>BIS Limit</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Total Dissolved Solids (TDS)</td><td id="labModalTdsCell"><strong>78 ppm</strong></td><td>50 – 500 ppm</td><td className="status-pass">Optimal (Meetha)</td></tr>
                <tr><td>pH Level (25°C)</td><td><strong>7.4</strong></td><td>6.5 – 8.5</td><td className="status-pass">Balanced</td></tr>
                <tr><td>Turbidity (Saafpan)</td><td><strong>0.18 NTU</strong></td><td>Max 1.0 NTU</td><td className="status-pass">Crystal Clear</td></tr>
                <tr><td>Total Hardness (CaCO₃)</td><td><strong>32 mg/L</strong></td><td>Max 200 mg/L</td><td className="status-pass">Soft Water</td></tr>
                <tr><td>E. Coli &amp; Coliform Bacteria</td><td><strong>Absent / 100ml</strong></td><td>Absent</td><td className="status-pass">100% Hygienic</td></tr>
                <tr><td>Heavy Metals (Lead / Arsenic)</td><td><strong>Not Detected</strong></td><td>Nil</td><td className="status-pass">Pass • Safe</td></tr>
              </tbody>
            </table>
      
            <div className="lab-cert-footer">
              <div className="lab-sign-block">
                <strong>Quality Verified • Balidih RO Plant</strong>
                <small>Sample Source: Automated RO + UV + Mineralizer Bay (Near Balidih Rly Crossing)</small>
              </div>
              <button type="button" className="btn btn-primary btn-sm" id="closeLabModalOkBtn">Band Karein</button>
            </div>
          </div>
        </div>
      
        
        <div className="modal-backdrop" id="orderSlipBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-order-slip" id="orderSlipModal" role="dialog" aria-modal="true" aria-labelledby="orderSlipTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow">PURE AQUA BALIDIH • SECURE ORDER &amp; PAYMENT</span>
              <h3 id="orderSlipTitle">Order Summary <span className="slip-order-id" id="slipOrderIdBadge">#PA-000</span></h3>
            </div>
            <button type="button" className="drawer-close" id="closeOrderSlipBtn" aria-label="Band karein">✕</button>
          </div>

          <div className="modal-body slip-receipt-body">
            {/* State A: Order Summary & Pay/Confirm Choices */}
            <div id="slipSummaryView">
              <div className="slip-rows" id="orderSlipDetails"></div>
              <div className="slip-total-banner">
                <span>Total Payable</span>
                <strong id="slipTotalAmount">₹20</strong>
              </div>
              <div className="slip-modal-actions">
                <button type="button" className="btn btn-gateway-pay btn-block btn-lg" id="payOnlineGatewayBtn">
                  💳 Pay Online Now (Instant Verified UPI)
                </button>
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block" id="confirmSlipWaBtn">
                  💬 Cash / WhatsApp Pe Order Confirm Karein
                </a>
                <button type="button" className="btn btn-outline btn-block btn-sm" id="editOrderSlipBtn">
                  ✏️ Details Badlein
                </button>
              </div>
            </div>

            {/* State B: Secure Gateway Checkout Panel (Fallback UTR + Sandbox Test when Razorpay keys pending) */}
            <div id="slipGatewayView" hidden={true}>
              <div className="gateway-secure-badge" id="gatewayModeBadge">🔒 Pure Aqua Secure Payment Gateway</div>
              <div className="gateway-qr-box">
                <p className="gateway-qr-amount">Payable Amount: <strong id="gatewayPayAmount">₹20</strong></p>
                <img src="/assets/phonepe-qr.jpg" alt="PhonePe QR Scanner" className="gateway-qr-img" />
                <a href="#" className="btn btn-primary btn-sm" id="gatewayUpiAppLink">📱 PhonePe / GPay / Paytm App Kholein</a>
              </div>

              <div className="gateway-utr-box">
                <label htmlFor="gatewayUtrInput">Payment karne ke baad <strong>12-digit UTR / Ref Number</strong> daalein:</label>
                <div className="gateway-utr-row">
                  <input type="text" id="gatewayUtrInput" inputMode="numeric" maxLength="12" placeholder="12-digit UTR (e.g. 432198765432)" />
                  <button type="button" className="btn btn-whatsapp-cta btn-sm" id="verifyUtrBtn">✓ Verify UTR</button>
                </div>
                <p className="form-feedback error" id="gatewayErrorBox" hidden={true}></p>
              </div>

              <div className="gateway-demo-box" id="gatewayDemoTestBox" hidden={true}>
                <small>Testing on localhost? Instant gateway verification test karein:</small>
                <button type="button" className="btn btn-gateway-demo btn-block btn-sm" id="demoGatewayPayBtn">
                  🧪 Simulate Verified Gateway Payment (Test Mode)
                </button>
              </div>

              <button type="button" className="btn btn-outline btn-block btn-sm" id="backToSlipSummaryBtn" style={{ marginTop: "10px" }}>
                ← Wapas Order Summary Par
              </button>
            </div>

            {/* State C: Payment Verified & Success Receipt */}
            <div id="slipPaidSuccessView" hidden={true}>
              <div className="paid-success-hero" id="paidReceiptBanner">
                <span className="paid-check-circle">✓</span>
                <h4 id="paidReceiptTitle">Payment Successful &amp; Verified!</h4>
                <p id="paidReceiptSubtitle">Aapka order aur payment confirm ho chuka hai.</p>
              </div>
              <div className="slip-rows" id="paidReceiptRows"></div>
              <div className="slip-modal-actions">
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block" id="paidReceiptWaLink">
                  💬 Verified Paid Receipt WhatsApp Pe Bhejein
                </a>
                <div className="gateway-receipt-btn-row">
                  <button type="button" className="btn btn-outline btn-sm" id="printPaidReceiptBtn">🖨️ Print Receipt</button>
                  <button type="button" className="btn btn-primary btn-sm" id="donePaidReceiptBtn">✓ Done</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Book for Parents Monthly Plan Modal */}
        <div className="modal-backdrop" id="parentsPlanBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-parents-plan" id="parentsPlanModal" role="dialog" aria-modal="true" aria-labelledby="parentsPlanTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow">PURE AQUA BALIDIH • PARENTS MONTHLY PLAN</span>
              <h3 id="parentsPlanTitle">🏡 Parents Ke Liye Book Karein</h3>
            </div>
            <button type="button" className="drawer-close" id="closeParentsPlanBtn" aria-label="Band karein">✕</button>
          </div>

          <div className="modal-body" style={{ padding: "16px 18px 20px" }}>
            <div id="parentsPlanFormView">
              <div className="parents-modal-pkg-row" role="group" aria-label="Monthly Package Chunein">
                <button type="button" className="choice-pill active" data-modal-pkg="15" id="parentsPkg15Btn">
                  15 Jars / Month (₹300)
                </button>
                <button type="button" className="choice-pill" data-modal-pkg="30" id="parentsPkg30Btn">
                  30 Jars / Month (₹600)
                </button>
              </div>

              <form id="parentsPlanForm" className="clean-form" style={{ marginTop: "12px" }} noValidate={true}>
                <div className="form-group">
                  <label htmlFor="parentName">Parent&apos;s Name (Mata / Pita ka Naam) *</label>
                  <input type="text" id="parentName" placeholder="Jaise: Ramashish Singh" required={true} />
                </div>
                <div className="form-group">
                  <label htmlFor="parentAddress">Village / Address (Balidih / Gaon ka Pata) *</label>
                  <input type="text" id="parentAddress" placeholder="Jaise: Balidih Basti, Near Shiv Mandir" required={true} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="parentPhone">Phone (Parent / Ghar ka Mobile) *</label>
                    <input type="tel" id="parentPhone" maxLength={14} placeholder="10-digit mobile number" required={true} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="payerName">Payer&apos;s Name (Aapka Naam) *</label>
                    <input type="text" id="payerName" placeholder="Jaise: Rahul (Delhi se)" required={true} />
                  </div>
                </div>

                <p className="form-feedback error" id="parentsPlanError" role="alert" hidden={true}></p>

                <button type="submit" className="btn btn-primary btn-block" id="submitParentsPlanBtn" style={{ marginTop: "12px" }}>
                  ✓ Save &amp; Proceed to Advance UPI / WhatsApp
                </button>
              </form>
            </div>

            <div id="parentsPlanConfirmView" hidden={true}>
              <div className="paid-success-hero">
                <span className="paid-check-circle">✓</span>
                <h4>Parents Plan Saved! (<span id="parentsPlanSavedId">#PP-101</span>)</h4>
                <p id="parentsPlanConfirmSummary">Aapka monthly plan Firebase mein save ho gaya hai.</p>
              </div>
              <div className="slip-modal-actions" style={{ marginTop: "14px" }}>
                <a href="#" className="btn btn-gateway-pay btn-block" id="parentsUpiPayLink">
                  💳 Pay Advance via UPI App
                </a>
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block" id="parentsWaConfirmLink">
                  💬 WhatsApp Pe Advance Confirmation Bhejein
                </a>
                <button type="button" className="btn btn-outline btn-block btn-sm" id="doneParentsPlanBtn">
                  ✓ Done
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Voice Order Modal */}
        <div className="modal-backdrop" id="voiceOrderBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-voice-order" id="voiceOrderModal" role="dialog" aria-modal="true" aria-labelledby="voiceOrderTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow">PURE AQUA BALIDIH • 1-TAP VOICE BOOKING</span>
              <h3 id="voiceOrderTitle">🎤 Bol kar Order karein</h3>
            </div>
            <button type="button" className="drawer-close" id="closeVoiceOrderBtn" aria-label="Voice Order band karein">✕</button>
          </div>

          <div className="modal-body voice-modal-body">
            {/* Language Toggle Pill */}
            <div className="voice-lang-bar" id="voiceLangBar">
              <span className="voice-lang-label">Bhasha (Language):</span>
              <div className="voice-lang-pills" role="group" aria-label="Voice recognition language">
                <button type="button" className="voice-lang-pill active" data-voice-lang="hi-IN" id="voiceLangHiBtn" aria-pressed="true">
                  🇮🇳 Hindi / Hinglish
                </button>
                <button type="button" className="voice-lang-pill" data-voice-lang="en-IN" id="voiceLangEnBtn" aria-pressed="false">
                  🔤 English
                </button>
              </div>
            </div>

            {/* State: Unsupported Browser or Insecure Origin Fallback */}
            <div className="voice-state-box voice-unsupported-box" id="voiceUnsupportedBox" hidden={true}>
              <div className="voice-fallback-icon" aria-hidden="true">💬</div>
              <h4 id="voiceUnsupportedTitle">Direct WhatsApp se Voice Order Bhejein</h4>
              <p id="voiceUnsupportedDesc">
                Aapka browser direct mic speech support nahi karta — neeche button dabayein aur seedhe WhatsApp par voice note ya message bhej dein!
              </p>
              <a
                href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20order%20karna%20hai."
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp-cta btn-block"
                id="voiceFallbackWaBtn"
              >
                💬 Direct WhatsApp pe Voice Note bhejein
              </a>
            </div>

            {/* State: Idle */}
            <div className="voice-state-box voice-idle-box" id="voiceIdleBox">
              <p className="voice-guide-text">
                Bolein: <strong>&quot;Mujhe 2 jar chahiye Balidih Main Road par&quot;</strong> ya <strong>&quot;Do jar bhej do&quot;</strong>
              </p>
              <button type="button" className="voice-mic-hero-btn" id="voiceStartBtn">
                <span className="voice-mic-circle" aria-hidden="true">🎤</span>
                <span className="voice-mic-btn-label">Mic Dabayein aur Bolein</span>
              </button>
              <span className="voice-secure-note" id="voiceEnvNote">Hindi, Hinglish &amp; English accent supported</span>
            </div>

            {/* State: Listening */}
            <div className="voice-state-box voice-listening-box" id="voiceListeningBox" hidden={true}>
              <div className="voice-pulse-stage" aria-hidden="true">
                <span className="voice-pulse-ring"></span>
                <span className="voice-pulse-ring delay"></span>
                <span className="voice-pulse-core">🎤</span>
              </div>
              <p className="voice-listening-title">
                <span className="voice-live-dot" aria-hidden="true"></span>
                Sun raha hoon... boliye
              </p>
              <div className="voice-live-transcript" id="voiceLivePreview" aria-live="polite">
                Aapki aawaz sunte hi yahan likha jayega...
              </div>
              <button type="button" className="btn voice-stop-btn" id="voiceStopBtn">
                ⏹ Stop karein
              </button>
            </div>

            {/* State: Error & Recovery */}
            <div className="voice-state-box voice-error-box" id="voiceErrorBox" role="alert" hidden={true}>
              <p className="voice-error-msg" id="voiceErrorText">Mic permission allow karein browser settings se.</p>
              <div className="voice-error-actions">
                <button type="button" className="btn btn-primary btn-sm" id="voiceRetryBtn">
                  🔄 Dobara Bolein (Retry)
                </button>
                <a
                  href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20order%20karna%20hai."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp-cta btn-sm"
                  id="voiceErrorWaLink"
                >
                  💬 Direct WhatsApp pe Voice Note bhejein
                </a>
              </div>
            </div>

            {/* State: Transcript Ready */}
            <div className="voice-state-box voice-result-box" id="voiceResultBox" hidden={true}>
              <label htmlFor="voiceTranscriptInput" className="voice-edit-label">
                Aapka Order (koi shabd badalna ho toh edit karein):
              </label>
              <textarea
                id="voiceTranscriptInput"
                className="voice-transcript-textarea"
                rows={3}
                placeholder="Yahan aapka bola hua order dikhega..."
              ></textarea>

              <div className="voice-jar-detected-pill" id="voiceJarHighlight" hidden={true}>
                <span id="voiceJarHighlightText">💧 2 Jars detected</span>
                <button type="button" className="voice-fill-form-btn" id="voiceFillFormBtn">
                  ↓ Form mein bharein
                </button>
              </div>

              <div className="voice-result-actions">
                <a
                  href="#"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp-cta btn-block"
                  id="voiceConfirmWaBtn"
                >
                  💬 Confirm &amp; Send on WhatsApp
                </a>
                <button type="button" className="btn btn-outline btn-block btn-sm" id="voiceReRecordBtn">
                  🎤 Dobara Bolein
                </button>
              </div>
            </div>
          </div>
        </div>
      
        
      
    </div>
  );
}
