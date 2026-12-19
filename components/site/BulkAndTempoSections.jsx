export default function BulkAndTempoSections() {
  return (
    <>
          <section className="section water-bg-section" id="bulk-calculator">
            <div className="container compact-container">
              <div className="card card-water-styled bulk-calc-card reveal-on-scroll">
                <div className="card-aqua-strip">
                  <span data-i18n="bulk_calc_title">🎉 Bulk Order Rate Calculator</span>
                  <span className="banner-chip" id="bulkStripBadge">100+ pe 10% OFF</span>
                </div>
                <div className="card-inner-pad">
                <p className="muted-text" id="bulkSubText" style={{ marginBottom: "10px" }}>100 ya usse zyada jar par apne aap <strong>10% OFF</strong> lag jayega.</p>
      
                <div className="bulk-calc-controls">
                  <div className="bulk-qty-head">
                    <label htmlFor="bulkCalcRange" data-i18n="bulk_qty_label">Kitne Jar Chahiye? (20 – 500)</label>
                    <div className="bulk-num-wrap">
                      <input type="number" id="bulkCalcInput" min="20" max="500" defaultValue="100" aria-label="Kitne Jar Chahiye" />
                      <span data-i18n="bulk_jars_unit">Jars</span>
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
                    <label htmlFor="bulkEventDate" data-i18n="bulk_date_label">Function ki Tareekh (Date):</label>
                    <input type="date" id="bulkEventDate" />
                  </div>
      
                  
                  <div className="guest-estimator-wrap">
                    <button type="button" className="guest-toggle-btn" id="toggleGuestEstimatorBtn" aria-expanded="false">
                      <span data-i18n="guest_toggle_btn">👥 Andaza nahi hai? Mehmanon ki ginti daalein</span> <span className="guest-toggle-arrow">▾</span>
                    </button>
                    <div className="guest-estimator-panel" id="guestEstimatorPanel" hidden={true}>
                      <div className="guest-est-grid">
                        <div className="form-group">
                          <label htmlFor="guestCountInput" data-i18n="guest_count_label">Kitne Mehmaan (Guests) Aayenge?</label>
                          <input type="number" id="guestCountInput" min="30" max="3000" step="10" defaultValue="200" placeholder="Jaise: 250" data-i18n-placeholder="ph_guest_count" />
                        </div>
                        <div className="form-group">
                          <span className="field-label" data-i18n="guest_season_label">Mausam Chunein:</span>
                          <div className="pill-group compact-pill-group">
                            <button type="button" className="choice-pill guest-season-pill active" data-season="garmi" data-i18n="season_garmi">☀️ Garmi</button>
                            <button type="button" className="choice-pill guest-season-pill" data-season="sardi" data-i18n="season_sardi">❄️ Sardi</button>
                          </div>
                        </div>
                      </div>
                      <p className="guest-est-result" id="guestCalcRecommendation">💡 200 mehmaanon (Garmi) ke liye approx 35 jars — slider set ho gaya!</p>
                    </div>
                  </div>
                </div>
      
                <div className="bulk-price-box">
                  <div className="bulk-price-row">
                    <span data-i18n="bulk_total_label">Total Rate:</span>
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
      
                <form id="bulkSlipWaForm" method="POST" action="/api/orders/whatsapp-redirect" style={{ width: "100%" }}>
                  <input type="hidden" name="id" />
                  <input type="hidden" name="customerName" />
                  <input type="hidden" name="phone" />
                  <input type="hidden" name="mode" />
                  <input type="hidden" name="modeLabel" />
                  <input type="hidden" name="address" />
                  <input type="hidden" name="slot" />
                  <input type="hidden" name="jars" />
                  <input type="hidden" name="amount" />
                  <input type="hidden" name="paymentMethod" />
                  <input type="hidden" name="orderSource" />
                  <input type="hidden" name="waText" />
                  <button type="submit" className="btn btn-whatsapp-cta btn-block" id="bulkSlipWaBtn" data-i18n="bulk_wa_btn">
                    💬 WhatsApp Pe Date &amp; Rate Confirm Karein
                  </button>
                </form>
                <p className="bulk-advance-note" data-i18n="bulk_advance_note">⚠️ Shaadi/Party ki pakki booking sirf Advance (UPI/Cash) ke baad hi confirm hogi.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Book for Parents (Monthly Plan) */}
          <section className="section parents-plan-section" id="parents-plan">
            <div className="container compact-container">
              <div className="card card-water-styled reveal-on-scroll">
                <div className="card-aqua-strip">
                  <span data-i18n="parents_title">🏡 Book for Parents (Monthly Plan)</span>
                  <span className="banner-chip" data-i18n="parents_chip">City se Ghar Booking</span>
                </div>
                <div className="card-inner-pad">
                  <p className="muted-text" style={{ marginBottom: "14px" }} data-i18n="parents_sub">
                    Shahar mein rehte hain? Apne mata-pita ke liye ghar/gaon mein regular 20L RO jar book karein — bina tension time par delivery.
                  </p>

                  <div className="parents-plan-grid">
                    <article className="parents-pkg-card">
                      <div className="parents-pkg-top">
                        <span className="parents-pkg-badge" data-i18n="parents_15_badge">Har 2 Din Mein 1 Jar</span>
                        <strong className="parents-pkg-price" id="parentsPlan15Price">₹300 <span>/ mahina</span></strong>
                      </div>
                      <h3 data-i18n="parents_15_title">15 Jars / Month</h3>
                      <p data-i18n="parents_15_desc">Chhote parivar ya 2–3 logon ke ghar ke liye best monthly water plan.</p>
                      <button type="button" className="btn btn-outline btn-block btn-sm parents-book-btn" data-parents-plan="15" data-i18n="parents_15_btn">
                        🏡 Book 15 Jars Plan →
                      </button>
                    </article>

                    <article className="parents-pkg-card is-popular">
                      <div className="parents-pkg-top">
                        <span className="parents-pkg-badge is-blue" data-i18n="parents_30_badge">Rozana 1 Fresh Jar</span>
                        <strong className="parents-pkg-price" id="parentsPlan30Price">₹600 <span>/ mahina</span></strong>
                      </div>
                      <h3 data-i18n="parents_30_title">30 Jars / Month</h3>
                      <p data-i18n="parents_30_desc">Daily 20L RO jar supply — aap bahar se UPI advance pay karein, hum roz pahunchayenge.</p>
                      <button type="button" className="btn btn-primary btn-block btn-sm parents-book-btn" data-parents-plan="30" data-i18n="parents_30_btn">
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
              <path d="M0,34 C240,70 480,10 720,34 C960,70 1200,10 1440,34 C1680,70 1920,10 2160,34 C2400,70 2640,10 2880,34 L2880,80 L0,80 Z" fill="rgba(56, 189, 248, 0.25)" />
            </svg>
            <svg className="section-wave-svg wave-drift-slow" viewBox="0 0 2880 80" preserveAspectRatio="none">
              <path d="M0,48 C240,16 480,74 720,48 C960,16 1200,74 1440,48 C1680,16 1920,74 2160,48 C2400,16 2640,74 2880,48 L2880,80 L0,80 Z" fill="#e7f4fd" />
            </svg>
          </div>
      
          
          <section className="section water-bg-alt" id="tempo-route">
            <div className="container compact-container">
              <div className="purity-guarantees-strip reveal-on-scroll" aria-label="Pure Aqua Quality Highlights">
                <span className="purity-chip" data-i18n="quality_chip_1">💧 100% Pure 20L RO Jar</span>
                <span className="purity-chip" data-i18n="quality_chip_2">🛡️ Hygienic Sealed Cap</span>
                <span className="purity-chip" data-i18n="quality_chip_3">⚡ Fast 30–45 Min Tempo</span>
              </div>
              <div className="card card-water-styled reveal-on-scroll">
                <div className="card-aqua-strip">
                  <span data-i18n="tempo_card_title">🚚 Tempo Route &amp; Timing</span>
                  <span className="banner-chip" data-i18n="tempo_card_chip">Balidih Rozana Service</span>
                </div>
                <div className="card-inner-pad">
                <p className="muted-text" data-i18n="tempo_card_sub">Balidih mein subah aur shaam delivery ka samay:</p>
      
                <div className="route-table-wrap">
                  <table className="route-table">
                    <thead>
                      <tr>
                        <th data-i18n="th_area">Area / Mohalla</th>
                        <th data-i18n="th_morning">Subah</th>
                        <th data-i18n="th_evening">Shaam</th>
                        <th data-i18n="th_route">Route / Status</th>
                      </tr>
                    </thead>
                    <tbody id="tempoRouteTableBody">
                      <tr>
                        <td><strong>Balidih Basti</strong></td>
                        <td>6:30 – 8:00 AM</td>
                        <td>4:30 – 6:00 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                      <tr>
                        <td><strong>Main Road</strong></td>
                        <td>6:30 – 8:00 AM</td>
                        <td>4:30 – 6:00 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                      <tr>
                        <td><strong>Railway Colony</strong></td>
                        <td>8:00 – 9:15 AM</td>
                        <td>6:00 – 7:15 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                      <tr>
                        <td><strong>Station Road</strong></td>
                        <td>8:00 – 9:15 AM</td>
                        <td>6:00 – 7:15 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                      <tr>
                        <td><strong>Kurmidih / Gorabali</strong></td>
                        <td>7:30 – 9:30 AM</td>
                        <td>5:30 – 7:45 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                      <tr>
                        <td><strong>BIADA Industrial Area</strong></td>
                        <td>9:15 – 10:30 AM</td>
                        <td>7:15 – 8:30 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                      <tr>
                        <td><strong>Kundori / Sector Border</strong></td>
                        <td>7:30 – 9:30 AM</td>
                        <td>5:30 – 7:45 PM</td>
                        <td>Tempo Route</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                </div>
              </div>
            </div>
          </section>
    </>
  );
}
