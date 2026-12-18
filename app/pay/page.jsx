"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DEFAULT_SITE_SETTINGS, loadSiteSettings } from "../site-config";

function money(val) {
  return `₹${Math.abs(Number(val || 0)).toLocaleString("en-IN")}`;
}

function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && typeof window.Razorpay === "function") {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function PayContent() {
  const params = useSearchParams();
  const [copied, setCopied] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [payAmountInput, setPayAmountInput] = useState("");
  const [utrInput, setUtrInput] = useState("");
  const [gatewaySession, setGatewaySession] = useState(null);
  const [gatewayBusy, setGatewayBusy] = useState(false);
  const [gatewayError, setGatewayError] = useState("");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    setSettings(loadSiteSettings());
    fetch("/api/public-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok && d?.config) setSettings((prev) => ({ ...prev, ...d.config }));
      })
      .catch(() => {});
  }, []);

  const isProd = process.env.NODE_ENV === "production";
  const ownerUpi = settings.upiId || "Q607690620@ybl";
  const ownerPhoneDigits = String(settings.phone || "9798093596").replace(/\D/g, "").slice(-10) || "9798093596";
  const ownerName = settings.ownerName || "Jeeshan Ali";
  const ownerPhoneHref = `tel:+91${ownerPhoneDigits}`;
  const ownerDisplayPhone = `+91 ${ownerPhoneDigits}`;

  const name = params.get("name") || "Pure Aqua Customer";
  const bill = Number(params.get("bill") || 0);
  const paid = Number(params.get("paid") || 0);
  const dueParam = Number(params.get("due") || Math.max(0, bill - paid));
  const jars = Number(params.get("jars") || 0);
  const effectiveDue = Number(payAmountInput || dueParam || 20);

  const upiAmountPart = effectiveDue > 0 ? `&am=${effectiveDue}` : "";
  const upiQuery = `pa=${encodeURIComponent(ownerUpi)}&pn=${encodeURIComponent(`${ownerName} Pure Aqua`)}${upiAmountPart}&cu=INR&tn=${encodeURIComponent(`Pure Aqua Khata - ${name}`)}`;
  const upiDeepLink = `upi://pay?${upiQuery}`;

  async function copyUpi() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(ownerUpi);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.alert(`UPI ID: ${ownerUpi}`);
    }
  }

  async function startGatewayCheckout() {
    if (!Number.isFinite(effectiveDue) || effectiveDue < 1) {
      setGatewayError("Kripya ₹1 ya usse zyada valid amount daalein.");
      return;
    }
    setGatewayError("");
    setGatewayBusy(true);
    try {
      const resp = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountInr: effectiveDue,
          receiptId: `KH-${Date.now().toString().slice(-6)}`,
          customerName: name,
          customerPhone: "",
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || "Payment gateway start nahi ho paaya.");
      }
      setGatewaySession(data);

      if (data.gateway === "razorpay" && data.keyId) {
        const loaded = await loadRazorpayCheckoutScript();
        if (!loaded || typeof window.Razorpay !== "function") {
          throw new Error("Razorpay Checkout load nahi ho paaya.");
        }
        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amountPaise,
          currency: data.currency || "INR",
          name: `${settings.brandTitle || "Pure Aqua"} Balidih`,
          description: `Khata Bill Payment - ${name}`,
          order_id: data.orderId,
          prefill: { name },
          theme: { color: "#0284c7" },
          handler: async (rzpRes) => {
            const vResp = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                gateway: "razorpay",
                razorpay_order_id: rzpRes.razorpay_order_id,
                razorpay_payment_id: rzpRes.razorpay_payment_id,
                razorpay_signature: rzpRes.razorpay_signature,
              }),
            });
            const vData = await vResp.json();
            if (!vResp.ok || !vData.verified) {
              setGatewayError(vData.error || "Signature verification failed!");
              return;
            }
            setReceipt({ ...vData, amountInr: effectiveDue });
          },
        });
        rzp.open();
      }
    } catch (err) {
      setGatewayError(err.message || "Payment gateway error");
    } finally {
      setGatewayBusy(false);
    }
  }

  async function verifyUtrSubmission(e) {
    e.preventDefault();
    setGatewayError("");
    try {
      const resp = await fetch("/api/payment/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gateway: "utr",
          utrNumber: utrInput,
          amountInr: effectiveDue,
        }),
      });
      const vData = await resp.json();
      if (!resp.ok || !vData.ok) {
        setGatewayError(vData.error || "Sahi 12-digit UTR daalein.");
        return;
      }
      setReceipt({ ...vData, amountInr: effectiveDue });
    } catch {
      setGatewayError("Network error — UTR submit nahi ho paaya.");
    }
  }

  async function runSandboxDemoPay() {
    if (!gatewaySession) return;
    setGatewayError("");
    try {
      const resp = await fetch("/api/payment/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gateway: "demo_test",
          orderId: gatewaySession.orderId,
          amountPaise: gatewaySession.amountPaise,
          token: gatewaySession.token,
        }),
      });
      const vData = await resp.json();
      if (!resp.ok || !vData.verified) {
        setGatewayError(vData.error || "Sandbox verification failed.");
        return;
      }
      setReceipt({ ...vData, amountInr: effectiveDue });
    } catch {
      setGatewayError("Network error while testing sandbox gateway.");
    }
  }

  const verifiedWaHref = receipt
    ? `https://wa.me/91${ownerPhoneDigits}?text=${encodeURIComponent(
        [
          `Namaste ${ownerName} ji!`,
          receipt.status === "paid_verified"
            ? "✅ PAYMENT VERIFIED & PAID (Razorpay)"
            : receipt.status === "paid_demo"
            ? "🧪 SANDBOX TEST PAYMENT VERIFIED"
            : `🟡 UPI PAYMENT UTR SUBMITTED (${receipt.utrNumber})`,
          `Naam: ${name}`,
          `Amount: ₹${receipt.amountInr}`,
          `Payment Ref ID: ${receipt.paymentId}`,
          `Time: ${receipt.verifiedAt}`,
        ].join("\n")
      )}`
    : `https://wa.me/91${ownerPhoneDigits}`;

  return (
    <main className="min-h-screen bg-gradient-to-b from-sky-950 via-sky-900 to-cyan-800 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <header className="bg-gradient-to-r from-sky-950 to-cyan-700 px-6 py-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-200">Pure Aqua Balidih • Verified Payment</p>
              <h1 className="mt-1 text-2xl font-black tracking-tight">💧 Digital Bill &amp; Pay</h1>
            </div>
            <a
              href="/"
              className="rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              Website
            </a>
          </div>
        </header>

        <div className="space-y-5 p-5 sm:p-6">
          {receipt ? (
            <section className="space-y-4">
              <div
                className={`rounded-2xl border p-5 text-center ${
                  receipt.status === "utr_pending_owner_check" || receipt.status === "utr_submitted"
                    ? "border-amber-200 bg-amber-50"
                    : "border-emerald-200 bg-emerald-50"
                }`}
              >
                <span
                  className={`inline-grid size-14 place-items-center rounded-full text-2xl font-black text-white shadow-md ${
                    receipt.status === "utr_pending_owner_check" || receipt.status === "utr_submitted"
                      ? "bg-amber-600"
                      : "bg-emerald-600"
                  }`}
                >
                  {receipt.status === "utr_pending_owner_check" || receipt.status === "utr_submitted" ? (
                    "⏳"
                  ) : (
                    <svg className="size-8" viewBox="0 0 52 52" fill="none">
                      <path
                        d="M14 27 L23 36 L38 17"
                        stroke="currentColor"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ strokeDasharray: 48, strokeDashoffset: 0 }}
                      />
                    </svg>
                  )}
                </span>
                <h2 className="mt-2 text-lg font-black text-slate-900">
                  {receipt.status === "paid_verified"
                    ? "Payment Successful & Verified!"
                    : receipt.status === "paid_demo"
                    ? "Sandbox Test Payment Verified!"
                    : "UTR Submitted • Owner Verification Pending"}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {receipt.status === "utr_pending_owner_check" || receipt.status === "utr_submitted"
                    ? "🟡 Aapka 12-digit UTR darj ho gaya hai. Owner PhonePe/Paytm check karne ke baad Paid Receipt milegi."
                    : "Server HMAC-SHA256 verification successful raha."}
                </p>
              </div>

              <div className="space-y-2 rounded-2xl border border-dashed border-sky-300 bg-sky-50/70 p-4 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Customer</span><strong>{name}</strong></div>
                <div className="flex justify-between"><span className="text-slate-500">Amount Paid</span><strong className="text-emerald-700">{money(receipt.amountInr)}</strong></div>
                <div className="flex justify-between"><span className="text-slate-500">Payment Ref ID</span><strong>{receipt.paymentId}</strong></div>
                <div className="flex justify-between"><span className="text-slate-500">Method</span><strong>{receipt.method}</strong></div>
                <div className="flex justify-between"><span className="text-slate-500">Time</span><strong>{receipt.verifiedAt}</strong></div>
              </div>

              <a
                href={verifiedWaHref}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700"
              >
                💬 Verified Paid Receipt WhatsApp Pe Bhejein
              </a>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                >
                  🖨️ Print Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  ← Wapas Pay Page
                </button>
              </div>
            </section>
          ) : (
            <>
              <section className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Customer Khata</p>
                    <h2 className="text-lg font-black text-slate-900">{name}</h2>
                  </div>
                  {jars > 0 && (
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-sky-800 ring-1 ring-sky-200">
                      🫙 {jars} Khali Jar
                    </span>
                  )}
                </div>

                {(bill > 0 || paid > 0 || dueParam > 0) && (
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-100">
                      <span className="block text-[10px] font-bold text-slate-400">Kul Bill</span>
                      <strong className="text-sm font-black text-slate-800">{money(bill)}</strong>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-emerald-100">
                      <span className="block text-[10px] font-bold text-emerald-700">Jama Hua</span>
                      <strong className="text-sm font-black text-emerald-700">{money(paid)}</strong>
                    </div>
                    <div className={`rounded-xl p-2.5 ${dueParam > 0 ? "bg-rose-50 ring-1 ring-rose-200" : "bg-emerald-50 ring-1 ring-emerald-200"}`}>
                      <span className="block text-[10px] font-bold text-slate-500">Abhi Baaki</span>
                      <strong className={`text-sm font-black ${dueParam > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                        {dueParam > 0 ? money(dueParam) : "₹0 Clear"}
                      </strong>
                    </div>
                  </div>
                )}

                {dueParam <= 0 && (
                  <div className="mt-3">
                    <label className="block text-[11px] font-bold text-slate-600">Pay Karne ka Amount (₹):</label>
                    <input
                      type="number"
                      min="1"
                      value={payAmountInput}
                      onChange={(e) => setPayAmountInput(e.target.value)}
                      placeholder="Jaise: 200"
                      className="mt-1 w-full rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm font-bold outline-none"
                    />
                  </div>
                )}
              </section>

              {/* Primary Verified Payment Gateway Trigger */}
              <button
                type="button"
                disabled={gatewayBusy}
                onClick={startGatewayCheckout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-700 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-900/20 hover:brightness-110 disabled:opacity-60"
              >
                {gatewayBusy ? "⏳ Secure Gateway Khul Raha Hai..." : `💳 Pay ${money(effectiveDue)} Online (Verified Gateway)`}
              </button>

              {!isProd && gatewaySession?.gateway === "demo_utr" && (
                <div className="space-y-2 rounded-2xl border border-dashed border-sky-300 bg-sky-50 p-3 text-center">
                  <p className="text-[11px] font-bold text-sky-900">
                    Dev Sandbox Mode (Localhost Only):
                  </p>
                  <button
                    type="button"
                    onClick={runSandboxDemoPay}
                    className="w-full rounded-xl bg-sky-700 py-2 text-xs font-extrabold text-white hover:bg-sky-800"
                  >
                    🧪 Simulate Verified Gateway Payment (Dev Only)
                  </button>
                </div>
              )}

              {/* Direct QR Scanner + 12-Digit UTR Verify */}
              <section className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                <p className="text-xs font-extrabold uppercase tracking-wider text-purple-800">PhonePe • GPay • Paytm • Any UPI</p>
                <div className="mx-auto mt-3 max-w-[210px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
                  <img
                    src="/assets/phonepe-qr.jpg"
                    alt={`Pure Aqua Balidih PhonePe QR Scanner - ${ownerName}`}
                    className="h-auto w-full rounded-xl object-contain"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <code className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-950">
                    {ownerUpi}
                  </code>
                  <button
                    type="button"
                    onClick={copyUpi}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {copied ? "✓ Copied!" : "📋 Copy"}
                  </button>
                </div>

                <a
                  href={upiDeepLink}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 py-2.5 text-xs font-extrabold text-purple-900 hover:bg-purple-100"
                >
                  📱 Direct UPI App Kholein ({money(effectiveDue)})
                </a>

                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <a
                    href={`phonepe://pay?${upiQuery}`}
                    className="rounded-lg border border-purple-200 bg-white py-1.5 text-[11px] font-bold text-purple-800 hover:bg-purple-50"
                  >
                    PhonePe
                  </a>
                  <a
                    href={`tez://upi/pay?${upiQuery}`}
                    className="rounded-lg border border-sky-200 bg-white py-1.5 text-[11px] font-bold text-sky-800 hover:bg-sky-50"
                  >
                    Google Pay
                  </a>
                  <a
                    href={`paytmmp://pay?${upiQuery}`}
                    className="rounded-lg border border-cyan-200 bg-white py-1.5 text-[11px] font-bold text-cyan-800 hover:bg-cyan-50"
                  >
                    Paytm
                  </a>
                </div>

                <form onSubmit={verifyUtrSubmission} className="mt-3 border-t border-slate-100 pt-3 text-left">
                  <label className="block text-[11px] font-bold text-slate-600">
                    QR scan karke pay kiya? 12-digit UTR / Ref No. daalein:
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="12-digit UTR number"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold outline-none focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-emerald-700"
                    >
                      ✓ Verify UTR
                    </button>
                  </div>
                </form>
              </section>

              {gatewayError && (
                <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                  ⚠️ {gatewayError}
                </p>
              )}

              <p className="pt-1 text-center text-xs text-slate-500">
                Owner: <strong>{ownerName}</strong> •{" "}
                <a href={ownerPhoneHref} className="font-bold text-sky-800 hover:underline">
                  {ownerDisplayPhone}
                </a>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function PayPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center bg-sky-950 p-6 text-white">
          <p className="text-sm font-bold">Pure Aqua Payment QR loading...</p>
        </main>
      }
    >
      <PayContent />
    </Suspense>
  );
}
