export default function Header() {
  return (
    <>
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
                      <stop offset="0%" stopColor="#E0F7FF" />
                      <stop offset="32%" stopColor="#38BDF8" />
                      <stop offset="75%" stopColor="#0284C7" />
                      <stop offset="100%" stopColor="#0C4A6E" />
                    </radialGradient>
                    <linearGradient id="dropRimGrad" x1="22" y1="3" x2="22" y2="40" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#BAE6FD" />
                      <stop offset="1" stopColor="#0EA5E9" stopOpacity="0.6" />
                    </linearGradient>
                    <linearGradient id="dropShineGrad" x1="14" y1="14" x2="20" y2="30" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FFFFFF" stopOpacity="0.95" />
                      <stop stopColor="#FFFFFF" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M22 3.5C22 3.5 8.5 19.2 8.5 27.2C8.5 34.545 14.544 40.5 22 40.5C29.456 40.5 35.5 34.545 35.5 27.2C35.5 19.2 22 3.5 22 3.5Z" fill="url(#dropBodyGrad)" stroke="url(#dropRimGrad)" strokeWidth="1.4" />
                  <ellipse cx="17" cy="23.5" rx="3.2" ry="6.2" transform="rotate(-18 17 23.5)" fill="url(#dropShineGrad)" />
                  <circle cx="15.5" cy="17.2" r="1.4" fill="#FFFFFF" opacity="0.92" />
                  <path d="M16.5 33.5C18.2 35.4 20.6 36.4 23.2 36.2" stroke="#BAE6FD" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
                </svg>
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
              <a href="#rates" className="nav-link active" data-section="rates" data-i18n="nav_rates">Rates</a>
              <a href="#order" className="nav-link" data-section="order" data-i18n="nav_order">Order Karein</a>
              <a href="#bulk-calculator" className="nav-link" data-section="bulk-calculator" data-i18n="nav_bulk">Bulk Order</a>
              <a href="#tempo-route" className="nav-link" data-section="tempo-route" data-i18n="nav_tempo">Tempo Timing</a>
              <a href="#footer-contact" className="nav-link" data-section="footer-contact" data-i18n="nav_contact">Pata &amp; Call</a>
            </nav>
      
            <div className="header-actions">
              <button type="button" className="btn btn-outline btn-sm lang-toggle-btn" id="openTrackModalBtn" aria-label="Apna Order Track Karein" title="Order Track Karein" data-i18n="hdr_track_btn">
                🚚 Track
              </button>
              <button type="button" className="btn btn-outline btn-sm lang-toggle-btn" id="langToggleBtn" aria-label="Switch language between Hindi and Hinglish" title="हिंदी / English">
                हिंदी / Eng
              </button>
              <a href="tel:+919798093596" id="headerPhoneLink" className="btn btn-outline btn-sm hide-xs btn-header-phone">📞 +91 9798093596</a>
              <a href="#order" className="btn btn-primary btn-sm hide-xs" data-i18n="hdr_order_btn">Order Karein</a>
              <button type="button" className="mobile-menu-btn" id="mobileMenuBtn" aria-label="Menu Kholein" aria-expanded="false">
                <span></span><span></span><span></span>
              </button>
            </div>
          </div>
      
          
          <div className="mobile-nav" id="mobileNav" hidden={true}>
            <a href="#rates" data-i18n="mob_rates">Rates (₹10 / ₹20 / Bulk)</a>
            <a href="#order" data-i18n="mob_order">Ghar Delivery Order</a>
            <a href="#bulk-calculator" data-i18n="mob_bulk">Bulk Order Calculator (10% OFF)</a>
            <a href="#tempo-route" data-i18n="mob_tempo">Balidih Tempo Timing</a>
            <a href="#footer-contact" data-i18n="mob_contact">Plant Pata &amp; Phone</a>
          </div>
        </header>
    </>
  );
}
