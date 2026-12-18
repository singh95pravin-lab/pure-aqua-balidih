export default function HeroAndRates() {
  return (
    <>
          <section className="hero-section" id="rates">
            
            <div className="hero-bubbles-layer" aria-hidden="true">
              <span className="hero-bubble hb1"></span>
              <span className="hero-bubble hb3"></span>
              <span className="hero-bubble hb5"></span>
              <span className="hero-bubble hb7"></span>
              <span className="hero-bubble hb9"></span>
              <span className="hero-bubble hb11"></span>
            </div>
      
            <div className="container hero-container">
              <div className="hero-top-grid">
                <div className="hero-header hero-left-col">
                  <div className="trust-badge">
                    <span id="heroTdsText">💧 Aaj ka TDS: 78 (Meetha Paani) • UV Pure • Sealed Jar</span>
                    <button type="button" className="trust-lab-link" id="openLabReportBtn" data-i18n="open_lab_report">Lab Report</button>
                  </div>

                  {/* Admin-Controlled Hero Festival / Offer Strip */}
                  <div className="hero-offer-banner" id="heroOfferBanner" hidden={true}>
                    <span className="hero-offer-tag" id="heroOfferTag">🪔 DIWALI OFFER</span>
                    <span className="hero-offer-msg" id="heroOfferText">Diwali Special: 100+ Jars booking par extra chhoot &amp; muft delivery!</span>
                  </div>
      
                  <div className="hero-headline-clean">
                    <h1 className="hero-slogan-text" id="heroSloganText">Saaf Paani, Sahi Daam — Pure Aqua Balidih ka Naam!</h1>
                  </div>
      
                  <div className="dashed-location-badge" id="heroLocationBadgeText">
                    📍 Currently Serving in Balidih &amp; Nearby Areas
                  </div>
      
                  <p className="hero-sub" id="heroSubText">
                    Balidih ke ghar, dukaan aur har tarah ke party-function ke liye rozana fresh aur shuddh 20L RO jar — seedhe plant se bharwayein ya Tempo se ghar mangwayein.
                  </p>
      
                  
                  <div className="hero-cta-row">
                    <a href="tel:+919798093596" id="heroCallBtn" className="btn-pill btn-pill-call" data-i18n="hero_call_btn">
                      📞 ORDER ON CALL
                    </a>
                    <a href="#order" className="btn-pill btn-pill-order" id="heroOrderNowBtn" data-i18n="hero_order_btn">
                      💧 ORDER NOW
                    </a>
                  </div>
                </div>
      
                
                <div className="hero-video-col" id="heroVideoCol">
                  <div className="hero-video-card" id="purifyVideoCard">
                    <div className="video-top-overlay">
                      <span className="video-live-pill"><span className="v-dot"></span> <span data-i18n="video_live_pill">Order → Delivery Live</span></span>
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
                    <span className="rate-chip chip-teal" data-i18n="chip_pickup">🏭 Plant Pickup</span>
                    <div className="rate-price price-teal" id="rateCardPlantPrice">₹10 <span>/ jar</span></div>
                  </div>
                  <div className="slide-product-row">
                    <img src="assets/hero-plant.webp" alt="Pure Aqua Plant Counter Balidih" className="slide-thumb" loading="lazy" />
                    <div>
                      <h2 className="rate-title-teal" data-i18n="rate_pickup_title">Plant se Khud Le Jayein</h2>
                      <p data-i18n="rate_pickup_desc">Apna khali jar lekar subah 6 AM se raat 11 PM tak plant aayein. Koi booking nahi chahiye.</p>
                    </div>
                  </div>
                  <a href="#footer-contact" className="rate-action action-teal" data-i18n="rate_pickup_cta">Plant ka Pata Dekhein →</a>
                </article>
      
                <article className="rate-card rate-card-featured glass-product-card">
                  <div className="rate-top">
                    <span className="rate-chip chip-blue" data-i18n="chip_delivery">🚚 Home Delivery</span>
                    <div className="rate-price price-blue" id="rateCardDeliveryPrice">₹20 <span>/ jar</span></div>
                  </div>
                  <div className="slide-product-row">
                    <img src="assets/hero-chilled-jars.webp" alt="20L Doorstep Tempo Delivery" className="slide-thumb" loading="lazy" />
                    <div>
                      <h2 className="rate-title-blue" data-i18n="rate_delivery_title">Ghar Pe Delivery</h2>
                      <p data-i18n="rate_delivery_desc">Tempo chhoot gaya ya aaj jar chahiye? 10 second mein form bharein, gaadi gate pe aayegi.</p>
                    </div>
                  </div>
                  <button type="button" className="rate-action rate-action-btn action-blue" data-pick-mode="delivery" data-i18n="rate_delivery_cta">Abhi Order Karein →</button>
                </article>
      
                <article className="rate-card rate-card-bulk glass-product-card">
                  <div className="rate-top">
                    <span className="rate-chip chip-indigo" id="rateCardBulkChip">🎉 10% OFF • Bulk Order</span>
                    <div className="rate-price price-indigo" id="rateCardBulkPrice">₹18 <span>/ jar*</span></div>
                  </div>
                  <div className="slide-product-row">
                    <img src="assets/event-wedding.webp" alt="Party aur Function Bulk Jars" className="slide-thumb" loading="lazy" />
                    <div>
                      <h2 className="rate-title-indigo" data-i18n="rate_bulk_title">Party &amp; Function Bulk</h2>
                      <p id="rateCardBulkDesc" data-i18n="rate_bulk_desc">Party, Puja, Bhandara, Office ya kisi bhi Function ke liye 100+ Jars par automatic 10% OFF.</p>
                    </div>
                  </div>
                  <button type="button" className="rate-action rate-action-btn action-indigo" data-pick-mode="bulk" data-i18n="rate_bulk_cta">Bulk Booking Karein →</button>
                </article>
              </div>
      
              <p className="rate-footnote" id="rateFootnoteLine">
                *100 se kam bulk jars ka rate ₹20/jar rahega. Raat 11 PM ke baad emergency (50+ jars) ke liye seedhe <a href="tel:+919798093596" id="rateFootnoteEmergencyPhone">+91 9798093596</a> par call karein.
              </p>
            </div>
      
            
            <div className="hero-waves-wrap" aria-hidden="true">
              <svg className="wave-layer wave-back" viewBox="0 0 2880 110" preserveAspectRatio="none">
                <path d="M0,48 C240,5 480,92 720,48 C960,5 1200,92 1440,48 C1680,5 1920,92 2160,48 C2400,5 2640,92 2880,48 L2880,110 L0,110 Z" fill="rgba(56, 189, 248, 0.42)" />
              </svg>
              <svg className="wave-layer wave-mid" viewBox="0 0 2880 110" preserveAspectRatio="none">
                <path d="M0,58 C240,95 480,18 720,58 C960,95 1200,18 1440,58 C1680,95 1920,18 2160,58 C2400,95 2640,18 2880,58 L2880,110 L0,110 Z" fill="rgba(125, 211, 252, 0.55)" />
              </svg>
              <svg className="wave-layer wave-front" viewBox="0 0 2880 110" preserveAspectRatio="none">
                <path d="M0,66 C240,34 480,98 720,66 C960,34 1200,98 1440,66 C1680,34 1920,98 2160,66 C2400,34 2640,98 2880,66 L2880,110 L0,110 Z" fill="#e8f4fd" />
              </svg>
            </div>
          </section>
      
    </>
  );
}
