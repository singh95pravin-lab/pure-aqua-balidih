"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar } from "lucide-react";
import { generateCustomerQrStickerDataUrl } from "../../components/admin/KhataQrBill";
import KhataStats from "../../components/admin/KhataStats";
import {
  AiAssistantPanel,
  DataHealthPanel,
  SmartFollowUpPanel,
  SummaryComparisonPanel,
} from "./components/KhataIntelligencePanels";
import {
  analyzeCustomerIntelligence,
  auditKhataHealth,
  buildFollowUpQueue,
} from "./khataIntelligence";

export const KHATA_KEY = "pure_aqua_khata_v2";
const OWNER_UPI_ID = "Q607690620@ybl";
const OWNER_PHONE = "+91 9798093596";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function todayIso() {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
  return ist.toISOString().slice(0, 10);
}

function offsetIso(deltaDays) {
  const ist = new Date(Date.now() + (5.5 * 3600 + deltaDays * 86400) * 1000);
  return ist.toISOString().slice(0, 10);
}

const MONTH_MAP = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function resolveTxIsoDate(tx) {
  if (!tx) return "";
  if (typeof tx.isoDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tx.isoDate)) {
    return tx.isoDate;
  }
  const raw = String(tx.date || "").trim();
  const isoMatch = raw.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];

  const dmyMatch = raw.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, "0");
    const mon = MONTH_MAP[dmyMatch[2].toLowerCase()];
    if (mon) return `${dmyMatch[3]}-${mon}-${day}`;
  }

  const dmMatch = raw.match(/(\d{1,2})\s+([A-Za-z]{3})/);
  if (dmMatch) {
    const day = dmMatch[1].padStart(2, "0");
    const mon = MONTH_MAP[dmMatch[2].toLowerCase()];
    if (mon) {
      const now = new Date();
      let year = now.getFullYear();
      if (Number(mon) > now.getMonth() + 2) year -= 1;
      return `${year}-${mon}-${day}`;
    }
  }
  return "";
}

function formatEntryDateDisplay(iso) {
  const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? iso : todayIso();
  if (safeIso === todayIso()) {
    return nowStamp();
  }
  const [y, m, d] = safeIso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function buildEntryCreatedAtIso(iso) {
  const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "")) ? iso : todayIso();
  if (safeIso === todayIso()) {
    return new Date().toISOString();
  }
  return `${safeIso}T12:00:00+05:30`;
}

function resolveTxSortMs(tx, fallbackIdx = 0) {
  if (!tx) return 0;
  if (tx.createdAtIso) {
    const ms = Date.parse(tx.createdAtIso);
    if (!Number.isNaN(ms)) return ms;
  }
  const iso = resolveTxIsoDate(tx);
  if (iso) {
    const dayMs = Date.parse(`${iso}T12:00:00+05:30`);
    if (!Number.isNaN(dayMs)) return dayMs - fallbackIdx;
  }
  return Math.max(0, 100000 - fallbackIdx);
}

function formatDayLabel(iso) {
  if (!iso) return "";
  const today = todayIso();
  const yesterday = offsetIso(-1);
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const shortText = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  if (iso === today) return `Aaj (${shortText})`;
  if (iso === yesterday) return `Kal (${shortText})`;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function nowStamp() {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function createSampleCustomers() {
  const today = todayIso();
  const pastDue = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  const nextDue = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  return [
    {
      id: "KH-101",
      name: "Sanjay Mahato",
      phone: "9835144210",
      address: "Balidih Basti, Durga Mandir Chowk",
      category: "Ghar",
      defaultRate: 20,
      jarsWithCustomer: 2,
      dueDate: nextDue,
      transactions: [
        {
          id: "TX-1001",
          type: "bill",
          amount: 1200,
          jarsGiven: 60,
          jarsReturned: 58,
          mode: "Udhaar",
          note: "Monthly 20L RO jar hisaab (60 jars)",
          date: "08 Dec, 09:15 am",
        },
        {
          id: "TX-1002",
          type: "payment",
          amount: 800,
          jarsGiven: 0,
          jarsReturned: 0,
          mode: "UPI",
          note: "PhonePe se jama hua",
          date: "12 Dec, 06:30 pm",
        },
      ],
    },
    {
      id: "KH-102",
      name: "Tiwari Utsav Vatika",
      phone: "9123488109",
      address: "Kurmidih Main Road, Balidih",
      category: "Event",
      defaultRate: 18,
      jarsWithCustomer: 8,
      dueDate: today,
      transactions: [
        {
          id: "TX-1003",
          type: "bill",
          amount: 2700,
          jarsGiven: 150,
          jarsReturned: 142,
          mode: "Udhaar",
          note: "Function bulk 150 jars @ ₹18 (10% OFF)",
          date: "14 Dec, 11:20 am",
        },
        {
          id: "TX-1004",
          type: "payment",
          amount: 1500,
          jarsGiven: 0,
          jarsReturned: 0,
          mode: "Cash",
          note: "Advance cash jama",
          date: "14 Dec, 11:25 am",
        },
      ],
    },
    {
      id: "KH-103",
      name: "Rakesh Hotel & Chai Dukaan",
      phone: "9431177820",
      address: "Near Balidih Railway Crossing",
      category: "Dukaan",
      defaultRate: 20,
      jarsWithCustomer: 0,
      dueDate: "",
      transactions: [
        {
          id: "TX-1005",
          type: "bill",
          amount: 600,
          jarsGiven: 30,
          jarsReturned: 30,
          mode: "Udhaar",
          note: "Weekly dukaan jar supply",
          date: "10 Dec, 08:00 am",
        },
        {
          id: "TX-1006",
          type: "payment",
          amount: 600,
          jarsGiven: 0,
          jarsReturned: 0,
          mode: "UPI",
          note: "Poora hisaab clear",
          date: "15 Dec, 05:10 pm",
        },
      ],
    },
    {
      id: "KH-104",
      name: "Shree Sweets (Anjali Devi)",
      phone: "9709211450",
      address: "Main Road, Balidih Bazaar",
      category: "Dukaan",
      defaultRate: 20,
      jarsWithCustomer: 4,
      dueDate: pastDue,
      transactions: [
        {
          id: "TX-1007",
          type: "bill",
          amount: 1850,
          jarsGiven: 92,
          jarsReturned: 88,
          mode: "Udhaar",
          note: "20L RO jars + function extra",
          date: "05 Dec, 04:45 pm",
        },
        {
          id: "TX-1008",
          type: "payment",
          amount: 350,
          jarsGiven: 0,
          jarsReturned: 0,
          mode: "Cash",
          note: "Part payment cash",
          date: "11 Dec, 07:15 pm",
        },
      ],
    },
  ];
}

export function summarizeCustomer(customer) {
  const txs = Array.isArray(customer.transactions) ? customer.transactions : [];
  const currentMonthPrefix = todayIso().slice(0, 7);
  let totalBill = 0;
  let totalPaid = 0;
  let totalJarsDelivered = 0;
  let emptyJarsReturned = 0;
  let jarsThisMonth = 0;

  txs.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    if (tx.type === "bill") totalBill += amt;
    else if (tx.type === "payment") totalPaid += amt;
    else if (tx.type === "adjustment") {
      if (tx.adjustmentDirection === "credit") totalPaid += amt;
      else totalBill += amt;
    }
    const given = Number(tx.jarsGiven || 0);
    const returned = Number(tx.jarsReturned || 0);
    totalJarsDelivered += given;
    emptyJarsReturned += returned;
    const txIso = resolveTxIsoDate(tx);
    if (given > 0 && (!txIso || txIso.startsWith(currentMonthPrefix))) {
      jarsThisMonth += given;
    }
  });

  // Fallback for legacy imported records with initial jar offset but no jar tx
  if (totalJarsDelivered === 0 && emptyJarsReturned === 0 && Number(customer.jarsWithCustomer || 0) > 0) {
    totalJarsDelivered = Number(customer.jarsWithCustomer);
  }

  emptyJarsReturned = Math.max(0, emptyJarsReturned);
  const due = totalBill - totalPaid;
  const pendingEmptyJars = Math.max(0, totalJarsDelivered - emptyJarsReturned);
  const jarBalance = pendingEmptyJars;
  const today = todayIso();
  const isOverdue = due > 0 && Boolean(customer.dueDate) && customer.dueDate <= today;
  const lastTx = txs[0] || txs[txs.length - 1] || null;

  return {
    totalBill,
    totalPaid,
    due,
    totalJarsDelivered,
    emptyJarsReturned,
    pendingEmptyJars,
    jarsThisMonth,
    jarBalance,
    isOverdue,
    lastTx,
  };
}

function parseIsoDayMs(iso) {
  const parts = String(iso || "").split("-");
  if (parts.length !== 3) return NaN;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
}

function addDaysIso(iso, days) {
  const ms = parseIsoDayMs(iso);
  if (Number.isNaN(ms)) return "";
  const d = new Date(ms + days * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function computeRepeatAlert(customer, orders = []) {
  const custPhone = cleanPhone10(customer.phone);
  const dateSet = new Set();

  (customer.transactions || []).forEach((tx) => {
    if (tx.type === "bill" || Number(tx.jarsGiven || 0) > 0) {
      const iso = resolveTxIsoDate(tx);
      if (iso) dateSet.add(iso);
    }
  });

  (orders || []).forEach((ord) => {
    const ordPhone = cleanPhone10(ord.phone);
    if (custPhone && ordPhone === custPhone) {
      const iso = resolveTxIsoDate({ isoDate: ord.isoDate, date: ord.createdAt });
      if (iso) dateSet.add(iso);
    }
  });

  const sortedDates = Array.from(dateSet).sort((a, b) => a.localeCompare(b));
  if (sortedDates.length === 0) return null;

  let avgDays = 3;
  if (sortedDates.length >= 2) {
    const gaps = [];
    for (let i = 1; i < sortedDates.length; i += 1) {
      const diff = Math.round((parseIsoDayMs(sortedDates[i]) - parseIsoDayMs(sortedDates[i - 1])) / 86400000);
      if (diff >= 1) gaps.push(diff);
    }
    if (gaps.length > 0) {
      avgDays = Math.max(1, Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length));
    }
  }

  const lastOrderIso = sortedDates[sortedDates.length - 1];
  const nextExpectedIso = addDaysIso(lastOrderIso, avgDays);
  const today = todayIso();
  const daysUntilDue = Math.round((parseIsoDayMs(nextExpectedIso) - parseIsoDayMs(today)) / 86400000);

  return {
    avgDays,
    lastOrderIso,
    nextExpectedIso,
    daysUntilDue,
    isDueOrOverdue: daysUntilDue <= 0,
    orderCount: sortedDates.length,
  };
}

export function buildRepeatNudgeWhatsappUrl(customer) {
  const name = customer.name || "Customer";
  const msg = `Namaste ${name} ji, kya aaj Pure Aqua ka paani jar bhejna hai? Reply karein, turant pahunch jayega.`;
  return `https://wa.me/91${cleanPhone10(customer.phone)}?text=${encodeURIComponent(msg)}`;
}

function buildPayLinks(customer, summary, siteSettings = {}) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const ownerUpi = siteSettings.upiId || OWNER_UPI_ID;
  const ownerName = siteSettings.ownerName || "Jeeshan Ali";
  const dueAmt = Math.max(0, Number(summary.due || 0));
  const payQuery = new URLSearchParams({
    name: customer.name || "Customer",
    bill: String(summary.totalBill || 0),
    paid: String(summary.totalPaid || 0),
    due: String(dueAmt),
    jars: String(summary.jarBalance || 0),
  }).toString();

  const payPageUrl = origin ? `${origin}/pay?${payQuery}` : `/pay?${payQuery}`;
  const qrPhotoUrl = origin ? `${origin}/assets/phonepe-qr.jpg` : `/assets/phonepe-qr.jpg`;
  const upiDeepLink = `upi://pay?pa=${ownerUpi}&pn=${encodeURIComponent(`${ownerName} Pure Aqua`)}${
    dueAmt > 0 ? `&am=${dueAmt}` : ""
  }&cu=INR&tn=${encodeURIComponent(`Pure Aqua Khata - ${customer.name}`)}`;

  return { payPageUrl, qrPhotoUrl, upiDeepLink };
}

export function buildWhatsappMessage(customer, summary, siteSettings = {}) {
  const brandTitle = siteSettings.brandTitle || "Pure Aqua";
  const ownerUpi = siteSettings.upiId || OWNER_UPI_ID;
  const ownerName = siteSettings.ownerName || "Jeeshan Ali";
  const phoneDigits = String(siteSettings.phone || "9798093596").replace(/\D/g, "").slice(-10) || "9798093596";
  const ownerPhoneDisplay = `+91 ${phoneDigits}`;
  const recentTxs = (customer.transactions || []).slice(0, 3);
  const { payPageUrl, qrPhotoUrl, upiDeepLink } = buildPayLinks(customer, summary, siteSettings);
  const statusLine =
    summary.due > 0
      ? `*Pending Balance (Udhaar): ₹${summary.due.toLocaleString("en-IN")}*`
      : summary.due < 0
      ? `*Advance Jama: ₹${Math.abs(summary.due).toLocaleString("en-IN")}*`
      : `*Pending Balance: ₹0 (Hisaab Clear ✓)*`;

  const lines = [
    `*${brandTitle} Balidih — Monthly Bill & Udhaar Reminder* 💧`,
    `Namaste *${customer.name}* ji!`,
    customer.address ? `Pata: ${customer.address}` : "",
    ``,
    `• Is Mahine Kul Jars (This Month): *${summary.jarsThisMonth} Jars*`,
    `• Kul Bill: ₹${summary.totalBill.toLocaleString("en-IN")} | Jama: ₹${summary.totalPaid.toLocaleString("en-IN")}`,
    `• ${statusLine}`,
    `• Pending Empty Jars (Khali Jar Baaki): *${summary.pendingEmptyJars} Jars* (Delivered: ${summary.totalJarsDelivered}, Returned: ${summary.emptyJarsReturned})`,
    ...(recentTxs.length
      ? [
          ``,
          `*Haal ke Entries:*`,
          ...recentTxs.map(
            (tx) =>
              `- ${tx.type === "payment" ? "Jama (-)" : "Bill (+)"} ₹${Number(tx.amount || 0).toLocaleString("en-IN")} (${tx.note || tx.mode}) • ${tx.date}`
          ),
        ]
      : []),
    ``,
    `*Scan & Pay / Online Payment:*`,
    `📱 *QR Scanner & Bill Link:* ${payPageUrl}`,
    `🖼️ *PhonePe QR Photo:* ${qrPhotoUrl}`,
    `💳 *Direct UPI App Pay:* ${upiDeepLink}`,
    `🔢 *UPI ID:* ${ownerUpi} (PhonePe / GPay / Paytm)`,
    `📞 Call / Support: ${ownerPhoneDisplay} (${ownerName})`,
  ].filter((l) => l !== null && l !== undefined);

  return `https://wa.me/91${cleanPhone10(customer.phone)}?text=${encodeURIComponent(lines.join("\n"))}`;
}

async function createQrBillCardBlob(customer, summary, siteSettings = {}) {
  const ownerUpi = siteSettings.upiId || OWNER_UPI_ID;
  const ownerName = siteSettings.ownerName || "Jeeshan Ali";
  const phoneDigits = String(siteSettings.phone || "9798093596").replace(/\D/g, "").slice(-10) || "9798093596";
  const ownerPhoneDisplay = `+91 ${phoneDigits}`;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 980;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Clean white card background
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header ocean gradient
  const grad = ctx.createLinearGradient(0, 0, canvas.width, 150);
  grad.addColorStop(0, "#082f49");
  grad.addColorStop(1, "#0284c7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, 148);

  ctx.fillStyle = "#bae6fd";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("PURE AQUA BALIDIH • DIGITAL KHATA & QR BILL", 36, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("💧 Pure Aqua RO Plant", 36, 94);

  ctx.font = "600 20px sans-serif";
  ctx.fillStyle = "#e0f2fe";
  ctx.fillText(`Owner: ${ownerName}  •  ${ownerPhoneDisplay}`, 36, 128);

  // Customer info box
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(32, 170, 656, 224, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0369a1";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("CUSTOMER DETAILS", 56, 204);

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText(customer.name || "Customer", 56, 240);

  ctx.fillStyle = "#475569";
  ctx.font = "600 20px sans-serif";
  ctx.fillText(`Phone: +91 ${customer.phone || ""}   •   Date: ${nowStamp()}`, 56, 272);

  // 3 Balance mini-cards
  const cols = [
    { label: "KUL BILL", val: `₹${summary.totalBill.toLocaleString("en-IN")}`, bg: "#f1f5f9", fg: "#0f172a" },
    { label: "JAMA HUA", val: `₹${summary.totalPaid.toLocaleString("en-IN")}`, bg: "#ecfdf5", fg: "#047857" },
    {
      label: summary.due > 0 ? "ABHI BAAKI" : "STATUS",
      val: summary.due > 0 ? `₹${summary.due.toLocaleString("en-IN")}` : "Clear ✓",
      bg: summary.due > 0 ? "#fff1f2" : "#ecfdf5",
      fg: summary.due > 0 ? "#be123c" : "#047857",
    },
  ];
  cols.forEach((col, i) => {
    const bx = 54 + i * 206;
    ctx.fillStyle = col.bg;
    ctx.beginPath();
    ctx.roundRect(bx, 296, 192, 78, 14);
    ctx.fill();
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(col.label, bx + 14, 322);
    ctx.fillStyle = col.fg;
    ctx.font = "bold 27px sans-serif";
    ctx.fillText(col.val, bx + 14, 358);
  });

  // QR Scanner Card
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#7dd3fc";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(32, 412, 656, 536, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#5b21b6";
  ctx.textAlign = "center";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("SCAN & PAY • PhonePe / GPay / Paytm / BHIM UPI", 360, 452);

  try {
    const qrImg = await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = "/assets/phonepe-qr.jpg";
    });
    const maxW = 350;
    const maxH = 385;
    const ratio = Math.min(maxW / qrImg.width, maxH / qrImg.height);
    const drawW = Math.round(qrImg.width * ratio);
    const drawH = Math.round(qrImg.height * ratio);
    const dx = Math.round((720 - drawW) / 2);
    const dy = 472;
    ctx.drawImage(qrImg, dx, dy, drawW, drawH);
  } catch {
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(`UPI ID: ${ownerUpi}`, 360, 660);
  }

  ctx.fillStyle = "#0c4a6e";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(`UPI ID: ${ownerUpi}`, 360, 892);
  ctx.fillStyle = "#64748b";
  ctx.font = "600 18px sans-serif";
  ctx.fillText(`Khali Jar Balance: ${summary.jarBalance} Jars   •   Dhanyavaad!`, 360, 926);
  ctx.textAlign = "left";

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

export default function KhataBook({
  orders = [],
  siteSettings = {},
  customers: controlledCustomers = null,
  onChangeCustomers = null,
  archivedCustomers: controlledArchive = null,
  onChangeArchivedCustomers = null,
  firebaseStatus = "connecting",
  showDemoReset = false,
}) {
  const activeUpi = siteSettings.upiId || OWNER_UPI_ID;
  const activeOwnerName = siteSettings.ownerName || "Jeeshan Ali";
  const activePhoneDigits = String(siteSettings.phone || "9798093596").replace(/\D/g, "").slice(-10) || "9798093596";
  const activePhoneDisplay = `+91 ${activePhoneDigits}`;
  const isControlled = Array.isArray(controlledCustomers) && typeof onChangeCustomers === "function";
  const [localCustomers, setLocalCustomers] = useState([]);
  const [localArchive, setLocalArchive] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const customers = isControlled ? controlledCustomers : localCustomers;
  const setCustomers = (updater) => {
    if (isControlled) {
      const next = typeof updater === "function" ? updater(controlledCustomers) : updater;
      onChangeCustomers(next);
    } else {
      setLocalCustomers(updater);
    }
  };
  const isArchiveControlled = Array.isArray(controlledArchive) && typeof onChangeArchivedCustomers === "function";
  const archivedCustomers = isArchiveControlled ? controlledArchive : localArchive;
  const setArchivedCustomers = (updater) => {
    if (isArchiveControlled) {
      const next = typeof updater === "function" ? updater(controlledArchive) : updater;
      onChangeArchivedCustomers(next);
    } else {
      setLocalArchive(updater);
    }
  };
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | due | overdue | settled
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDay, setSelectedDay] = useState(() => todayIso());
  const [toastMsg, setToastMsg] = useState("");

  // Manual Customer Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [formState, setFormState] = useState({
    name: "",
    phone: "",
    address: "",
    category: "Ghar",
    defaultRate: "20",
    jarsGiven: "1",
    jarsReturned: "0",
    totalBill: "20",
    paidAmount: "0",
    billAutoSync: true,
    mode: "Cash",
    entryDate: todayIso(),
    dueDate: "",
    note: "20L Fresh RO Jar",
  });
  const [formError, setFormError] = useState("");

  // Quick Entry inside Passbook Drawer
  const [quickTx, setQuickTx] = useState({
    type: "payment", // payment | bill | jar_return
    amount: "",
    jars: "",
    mode: "UPI",
    note: "",
    txDate: todayIso(),
  });
  const [editingTxDate, setEditingTxDate] = useState(null); // { txId, date }

  // QR + Bill Image Share Modal State
  const [qrShareModal, setQrShareModal] = useState(null);
  const [showMyQrModal, setShowMyQrModal] = useState(false);
  const [qrStickerModal, setQrStickerModal] = useState(null);
  const [billingQueueOpen, setBillingQueueOpen] = useState(false);
  const [billingQueueIndex, setBillingQueueIndex] = useState(0);
  const [billingQueueSentIds, setBillingQueueSentIds] = useState([]);
  const [mobilePassbookOpen, setMobilePassbookOpen] = useState(false);

  // Intelligence views & traceable adjustment state
  const [khataView, setKhataView] = useState("ledger"); // ledger | summary | followup | health | assistant
  const [txFilter, setTxFilter] = useState("all"); // all | bill | payment | jars | adjustment
  const [showAdjustForm, setShowAdjustForm] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    direction: "credit", // credit (reduces due) | debit (increases due)
    amount: "",
    reason: "",
    pin: "",
  });
  const [adjustError, setAdjustError] = useState("");

  useEffect(() => {
    if (isControlled) {
      if (controlledCustomers.length > 0 && !selectedId) {
        setSelectedId(controlledCustomers[0].id);
      }
      setHydrated(true);
      return;
    }
    try {
      const saved = localStorage.getItem(KHATA_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLocalCustomers(parsed);
          setSelectedId(parsed[0].id);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // Fallback to empty list
    }
    setLocalCustomers([]);
    setHydrated(true);
  }, [isControlled, controlledCustomers]);

  useEffect(() => {
    if (isControlled || !hydrated) return;
    try {
      localStorage.setItem(KHATA_KEY, JSON.stringify(localCustomers));
    } catch {
      // Ignore quota exceeded
    }
  }, [isControlled, localCustomers, hydrated]);

  function notify(msg) {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(""), 4000);
  }

  function adjustEmptyJarReturned(custId, delta) {
    const today = todayIso();
    const quickId = `TX-RET-${today}`;
    let feedbackMsg = "";

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== custId) return c;
        const sum = summarizeCustomer(c);
        if (delta < 0 && sum.emptyJarsReturned <= 0) {
          feedbackMsg = `⚠️ ${c.name} ke Returned Empty Jars pehle se 0 hain.`;
          return c;
        }

        const existingIdx = (c.transactions || []).findIndex((t) => t.id === quickId);
        let nextTxs = [...(c.transactions || [])];

        if (existingIdx >= 0) {
          const curTx = nextTxs[existingIdx];
          const updatedRet = Number(curTx.jarsReturned || 0) + delta;
          if (updatedRet === 0 && Number(curTx.jarsGiven || 0) === 0 && Number(curTx.amount || 0) === 0) {
            nextTxs.splice(existingIdx, 1);
          } else {
            nextTxs[existingIdx] = {
              ...curTx,
              jarsReturned: updatedRet,
              note: `Khali Jar Wapas (${updatedRet >= 0 ? `+${updatedRet}` : updatedRet})`,
              date: nowStamp(),
              isoDate: today,
            };
          }
        } else {
          nextTxs.unshift({
            id: quickId,
            type: "note",
            amount: 0,
            jarsGiven: 0,
            jarsReturned: delta,
            mode: "Jar",
            note: `Khali Jar Wapas (${delta > 0 ? `+${delta}` : delta})`,
            date: nowStamp(),
            isoDate: today,
          });
        }

        const nextCustomer = {
          ...c,
          jarsWithCustomer: Math.max(0, sum.totalJarsDelivered - Math.max(0, sum.emptyJarsReturned + delta)),
          transactions: nextTxs,
        };
        const nextSum = summarizeCustomer(nextCustomer);
        feedbackMsg = `♻️ ${c.name}: Empty Returned = ${nextSum.emptyJarsReturned} | Pending Empty = ${nextSum.pendingEmptyJars}`;
        return nextCustomer;
      })
    );

    if (feedbackMsg) notify(feedbackMsg);
  }

  const totals = useMemo(() => {
    return customers.reduce(
      (acc, cust) => {
        const s = summarizeCustomer(cust);
        acc.totalBill += s.totalBill;
        acc.totalPaid += s.totalPaid;
        if (s.due > 0) {
          acc.totalDue += s.due;
          acc.dueCount += 1;
        }
        if (s.isOverdue) {
          acc.overdueCount += 1;
        }
        acc.totalJarsOut += s.jarBalance;
        return acc;
      },
      { totalBill: 0, totalPaid: 0, totalDue: 0, dueCount: 0, overdueCount: 0, totalJarsOut: 0 }
    );
  }, [customers]);

  const availableDays = useMemo(() => {
    const daySet = new Set([todayIso()]);
    customers.forEach((cust) => {
      (cust.transactions || []).forEach((tx) => {
        const iso = resolveTxIsoDate(tx);
        if (iso) daySet.add(iso);
      });
    });
    return Array.from(daySet).sort((a, b) => b.localeCompare(a));
  }, [customers]);

  const dailyReport = useMemo(() => {
    let saleAmount = 0;
    let paidAmount = 0;
    let sameDayPaidAmount = 0;
    let oldRecoveryAmount = 0;
    let newUdhaarAmount = 0;
    let billCount = 0;
    let paymentCount = 0;
    let jarsGiven = 0;
    let jarsReturned = 0;
    const entries = [];

    customers.forEach((cust) => {
      let custDayBill = 0;
      let custDayPaid = 0;

      (cust.transactions || []).forEach((tx) => {
        if (resolveTxIsoDate(tx) !== selectedDay) return;
        const amt = Number(tx.amount || 0);
        if (tx.type === "bill") {
          saleAmount += amt;
          custDayBill += amt;
          billCount += 1;
        } else if (tx.type === "payment") {
          paidAmount += amt;
          custDayPaid += amt;
          paymentCount += 1;
        } else if (tx.type === "adjustment") {
          if (tx.adjustmentDirection === "credit") {
            paidAmount += amt;
            custDayPaid += amt;
          } else {
            saleAmount += amt;
            custDayBill += amt;
          }
        }
        jarsGiven += Number(tx.jarsGiven || 0);
        jarsReturned += Number(tx.jarsReturned || 0);
        entries.push({
          customerId: cust.id,
          customerName: cust.name,
          customerPhone: cust.phone,
          tx,
        });
      });

      const sameDayForCust = Math.min(custDayBill, custDayPaid);
      const oldRecForCust = Math.max(0, custDayPaid - sameDayForCust);
      const newDueForCust = Math.max(0, custDayBill - sameDayForCust);
      sameDayPaidAmount += sameDayForCust;
      oldRecoveryAmount += oldRecForCust;
      newUdhaarAmount += newDueForCust;
    });

    return {
      saleAmount,
      paidAmount,
      sameDayPaidAmount,
      oldRecoveryAmount,
      netDue: newUdhaarAmount,
      billCount,
      paymentCount,
      jarsGiven,
      jarsReturned,
      entries,
    };
  }, [customers, selectedDay]);

  const enrichedCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .map((c) => ({ customer: c, summary: summarizeCustomer(c) }))
      .filter(({ customer, summary }) => {
        if (filter === "due" && summary.due <= 0) return false;
        if (filter === "overdue" && !summary.isOverdue) return false;
        if (filter === "settled" && summary.due > 0) return false;
        if (!q) return true;
        return `${customer.name} ${customer.phone} ${customer.address} ${customer.category}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.summary.due - a.summary.due);
  }, [customers, filter, search]);

  const selectedEntry = useMemo(() => {
    const found = customers.find((c) => c.id === selectedId) || customers[0] || null;
    return found ? { customer: found, summary: summarizeCustomer(found) } : null;
  }, [customers, selectedId]);

  const selectedIntel = useMemo(
    () => (selectedEntry ? analyzeCustomerIntelligence(selectedEntry.customer, selectedEntry.summary) : null),
    [selectedEntry]
  );

  const followUpCount = useMemo(
    () => buildFollowUpQueue(customers, siteSettings).length,
    [customers, siteSettings]
  );

  const healthIssueCount = useMemo(
    () => auditKhataHealth(customers, orders, firebaseStatus).totalIssues,
    [customers, orders, firebaseStatus]
  );

  const filteredPassbookTxs = useMemo(() => {
    if (!selectedEntry) return [];
    const txs = [...(selectedEntry.customer.transactions || [])]
      .map((t, idx) => ({ t, sortMs: resolveTxSortMs(t, idx), idx }))
      .sort((a, b) => b.sortMs - a.sortMs || a.idx - b.idx)
      .map(({ t }) => t);
    if (txFilter === "all") return txs;
    if (txFilter === "bill") return txs.filter((t) => t.type === "bill");
    if (txFilter === "payment") return txs.filter((t) => t.type === "payment");
    if (txFilter === "jars") return txs.filter((t) => Number(t.jarsGiven || 0) > 0 || Number(t.jarsReturned || 0) > 0 || t.type === "note");
    if (txFilter === "adjustment") return txs.filter((t) => t.type === "adjustment");
    return txs;
  }, [selectedEntry, txFilter]);

  async function handleAuthorizedAdjustment(e) {
    e.preventDefault();
    if (!selectedEntry) return;
    const amt = Math.max(0, Number(adjustForm.amount || 0));
    const reason = adjustForm.reason.trim();

    if (amt <= 0) {
      setAdjustError("Sahi adjustment amount (₹) daalein.");
      return;
    }
    if (reason.length < 3) {
      setAdjustError("Adjustment ka reason likhna zaroori hai.");
      return;
    }
    if (!adjustForm.pin.trim()) {
      setAdjustError("Owner PIN daalein.");
      return;
    }

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_pin", pin: adjustForm.pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.verified) {
        setAdjustError(data?.error || "Galat Admin PIN — authorized adjustment cancel kiya gaya.");
        return;
      }
    } catch {
      setAdjustError("Server PIN verification failed.");
      return;
    }
    setAdjustError("");

    const newTx = {
      id: `ADJ-${Date.now()}`,
      type: "adjustment",
      adjustmentDirection: adjustForm.direction,
      amount: amt,
      jarsGiven: 0,
      jarsReturned: 0,
      mode: adjustForm.direction === "credit" ? "Credit Adj" : "Debit Adj",
      note: `[Authorized] ${reason}`,
      date: nowStamp(),
      isoDate: todayIso(),
      createdAtIso: new Date().toISOString(),
    };

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === selectedEntry.customer.id
          ? { ...c, transactions: [newTx, ...(c.transactions || [])] }
          : c
      )
    );
    setAdjustForm({ direction: "credit", amount: "", reason: "", pin: "" });
    setShowAdjustForm(false);
    notify(`⚖️ ${selectedEntry.customer.name} ke khate mein traceable adjustment save hua.`);
  }

  function reverseAdjustmentTx(custId, tx) {
    if (!tx || tx.type !== "adjustment" || tx.reversedBy) return;
    if (!window.confirm(`Is adjustment (${money(tx.amount)}) ko reverse karne ke liye ek counter-entry banayein?`)) return;
    const counterDirection = tx.adjustmentDirection === "credit" ? "debit" : "credit";
    const counterId = `ADJ-REV-${Date.now()}`;
    const counterTx = {
      id: counterId,
      type: "adjustment",
      adjustmentDirection: counterDirection,
      amount: Number(tx.amount || 0),
      jarsGiven: 0,
      jarsReturned: 0,
      mode: "Reversal",
      note: `Reversal of ${tx.id}: ${tx.note || ""}`,
      reversesTxId: tx.id,
      date: nowStamp(),
      isoDate: todayIso(),
      createdAtIso: new Date().toISOString(),
    };

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== custId) return c;
        const updatedTxs = (c.transactions || []).map((item) =>
          item.id === tx.id ? { ...item, reversedBy: counterId } : item
        );
        return { ...c, transactions: [counterTx, ...updatedTxs] };
      })
    );
    notify(`↩️ Adjustment ${tx.id} safely reversed via counter-entry.`);
  }

  function openNewManualModal(prefill = null) {
    setEditingCustomerId(null);
    setFormError("");
    setFormState({
      name: prefill?.name || "",
      phone: prefill?.phone || "",
      address: prefill?.address || "",
      category: "Ghar",
      defaultRate: "20",
      jarsGiven: prefill?.jars ? String(prefill.jars) : "1",
      jarsReturned: "0",
      totalBill: prefill?.totalBill !== undefined ? String(prefill.totalBill) : "20",
      paidAmount: prefill?.paid !== undefined ? String(prefill.paid) : "0",
      billAutoSync: prefill?.totalBill === undefined,
      mode: "Cash",
      entryDate: todayIso(),
      dueDate: "",
      note: "20L Fresh RO Jar",
    });
    setShowAddModal(true);
  }

  function openEditCustomerModal(cust) {
    setEditingCustomerId(cust.id);
    setFormError("");
    setFormState({
      name: cust.name,
      phone: cust.phone,
      address: cust.address,
      category: cust.category || "Ghar",
      defaultRate: String(cust.defaultRate || 20),
      jarsGiven: "0",
      jarsReturned: "0",
      totalBill: "0",
      paidAmount: "0",
      billAutoSync: false,
      mode: "Cash",
      entryDate: todayIso(),
      dueDate: cust.dueDate || "",
      note: "",
    });
    setShowAddModal(true);
  }

  function updateManualField(field, value) {
    setFormState((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "totalBill") {
        next.billAutoSync = false;
      } else if ((field === "jarsGiven" || field === "defaultRate") && prev.billAutoSync) {
        const jars = Math.max(0, Number(next.jarsGiven || 0));
        const rate = Math.max(0, Number(next.defaultRate || 20));
        next.totalBill = String(jars * rate);
      }
      return next;
    });
  }

  function handleSaveManualCustomer(e) {
    e.preventDefault();
    const name = formState.name.trim();
    const phone = cleanPhone10(formState.phone);
    const address = formState.address.trim() || "Balidih";

    if (name.length < 2) {
      setFormError("Kripya customer ka naam likhein.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setFormError("Sahi 10-digit Indian mobile number daalein.");
      return;
    }

    if (editingCustomerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editingCustomerId
            ? {
                ...c,
                name,
                phone,
                address,
                category: formState.category,
                defaultRate: Math.max(1, Number(formState.defaultRate) || 20),
                dueDate: formState.dueDate || "",
              }
            : c
        )
      );
      setShowAddModal(false);
      notify(`✅ ${name} ki details update ho gayi!`);
      return;
    }

    const totalBill = Math.max(0, Number(formState.totalBill || 0));
    const paidAmount = Math.max(0, Number(formState.paidAmount || 0));
    const jarsGiven = Math.max(0, Number(formState.jarsGiven || 0));
    const jarsReturned = Math.max(0, Number(formState.jarsReturned || 0));
    const entryIso = /^\d{4}-\d{2}-\d{2}$/.test(String(formState.entryDate || "")) ? formState.entryDate : todayIso();
    const entryDisplayDate = formatEntryDateDisplay(entryIso);
    const entryCreatedAt = buildEntryCreatedAtIso(entryIso);
    const txs = [];

    if (totalBill > 0 || jarsGiven > 0) {
      txs.push({
        id: `TX-${Date.now()}-1`,
        type: "bill",
        amount: totalBill,
        jarsGiven,
        jarsReturned,
        mode: paidAmount >= totalBill && totalBill > 0 ? formState.mode : "Udhaar",
        note: formState.note.trim() || `${jarsGiven} Jar RO Supply`,
        date: entryDisplayDate,
        isoDate: entryIso,
        createdAtIso: entryCreatedAt,
      });
    }
    if (paidAmount > 0) {
      txs.unshift({
        id: `TX-${Date.now()}-2`,
        type: "payment",
        amount: paidAmount,
        jarsGiven: 0,
        jarsReturned: 0,
        mode: formState.mode,
        note: `Shuruati Jama (${formState.mode})`,
        date: entryDisplayDate,
        isoDate: entryIso,
        createdAtIso: entryCreatedAt,
      });
    }

    const newCustomer = {
      id: `KH-${Math.floor(200 + Math.random() * 799)}`,
      name,
      phone,
      address,
      category: formState.category,
      defaultRate: Math.max(1, Number(formState.defaultRate) || 20),
      jarSecurityDeposit: Math.max(0, Number(formState.jarSecurityDeposit || 0)),
      jarsWithCustomer: Math.max(0, jarsGiven - jarsReturned),
      dueDate: formState.dueDate || "",
      transactions: txs,
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    setSelectedId(newCustomer.id);
    setShowAddModal(false);
    const due = totalBill - paidAmount;
    notify(`✅ ${name} Khata mein jud gaye! (${due > 0 ? `Baaki: ${money(due)}` : "Hisaab Clear"})`);
  }

  function addCustomerTransaction(custId, { type, amount, jars = 0, jarsGiven, jarsReturned = 0, mode = "Cash", note = "", txDate = "" }) {
    const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(String(txDate || "")) ? txDate : todayIso();
    const displayDate = formatEntryDateDisplay(safeIso);
    const createdAtIso = buildEntryCreatedAtIso(safeIso);

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== custId) return c;
        const safeAmt = Math.max(0, Number(amount || 0));
        const safeGiven = Math.max(0, Number(jarsGiven !== undefined ? jarsGiven : jars || 0));
        const safeReturned = Math.max(0, Number(jarsReturned || 0));

        const nextJarsHeld = Math.max(0, Number(c.jarsWithCustomer || 0) + safeGiven - safeReturned);
        const newTx = {
          id: `TX-${Date.now()}`,
          type: type === "jar_return" ? "note" : type,
          amount: type === "jar_return" ? 0 : safeAmt,
          jarsGiven: safeGiven,
          jarsReturned: safeReturned,
          mode,
          note:
            note ||
            (type === "payment"
              ? `Payment Jama (${mode})`
              : type === "jar_return"
              ? `${safeReturned} Khali Jar Wapas`
              : `${safeGiven || 1} Jar Supply`),
          date: displayDate,
          isoDate: safeIso,
          createdAtIso,
        };

        return {
          ...c,
          jarsWithCustomer: nextJarsHeld,
          transactions: [newTx, ...(c.transactions || [])],
        };
      })
    );
  }

  function handleQuickTxSubmit(e) {
    e.preventDefault();
    if (!selectedEntry) return;
    const { customer } = selectedEntry;
    const amt = Number(quickTx.amount || 0);
    const jars = Number(quickTx.jars || 0);

    if (quickTx.type === "jar_return") {
      if (jars <= 0) {
        notify("⚠️ Wapas aaye khali jars ki ginti daalein.");
        return;
      }
      addCustomerTransaction(customer.id, {
        type: "jar_return",
        amount: 0,
        jarsReturned: jars,
        mode: "Jar",
        note: quickTx.note.trim() || `${jars} Khali Jar wapas mile`,
        txDate: quickTx.txDate,
      });
      notify(`♻️ ${customer.name} se ${jars} khali jar wapas darj hue!`);
    } else if (quickTx.type === "payment") {
      if (amt <= 0) {
        notify("⚠️ Jama rupaye (₹) daalein.");
        return;
      }
      addCustomerTransaction(customer.id, {
        type: "payment",
        amount: amt,
        mode: quickTx.mode,
        note: quickTx.note.trim() || `${quickTx.mode} se Jama`,
        txDate: quickTx.txDate,
      });
      notify(`💚 ${customer.name} ke khate mein ₹${amt} Jama ho gaya!`);
    } else {
      const calcAmt = amt > 0 ? amt : jars * (customer.defaultRate || 20);
      if (calcAmt <= 0 && jars <= 0) {
        notify("⚠️ Bill amount ya jars ki ginti daalein.");
        return;
      }
      addCustomerTransaction(customer.id, {
        type: "bill",
        amount: calcAmt,
        jarsGiven: jars,
        mode: "Udhaar",
        note: quickTx.note.trim() || `${jars || 1} Jar Supply`,
        txDate: quickTx.txDate,
      });
      notify(`🧾 ${customer.name} par ₹${calcAmt} naya bill jud gaya!`);
    }

    setQuickTx((prev) => ({ ...prev, amount: "", jars: "", note: "" }));
  }

  function updateTransactionDate(custId, txId, newIsoDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(newIsoDate || ""))) {
      notify("⚠️ Sahi tareekh chunein.");
      return;
    }
    const displayDate = formatEntryDateDisplay(newIsoDate);
    const createdAtIso = buildEntryCreatedAtIso(newIsoDate);
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== custId) return c;
        return {
          ...c,
          transactions: (c.transactions || []).map((t) =>
            t.id === txId
              ? { ...t, isoDate: newIsoDate, date: displayDate, createdAtIso }
              : t
          ),
        };
      })
    );
    setEditingTxDate(null);
    notify("📅 Entry ki tareekh update ho gayi!");
  }

  function removeTransaction(custId, txId) {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== custId) return c;
        const removed = (c.transactions || []).find((t) => t.id === txId);
        const remaining = (c.transactions || []).filter((t) => t.id !== txId);
        const adjustedJars = removed
          ? Math.max(0, Number(c.jarsWithCustomer || 0) - Number(removed.jarsGiven || 0) + Number(removed.jarsReturned || 0))
          : c.jarsWithCustomer;
        return { ...c, jarsWithCustomer: adjustedJars, transactions: remaining };
      })
    );
    notify("🗑️ Entry hata di gayi.");
  }

  function removeCustomer(cust) {
    if (!window.confirm(`${cust.name} ko Khata Book se hatakar Backup Archive mein save karein?`)) return;
    const archivedEntry = {
      ...cust,
      deletedAt: nowStamp(),
      deletedIso: todayIso(),
      finalSummary: summarizeCustomer(cust),
    };
    setArchivedCustomers((prev) => [archivedEntry, ...(prev || [])]);
    const next = customers.filter((c) => c.id !== cust.id);
    setCustomers(next);
    if (selectedId === cust.id) setSelectedId(next[0]?.id || null);
    notify(`🗄️ ${cust.name} Khata se hata diye gaye aur Backup Archive mein save ho gaye.`);
  }

  function restoreArchivedCustomer(archivedItem) {
    const { deletedAt: _da, deletedIso: _di, finalSummary: _fs, ...cleanCust } = archivedItem;
    const exists = customers.some((c) => c.id === cleanCust.id);
    const restored = exists ? { ...cleanCust, id: `KH-${Date.now()}` } : cleanCust;
    setCustomers((prev) => [restored, ...prev]);
    setArchivedCustomers((prev) => prev.filter((a) => a.id !== archivedItem.id || a.deletedIso !== archivedItem.deletedIso));
    setSelectedId(restored.id);
    notify(`✅ ${cleanCust.name} wapas active Khata Book mein restore ho gaye!`);
  }

  function purgeArchivedCustomer(archivedItem) {
    if (!window.confirm(`${archivedItem.name} ko Backup Archive se bhi permanently delete karein?`)) return;
    setArchivedCustomers((prev) => prev.filter((a) => !(a.id === archivedItem.id && a.deletedAt === archivedItem.deletedAt)));
    notify(`🗑️ ${archivedItem.name} backup se permanently delete ho gaye.`);
  }

  function exportArchiveCsv() {
    const rows = [
      ["Deleted Date", "Customer ID", "Name", "Phone", "Address", "Total Bill (₹)", "Total Paid (₹)", "Final Due (₹)", "Pending Empty Jars"],
      ...archivedCustomers.map((a) => {
        const s = a.finalSummary || summarizeCustomer(a);
        return [a.deletedIso || a.deletedAt || "-", a.id, a.name, a.phone, a.address, s.totalBill, s.totalPaid, s.due, s.pendingEmptyJars];
      }),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `pure-aqua-deleted-backup-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify("📥 Deleted Backup CSV download ho rahi hai!");
  }

  function importWebsiteOrders() {
    if (!orders.length) {
      notify("Website par abhi koi naya order nahi mila.");
      return;
    }
    let addedCount = 0;
    let updatedCount = 0;
    const nextList = [...customers];

    orders.forEach((ord) => {
      const ordPhone = cleanPhone10(ord.phone);
      const existingIdx = nextList.findIndex(
        (c) => (ordPhone && cleanPhone10(c.phone) === ordPhone) || c.name.toLowerCase() === String(ord.customerName || "").toLowerCase()
      );
      const txId = `ORD-${ord.id}`;
      if (existingIdx >= 0) {
        const cust = nextList[existingIdx];
        const alreadyImported = (cust.transactions || []).some((t) => t.id === txId);
        if (!alreadyImported) {
          nextList[existingIdx] = {
            ...cust,
            jarsWithCustomer: Number(cust.jarsWithCustomer || 0) + Number(ord.jars || 0),
            transactions: [
              {
                id: txId,
                type: "bill",
                amount: Number(ord.amount || 0),
                jarsGiven: Number(ord.jars || 0),
                jarsReturned: 0,
                mode: "Website Order",
                note: `Order #${ord.id} (${ord.modeLabel || "Delivery"})`,
                date: ord.createdAt || nowStamp(),
                isoDate: todayIso(),
              },
              ...(cust.transactions || []),
            ],
          };
          updatedCount += 1;
        }
      } else if (ord.customerName) {
        nextList.unshift({
          id: `KH-${Math.floor(300 + Math.random() * 699)}`,
          name: ord.customerName,
          phone: ordPhone || "9798093596",
          address: ord.address || "Balidih",
          category: ord.mode === "bulk" ? "Event" : "Ghar",
          defaultRate: 20,
          jarsWithCustomer: Number(ord.jars || 0),
          dueDate: "",
          transactions: [
            {
              id: txId,
              type: "bill",
              amount: Number(ord.amount || 0),
              jarsGiven: Number(ord.jars || 0),
              jarsReturned: 0,
              mode: "Website Order",
              note: `Order #${ord.id} (${ord.modeLabel || "Delivery"})`,
              date: ord.createdAt || nowStamp(),
              isoDate: todayIso(),
            },
          ],
        });
        addedCount += 1;
      }
    });

    setCustomers(nextList);
    if (addedCount + updatedCount === 0) {
      notify("Sabhi website orders pehle se Khata Book mein synced hain ✓");
    } else {
      notify(`✅ Website se ${addedCount} naye customers aur ${updatedCount} entries Khata mein aa gayi!`);
    }
  }

  function resetSampleData() {
    if (!window.confirm("Test karne ke liye Sample Khata Book data reload karein? (Current local khata replace hoga)")) return;
    const seeded = createSampleCustomers();
    setCustomers(seeded);
    setSelectedId(seeded[0].id);
    notify("✅ Sample test customers reload ho gaye!");
  }

  function exportKhataCsv() {
    const rows = [
      ["Customer ID", "Name", "Phone", "Category", "Address", "Total Bill (₹)", "Total Paid (₹)", "Baaki Due (₹)", "Khali Jars Out", "Due Date"],
      ...customers.map((c) => {
        const s = summarizeCustomer(c);
        return [c.id, c.name, c.phone, c.category, c.address, s.totalBill, s.totalPaid, s.due, s.jarBalance, c.dueDate || "-"];
      }),
    ];
    const csv = rows.map((r) => r.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `pure-aqua-khata-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify("📥 Khata Book CSV download ho rahi hai!");
  }

  function printCustomerSlip() {
    if (!selectedEntry) return;
    const { customer, summary } = selectedEntry;
    const win = window.open("", "_blank", "width=420,height=640");
    if (!win) return;
    const txHtml = (customer.transactions || [])
      .slice(0, 8)
      .map(
        (t) =>
          `<tr><td>${t.date}</td><td>${t.type === "payment" ? "Jama" : t.type === "bill" ? "Bill" : "Jar"} (${t.note})</td><td style="text-align:right;font-weight:700">${
            t.type === "payment" ? "-" : "+"
          }₹${Number(t.amount || 0)}</td></tr>`
      )
      .join("");
    win.document.write(`<!doctype html><html><head><title>Khata Slip - ${customer.name}</title><style>body{font-family:sans-serif;padding:18px;color:#0f172a}h2{margin:0;color:#0c4a6e}table{width:100%;border-collapse:collapse;margin-top:12px;font-size:12px}td,th{border-bottom:1px solid #cbd5e1;padding:6px 4px;text-align:left}.box{background:#f0f9ff;padding:10px;border-radius:8px;margin-top:10px;border:1px solid #bae6fd}</style></head><body><h2>💧 Pure Aqua Balidih</h2><p style="margin:4px 0;font-size:12px">Owner: ${activeOwnerName} • ${activePhoneDisplay}</p><hr/><p><strong>Customer:</strong> ${customer.name}<br/><strong>Phone:</strong> +91 ${customer.phone}<br/><strong>Address:</strong> ${customer.address}</p><div class="box"><div>Kul Bill: <strong>₹${summary.totalBill}</strong></div><div>Jama: <strong>₹${summary.totalPaid}</strong></div><div style="font-size:16px;margin-top:4px;color:#0c4a6e">Abhi Baaki: <strong>₹${summary.due}</strong></div><div>Khali Jar Balance: <strong>${summary.jarBalance} Jar</strong></div></div><table><thead><tr><th>Time</th><th>Entry</th><th style="text-align:right">Amount</th></tr></thead><tbody>${txHtml}</tbody></table><p style="font-size:11px;margin-top:16px;text-align:center">UPI: ${activeUpi} • Thank you!</p><script>window.print();</script></body></html>`);
    win.document.close();
  }

  async function openQrBillShare(customer, summary) {
    const blob = await createQrBillCardBlob(customer, summary, siteSettings);
    const waHref = buildWhatsappMessage(customer, summary, siteSettings);
    if (!blob) {
      window.open(waHref, "_blank", "noopener,noreferrer");
      return;
    }

    const fileName = `PureAqua-QR-Bill-${(customer.name || "Customer").replace(/[^a-z0-9]+/gi, "-")}.png`;
    const file = new File([blob], fileName, { type: "image/png" });

    // On mobile browsers (Android Chrome / iOS Safari), native Web Share sends QR + Bill PNG directly to WhatsApp!
    if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Pure Aqua Bill & QR - ${customer.name}`,
          text: `Namaste ${customer.name} ji! Kul Bill: ₹${summary.totalBill}, Jama: ₹${summary.totalPaid}, Baaki: ₹${Math.max(0, summary.due)}. Scan QR ya UPI (${activeUpi}) se pay karein.`,
        });
        notify("✅ QR + Bill photo WhatsApp par share ho gaya!");
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    const imageUrl = URL.createObjectURL(blob);
    setQrShareModal({ customer, summary, blob, imageUrl, fileName, waHref });
  }

  function closeQrShareModal() {
    if (qrShareModal?.imageUrl) URL.revokeObjectURL(qrShareModal.imageUrl);
    setQrShareModal(null);
  }

  async function copyQrBillImageToClipboard() {
    if (!qrShareModal?.blob) return;
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": qrShareModal.blob })]);
        notify("📋 QR + Bill Photo copy ho gaya! WhatsApp chat kholkar Ctrl+V (Paste) karein.");
        return;
      }
    } catch {
      // Fallback to download notice below
    }
    notify("⚠️ Direct image copy browser mein block hai — Download button se PNG save karein.");
  }

  const liveFormBill = Math.max(0, Number(formState.totalBill || 0));
  const liveFormPaid = Math.max(0, Number(formState.paidAmount || 0));
  const liveFormDue = liveFormBill - liveFormPaid;

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900 shadow-sm">
          {toastMsg}
        </div>
      )}

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-100 bg-gradient-to-r from-sky-950 via-sky-900 to-cyan-800 p-4 text-white shadow-md sm:p-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-cyan-100">
            📒 Smart Digital Khata Book • Balidih
          </span>
          <h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl">Daily Hisaab, Udhaar, Jama &amp; Jar Balance</h2>
          <p className="mt-0.5 text-xs text-sky-100 sm:text-sm">
            Aaj ka sale/jama dekhein, naya customer jodein aur 1-click mein WhatsApp + QR bill bhejein.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openNewManualModal()}
            className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400"
          >
            + Manual Customer Jodein
          </button>
          <button
            type="button"
            onClick={importWebsiteOrders}
            className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20"
          >
            🔄 Orders Se Sync ({orders.length})
          </button>
          <button
            type="button"
            onClick={exportKhataCsv}
            className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20"
          >
            📥 CSV Backup
          </button>
          <button
            type="button"
            onClick={() => setShowArchiveModal(true)}
            className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-white/20"
          >
            🗄️ Deleted Backup ({archivedCustomers.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setBillingQueueIndex(0);
              setBillingQueueSentIds([]);
              setBillingQueueOpen(true);
            }}
            className="rounded-xl border border-amber-300/50 bg-amber-400/20 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-amber-400/35"
          >
            ⚡ Month-End Billing Queue
          </button>
          <button
            type="button"
            onClick={() => setShowMyQrModal(true)}
            className="rounded-xl border border-cyan-300/40 bg-cyan-500/20 px-3.5 py-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-cyan-500/35"
          >
            📷 My QR Scanner
          </button>
          {showDemoReset && (
            <button
              type="button"
              onClick={resetSampleData}
              className="rounded-xl border border-white/20 bg-transparent px-3 py-2.5 text-xs font-semibold text-cyan-100 transition hover:bg-white/10"
              title="Test karne ke liye Demo Customers reload karein"
            >
              🧪 Demo Reset
            </button>
          )}
        </div>
      </div>

      {/* 4 Unique Khata KPI Cards */}
      <KhataStats totals={totals} totalCustomers={customers.length} firebaseStatus={firebaseStatus} />

      {/* Intelligence Mode Switcher (Keeps familiar Ledger as default) */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-sky-200/80 bg-white p-1.5 shadow-xs">
        {[
          { key: "ledger", label: "📒 Ledger & Passbook" },
          { key: "summary", label: "📊 Summary & Comparison" },
          { key: "followup", label: "🔔 Smart Follow-up", badge: followUpCount },
          { key: "health", label: "🩺 Data Health", badge: healthIssueCount },
          { key: "assistant", label: "🤖 AI Khata Assistant" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setKhataView(item.key)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              khataView === item.key
                ? "bg-sky-950 text-white shadow-xs"
                : "text-slate-600 hover:bg-sky-50 hover:text-sky-950"
            }`}
          >
            <span>{item.label}</span>
            {typeof item.badge === "number" && item.badge > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                  khataView === item.key ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {khataView === "summary" && <SummaryComparisonPanel customers={customers} />}

      {khataView === "followup" && (
        <SmartFollowUpPanel
          customers={customers}
          siteSettings={siteSettings}
          onSelectCustomer={(id) => {
            setSelectedId(id);
            setKhataView("ledger");
          }}
        />
      )}

      {khataView === "health" && (
        <DataHealthPanel
          customers={customers}
          orders={orders}
          firebaseStatus={firebaseStatus}
          onSelectCustomer={(id) => {
            setSelectedId(id);
            setKhataView("ledger");
          }}
        />
      )}

      {khataView === "assistant" && (
        <AiAssistantPanel
          customers={customers}
          orders={orders}
          onSelectCustomer={(id) => {
            setSelectedId(id);
            setKhataView("ledger");
          }}
        />
      )}

      {khataView === "ledger" && (
        <>
      {/* Daily / Aaj Ka Hisaab (Roznamcha) */}
      <section className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-sky-50 p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-800">
              📅 Daily Hisaab • {formatDayLabel(selectedDay)}
            </span>
            <h3 className="mt-0.5 text-base font-extrabold text-slate-900 sm:text-lg">
              {selectedDay === todayIso() ? "Aaj Ka Sale, Jama aur Baaki" : `${formatDayLabel(selectedDay)} Ka Hisaab`}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDay(todayIso())}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                selectedDay === todayIso() ? "bg-sky-950 text-white shadow-xs" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Aaj
            </button>
            <button
              type="button"
              onClick={() => setSelectedDay(offsetIso(-1))}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                selectedDay === offsetIso(-1) ? "bg-sky-950 text-white shadow-xs" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Kal
            </button>
            <input
              type="date"
              aria-label="Daily hisaab ke liye tareekh chunein"
              value={selectedDay}
              onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
              className="rounded-xl border border-cyan-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-cyan-600"
            />
          </div>
        </div>

        {/* Recent Active Days Pills */}
        {availableDays.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Din Chunein:</span>
            {availableDays.slice(0, 8).map((dayIso) => (
              <button
                key={dayIso}
                type="button"
                onClick={() => setSelectedDay(dayIso)}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                  selectedDay === dayIso
                    ? "bg-cyan-700 text-white"
                    : "border border-cyan-200 bg-white text-cyan-900 hover:bg-cyan-100"
                }`}
              >
                {formatDayLabel(dayIso)}
              </button>
            ))}
          </div>
        )}

        {/* 4 Daily Metrics */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {selectedDay === todayIso() ? "Aaj Ka Sale (Bill)" : "Is Din Ka Sale (Bill)"}
            </p>
            <p className="mt-1 text-2xl font-black text-slate-900">{money(dailyReport.saleAmount)}</p>
            <p className="mt-1 text-xs text-slate-500">{dailyReport.billCount} bill entries</p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {selectedDay === todayIso() ? "Aaj Paisa Aaya (Jama)" : "Is Din Paisa Aaya"}
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{money(dailyReport.paidAmount)}</p>
            <p className="mt-1 text-xs text-slate-500">
              {selectedDay === todayIso() ? "Aaj ke bill se" : "Is din ke bill se"} {money(dailyReport.sameDayPaidAmount)} • Purani wasooli {money(dailyReport.oldRecoveryAmount)}
            </p>
          </div>

          <div className={`rounded-xl border p-3.5 shadow-xs ${dailyReport.netDue > 0 ? "border-rose-200 bg-rose-50/40" : "border-emerald-200 bg-emerald-50/40"}`}>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${dailyReport.netDue > 0 ? "text-rose-700" : "text-emerald-700"}`}>
              {selectedDay === todayIso() ? "Aaj Kitna Baaki Raha" : "Is Din Kitna Baaki Raha"}
            </p>
            <p className={`mt-1 text-2xl font-black ${dailyReport.netDue > 0 ? "text-rose-700" : "text-emerald-700"}`}>
              {dailyReport.netDue > 0 ? money(dailyReport.netDue) : "₹0"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {dailyReport.netDue > 0
                ? `${selectedDay === todayIso() ? "Aaj" : "Is din"} ki supply mein udhaar baaki`
                : dailyReport.oldRecoveryAmount > 0
                ? `Purani wasooli +${money(dailyReport.oldRecoveryAmount)}`
                : "Koi naya udhaar nahi"}
            </p>
          </div>

          <div className="rounded-xl border border-sky-200 bg-white p-3.5 shadow-xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Jars (Diye / Wapas)</p>
            <p className="mt-1 text-2xl font-black text-sky-800">
              {dailyReport.jarsGiven} <span className="text-sm font-bold text-slate-400">/ {dailyReport.jarsReturned} wapas</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">{dailyReport.entries.length} kul entries is din</p>
          </div>
        </div>

        {/* Daily Transaction Feed */}
        <div className="mt-3.5 rounded-xl border border-cyan-100 bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-700">
              📋 {formatDayLabel(selectedDay)} Ki Entries ({dailyReport.entries.length})
            </span>
          </div>
          {dailyReport.entries.length > 0 ? (
            <div className="max-h-48 divide-y divide-slate-100 overflow-y-auto">
              {dailyReport.entries.map(({ customerId, customerName, tx }) => (
                <button
                  key={`${customerId}-${tx.id}`}
                  type="button"
                  onClick={() => setSelectedId(customerId)}
                  className="flex w-full items-center justify-between gap-2 px-2 py-2 text-left text-xs transition hover:bg-cyan-50"
                >
                  <div className="min-w-0">
                    <span className="font-extrabold text-slate-900">{customerName}</span>
                    <span className="ml-2 text-slate-500">
                      • {tx.type === "payment" ? "💚 Jama" : tx.type === "bill" ? "🧾 Bill" : tx.type === "adjustment" ? "⚖️ Adjustment" : "♻️ Jar"} ({tx.note || tx.mode})
                    </span>
                    <span className="ml-2 text-[11px] text-slate-400">{tx.date}</span>
                  </div>
                  <strong
                    className={`shrink-0 ${
                      tx.type === "payment" || (tx.type === "adjustment" && tx.adjustmentDirection === "credit")
                        ? "text-emerald-700"
                        : tx.type === "bill" || (tx.type === "adjustment" && tx.adjustmentDirection !== "credit")
                        ? "text-rose-600"
                        : "text-sky-700"
                    }`}
                  >
                    {tx.type === "payment" || (tx.type === "adjustment" && tx.adjustmentDirection === "credit")
                      ? "−"
                      : tx.type === "bill" || (tx.type === "adjustment" && tx.adjustmentDirection !== "credit")
                      ? "+"
                      : ""}
                    {tx.amount > 0 ? money(tx.amount) : `${tx.jarsReturned || tx.jarsGiven} Jar`}
                  </strong>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-2 text-xs text-slate-500">
              {formatDayLabel(selectedDay)} ke liye abhi koi entry nahi hai — kisi customer par &quot;+ Bill&quot; ya &quot;− Jama&quot; daalein toh turant yahan dikhega.
            </p>
          )}
        </div>
      </section>

      {/* Main Split Workspace: Customer List + Passbook / Ledger Detail */}
      <div className="grid gap-6 xl:grid-cols-[1.05fr_1fr]">
        {/* Left Column: Search, Filters & Customer List */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="🔍 Naam, phone ya Balidih area search karein..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                ["all", `Sabhi (${customers.length})`],
                ["due", `🔴 Baaki (${totals.dueCount})`],
                ["overdue", `⏰ Due / Overdue (${totals.overdueCount})`],
                ["settled", "✅ Clear (₹0)"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    filter === key ? "bg-sky-950 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[580px] divide-y divide-slate-100 overflow-y-auto">
            {enrichedCustomers.map(({ customer, summary }) => {
              const isSelected = selectedEntry && selectedEntry.customer.id === customer.id;
              const waHref = buildWhatsappMessage(customer, summary, siteSettings);
              return (
                <article
                  key={customer.id}
                  onClick={() => {
                    setSelectedId(customer.id);
                    setMobilePassbookOpen(true);
                  }}
                  className={`cursor-pointer p-4 transition ${
                    isSelected ? "bg-cyan-50/80 ring-1 ring-inset ring-cyan-200" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-extrabold text-slate-900">{customer.name}</h3>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-600">
                          {customer.category || "Ghar"}
                        </span>
                        {summary.isOverdue && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        📞 +91 {customer.phone} • 📍 {customer.address}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
                        <span>Bill: {money(summary.totalBill)}</span>
                        <span className="text-emerald-700">Jama: {money(summary.totalPaid)}</span>
                        <span>Delivered: {summary.totalJarsDelivered}</span>
                        <span className="text-cyan-800">Empty Ret: {summary.emptyJarsReturned}</span>
                        <span className={summary.pendingEmptyJars > 0 ? "font-extrabold text-amber-700" : "text-emerald-700"}>
                          Pending Empty: {summary.pendingEmptyJars}
                        </span>
                      </div>

                      {/* Quick 1-Second +1 / -1 Empty Jar Return Tracker */}
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/80 px-2 py-1 text-[11px]" onClick={(e) => e.stopPropagation()}>
                        <span className="font-bold text-sky-900">♻️ Empty Returned:</span>
                        <button
                          type="button"
                          onClick={() => adjustEmptyJarReturned(customer.id, -1)}
                          disabled={summary.emptyJarsReturned <= 0}
                          aria-label={`${customer.name} Empty Returned minus 1`}
                          className="grid size-6 place-items-center rounded-md border border-slate-200 bg-white font-black text-slate-700 hover:bg-rose-50 disabled:opacity-40"
                        >
                          −1
                        </button>
                        <strong className="min-w-[24px] text-center text-xs font-black text-sky-950">{summary.emptyJarsReturned}</strong>
                        <button
                          type="button"
                          onClick={() => adjustEmptyJarReturned(customer.id, 1)}
                          aria-label={`${customer.name} Empty Returned plus 1`}
                          className="grid size-6 place-items-center rounded-md bg-cyan-700 font-black text-white hover:bg-cyan-800"
                        >
                          +1
                        </button>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {summary.due > 0 ? (
                        <span className="block text-base font-black text-rose-600">{money(summary.due)}</span>
                      ) : summary.due < 0 ? (
                        <span className="block text-base font-black text-sky-700">Adv {money(summary.due)}</span>
                      ) : (
                        <span className="block text-sm font-extrabold text-emerald-600">Settled ✓</span>
                      )}
                      <span className="text-[11px] font-semibold text-slate-400">
                        {summary.due > 0 ? "Baaki Hai" : summary.due < 0 ? "Advance" : "Clear"}
                      </span>
                    </div>
                  </div>

                  {/* Quick Inline WhatsApp + Ledger Buttons */}
                  <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      💬 Send WhatsApp Bill
                    </a>
                    <button
                      type="button"
                      onClick={() => openQrBillShare(customer, summary)}
                      className="rounded-lg bg-purple-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-purple-800"
                    >
                      📷 QR + Bill Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        let token = String(customer.qrToken || "").trim();
                        if (!/^[a-f0-9]{16,64}$/i.test(token)) {
                          const bytes = new Uint8Array(16);
                          window.crypto.getRandomValues(bytes);
                          token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
                          setCustomers((prev) =>
                            prev.map((c) => (c.id === customer.id ? { ...c, qrToken: token } : c))
                          );
                        }
                        const { qrUrl, dataUrl } = generateCustomerQrStickerDataUrl(customer, token, siteSettings);
                        setQrStickerModal({
                          customer,
                          qrToken: token,
                          qrUrl,
                          dataUrl,
                        });
                      }}
                      className="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800 hover:bg-sky-100"
                    >
                      🏷️ Jar QR Sticker
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(customer.id);
                        setMobilePassbookOpen(true);
                        setQuickTx({ type: "payment", amount: summary.due > 0 ? String(summary.due) : "", jars: "", mode: "UPI", note: "", txDate: todayIso() });
                      }}
                      className="rounded-lg border border-cyan-200 bg-white px-2.5 py-1 text-xs font-bold text-cyan-800 hover:bg-cyan-50"
                    >
                      − Jama Karein
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(customer.id);
                        setMobilePassbookOpen(true);
                        setQuickTx({ type: "bill", amount: String(customer.defaultRate || 20), jars: "1", mode: "Udhaar", note: "", txDate: todayIso() });
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      + Jar / Bill
                    </button>
                  </div>
                </article>
              );
            })}

            {enrichedCustomers.length === 0 && (
              <div className="p-10 text-center">
                <p className="text-3xl">📒</p>
                <p className="mt-2 font-bold text-slate-700">Koi customer nahi mila</p>
                <button
                  type="button"
                  onClick={() => openNewManualModal()}
                  className="mt-3 rounded-xl bg-cyan-700 px-4 py-2 text-xs font-bold text-white"
                >
                  + Naya Customer Jodein
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Column (Desktop) / Slide-Up Bottom Sheet (Mobile < xl): Selected Customer Passbook & Quick Entry */}
        <div
          className={`${
            mobilePassbookOpen
              ? "fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/55 backdrop-blur-xs xl:static xl:block xl:bg-transparent xl:backdrop-blur-none"
              : "hidden xl:block"
          }`}
          onClick={() => {
            if (mobilePassbookOpen) setMobilePassbookOpen(false);
          }}
        >
        <section
          onClick={(e) => e.stopPropagation()}
          className="max-h-[90vh] overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-5 xl:max-h-none xl:rounded-2xl xl:shadow-sm"
        >
          {selectedEntry && (
            <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-3 flex items-center justify-between border-b border-slate-100 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 xl:hidden">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">Passbook</span>
                <h4 className="truncate text-sm font-black text-slate-900 dark:text-white">{selectedEntry.customer.name}</h4>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={`tel:+91${selectedEntry.customer.phone}`}
                  className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-extrabold text-sky-800 ring-1 ring-sky-200"
                >
                  📞 Call
                </a>
                <button
                  type="button"
                  onClick={() => setMobilePassbookOpen(false)}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-black text-slate-700"
                  aria-label="Close Passbook"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
          {selectedEntry ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-700">
                    Passbook • {selectedEntry.customer.id}
                  </span>
                  <h3 className="text-xl font-black text-slate-900">{selectedEntry.customer.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    📞 <a href={`tel:+91${selectedEntry.customer.phone}`} className="font-bold text-cyan-800 hover:underline">+91 {selectedEntry.customer.phone}</a> • 📍 {selectedEntry.customer.address}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditCustomerModal(selectedEntry.customer)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    ✏️ Edit
                  </button>
                  <button
                    type="button"
                    onClick={printCustomerSlip}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    🖨️ Print
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCustomer(selectedEntry.customer)}
                    className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    🗑️
                  </button>
                </div>
              </div>

              {/* Customer Mini Balance Strip */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="block text-[11px] font-bold text-slate-400">Kul Bill</span>
                  <strong className="text-sm font-black text-slate-900">{money(selectedEntry.summary.totalBill)}</strong>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <span className="block text-[11px] font-bold text-emerald-700">Jama Hua</span>
                  <strong className="text-sm font-black text-emerald-700">{money(selectedEntry.summary.totalPaid)}</strong>
                </div>
                <div className={`rounded-xl p-3 ${selectedEntry.summary.due > 0 ? "bg-rose-50" : "bg-emerald-50"}`}>
                  <span className="block text-[11px] font-bold text-slate-500">Abhi Baaki</span>
                  <strong className={`text-sm font-black ${selectedEntry.summary.due > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                    {selectedEntry.summary.due > 0 ? money(selectedEntry.summary.due) : "₹0 Clear"}
                  </strong>
                </div>
                <div className="rounded-xl bg-sky-50 p-3">
                  <span className="block text-[11px] font-bold text-sky-700">Pending Empty Jars</span>
                  <strong className="text-sm font-black text-sky-800">
                    {selectedEntry.summary.pendingEmptyJars} Jars{" "}
                    <span className="text-[10px] font-bold text-slate-500">
                      ({selectedEntry.summary.totalJarsDelivered} del − {selectedEntry.summary.emptyJarsReturned} ret)
                    </span>
                  </strong>
                </div>
              </div>

              {/* Customer Intelligence Strip */}
              {selectedIntel && (
                <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold text-sky-950">🧠 Customer Intelligence</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        selectedIntel.riskLevel === "high"
                          ? "bg-rose-100 text-rose-800"
                          : selectedIntel.riskLevel === "medium"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {selectedIntel.riskLabel}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">Last Payment</span>
                      <strong className="font-bold text-slate-800">{selectedIntel.lastPaymentDisplay}</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">Payment History</span>
                      <strong className="font-bold text-slate-800">
                        {selectedIntel.paymentCount}x (UPI {money(selectedIntel.upiPayments)} / Cash {money(selectedIntel.cashPayments)})
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400">Delay Trend</span>
                      <strong className="font-bold text-slate-800">{selectedIntel.delayTrend}</strong>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-600">{selectedIntel.riskReason}</p>
                </div>
              )}

              {/* 1-Tap WhatsApp Statement + QR Photo Share CTAs */}
              <div className="grid gap-2 sm:grid-cols-2">
                <a
                  href={buildWhatsappMessage(selectedEntry.customer, selectedEntry.summary, siteSettings)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 sm:text-sm"
                >
                  💬 Send WhatsApp Bill
                </a>
                <button
                  type="button"
                  onClick={() => openQrBillShare(selectedEntry.customer, selectedEntry.summary)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-purple-700/20 transition hover:bg-purple-800 sm:text-sm"
                >
                  📷 QR + Bill Photo Share Karein
                </button>
              </div>

              {/* Quick Transaction Entry Form */}
              <form onSubmit={handleQuickTxSubmit} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-white p-1 shadow-xs">
                  {[
                    ["payment", "💚 − Jama"],
                    ["bill", "🧾 + Bill"],
                    ["jar_return", "♻️ Jar Wapas"],
                  ].map(([t, lbl]) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setQuickTx((p) => ({ ...p, type: t }))}
                      className={`rounded-md py-1.5 text-xs font-extrabold transition ${
                        quickTx.type === t ? "bg-sky-950 text-white" : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {quickTx.type !== "jar_return" && (
                    <input
                      type="number"
                      min="0"
                      value={quickTx.amount}
                      onChange={(e) => setQuickTx((p) => ({ ...p, amount: e.target.value }))}
                      placeholder={quickTx.type === "payment" ? "Jama ₹ (e.g. 200)" : "Bill ₹ (auto if blank)"}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-cyan-500"
                    />
                  )}
                  {quickTx.type !== "payment" && (
                    <input
                      type="number"
                      min="0"
                      value={quickTx.jars}
                      onChange={(e) => setQuickTx((p) => ({ ...p, jars: e.target.value }))}
                      placeholder="Kitne Jar?"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-cyan-500"
                    />
                  )}
                  {quickTx.type === "payment" && (
                    <select
                      value={quickTx.mode}
                      onChange={(e) => setQuickTx((p) => ({ ...p, mode: e.target.value }))}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold outline-none"
                    >
                      <option value="UPI">📱 UPI</option>
                      <option value="Cash">💵 Cash</option>
                      <option value="Bank">🏦 Bank</option>
                    </select>
                  )}
                  <input
                    type="date"
                    value={quickTx.txDate}
                    onChange={(e) => setQuickTx((p) => ({ ...p, txDate: e.target.value }))}
                    title="Entry / Supply Tareekh"
                    className="rounded-lg border border-sky-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 outline-none focus:border-cyan-500"
                  />
                  <input
                    type="text"
                    value={quickTx.note}
                    onChange={(e) => setQuickTx((p) => ({ ...p, note: e.target.value }))}
                    placeholder="Note (Optional)"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-cyan-500"
                  />
                </div>

                <button
                  type="submit"
                  className="mt-2.5 w-full rounded-lg bg-cyan-700 py-2 text-xs font-extrabold text-white hover:bg-cyan-800"
                >
                  {quickTx.type === "payment" ? "✓ Jama Entry Save Karein" : quickTx.type === "jar_return" ? "♻️ Jar Return Save Karein" : "➕ Naya Bill Jodein"}
                </button>
              </form>

              {/* Passbook Transaction Timeline */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Passbook Timeline ({filteredPassbookTxs.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdjustForm((v) => !v);
                      setAdjustError("");
                    }}
                    className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-extrabold text-sky-900 hover:bg-sky-100"
                  >
                    ⚖️ {showAdjustForm ? "Close Adjust" : "Balance Adjustment"}
                  </button>
                </div>

                {showAdjustForm && (
                  <form onSubmit={handleAuthorizedAdjustment} className="mb-3 space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs">
                    <p className="font-extrabold text-amber-950">
                      Authorized Balance Adjustment (Traceable &amp; Reversible)
                    </p>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <select
                        value={adjustForm.direction}
                        onChange={(e) => setAdjustForm((p) => ({ ...p, direction: e.target.value }))}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold outline-none"
                      >
                        <option value="credit">Credit (− Reduce Due)</option>
                        <option value="debit">Debit (+ Add Due)</option>
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={adjustForm.amount}
                        onChange={(e) => setAdjustForm((p) => ({ ...p, amount: e.target.value }))}
                        placeholder="Amount ₹"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold outline-none"
                        required
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        value={adjustForm.pin}
                        onChange={(e) => setAdjustForm((p) => ({ ...p, pin: e.target.value }))}
                        placeholder="Admin PIN"
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold outline-none"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={adjustForm.reason}
                        onChange={(e) => setAdjustForm((p) => ({ ...p, reason: e.target.value }))}
                        placeholder="Mandatory reason (e.g. Discount / Damaged jar / Correction)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 outline-none"
                        required
                      />
                      <button
                        type="submit"
                        className="shrink-0 rounded-lg bg-sky-950 px-3 py-1.5 font-extrabold text-white hover:bg-sky-900"
                      >
                        Apply
                      </button>
                    </div>
                    {adjustError && <p className="font-bold text-rose-700">{adjustError}</p>}
                  </form>
                )}

                <div className="mb-2 flex flex-wrap gap-1">
                  {[
                    ["all", "All"],
                    ["bill", "Bills"],
                    ["payment", "Payments"],
                    ["jars", "Jars"],
                    ["adjustment", "Adjustments"],
                  ].map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTxFilter(k)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        txFilter === k ? "bg-sky-950 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div className="max-h-[240px] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100">
                  {filteredPassbookTxs.map((tx) => {
                    const isCreditAdj = tx.type === "adjustment" && tx.adjustmentDirection === "credit";
                    const isDebitAdj = tx.type === "adjustment" && tx.adjustmentDirection !== "credit";
                    return (
                    <div key={tx.id}>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800">
                          {tx.type === "payment"
                            ? "💚 Jama"
                            : tx.type === "bill"
                            ? "🧾 Bill / Udhaar"
                            : tx.type === "adjustment"
                            ? "⚖️ Adjustment"
                            : "♻️ Khali Jar"}{" "}
                          <span className="font-normal text-slate-500">• {tx.note}</span>
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {tx.date} • {tx.mode}
                          {tx.jarsGiven > 0 ? ` • +${tx.jarsGiven} Jars` : ""}
                          {tx.jarsReturned > 0 ? ` • ♻️ ${tx.jarsReturned} Returned` : ""}
                          {tx.reversedBy ? ` • Reversed (${tx.reversedBy})` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <strong
                          className={
                            tx.type === "payment" || isCreditAdj
                              ? "text-emerald-700"
                              : tx.type === "bill" || isDebitAdj
                              ? "text-rose-600"
                              : "text-sky-700"
                          }
                        >
                          {tx.type === "payment" || isCreditAdj ? "−" : tx.type === "bill" || isDebitAdj ? "+" : ""}
                          {tx.amount > 0 ? money(tx.amount) : `${tx.jarsReturned} Jar`}
                        </strong>
                        {tx.type === "adjustment" && !tx.reversedBy && !tx.reversesTxId && (
                          <button
                            type="button"
                            onClick={() => reverseAdjustmentTx(selectedEntry.customer.id, tx)}
                            title="Reverse adjustment via counter-entry"
                            className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 hover:bg-amber-100"
                          >
                            ↩️ Reverse
                          </button>
                        )}
                        {tx.type !== "adjustment" && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingTxDate({
                                txId: tx.id,
                                date: resolveTxIsoDate(tx) || todayIso(),
                              })
                            }
                            title="Tareekh badlein"
                            className="rounded p-1 text-slate-400 hover:bg-sky-50 hover:text-sky-700"
                          >
                            <Calendar className="size-3.5" />
                          </button>
                        )}
                        {tx.type !== "adjustment" && (
                          <button
                            type="button"
                            onClick={() => removeTransaction(selectedEntry.customer.id, tx.id)}
                            title="Entry hatayein"
                            className="text-slate-300 hover:text-rose-600"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                    {editingTxDate?.txId === tx.id && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-sky-50/70 px-3 py-2 text-xs">
                        <span className="font-bold text-sky-900">Nayi Tareekh:</span>
                        <input
                          type="date"
                          value={editingTxDate.date}
                          onChange={(e) => setEditingTxDate((p) => ({ ...p, date: e.target.value }))}
                          className="rounded-md border border-sky-200 bg-white px-2 py-1 text-xs font-bold outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateTransactionDate(selectedEntry.customer.id, tx.id, editingTxDate.date)}
                          className="rounded-md bg-sky-950 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-sky-900"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTxDate(null)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                    </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-16 text-center text-slate-500">Kisi customer ko chunein ya naya manual khata banayein.</div>
          )}
        </section>
        </div>
      </div>
        </>
      )}

      {/* Manual Customer / Full Hisaab Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-sky-950 to-cyan-800 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-200">Pure Aqua Khata Book</p>
                <h3 className="text-lg font-black">{editingCustomerId ? "Customer Details Badlein" : "+ Naya Customer / Manual Hisaab"}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold hover:bg-white/25"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveManualCustomer} className="space-y-3.5 p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Customer / Dukaan Naam *</label>
                  <input
                    type="text"
                    value={formState.name}
                    onChange={(e) => updateManualField("name", e.target.value)}
                    placeholder="Jaise: Ramesh Kirana / Amit"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Mobile Number *</label>
                  <input
                    type="tel"
                    maxLength={14}
                    value={formState.phone}
                    onChange={(e) => updateManualField("phone", e.target.value)}
                    placeholder="10-digit WhatsApp number"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1.3fr_.7fr]">
                <div>
                  <label className="block text-xs font-bold text-slate-700">Pata / Area / Landmark *</label>
                  <input
                    type="text"
                    value={formState.address}
                    onChange={(e) => updateManualField("address", e.target.value)}
                    placeholder="Balidih Main Road, Near Mandir"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">Account Type</label>
                  <select
                    value={formState.category}
                    onChange={(e) => updateManualField("category", e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none"
                  >
                    <option value="Ghar">🏠 Ghar</option>
                    <option value="Dukaan">🏪 Dukaan / Hotel</option>
                    <option value="Event">🎉 Event / Function</option>
                  </select>
                </div>
              </div>

              {!editingCustomerId && (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700">Jars Diye</label>
                      <input
                        type="number"
                        min="0"
                        value={formState.jarsGiven}
                        onChange={(e) => updateManualField("jarsGiven", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">Rate / Jar (₹)</label>
                      <input
                        type="number"
                        min="1"
                        value={formState.defaultRate}
                        onChange={(e) => updateManualField("defaultRate", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">Khali Wapas</label>
                      <input
                        type="number"
                        min="0"
                        value={formState.jarsReturned}
                        onChange={(e) => updateManualField("jarsReturned", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700">Kitna Paisa Hua (Total Bill ₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={formState.totalBill}
                        onChange={(e) => updateManualField("totalBill", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-extrabold text-slate-900 outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-emerald-700">Kitna Jama Hua (Paid ₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={formState.paidAmount}
                        onChange={(e) => updateManualField("paidAmount", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-sm font-extrabold text-emerald-800 outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3.5 py-2.5 text-sm">
                    <span className="font-bold text-slate-600">Abhi Baaki (Remaining):</span>
                    <strong className={liveFormDue > 0 ? "text-lg font-black text-rose-600" : "text-lg font-black text-emerald-700"}>
                      {liveFormDue > 0 ? money(liveFormDue) : liveFormDue < 0 ? `Advance ${money(liveFormDue)}` : "₹0 (Clear ✓)"}
                    </strong>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-sky-900">
                        Supply / Delivery Tarikh (सप्लाई तारीख) *
                      </label>
                      <input
                        type="date"
                        value={formState.entryDate}
                        onChange={(e) => updateManualField("entryDate", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-sky-200 bg-sky-50/40 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-cyan-500"
                        required
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Daily Hisaab isi tareekh mein dikhega
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Wasooli Reminder Tarikh (वसूली तारीख — Optional)
                      </label>
                      <input
                        type="date"
                        value={formState.dueDate}
                        onChange={(e) => updateManualField("dueDate", e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Paisa lene ki last tareekh (Overdue alert ke liye)
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Payment Mode</label>
                    <select
                      value={formState.mode}
                      onChange={(e) => updateManualField("mode", e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none"
                    >
                      <option value="Cash">💵 Cash</option>
                      <option value="UPI">📱 UPI (PhonePe / GPay)</option>
                      <option value="Udhaar">📝 Udhaar</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">Note / Details</label>
                    <input
                      type="text"
                      value={formState.note}
                      onChange={(e) => updateManualField("note", e.target.value)}
                      placeholder="Jaise: 20L RO jar supply"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
                    />
                  </div>
                </>
              )}

              {formError && <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{formError}</p>}

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  className="w-full rounded-xl bg-cyan-700 py-3 text-sm font-extrabold text-white shadow-md hover:bg-cyan-800"
                >
                  {editingCustomerId ? "✓ Details Save Karein" : "✓ Khata Mein Save Karein"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Band
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR + Bill Photo Share & Preview Modal */}
      {qrShareModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-sky-950 to-purple-800 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-purple-200">QR Code + Khata Bill Card</p>
                <h3 className="text-lg font-black">{qrShareModal.customer.name}</h3>
              </div>
              <button
                type="button"
                onClick={closeQrShareModal}
                className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold hover:bg-white/25"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 p-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                <img src={qrShareModal.imageUrl} alt="Pure Aqua QR + Bill Card" className="h-auto w-full object-contain" />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={copyQrBillImageToClipboard}
                  className="rounded-xl bg-purple-700 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-purple-800"
                >
                  📋 Photo Copy (WhatsApp mein Paste)
                </button>
                <a
                  href={qrShareModal.imageUrl}
                  download={qrShareModal.fileName}
                  className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
                >
                  ⬇️ QR + Bill Download
                </a>
              </div>
              <a
                href={qrShareModal.waHref}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-emerald-700"
              >
                💬 WhatsApp Chat Kholein (Bill + QR Link)
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Deleted Customers Backup Archive Modal */}
      {showArchiveModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-sky-950 to-slate-800 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-200">Safe Customer Archive</p>
                <h3 className="text-lg font-black">🗄️ Deleted Customers Backup ({archivedCustomers.length})</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowArchiveModal(false)}
                className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold hover:bg-white/25"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Khata Book se delete kiye gaye customers yahan safely backup mein rehte hain. Aap jab chahein restore ya CSV download kar sakte hain.
                </p>
                {archivedCustomers.length > 0 && (
                  <button
                    type="button"
                    onClick={exportArchiveCsv}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    📥 Download Backup CSV
                  </button>
                )}
              </div>

              {archivedCustomers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs font-semibold text-slate-500">
                  Abhi koi deleted customer backup mein nahi hai.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                  {archivedCustomers.map((item, idx) => {
                    const s = item.finalSummary || summarizeCustomer(item);
                    return (
                      <div key={`${item.id}-${idx}`} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-sm font-black text-slate-900">{item.name}</strong>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                              Deleted: {item.deletedAt || item.deletedIso || "-"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            +91 {item.phone} • {item.address}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            Final Bill: {money(s.totalBill)} • Jama: {money(s.totalPaid)} • Due: {money(s.due)} • Jars Out: {s.pendingEmptyJars}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => restoreArchivedCustomer(item)}
                            className="rounded-lg bg-sky-950 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-900"
                          >
                            ↩️ Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => purgeArchivedCustomer(item)}
                            className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner PhonePe QR Scanner Quick Modal */}
      {showMyQrModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-gradient-to-r from-indigo-900 to-purple-700 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-purple-200">Pure Aqua Balidih</p>
                <h3 className="text-lg font-black">📷 Mera PhonePe QR Scanner</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMyQrModal(false)}
                className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold hover:bg-white/25"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 p-5 text-center">
              <div className="mx-auto max-w-[240px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <img src="/assets/phonepe-qr.jpg" alt="PhonePe QR Scanner - Jeeshan Ali" className="h-auto w-full rounded-xl object-contain" />
              </div>
              <p className="text-sm font-extrabold text-slate-900">UPI ID: <code>{activeUpi}</code></p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href="/assets/phonepe-qr.jpg"
                  download="Pure-Aqua-PhonePe-QR.jpg"
                  className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                >
                  📥 Download QR
                </a>
                <a
                  href="/pay"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center rounded-xl bg-cyan-700 py-2.5 text-xs font-bold text-white hover:bg-cyan-800"
                >
                  🔗 Open /pay Page
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Customer QR Sticker Modal */}
      {qrStickerModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-sky-700 px-5 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-sky-200">1-Tap Reorder Sticker</p>
                <h3 className="text-base font-black">{qrStickerModal.customer?.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setQrStickerModal(null)}
                className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold hover:bg-white/25"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 p-5 text-center">
              <img
                src={qrStickerModal.dataUrl}
                alt={`QR Sticker for ${qrStickerModal.customer?.name}`}
                className="mx-auto w-full max-w-[260px] rounded-2xl border border-slate-200 shadow-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={qrStickerModal.dataUrl}
                  download={`PureAqua-QR-${(qrStickerModal.customer?.name || "Customer").replace(/[^a-z0-9]+/gi, "-")}.png`}
                  className="flex items-center justify-center rounded-xl bg-sky-600 py-2.5 text-xs font-extrabold text-white hover:bg-sky-700"
                >
                  📥 Download PNG
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const win = window.open("", "_blank", "width=460,height=640");
                    if (win) {
                      win.document.write(`<html><body style="margin:0;display:grid;place-items:center;"><img src="${qrStickerModal.dataUrl}" style="max-width:340px;" onload="window.print()" /></body></html>`);
                      win.document.close();
                    }
                  }}
                  className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100"
                >
                  🖨️ Print Sticker
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Month-End "Ek Saath Bill Bhejo" Batch WhatsApp Billing Queue */}
      {billingQueueOpen && (() => {
        const dueList = customerRows.filter((r) => r.summary.due > 0);
        const total = dueList.length;
        const current = dueList[billingQueueIndex] || null;
        return (
          <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
              <div className="flex items-center justify-between bg-gradient-to-r from-sky-800 to-cyan-700 px-5 py-4 text-white">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-cyan-200">Ek Saath Bill Bhejo</p>
                  <h3 className="text-base font-black">⚡ Month-End Billing Queue</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBillingQueueOpen(false)}
                  className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold hover:bg-white/25"
                >
                  ✕
                </button>
              </div>

              <div className="p-5">
                {!current ? (
                  <div className="py-6 text-center">
                    <p className="text-base font-black text-emerald-700">🎉 Sabhi {total} due customers complete!</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      Sent: {billingQueueSentIds.length} customer(s)
                    </p>
                    <button
                      type="button"
                      onClick={() => setBillingQueueOpen(false)}
                      className="mt-4 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-black text-white"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-500">
                      <span>Customer {billingQueueIndex + 1} of {total}</span>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                        Sent: {billingQueueSentIds.length}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                      <h4 className="text-lg font-black text-slate-900">{current.customer.name}</h4>
                      <p className="text-xs font-semibold text-slate-500">
                        +91 {current.customer.phone} • {current.customer.address}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-white p-2.5">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Due Amount</span>
                          <strong className="text-lg font-black text-rose-600">{money(current.summary.due)}</strong>
                        </div>
                        <div className="rounded-xl bg-white p-2.5">
                          <span className="block text-[10px] font-bold uppercase text-slate-400">Pending Jars</span>
                          <strong className="text-lg font-black text-sky-700">{current.summary.pendingEmptyJars} jars</strong>
                        </div>
                      </div>
                    </div>

                    <a
                      href={buildWhatsappMessage(current.customer, current.summary, siteSettings)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-black text-white shadow-sm hover:bg-emerald-700"
                    >
                      💬 Send WhatsApp Bill
                    </a>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBillingQueueSentIds((prev) => [...prev, current.customer.id]);
                          setBillingQueueIndex((i) => i + 1);
                        }}
                        className="rounded-xl bg-sky-600 py-2.5 text-xs font-black text-white hover:bg-sky-700"
                      >
                        ✓ Mark Sent &amp; Next
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingQueueIndex((i) => i + 1)}
                        className="rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
                      >
                        Skip →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
