export default function SiteModals() {
  return (
    <>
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
              <div id="labFssaiRow" hidden={true}><span>FSSAI Reg.</span><strong id="labFssaiNumber"></strong></div>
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

              <div id="referralShareStrip" style={{ marginTop: "14px", padding: "12px 14px", borderRadius: "14px", background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)", border: "1px solid #bae6fd", textAlign: "left" }}>
                <div style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0c4a6e" }}>
                  🎁 Padosi Jodo — 1 FREE Jar!
                </div>
                <p style={{ margin: "4px 0 10px", fontSize: "0.78rem", color: "#334155", lineHeight: 1.4 }}>
                  Apne 3 padosiyon ka pehla order karwayein, agla 1 Jar FREE payein!
                </p>
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block btn-sm" id="referralWaShareBtn">
                  💬 WhatsApp Pe Share Karein
                </a>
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

              {process.env.NODE_ENV !== "production" && (
                <div className="gateway-demo-box" id="gatewayDemoTestBox" hidden={true}>
                  <small>Testing on localhost? Instant gateway verification test karein:</small>
                  <button type="button" className="btn btn-gateway-demo btn-block btn-sm" id="demoGatewayPayBtn">
                    🧪 Simulate Verified Gateway Payment (Test Mode)
                  </button>
                </div>
              )}

              <button type="button" className="btn btn-outline btn-block btn-sm" id="backToSlipSummaryBtn" style={{ marginTop: "10px" }}>
                ← Wapas Order Summary Par
              </button>
            </div>

            {/* State C: Payment Verified & Success Receipt */}
            <div id="slipPaidSuccessView" hidden={true}>
              <div className="paid-success-hero" id="paidReceiptBanner">
                <span className="paid-check-circle" aria-hidden="true">
                  <svg className="paid-check-svg" viewBox="0 0 52 52" fill="none">
                    <circle className="paid-check-ring" cx="26" cy="26" r="24" stroke="currentColor" strokeWidth="3" />
                    <path className="paid-check-tick" d="M15 27 L23 35 L38 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="paid-drop-burst" aria-hidden="true"></span>
                </span>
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
              <h3 id="voiceOrderTitle" data-i18n="voice_modal_title">🎤 Bol kar Order karein</h3>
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
              <p className="voice-guide-text" data-i18n="voice_guide">
                Bolein: <strong>&quot;Mujhe 2 jar chahiye Balidih Main Road par&quot;</strong> ya <strong>&quot;Do jar bhej do&quot;</strong>
              </p>
              <button type="button" className="voice-mic-hero-btn" id="voiceStartBtn">
                <span className="voice-mic-circle" aria-hidden="true">🎤</span>
                <span className="voice-mic-btn-label" data-i18n="voice_start_btn">Mic Dabayein aur Bolein</span>
              </button>
              <span className="voice-secure-note" id="voiceEnvNote" data-i18n="voice_env_note">Hindi, Hinglish &amp; English accent supported</span>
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
                <button type="button" className="voice-fill-form-btn" id="voiceFillFormBtn" data-i18n="voice_fill_btn">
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

        {/* Live Order Tracker Modal (Privacy-Safe) */}
        <div className="modal-backdrop" id="trackOrderBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-parents-plan" id="trackOrderModal" role="dialog" aria-modal="true" aria-labelledby="trackOrderTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow">PURE AQUA BALIDIH • LIVE STATUS</span>
              <h3 id="trackOrderTitle">🚚 Apna Order Track Karein</h3>
            </div>
            <button type="button" className="drawer-close" id="closeTrackOrderBtn" aria-label="Band karein">✕</button>
          </div>
          <div className="modal-body" style={{ padding: "16px 18px 20px" }}>
            <form id="trackOrderForm" className="clean-form" noValidate={true}>
              <div className="form-group">
                <label htmlFor="trackQueryInput">10-Digit Mobile Number ya Order ID *</label>
                <input type="text" id="trackQueryInput" placeholder="Jaise: 9876543210 ya PA-101" maxLength={40} required={true} />
              </div>
              <button type="submit" className="btn btn-primary btn-block" id="trackSubmitBtn" style={{ marginTop: "10px" }}>
                🔍 Status Dekhein
              </button>
            </form>
            <div id="trackResultBox" style={{ marginTop: "14px" }}></div>
          </div>
        </div>

        {/* 1-Tap Skip Today Modal */}
        <div className="modal-backdrop" id="skipTodayBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-parents-plan" id="skipTodayModal" role="dialog" aria-modal="true" aria-labelledby="skipTodayTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow">PURE AQUA BALIDIH • DAILY / PARENTS PLAN</span>
              <h3 id="skipTodayTitle">⏸️ Aaj Paani Nahi Chahiye (Skip Today)</h3>
            </div>
            <button type="button" className="drawer-close" id="closeSkipTodayBtn" aria-label="Band karein">✕</button>
          </div>
          <div className="modal-body" style={{ padding: "16px 18px 20px" }}>
            <form id="skipTodayForm" className="clean-form" noValidate={true}>
              <div className="form-group">
                <label htmlFor="skipPhoneInput">Registered 10-Digit Mobile Number *</label>
                <input type="tel" id="skipPhoneInput" placeholder="10-digit mobile number" maxLength={14} required={true} />
              </div>
              <div style={{ marginTop: "10px" }}>
                <span className="field-label">Wajah Chunein (Optional):</span>
                <div className="pill-group" style={{ marginTop: "6px" }}>
                  <button type="button" className="choice-pill skip-reason-pill active" data-reason="Ghar band hai">🏠 Ghar band hai</button>
                  <button type="button" className="choice-pill skip-reason-pill" data-reason="Paani bacha hai">💧 Paani bacha hai</button>
                  <button type="button" className="choice-pill skip-reason-pill" data-reason="Bahar gaye hain">🧳 Bahar gaye hain</button>
                </div>
              </div>
              <div className="form-group" style={{ marginTop: "10px" }}>
                <label htmlFor="skipReasonInput">Custom Note (Optional)</label>
                <input type="text" id="skipReasonInput" defaultValue="Ghar band hai" placeholder="Jaise: Kal subah bhejna" maxLength={100} />
              </div>
              <div className="form-feedback" id="skipFeedback" role="status" aria-live="polite" hidden={true}></div>
              <button type="submit" className="btn btn-primary btn-block" id="skipSubmitBtn" style={{ marginTop: "12px" }}>
                ⏸️ Aaj Skip Karein
              </button>
            </form>
          </div>
        </div>
      
        
      
    </>
  );
}
