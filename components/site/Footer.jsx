import { Droplets, MessageCircle, Phone } from "lucide-react";

export default function Footer() {
  return (
    <>
        <footer className="site-footer" id="footer-contact">
          
          <div className="footer-wave-divider" aria-hidden="true">
            <svg viewBox="0 0 1440 110" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M0,44 C240,104 480,4 720,48 C960,92 1200,14 1440,56 L1440,110 L0,110 Z" fill="rgba(56, 189, 248, 0.28)" />
              <path d="M0,62 C280,12 560,102 840,52 C1100,8 1280,74 1440,36 L1440,110 L0,110 Z" fill="rgba(14, 165, 233, 0.42)" />
              <path d="M0,74 C220,30 460,96 740,62 C1020,28 1240,86 1440,48 L1440,110 L0,110 Z" fill="#0c4a6e" />
            </svg>
          </div>
      
          <div className="footer-ocean-body">
            <div className="container footer-wide-container">
              
              <div className="footer-help-glass reveal-on-scroll">
                <div className="footer-help-copy">
                  <span className="footer-help-tag" data-i18n="footer_tag">💧 Instant Support • Balidih</span>
                  <h3 id="footerHelpHeading" data-i18n="footer_help_title">Jaldi Paani Chahiye ya Koi Sawaal Hai?</h3>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                  <button type="button" id="pwaInstallBtn" className="btn btn-outline btn-sm" hidden={true} data-i18n="pwa_install">
                    📲 App Install Karein
                  </button>
                  <a href="tel:+919798093596" id="footerQuickCallBtn" className="btn-footer-call-glow" data-i18n="footer_call_btn">
                    📞 Jeeshan Ali ko Call Karein
                  </a>
                </div>
              </div>
      
              
              <div className="footer-accordions reveal-on-scroll" id="footerAccordions">
                <div className="footer-acc-item is-open">
                  <button type="button" className="footer-acc-trigger" aria-expanded="true" aria-controls="footerAccServices">
                    <span className="footer-acc-title" data-i18n="footer_services_title">💧 Hamari Services</span>
                    <span className="footer-acc-icon" aria-hidden="true">−</span>
                  </button>
                  <div className="footer-acc-panel" id="footerAccServices">
                    <div className="footer-acc-content">
                      <ul className="footer-acc-list">
                        <li id="footerServicePlant"><strong>₹10 Plant Pickup</strong> — Plant se khud 20L jar le jayein</li>
                        <li id="footerServiceDelivery"><strong>₹20 Home Delivery</strong> — Ghar ke gate tak Tempo se delivery</li>
                        <li id="footerServiceBulk"><strong>Party &amp; Function Bulk Order</strong> — 100+ Jars pe <strong>10% OFF</strong> (₹18/jar)</li>
                        <li data-i18n="footer_srv_khata"><strong>Monthly Khata</strong> — Rozana customers ke liye aasan hisaab</li>
                      </ul>
                    </div>
                  </div>
                </div>
      
                <div className="footer-acc-item">
                  <button type="button" className="footer-acc-trigger" aria-expanded="false" aria-controls="footerAccAreas">
                    <span className="footer-acc-title" data-i18n="footer_areas_title">🚚 Delivery Areas</span>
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
                    <span className="footer-acc-title" data-i18n="footer_plant_title">📍 Plant Address &amp; Timing</span>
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
                <span className="footer-payments-label" data-i18n="footer_we_accept">We Accept:</span>
                <div className="footer-payment-badges">
                  <span className="payment-pill pay-phonepe">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="11" fill="#5F259F" />
                      <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="800" fontFamily="sans-serif">पे</text>
                    </svg>
                    <span>PhonePe</span>
                  </span>
      
                  <span className="payment-pill pay-paytm">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2" y="5" width="20" height="14" rx="3.5" fill="#002970" />
                      <path d="M2 13.5 C7 10 15 10 22 13.5 L22 15.5 C22 17.4 20.4 19 18.5 19 L5.5 19 C3.6 19 2 17.4 2 15.5 Z" fill="#00BAF2" />
                      <circle cx="17.5" cy="9.5" r="1.4" fill="#FFFFFF" />
                    </svg>
                    <span><b className="paytm-pay">Pay</b><b className="paytm-tm">tm</b></span>
                  </span>
      
                  <span className="payment-pill pay-gpay">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.4z" fill="#4285F4" />
                      <path d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.6C4.6 19.8 8 22 12 22z" fill="#34A853" />
                      <path d="M6.2 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H2.9C2.3 8.9 2 10.4 2 12s.3 3.1.9 4.4l3.3-2.6z" fill="#FBBC05" />
                      <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.2 2.9 7.6l3.3 2.6c.8-2.5 3.1-4.3 5.8-4.3z" fill="#EA4335" />
                    </svg>
                    <span>GPay</span>
                  </span>
      
                  <span className="payment-pill pay-upi">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <polygon points="4,4 14,12 4,20 7.5,12" fill="#F37021" />
                      <polygon points="10,4 20,12 10,20 13.5,12" fill="#0B8043" />
                    </svg>
                    <span>Any UPI</span>
                  </span>
      
                  <span className="payment-pill pay-cash">
                    <svg className="pay-logo-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="2" y="5" width="20" height="14" rx="2.8" fill="#16A34A" />
                      <rect x="4" y="7" width="16" height="10" rx="1.6" fill="none" stroke="#DCFCE7" strokeWidth="1.2" />
                      <text x="12" y="15.3" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="sans-serif">₹</text>
                    </svg>
                    <span data-i18n="footer_pay_cash">Cash</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
      
          
          <div className="footer-copyright-bar">
            <div className="container">
              <a className="copyright-sub" href="/admin" data-i18n="footer_admin_link">Owner admin panel</a>
              <p className="copyright-main" data-i18n="footer_copyright">© 2026 Pure Aqua Balidih. All Rights Reserved.</p>
              <p className="copyright-sub" data-i18n="footer_tagline">💧 Saaf Paani, Sahi Daam — Proudly Serving Balidih</p>
            </div>
          </div>
        </footer>
      
        
        <div className="floating-fab-stack" aria-label="Direct Call aur WhatsApp">
          <a href="tel:+919798093596" id="fabCallBtn" className="fab-btn fab-call" aria-label="Jeeshan Ali ko Call karein">
            <Phone className="size-4" aria-hidden="true" />
            <span data-i18n="fab_call">Call Now</span>
          </a>
          <a href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20mangwana%20hai." id="fabWaBtn" target="_blank" rel="noopener noreferrer" className="fab-btn fab-wa" aria-label="WhatsApp par message karein">
            <MessageCircle className="size-4" aria-hidden="true" />
            <span data-i18n="fab_wa">WhatsApp</span>
          </a>
        </div>

        {/* App-Style Mobile Bottom Glass Dock (< 768px) */}
        <nav className="mobile-bottom-dock" aria-label="Quick Mobile Actions">
          <a href="tel:+919798093596" className="dock-btn dock-btn-call" aria-label="Call Now">
            <Phone className="size-4" aria-hidden="true" />
            <span data-i18n="dock_call">Call Now</span>
          </a>
          <a href="#order" className="dock-btn dock-btn-order" aria-label="Order Now">
            <Droplets className="size-4" aria-hidden="true" />
            <span data-i18n="dock_order">Order Now</span>
          </a>
          <a
            href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20mangwana%20hai."
            target="_blank"
            rel="noopener noreferrer"
            className="dock-btn dock-btn-wa"
            aria-label="WhatsApp"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            <span data-i18n="dock_wa">WhatsApp</span>
          </a>
        </nav>
      
        
        <div className="toast-stack" id="toastStack" aria-live="assertive"></div>
    </>
  );
}
