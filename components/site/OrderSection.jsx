export default function OrderSection() {
  return (
    <>
          <section className="section booking-highlight-section" id="order">
            <div className="container compact-container">
              <div className="section-head reveal-on-scroll">
                <span className="highlight-kicker" data-i18n="order_kicker">⚡ 10 Second Mein Order • Sabse Aasan Booking</span>
                <h2 className="booking-wave-heading" id="bookingWaveTitle" data-i18n="order_heading">Ghar Baithe Paani Mangwayein</h2>
                <p data-i18n="order_sub">Naam, mobile aur area chunein — seedhe WhatsApp par order bhejein, Tempo aapke paas aa jayega.</p>
              </div>
      
              <div className="card order-card order-card-featured reveal-on-scroll">
                <div className="order-card-banner">
                  <span data-i18n="order_card_title">💧 20L Fresh RO Jar Booking</span>
                  <span className="banner-chip" data-i18n="order_card_chip">⚡ Fast Balidih Delivery</span>
                </div>
                <div className="order-card-body">
                
                <div className="repeat-order-banner" id="qrQuickOrderBanner" hidden={true} style={{ background: "linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%)", borderColor: "#7dd3fc" }}>
                  <div className="repeat-banner-text" id="qrQuickBannerText">💧 Welcome back!</div>
                  <button type="button" className="btn-repeat-order" id="qrQuickOrderBtn" style={{ background: "#0284c7" }} data-i18n="qr_quick_btn">💧 1 Jar Abhi Mangwayein</button>
                </div>

                <div className="repeat-order-banner" id="repeatOrderBanner" hidden={true}>
                  <div className="repeat-banner-text" id="repeatBannerText"></div>
                  <button type="button" className="btn-repeat-order" id="repeatOrderBtn" data-i18n="repeat_order_btn">1 Click mein Repeat Karein →</button>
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
                  <span className="voice-inline-hint" data-i18n="voice_hint">🎙️ Type karne ka mann nahi?</span>
                  <button type="button" className="btn-voice-inline" id="openVoiceOrderBtn">
                    <span className="voice-mic-dot" aria-hidden="true">🎤</span>
                    <span data-i18n="voice_btn">Bol kar Order karein</span>
                  </button>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
                  <button type="button" className="choice-pill" id="bookingTrackOrderBtn" style={{ fontSize: "0.8rem", padding: "6px 12px" }} data-i18n="booking_track_btn">
                    🚚 Apna Order Track Karein
                  </button>
                  <span
                    id="referralAppliedPill"
                    hidden={true}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "0.76rem",
                      fontWeight: 800,
                      padding: "5px 11px",
                      borderRadius: "999px",
                      background: "#ecfdf5",
                      color: "#065f46",
                      border: "1px solid #a7f3d0",
                    }}
                  >
                    🎁 Friend Referral Code Applied
                  </span>
                </div>
      
                <form id="orderForm" className="clean-form" noValidate={true}>
                  
                  <div className="hp-trap" aria-hidden="true">
                    <label htmlFor="websiteTrap">Leave empty</label>
                    <input type="text" id="websiteTrap" tabIndex="-1" autoComplete="off" />
                  </div>
      
                  
                  <div className="form-row" id="bulkEventFields" hidden={true}>
                    <div className="form-group">
                      <label htmlFor="eventType" data-i18n="lbl_event_type">Kya Function / Event Hai? *</label>
                      <select id="eventType">
                        <option value="Party / Family Function">Party / Family Function</option>
                        <option value="Puja / Bhandara / Samagam">Puja / Bhandara / Samagam</option>
                        <option value="Shaadi / Barat / Reception">Shaadi / Barat / Reception</option>
                        <option value="Office / School / Dukaan">Office / School / Dukaan</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="eventDate" data-i18n="lbl_event_date">Function ki Tareekh *</label>
                      <input type="date" id="eventDate" />
                    </div>
                  </div>
      
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="custName" data-i18n="lbl_name">Naam *</label>
                      <input type="text" id="custName" placeholder="Apna naam likhein (jaise: Amit Kumar)" data-i18n-placeholder="ph_name" required={true} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="custPhone" data-i18n="lbl_phone">Mobile Number *</label>
                      <input type="tel" id="custPhone" placeholder="10-digit WhatsApp number" data-i18n-placeholder="ph_phone" maxLength="14" required={true} />
                      <small className="field-hint" id="phoneHint" data-i18n="hint_phone">6, 7, 8 ya 9 se shuru hone wala 10-digit number</small>
                    </div>
                  </div>
      
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="custColony" data-i18n="lbl_area">Apna Area *</label>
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
                      <label htmlFor="jarQty" data-i18n="lbl_qty">Kitne Jar Chahiye?</label>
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
      
                        
                        <div className="jar-visualizer jar-pedestal-card" title="Jar quantity ke saath paani ka level badalta hai">
                          <span className="jar-pedestal-ripple" aria-hidden="true"></span>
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
                    <span className="field-label" data-i18n="lbl_loc_mode">Delivery Location Kaise Bhejna Hai?</span>
                    <div className="loc-tabs" role="tablist" aria-label="Location Mode">
                      <button type="button" className="loc-tab" id="locTabGps" data-loc-mode="gps" role="tab" aria-selected="false" data-i18n="loc_tab_gps">
                        📍 Abhi Yahin (Current GPS)
                      </button>
                      <button type="button" className="loc-tab active" id="locTabHome" data-loc-mode="home" role="tab" aria-selected="true" data-i18n="loc_tab_home">
                        🏠 Ghar / Kisi Aur Ke Liye
                      </button>
                    </div>
      
                    
                    <div className="loc-panel" id="locGpsPanel" hidden={true}>
                      <div className="gps-row">
                        <button type="button" className="btn btn-outline btn-sm" id="retryGpsBtn" data-i18n="retry_gps_btn">📍 Live GPS Dobara Pakdein</button>
                        <span className="gps-status" id="gpsStatusText" data-i18n="gps_checking">GPS location check ho raha hai...</span>
                      </div>
                      <div className="gps-feedback" id="gpsSuccessBox" hidden={true}>
                        <span data-i18n="gps_pin_ready">✅ Live Google Maps Pin Ready:</span> <a href="#" target="_blank" rel="noopener noreferrer" id="gpsMapPreviewLink" data-i18n="gps_map_link">Map Dekhein →</a>
                      </div>
                    </div>
      
                    
                    <div className="loc-panel" id="locHomePanel">
                      <div className="form-row">
                        <div className="form-group">
                          <label htmlFor="homeLandmarkInput" data-i18n="lbl_landmark">Ghar ka Pata / Landmark *</label>
                          <input type="text" id="homeLandmarkInput" placeholder="Jaise: Durga Mandir ke paas, H.No 14" data-i18n-placeholder="ph_landmark" />
                        </div>
                        <div className="form-group">
                          <label htmlFor="homeAltPhoneInput" data-i18n="lbl_alt_phone">Ghar pe maujood vyakti ka phone (Optional)</label>
                          <input type="tel" id="homeAltPhoneInput" placeholder="10-digit alt number (optional)" data-i18n-placeholder="ph_alt_phone" maxLength="14" />
                        </div>
                      </div>
                    </div>
                  </div>
      
                  
                  <div className="instruction-block">
                    <span className="field-label" data-i18n="lbl_payment_mode">Payment / Chhutta Mode:</span>
                    <div className="pill-group payment-mode-group" role="group" aria-label="Payment ya Chhutta">
                      <button type="button" className="choice-pill payment-mode-pill" data-payment="📱 UPI" data-i18n="pay_pill_upi">📱 UPI</button>
                      <button type="button" className="choice-pill payment-mode-pill active" data-payment="💵 Exact Cash" data-i18n="pay_pill_cash">💵 Exact Cash / Delivery pe UPI</button>
                      <button type="button" className="choice-pill payment-mode-pill" data-payment="💸 ₹500 Note (Chhutta)" data-i18n="pay_pill_500">💸 ₹500 Note (Chhutta)</button>
                    </div>
                  </div>
      
                  
                  <div className="instruction-block">
                    <span className="field-label" data-i18n="lbl_delivery_instr">Delivery ka Tareeka (Chunein):</span>
                    <div className="pill-group" role="group" aria-label="Delivery Instructions">
                      <button type="button" className="choice-pill instruction-pill active" data-instruction="📞 Aake Call Karna" data-i18n="instr_call">📞 Aake Call Karna</button>
                      <button type="button" className="choice-pill instruction-pill" data-instruction="🚪 Gate Pe Rakh Dena" data-i18n="instr_gate">🚪 Gate Pe Rakh Dena</button>
                      <button type="button" className="choice-pill instruction-pill" data-instruction="🏪 Dukan Pe Dena" data-i18n="instr_shop">🏪 Dukan Pe Dena</button>
                    </div>
                  </div>
      
                  
                  <div className="upi-advance-box" id="upiAdvanceBox" hidden={true}>
                    <img src="assets/phonepe-qr.jpg" alt="PhonePe Scan and Pay QR - Jeeshan Ali" loading="lazy" />
                    <div className="upi-advance-info">
                      <strong data-i18n="upi_adv_title">PhonePe / GPay / Paytm Advance (Bulk Order ke liye)</strong>
                      <p id="upiBoxOwnerLine">Owner: <strong>Jeeshan Ali</strong> • No: <strong>+91 9798093596</strong></p>
                      <div className="upi-actions-inline">
                        <code id="upiBoxCode">Q607690620@ybl</code>
                        <button type="button" className="btn-mini-copy" id="copyOrderUpiBtn" data-i18n="copy_upi_btn">Copy UPI</button>
                        <a href="upi://pay?pa=Q607690620@ybl&pn=Jeeshan%20Ali%20Pure%20Aqua&cu=INR" id="upiBoxPayLink" className="btn-mini-upi" data-i18n="open_pay_app_btn">Pay App Kholein</a>
                      </div>
                    </div>
                  </div>
      
                  <button type="submit" className="btn btn-whatsapp-cta btn-block btn-lg" id="submitOrderBtn" data-i18n="btn_submit_order">
                    💬 Order Slip Dekhein &amp; WhatsApp Bhejein
                  </button>
      
                  <div className="form-trust-lines">
                    <p data-i18n="trust_line_1">ℹ️ Naye customer ka order 10-second verification call ke baad hi dispatch hoga.</p>
                    <p data-i18n="trust_line_2">🛡️ 100% Saaf &amp; Hygienic Jar • Har Baar Naya Fresh Cap</p>
                  </div>
      
                  <div className="form-feedback" id="orderFeedback" role="status" aria-live="polite" hidden={true}></div>
      
                  <div className="wa-confirm-box" id="orderWhatsappBox" hidden={true}>
                    <p data-i18n="wa_fallback_msg">Agar WhatsApp apne aap nahi khula, toh yahan tap karke turant bhejein:</p>
                    <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-block" id="orderWhatsappLink" data-i18n="wa_fallback_btn">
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
              <path d="M0,36 C240,70 480,6 720,36 C960,70 1200,6 1440,36 C1680,70 1920,6 2160,36 C2400,70 2640,6 2880,36 L2880,80 L0,80 Z" fill="rgba(14, 165, 233, 0.24)" />
            </svg>
            <svg className="section-wave-svg wave-drift-fast" viewBox="0 0 2880 80" preserveAspectRatio="none">
              <path d="M0,48 C240,14 480,76 720,48 C960,14 1200,76 1440,48 C1680,14 1920,76 2160,48 C2400,14 2640,76 2880,48 L2880,80 L0,80 Z" fill="#e1f2fe" />
            </svg>
          </div>
      
    </>
  );
}
