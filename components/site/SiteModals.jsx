export default function SiteModals() {
  return (
    <>
        <div className="modal-backdrop" id="labModalBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-lab-cert" id="labReportModal" role="dialog" aria-modal="true" aria-labelledby="labModalTitle" hidden={true}>
          <div className="lab-cert-header">
            <div>
              <span className="lab-cert-eyebrow" data-i18n="lab_eyebrow">CERTIFIED DRINKING WATER TEST REPORT • BIS IS 14543</span>
              <h3 id="labModalTitle" data-i18n="lab_title">Pure Aqua RO Plant — Quality Certificate</h3>
            </div>
            <button type="button" className="drawer-close" id="closeLabModalBtn" aria-label="Band karein">✕</button>
          </div>
          <div className="modal-body">
            <div className="lab-cert-meta">
              <div><span data-i18n="lab_ref_lbl">Lab Ref No.</span><strong>JH-BOK/PA-078</strong></div>
              <div><span data-i18n="lab_date_lbl">Test Date</span><strong id="labReportDate" data-i18n="lab_date_today">Today</strong></div>
              <div id="labFssaiRow" hidden={true}><span data-i18n="lab_fssai_lbl">FSSAI Reg.</span><strong id="labFssaiNumber"></strong></div>
              <div className="lab-stamp-wrap"><span className="lab-cert-stamp" data-i18n="lab_stamp">✔ CERTIFIED SAFE</span></div>
            </div>
      
            <table className="lab-table">
              <thead>
                <tr>
                  <th data-i18n="lab_th_param">Test Parameter</th>
                  <th data-i18n="lab_th_ours">Pure Aqua</th>
                  <th data-i18n="lab_th_limit">BIS Limit</th>
                  <th data-i18n="lab_th_result">Result</th>
                </tr>
              </thead>
              <tbody>
                <tr><td data-i18n="lab_p1">Total Dissolved Solids (TDS)</td><td id="labModalTdsCell"><strong>78 ppm</strong></td><td>50 – 500 ppm</td><td className="status-pass" data-i18n="lab_r1">Optimal (Meetha)</td></tr>
                <tr><td data-i18n="lab_p2">pH Level (25°C)</td><td><strong>7.4</strong></td><td>6.5 – 8.5</td><td className="status-pass" data-i18n="lab_r2">Balanced</td></tr>
                <tr><td data-i18n="lab_p3">Turbidity (Saafpan)</td><td><strong>0.18 NTU</strong></td><td>Max 1.0 NTU</td><td className="status-pass" data-i18n="lab_r3">Crystal Clear</td></tr>
                <tr><td data-i18n="lab_p4">Total Hardness (CaCO₃)</td><td><strong>32 mg/L</strong></td><td>Max 200 mg/L</td><td className="status-pass" data-i18n="lab_r4">Soft Water</td></tr>
                <tr><td data-i18n="lab_p5">E. Coli &amp; Coliform Bacteria</td><td><strong data-i18n="lab_v5">Absent / 100ml</strong></td><td data-i18n="lab_l5">Absent</td><td className="status-pass" data-i18n="lab_r5">100% Hygienic</td></tr>
                <tr><td data-i18n="lab_p6">Heavy Metals (Lead / Arsenic)</td><td><strong data-i18n="lab_v6">Not Detected</strong></td><td data-i18n="lab_l6">Nil</td><td className="status-pass" data-i18n="lab_r6">Pass • Safe</td></tr>
              </tbody>
            </table>
      
            <div className="lab-cert-footer">
              <div className="lab-sign-block">
                <strong data-i18n="lab_footer_title">Quality Verified • Balidih RO Plant</strong>
                <small data-i18n="lab_footer_sub">Sample Source: Automated RO + UV + Mineralizer Bay (Near Balidih Rly Crossing)</small>
              </div>
              <button type="button" className="btn btn-primary btn-sm" id="closeLabModalOkBtn" data-i18n="btn_close">Band Karein</button>
            </div>
          </div>
        </div>
      
        
        <div className="modal-backdrop" id="orderSlipBackdrop" hidden={true}></div>
        <div className="modal-dialog modal-order-slip" id="orderSlipModal" role="dialog" aria-modal="true" aria-labelledby="orderSlipTitle" hidden={true}>
          <div className="slip-receipt-head">
            <div>
              <span className="slip-eyebrow" data-i18n="slip_eyebrow">PURE AQUA BALIDIH • SECURE ORDER &amp; PAYMENT</span>
              <h3 id="orderSlipTitle"><span data-i18n="slip_title_prefix">Order Summary</span> <span className="slip-order-id" id="slipOrderIdBadge">#PA-000</span></h3>
            </div>
            <button type="button" className="drawer-close" id="closeOrderSlipBtn" aria-label="Band karein">✕</button>
          </div>

          <div className="modal-body slip-receipt-body">
            {/* State A: Order Summary & Pay/Confirm Choices */}
            <div id="slipSummaryView">
              <div className="slip-rows" id="orderSlipDetails"></div>
              <div className="slip-total-banner">
                <span data-i18n="slip_total_payable">Total Payable</span>
                <strong id="slipTotalAmount">₹20</strong>
              </div>
              <div className="slip-modal-actions">
                <button type="button" className="btn btn-gateway-pay btn-block btn-lg" id="payOnlineGatewayBtn" data-i18n="slip_pay_online_btn">
                  💳 Pay Online Now (Instant Verified UPI)
                </button>
                <form id="confirmSlipWaForm" method="POST" action="/api/orders/whatsapp-redirect" style={{ width: "100%" }}>
                  <input type="hidden" name="id" />
                  <input type="hidden" name="customerName" />
                  <input type="hidden" name="phone" />
                  <input type="hidden" name="mode" />
                  <input type="hidden" name="modeLabel" />
                  <input type="hidden" name="address" />
                  <input type="hidden" name="landmark" />
                  <input type="hidden" name="slot" />
                  <input type="hidden" name="gpsLink" />
                  <input type="hidden" name="jars" />
                  <input type="hidden" name="amount" />
                  <input type="hidden" name="paymentMethod" />
                  <input type="hidden" name="referralCode" />
                  <button type="submit" className="btn btn-whatsapp-cta btn-block" id="confirmSlipWaBtn" data-i18n="slip_wa_cash_btn">
                    💬 Cash / WhatsApp Pe Order Confirm Karein
                  </button>
                </form>
                <button type="button" className="btn btn-outline btn-block btn-sm" id="editOrderSlipBtn" data-i18n="slip_edit_btn">
                  ✏️ Details Badlein
                </button>
              </div>

              <div id="referralShareStrip" style={{ marginTop: "14px", padding: "12px 14px", borderRadius: "14px", background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)", border: "1px solid #bae6fd", textAlign: "left" }}>
                <div style={{ fontSize: "0.84rem", fontWeight: 800, color: "#0c4a6e" }} data-i18n="referral_title">
                  🎁 Padosi Jodo — 1 FREE Jar!
                </div>
                <p style={{ margin: "4px 0 10px", fontSize: "0.78rem", color: "#334155", lineHeight: 1.4 }} data-i18n="referral_desc">
                  Apne 3 padosiyon ka pehla order karwayein, agla 1 Jar FREE payein!
                </p>
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block btn-sm" id="referralWaShareBtn" data-i18n="referral_wa_btn">
                  💬 WhatsApp Pe Share Karein
                </a>
              </div>
            </div>

            {/* State B: Secure Gateway Checkout Panel (Fallback UTR + Sandbox Test when Razorpay keys pending) */}
            <div id="slipGatewayView" hidden={true}>
              <div className="gateway-secure-badge" id="gatewayModeBadge" data-i18n="gateway_badge">🔒 Pure Aqua Secure Payment Gateway</div>
              <div className="gateway-qr-box">
                <p className="gateway-qr-amount"><span data-i18n="gateway_amount_lbl">Payable Amount:</span> <strong id="gatewayPayAmount">₹20</strong></p>
                <img src="/assets/phonepe-qr.jpg" alt="PhonePe QR Scanner" className="gateway-qr-img" />
                <a href="#" className="btn btn-primary btn-sm" id="gatewayUpiAppLink" data-i18n="gateway_upi_btn">📱 PhonePe / GPay / Paytm App Kholein</a>
              </div>

              <div className="gateway-utr-box">
                <label htmlFor="gatewayUtrInput" data-i18n="gateway_utr_lbl">Payment karne ke baad 12-digit UTR / Ref Number daalein:</label>
                <div className="gateway-utr-row">
                  <input type="text" id="gatewayUtrInput" inputMode="numeric" maxLength="12" placeholder="12-digit UTR (e.g. 432198765432)" data-i18n-placeholder="ph_utr" />
                  <button type="button" className="btn btn-whatsapp-cta btn-sm" id="verifyUtrBtn" data-i18n="gateway_verify_btn">✓ Verify UTR</button>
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

              <button type="button" className="btn btn-outline btn-block btn-sm" id="backToSlipSummaryBtn" style={{ marginTop: "10px" }} data-i18n="gateway_back_btn">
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
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block" id="paidReceiptWaLink" data-i18n="paid_wa_btn">
                  💬 Verified Paid Receipt WhatsApp Pe Bhejein
                </a>
                <div className="gateway-receipt-btn-row">
                  <button type="button" className="btn btn-outline btn-sm" id="printPaidReceiptBtn" data-i18n="paid_print_btn">🖨️ Print Receipt</button>
                  <button type="button" className="btn btn-primary btn-sm" id="donePaidReceiptBtn" data-i18n="btn_done">✓ Done</button>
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
              <span className="slip-eyebrow" data-i18n="parents_modal_eyebrow">PURE AQUA BALIDIH • PARENTS MONTHLY PLAN</span>
              <h3 id="parentsPlanTitle" data-i18n="parents_modal_title">🏡 Parents Ke Liye Book Karein</h3>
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
                  <label htmlFor="parentName" data-i18n="lbl_parent_name">Parent&apos;s Name (Mata / Pita ka Naam) *</label>
                  <input type="text" id="parentName" placeholder="Jaise: Ramashish Singh" data-i18n-placeholder="ph_parent_name" required={true} />
                </div>
                <div className="form-group">
                  <label htmlFor="parentAddress" data-i18n="lbl_parent_addr">Village / Address (Balidih / Gaon ka Pata) *</label>
                  <input type="text" id="parentAddress" placeholder="Jaise: Balidih Basti, Near Shiv Mandir" data-i18n-placeholder="ph_parent_addr" required={true} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="parentPhone" data-i18n="lbl_parent_phone">Phone (Parent / Ghar ka Mobile) *</label>
                    <input type="tel" id="parentPhone" maxLength={14} placeholder="10-digit mobile number" data-i18n-placeholder="ph_parent_phone" required={true} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="payerName" data-i18n="lbl_payer_name">Payer&apos;s Name (Aapka Naam) *</label>
                    <input type="text" id="payerName" placeholder="Jaise: Rahul (Delhi se)" data-i18n-placeholder="ph_payer_name" required={true} />
                  </div>
                </div>

                <p className="form-feedback error" id="parentsPlanError" role="alert" hidden={true}></p>

                <button type="submit" className="btn btn-primary btn-block" id="submitParentsPlanBtn" style={{ marginTop: "12px" }} data-i18n="parents_submit_btn">
                  ✓ Save &amp; Proceed to Advance UPI / WhatsApp
                </button>
              </form>
            </div>

            <div id="parentsPlanConfirmView" hidden={true}>
              <div className="paid-success-hero">
                <span className="paid-check-circle">✓</span>
                <h4>Parents Plan Saved! (<span id="parentsPlanSavedId">#PP-101</span>)</h4>
                <p id="parentsPlanConfirmSummary" data-i18n="parents_saved_sub">Aapka monthly plan Firebase mein save ho gaya hai.</p>
              </div>
              <div className="slip-modal-actions" style={{ marginTop: "14px" }}>
                <a href="#" className="btn btn-gateway-pay btn-block" id="parentsUpiPayLink" data-i18n="parents_upi_btn">
                  💳 Pay Advance via UPI App
                </a>
                <a href="#" target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp-cta btn-block" id="parentsWaConfirmLink" data-i18n="parents_wa_btn">
                  💬 WhatsApp Pe Advance Confirmation Bhejein
                </a>
                <button type="button" className="btn btn-outline btn-block btn-sm" id="doneParentsPlanBtn" data-i18n="btn_done">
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
              <span className="slip-eyebrow" data-i18n="voice_eyebrow">PURE AQUA BALIDIH • 1-TAP VOICE BOOKING</span>
              <h3 id="voiceOrderTitle" data-i18n="voice_modal_title">🎤 Bol kar Order karein</h3>
            </div>
            <button type="button" className="drawer-close" id="closeVoiceOrderBtn" aria-label="Voice Order band karein">✕</button>
          </div>

          <div className="modal-body voice-modal-body">
            {/* Language Toggle Pill */}
            <div className="voice-lang-bar" id="voiceLangBar">
              <span className="voice-lang-label" data-i18n="voice_lang_label">Bhasha (Language):</span>
              <div className="voice-lang-pills" role="group" aria-label="Voice recognition language">
                <button type="button" className="voice-lang-pill active" data-voice-lang="hi-IN" id="voiceLangHiBtn" aria-pressed="true" data-i18n="voice_lang_hi">
                  🇮🇳 Hindi / Hinglish
                </button>
                <button type="button" className="voice-lang-pill" data-voice-lang="en-IN" id="voiceLangEnBtn" aria-pressed="false" data-i18n="voice_lang_en">
                  🔤 English
                </button>
              </div>
            </div>

            {/* State: Unsupported Browser or Insecure Origin Fallback */}
            <div className="voice-state-box voice-unsupported-box" id="voiceUnsupportedBox" hidden={true}>
              <div className="voice-fallback-icon" aria-hidden="true">💬</div>
              <h4 id="voiceUnsupportedTitle" data-i18n="voice_unsup_title">Direct WhatsApp se Voice Order Bhejein</h4>
              <p id="voiceUnsupportedDesc" data-i18n="voice_unsup_desc">
                Aapka browser direct mic speech support nahi karta — neeche button dabayein aur seedhe WhatsApp par voice note ya message bhej dein!
              </p>
              <a
                href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20order%20karna%20hai."
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp-cta btn-block"
                id="voiceFallbackWaBtn"
                data-i18n="voice_wa_note_btn"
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
                <span data-i18n="voice_listening_title">Sun raha hoon... boliye</span>
              </p>
              <div className="voice-live-transcript" id="voiceLivePreview" aria-live="polite" data-i18n="voice_live_preview">
                Aapki aawaz sunte hi yahan likha jayega...
              </div>
              <button type="button" className="btn voice-stop-btn" id="voiceStopBtn" data-i18n="voice_stop_btn">
                ⏹ Stop karein
              </button>
            </div>

            {/* State: Error & Recovery */}
            <div className="voice-state-box voice-error-box" id="voiceErrorBox" role="alert" hidden={true}>
              <p className="voice-error-msg" id="voiceErrorText">Mic permission allow karein browser settings se.</p>
              <div className="voice-error-actions">
                <button type="button" className="btn btn-primary btn-sm" id="voiceRetryBtn" data-i18n="voice_retry_btn">
                  🔄 Dobara Bolein (Retry)
                </button>
                <a
                  href="https://wa.me/919798093596?text=Namaste%20Jeeshan%20Ali%20ji%2C%20mujhe%20Pure%20Aqua%2020L%20water%20jar%20order%20karna%20hai."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp-cta btn-sm"
                  id="voiceErrorWaLink"
                  data-i18n="voice_wa_note_btn"
                >
                  💬 Direct WhatsApp pe Voice Note bhejein
                </a>
              </div>
            </div>

            {/* State: Transcript Ready */}
            <div className="voice-state-box voice-result-box" id="voiceResultBox" hidden={true}>
              <label htmlFor="voiceTranscriptInput" className="voice-edit-label" data-i18n="voice_edit_label">
                Aapka Order (koi shabd badalna ho toh edit karein):
              </label>
              <textarea
                id="voiceTranscriptInput"
                className="voice-transcript-textarea"
                rows={3}
                placeholder="Yahan aapka bola hua order dikhega..."
                data-i18n-placeholder="ph_voice_transcript"
              ></textarea>

              <div className="voice-jar-detected-pill" id="voiceJarHighlight" hidden={true}>
                <span id="voiceJarHighlightText">💧 2 Jars detected</span>
                <button type="button" className="voice-fill-form-btn" id="voiceFillFormBtn" data-i18n="voice_fill_btn">
                  ↓ Form mein bharein
                </button>
              </div>

              <div className="voice-result-actions">
                <form id="voiceConfirmWaForm" method="POST" action="/api/orders/whatsapp-redirect" style={{ width: "100%" }}>
                  <input type="hidden" name="id" />
                  <input type="hidden" name="customerName" />
                  <input type="hidden" name="phone" />
                  <input type="hidden" name="mode" />
                  <input type="hidden" name="modeLabel" />
                  <input type="hidden" name="address" />
                  <input type="hidden" name="jars" />
                  <input type="hidden" name="amount" />
                  <input type="hidden" name="paymentMethod" />
                  <input type="hidden" name="orderSource" />
                  <input type="hidden" name="referralCode" />
                  <input type="hidden" name="waText" />
                  <button
                    type="submit"
                    className="btn btn-whatsapp-cta btn-block"
                    id="voiceConfirmWaBtn"
                    data-i18n="voice_confirm_wa_btn"
                  >
                    💬 Confirm &amp; Send on WhatsApp
                  </button>
                </form>
                <button type="button" className="btn btn-outline btn-block btn-sm" id="voiceReRecordBtn" data-i18n="voice_rerecord_btn">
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
              <span className="slip-eyebrow" data-i18n="track_eyebrow">PURE AQUA BALIDIH • LIVE STATUS</span>
              <h3 id="trackOrderTitle" data-i18n="track_title">🚚 Apna Order Track Karein</h3>
            </div>
            <button type="button" className="drawer-close" id="closeTrackOrderBtn" aria-label="Band karein">✕</button>
          </div>
          <div className="modal-body" style={{ padding: "16px 18px 20px" }}>
            <form id="trackOrderForm" className="clean-form" noValidate={true}>
              <div className="form-group">
                <label htmlFor="trackQueryInput" data-i18n="track_label">10-Digit Mobile Number ya Order ID *</label>
                <input type="text" id="trackQueryInput" placeholder="Jaise: 9876543210 ya PA-101" data-i18n-placeholder="ph_track_query" maxLength={40} required={true} />
              </div>
              <button type="submit" className="btn btn-primary btn-block" id="trackSubmitBtn" style={{ marginTop: "10px" }} data-i18n="track_submit_btn">
                🔍 Status Dekhein
              </button>
            </form>
            <div id="trackResultBox" style={{ marginTop: "14px" }}></div>
          </div>
        </div>
    </>
  );
}
