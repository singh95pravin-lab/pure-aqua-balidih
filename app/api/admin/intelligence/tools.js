const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "pure-aqua-balidih";
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || "AIzaSyBzz97oGxIOQAb3wKWUnqgEoTYVfQjr-sc";
const DOC_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/settings/liveStatus`;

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

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function getTodayIso() {
  // Use IST (+05:30) for Pure Aqua Balidih business day accuracy on any server timezone
  const now = new Date(Date.now() + 5.5 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

export function getOffsetIso(deltaDays) {
  const now = new Date(Date.now() + (5.5 * 3600 + deltaDays * 86400) * 1000);
  return now.toISOString().slice(0, 10);
}

function getMonthBounds(offsetMonths = 0) {
  const today = getTodayIso();
  const [y, m] = today.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + offsetMonths, 1));
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const startIso = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const endIso = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { startIso, endIso, label: `${year}-${String(month).padStart(2, "0")}` };
}

function resolveTxIso(tx) {
  if (!tx) return "";
  if (typeof tx.isoDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tx.isoDate)) {
    return tx.isoDate;
  }
  const raw = String(tx.date || "").trim();
  const isoMatch = raw.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const dmMatch = raw.match(/(\d{1,2})\s+([A-Za-z]{3})/);
  if (dmMatch) {
    const day = dmMatch[1].padStart(2, "0");
    const mon = MONTH_MAP[dmMatch[2].toLowerCase()];
    if (mon) {
      const todayYear = Number(getTodayIso().slice(0, 4));
      return `${todayYear}-${mon}-${day}`;
    }
  }
  return "";
}

function diffDays(fromIso, toIso) {
  if (!fromIso || !toIso) return null;
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export async function fetchAuthorizedFirebaseSnapshot() {
  try {
    const res = await fetch(`${DOC_URL}?key=${encodeURIComponent(FIREBASE_API_KEY)}`, {
      method: "GET",
      cache: "no-store",
    });

    if (res.status === 404) {
      return {
        ok: true,
        source: "firebase_empty",
        customers: [],
        dispatches: [],
        parentPlans: [],
        expenses: [],
        siteSettings: null,
        updatedAt: "",
      };
    }

    if (!res.ok) {
      return { ok: false, error: `Firestore HTTP ${res.status}` };
    }

    const doc = await res.json();
    const fields = doc?.fields || {};
    const customers = safeJsonParse(fields.khataCustomersJson?.stringValue, []);
    const archivedCustomers = safeJsonParse(fields.archivedCustomersJson?.stringValue, []);
    const dispatches = safeJsonParse(fields.dailyDispatchesJson?.stringValue, []);
    const websiteOrders = safeJsonParse(fields.websiteOrdersJson?.stringValue, []);
    const parentPlans = safeJsonParse(fields.parentPlansJson?.stringValue, []);
    const expenses = safeJsonParse(fields.expensesJson?.stringValue, []);
    const siteSettings = safeJsonParse(fields.siteSettingsJson?.stringValue, null);

    return {
      ok: true,
      source: "firebase_live",
      customers: Array.isArray(customers) ? customers : [],
      archivedCustomers: Array.isArray(archivedCustomers) ? archivedCustomers : [],
      dispatches: Array.isArray(dispatches) ? dispatches : [],
      websiteOrders: Array.isArray(websiteOrders) ? websiteOrders : [],
      parentPlans: Array.isArray(parentPlans) ? parentPlans : [],
      expenses: Array.isArray(expenses) ? expenses : [],
      siteSettings: siteSettings && typeof siteSettings === "object" ? siteSettings : null,
      updatedAt: fields.adminUpdatedAt?.stringValue || "",
    };
  } catch (err) {
    return { ok: false, error: err?.message || "Firestore network error" };
  }
}

export async function saveVerifiedExpenseToFirebase(expensesList) {
  const nowIso = new Date().toISOString();
  const url =
    `${DOC_URL}?updateMask.fieldPaths=expensesJson` +
    `&updateMask.fieldPaths=adminUpdatedAt&key=${encodeURIComponent(FIREBASE_API_KEY)}`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        expensesJson: { stringValue: JSON.stringify(expensesList) },
        adminUpdatedAt: { stringValue: nowIso },
      },
    }),
  });
  return res.ok ? { ok: true, updatedAt: nowIso } : { ok: false, error: `HTTP ${res.status}` };
}

export async function saveAdminFieldToFirebase(fieldName, value) {
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  const nowIso = new Date().toISOString();
  const url =
    `${DOC_URL}?updateMask.fieldPaths=${encodeURIComponent(fieldName)}` +
    `&updateMask.fieldPaths=adminUpdatedAt&key=${encodeURIComponent(FIREBASE_API_KEY)}`;

  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        [fieldName]: { stringValue: serialized },
        adminUpdatedAt: { stringValue: nowIso },
      },
    }),
  });
  return res.ok ? { ok: true, updatedAt: nowIso } : { ok: false, error: `HTTP ${res.status}` };
}

export const ORDER_STATUS_LIST = [
  "New",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Failed Delivery",
];

export function normalizeOrderStatus(rawStatus) {
  const s = String(rawStatus || "").trim();
  if (ORDER_STATUS_LIST.includes(s)) return s;
  if (s === "pending_call") return "New";
  if (s === "ready_tempo") return "Out for Delivery";
  if (s === "delivered") return "Delivered";
  return "New";
}

export function normalizeIncomingWebsiteOrder(raw) {
  const today = getTodayIso();
  const rawId = String(raw?.id || "").trim();
  const id = rawId || `PA-${Date.now().toString().slice(-6)}`;
  const nowIso = new Date().toISOString();
  const status = normalizeOrderStatus(raw?.status);
  const phone = cleanPhone10(raw?.phone || raw?._rawMeta?.phone || "");
  const jars = Math.max(1, Math.min(2000, Math.round(Number(raw?.jars || raw?._rawMeta?.jars || 1))));
  const amount = Math.max(0, Math.round(Number(raw?.amount || 0)));
  const paymentMethod = String(raw?.paymentMethod || raw?._rawMeta?.paymentMethod || "Cash on Delivery").trim();

  return {
    ...raw,
    id,
    customerName: String(raw?.customerName || raw?._rawMeta?.name || "Customer").trim().slice(0, 100),
    phone,
    mode: String(raw?.mode || raw?._rawMeta?.mode || "delivery"),
    modeLabel: String(raw?.modeLabel || "Delivery"),
    address: String(raw?.address || raw?._rawMeta?.area || "Balidih").trim().slice(0, 240),
    landmark: String(raw?.landmark || "").trim().slice(0, 240),
    slot: String(raw?.slot || raw?._rawMeta?.instruction || "").trim().slice(0, 160),
    gpsLink: String(raw?.gpsLink || "").trim().slice(0, 400),
    jars,
    amount,
    paymentMethod,
    paymentStatus: String(raw?.paymentStatus || (paymentMethod.toLowerCase().includes("cod") || paymentMethod.toLowerCase().includes("cash") ? "cod_pending" : "pending")),
    paymentId: raw?.paymentId ? String(raw.paymentId) : null,
    status,
    isoDate: typeof raw?.isoDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.isoDate) ? raw.isoDate : today,
    createdAt: String(raw?.createdAt || nowIso),
    createdAtIso: String(raw?.createdAtIso || nowIso),
    orderSource: String(raw?.orderSource || "website"),
    khataLinked: Boolean(raw?.khataLinked),
    khataCustomerId: raw?.khataCustomerId || null,
    khataTxId: raw?.khataTxId || null,
    deliveryVerification: raw?.deliveryVerification || null,
    statusHistory: Array.isArray(raw?.statusHistory) && raw.statusHistory.length > 0
      ? raw.statusHistory
      : [{ status, at: nowIso, by: "website", note: "Order placed on website" }],
  };
}

export async function saveWebsiteOrderToFirebase(rawOrder) {
  const snap = await fetchAuthorizedFirebaseSnapshot();
  if (!snap.ok) {
    return { ok: false, error: snap.error || "Failed to read Firebase" };
  }
  const normalized = normalizeIncomingWebsiteOrder(rawOrder);
  const existing = Array.isArray(snap.websiteOrders) ? snap.websiteOrders : [];

  // Idempotent duplicate prevention by order ID
  const already = existing.find((o) => o.id === normalized.id);
  if (already) {
    return { ok: true, duplicate: true, order: already };
  }

  const nextList = [normalized, ...existing].slice(0, 500);
  const saved = await saveAdminFieldToFirebase("websiteOrdersJson", nextList);
  if (!saved.ok) {
    return { ok: false, error: saved.error || "Failed to persist order" };
  }
  return { ok: true, duplicate: false, order: normalized, updatedAt: saved.updatedAt };
}

function summarizeCustomerServer(cust) {
  const txs = Array.isArray(cust?.transactions) ? cust.transactions : [];
  const today = getTodayIso();
  const curMonth = today.slice(0, 7);
  let totalBill = 0;
  let totalPaid = 0;
  let totalJarsDelivered = 0;
  let emptyJarsReturned = 0;
  let jarsThisMonth = 0;
  let lastPaymentIso = "";
  let lastPaymentDate = "";
  let paymentCount = 0;

  txs.forEach((tx) => {
    const amt = Number(tx.amount || 0);
    if (tx.type === "bill") totalBill += amt;
    else if (tx.type === "payment") {
      totalPaid += amt;
      paymentCount += 1;
      const iso = resolveTxIso(tx);
      if (iso && (!lastPaymentIso || iso > lastPaymentIso)) {
        lastPaymentIso = iso;
        lastPaymentDate = tx.date || iso;
      } else if (!lastPaymentDate && tx.date) {
        lastPaymentDate = tx.date;
      }
    } else if (tx.type === "adjustment") {
      if (tx.adjustmentDirection === "credit") totalPaid += amt;
      else totalBill += amt;
    }

    const given = Number(tx.jarsGiven || 0);
    const returned = Number(tx.jarsReturned || 0);
    totalJarsDelivered += given;
    emptyJarsReturned += returned;
    const txIso = resolveTxIso(tx);
    if (given > 0 && (!txIso || txIso.startsWith(curMonth))) jarsThisMonth += given;
  });

  if (totalJarsDelivered === 0 && emptyJarsReturned === 0 && Number(cust?.jarsWithCustomer || 0) > 0) {
    totalJarsDelivered = Number(cust.jarsWithCustomer);
  }

  emptyJarsReturned = Math.max(0, emptyJarsReturned);
  const due = totalBill - totalPaid;
  const pendingEmptyJars = Math.max(0, totalJarsDelivered - emptyJarsReturned);
  const overdueDays =
    due > 0 && cust?.dueDate && cust.dueDate <= today ? diffDays(cust.dueDate, today) : null;

  return {
    totalBill,
    totalPaid,
    due,
    totalJarsDelivered,
    emptyJarsReturned,
    pendingEmptyJars,
    jarsThisMonth,
    isOverdue: overdueDays !== null && overdueDays >= 0,
    overdueDays,
    lastPaymentIso,
    lastPaymentDate: lastPaymentDate || "No payment yet",
    paymentCount,
  };
}

function computeDispatchStats(dispatches = [], startIso = null, endIso = null) {
  let jarsSold = 0;
  let cashCollected = 0;
  let upiCollected = 0;
  let emptyJarShortage = 0;
  let cashShortage = 0;
  let leakageCount = 0;
  let entriesCount = 0;

  dispatches.forEach((d) => {
    const iso = typeof d.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : "";
    if (startIso && (!iso || iso < startIso)) return;
    if (endIso && (!iso || iso > endIso)) return;
    entriesCount += 1;
    const rate = Math.max(1, Number(d.ratePerJar || 20));
    const loaded = Math.max(0, Number(d.morningLoaded || 0));
    const fullRet = Math.max(0, Number(d.eveningFullReturned || 0));
    const emptyRet = Math.max(0, Number(d.eveningEmptyReturned || 0));
    const cash = Math.max(0, Number(d.cashCollected || 0));
    const upi = Math.max(0, Number(d.upiCollected || 0));

    const sold = Math.max(0, loaded - fullRet);
    const jarShort = sold - emptyRet;
    const cShort = sold * rate - (cash + upi);

    jarsSold += sold;
    cashCollected += cash;
    upiCollected += upi;
    if (jarShort > 0) emptyJarShortage += jarShort;
    if (cShort > 0) cashShortage += cShort;
    if (fullRet > loaded || jarShort > 0 || cShort > 0) leakageCount += 1;
  });

  return {
    entriesCount,
    jarsSold,
    cashCollected,
    upiCollected,
    totalCollected: cashCollected + upiCollected,
    emptyJarShortage,
    cashShortage,
    leakageCount,
  };
}

export function toolGetFinancialSummary(data, args = {}) {
  const range = String(args.range || "today").toLowerCase();
  const today = getTodayIso();
  let startIso = today;
  let endIso = today;
  let rangeLabel = `Today (${today})`;

  if (range === "yesterday") {
    startIso = getOffsetIso(-1);
    endIso = startIso;
    rangeLabel = `Yesterday (${startIso})`;
  } else if (range === "7d" || range === "week") {
    startIso = getOffsetIso(-6);
    endIso = today;
    rangeLabel = `Last 7 Days (${startIso} to ${endIso})`;
  } else if (range === "month") {
    const m = getMonthBounds(0);
    startIso = m.startIso;
    endIso = m.endIso;
    rangeLabel = `This Month (${m.label})`;
  } else if (range === "last_month") {
    const m = getMonthBounds(-1);
    startIso = m.startIso;
    endIso = m.endIso;
    rangeLabel = `Last Month (${m.label})`;
  } else if (range === "all") {
    startIso = "1970-01-01";
    endIso = "2999-12-31";
    rangeLabel = "All Recorded History";
  }

  let khataSalesBilled = 0;
  let khataCollections = 0;
  let jarsDelivered = 0;
  let jarsReturned = 0;
  let billCount = 0;
  let paymentCount = 0;

  (data.customers || []).forEach((c) => {
    (c.transactions || []).forEach((tx) => {
      const iso = resolveTxIso(tx);
      if (!iso || iso < startIso || iso > endIso) return;
      const amt = Number(tx.amount || 0);
      if (tx.type === "bill") {
        khataSalesBilled += amt;
        billCount += 1;
      } else if (tx.type === "payment") {
        khataCollections += amt;
        paymentCount += 1;
      } else if (tx.type === "adjustment") {
        if (tx.adjustmentDirection === "credit") khataCollections += amt;
        else khataSalesBilled += amt;
      }
      jarsDelivered += Number(tx.jarsGiven || 0);
      jarsReturned += Number(tx.jarsReturned || 0);
    });
  });

  const dispatchStats = computeDispatchStats(
    data.dispatches || [],
    range === "all" ? null : startIso,
    range === "all" ? null : endIso
  );

  // Total receivables across all Khata customers (cumulative balance sheet figure)
  const totalReceivables = (data.customers || []).reduce((sum, c) => {
    const s = summarizeCustomerServer(c);
    return sum + Math.max(0, s.due);
  }, 0);

  // Verified Expenses & Profit
  const matchedExpenses = (data.expenses || []).filter((e) => {
    const iso = String(e.date || "");
    return iso >= startIso && iso <= endIso;
  });
  const hasVerifiedExpenses = matchedExpenses.length > 0;
  const totalExpenses = matchedExpenses.reduce((s, e) => s + Math.max(0, Number(e.amount || 0)), 0);
  const verifiedRevenue = Math.max(khataSalesBilled, dispatchStats.totalCollected);
  const estimatedNetProfit = hasVerifiedExpenses ? verifiedRevenue - totalExpenses : null;

  return {
    dateRange: rangeLabel,
    salesBilledKhata: khataSalesBilled,
    collectionsKhata: khataCollections,
    collectionsDispatch: dispatchStats.totalCollected,
    dispatchCash: dispatchStats.cashCollected,
    dispatchUpi: dispatchStats.upiCollected,
    totalReceivablesAllTime: totalReceivables,
    jarsDeliveredKhata: jarsDelivered,
    jarsReturnedKhata: jarsReturned,
    jarsSoldDispatch: dispatchStats.jarsSold,
    billCount,
    paymentCount,
    verifiedExpensesAvailable: hasVerifiedExpenses,
    verifiedExpensesCount: matchedExpenses.length,
    totalVerifiedExpenses: hasVerifiedExpenses ? totalExpenses : null,
    profitAmount: estimatedNetProfit,
    formulas: {
      salesBilledKhata: "Sum of Khata bill + debit adjustment entries in date range",
      collectionsKhata: "Sum of Khata payment + credit adjustment entries in date range",
      totalReceivablesAllTime: "Sum of positive (Total Bill - Total Paid) across all Khata customers",
      profit: hasVerifiedExpenses
        ? "Verified Revenue (max of Khata Billed or Dispatch Collected) - Verified Logged Expenses"
        : "Unavailable: No verified expense/cost entries logged for this date range",
    },
  };
}

export function toolGetCustomerIntelligence(data, args = {}) {
  const query = String(args.query || "").trim().toLowerCase();
  const filter = String(args.filter || "all").toLowerCase();
  const limit = Math.min(20, Math.max(1, Number(args.limit || 8)));

  let list = (data.customers || []).map((c) => {
    const s = summarizeCustomerServer(c);
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      address: c.address,
      category: c.category || "Ghar",
      dueDate: c.dueDate || null,
      ...s,
      recentTransactions: (c.transactions || []).slice(0, 5),
    };
  });

  if (query) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        cleanPhone10(c.phone).includes(query) ||
        String(c.address || "").toLowerCase().includes(query)
    );
  }
  if (filter === "overdue") list = list.filter((c) => c.isOverdue);
  else if (filter === "due") list = list.filter((c) => c.due > 0);
  else if (filter === "jars") list = list.filter((c) => c.pendingEmptyJars > 0);

  list.sort((a, b) => b.due - a.due || b.pendingEmptyJars - a.pendingEmptyJars);

  return {
    totalMatched: list.length,
    customers: list.slice(0, limit),
  };
}

export function toolGetJarIntelligence(data) {
  const customerJars = (data.customers || [])
    .map((c) => {
      const s = summarizeCustomerServer(c);
      return {
        id: c.id,
        name: c.name,
        phone: c.phone,
        delivered: s.totalJarsDelivered,
        returned: s.emptyJarsReturned,
        pendingEmpty: s.pendingEmptyJars,
        unusualReturn: s.emptyJarsReturned > s.totalJarsDelivered && s.totalJarsDelivered > 0,
      };
    })
    .sort((a, b) => b.pendingEmpty - a.pendingEmpty);

  const totalPendingMarket = customerJars.reduce((s, x) => s + x.pendingEmpty, 0);
  const dispatchAll = computeDispatchStats(data.dispatches || []);

  return {
    totalPendingEmptyJarsInMarket: totalPendingMarket,
    customersHoldingJars: customerJars.filter((c) => c.pendingEmpty > 0).length,
    topJarHolders: customerJars.slice(0, 6),
    unusualJarRecords: customerJars.filter((c) => c.unusualReturn),
    dispatchCumulativeEmptyShortage: dispatchAll.emptyJarShortage,
    dispatchLeakageEntries: dispatchAll.leakageCount,
  };
}

export function toolGetHistoricalComparison(data) {
  const today = toolGetFinancialSummary(data, { range: "today" });
  const yesterday = toolGetFinancialSummary(data, { range: "yesterday" });
  const thisWeek = toolGetFinancialSummary(data, { range: "7d" });
  const thisMonth = toolGetFinancialSummary(data, { range: "month" });
  const lastMonth = toolGetFinancialSummary(data, { range: "last_month" });

  return {
    todayVsYesterday: {
      todayBilled: today.salesBilledKhata,
      yesterdayBilled: yesterday.salesBilledKhata,
      todayCollected: today.collectionsKhata,
      yesterdayCollected: yesterday.collectionsKhata,
      todayDispatchCollected: today.collectionsDispatch,
      yesterdayDispatchCollected: yesterday.collectionsDispatch,
    },
    last7Days: {
      billed: thisWeek.salesBilledKhata,
      collected: thisWeek.collectionsKhata,
      dispatchCollected: thisWeek.collectionsDispatch,
      jarsDelivered: thisWeek.jarsDeliveredKhata,
    },
    thisMonthVsLastMonth: {
      thisMonthLabel: thisMonth.dateRange,
      thisMonthBilled: thisMonth.salesBilledKhata,
      lastMonthBilled: lastMonth.salesBilledKhata,
      thisMonthCollected: thisMonth.collectionsKhata,
      lastMonthCollected: lastMonth.collectionsKhata,
    },
  };
}

export function toolGetDataHealthAndAnomalies(data) {
  const duplicates = [];
  const unusual = [];
  const incomplete = [];

  (data.customers || []).forEach((c) => {
    const s = summarizeCustomerServer(c);
    const seen = new Set();
    (c.transactions || []).forEach((tx) => {
      if (tx.reversesTxId) return;
      const iso = resolveTxIso(tx) || tx.date || "";
      const sig = `${tx.type}|${tx.adjustmentDirection || ""}|${Number(tx.amount || 0)}|${Number(tx.jarsGiven || 0)}|${Number(tx.jarsReturned || 0)}|${iso}`;
      if (seen.has(sig)) duplicates.push({ customer: c.name, txId: tx.id, iso });
      seen.add(sig);
    });
    if (s.due < 0) unusual.push({ customer: c.name, detail: `Advance balance ₹${Math.abs(s.due)}` });
    if (s.emptyJarsReturned > s.totalJarsDelivered && s.totalJarsDelivered > 0) {
      unusual.push({ customer: c.name, detail: `Returned ${s.emptyJarsReturned} > Delivered ${s.totalJarsDelivered}` });
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone10(c.phone))) {
      incomplete.push({ customer: c.name, detail: "Invalid/missing phone" });
    }
    if (s.due > 0 && !c.dueDate) {
      incomplete.push({ customer: c.name, detail: "Missing vasooli due date" });
    }
  });

  return {
    dataSource: data.source,
    firebaseUpdatedAt: data.updatedAt || null,
    duplicateCount: duplicates.length,
    unusualCount: unusual.length,
    incompleteCount: incomplete.length,
    duplicates: duplicates.slice(0, 5),
    unusual: unusual.slice(0, 5),
    incomplete: incomplete.slice(0, 5),
  };
}

export function toolGetDailyBriefing(data) {
  const todaySummary = toolGetFinancialSummary(data, { range: "today" });
  const monthSummary = toolGetFinancialSummary(data, { range: "month" });
  const overdue = toolGetCustomerIntelligence(data, { filter: "overdue", limit: 5 });
  const topDue = toolGetCustomerIntelligence(data, { filter: "due", limit: 5 });
  const jars = toolGetJarIntelligence(data);
  const health = toolGetDataHealthAndAnomalies(data);

  return {
    date: getTodayIso(),
    todaySummary,
    monthSummary,
    overdueCustomersCount: overdue.totalMatched,
    overdueTop: overdue.customers.map((c) => ({
      id: c.id,
      name: c.name,
      phone: c.phone,
      due: c.due,
      overdueDays: c.overdueDays,
      pendingEmptyJars: c.pendingEmptyJars,
    })),
    highestDueTop: topDue.customers.slice(0, 3).map((c) => ({
      id: c.id,
      name: c.name,
      due: c.due,
      pendingEmptyJars: c.pendingEmptyJars,
    })),
    jarsSummary: {
      totalPendingMarket: jars.totalPendingEmptyJarsInMarket,
      dispatchLeakageEntries: jars.dispatchLeakageEntries,
      dispatchEmptyShortage: jars.dispatchCumulativeEmptyShortage,
    },
    parentPlansCount: (data.parentPlans || []).length,
    healthAlerts: health.duplicateCount + health.unusualCount,
  };
}

export function toolDraftFollowUpReminders(data, args = {}) {
  const ids = Array.isArray(args.customerIds) ? args.customerIds : [];
  let targets = toolGetCustomerIntelligence(data, { filter: "due", limit: 5 }).customers;
  if (ids.length > 0) {
    targets = targets.filter((c) => ids.includes(c.id));
  }
  const upi = data.siteSettings?.upiId || "Q607690620@ybl";

  return targets.map((c) => ({
    customerId: c.id,
    customerName: c.name,
    phone: cleanPhone10(c.phone),
    due: c.due,
    pendingEmptyJars: c.pendingEmptyJars,
    requiresOwnerApproval: true,
    draftText: `Namaste *${c.name}* ji (Pure Aqua Balidih) 💧\nAapka pending udhaar balance *₹${c.due.toLocaleString("en-IN")}* hai${
      c.pendingEmptyJars > 0 ? ` aur *${c.pendingEmptyJars} khali jar* wapas karne hain` : ""
    }.\nUPI ID: ${upi}\nDhanyavaad!`,
  }));
}

export function toolGetOrdersIntelligence(data, args = {}) {
  const today = getTodayIso();
  const orders = Array.isArray(data.websiteOrders) ? data.websiteOrders : [];
  const statusCounts = {
    New: 0,
    Confirmed: 0,
    Preparing: 0,
    "Out for Delivery": 0,
    Delivered: 0,
    Cancelled: 0,
    "Failed Delivery": 0,
  };

  let placedToday = 0;
  let deliveredToday = 0;
  let verifiedWebsiteSales = 0;
  let quotedPendingAmount = 0;

  orders.forEach((o) => {
    const st = normalizeOrderStatus(o.status);
    statusCounts[st] = (statusCounts[st] || 0) + 1;
    const iso = o.isoDate || today;
    if (iso === today) placedToday += 1;
    if (st === "Delivered") {
      verifiedWebsiteSales += Number(o.deliveryVerification?.actualAmountPayable ?? o.amount ?? 0);
      const verifiedIso = String(o.deliveryVerification?.verifiedAt || "").slice(0, 10) || iso;
      if (verifiedIso === today) deliveredToday += 1;
    } else if (st !== "Cancelled" && st !== "Failed Delivery") {
      quotedPendingAmount += Number(o.amount || 0);
    }
  });

  const pendingActive =
    statusCounts.New + statusCounts.Confirmed + statusCounts.Preparing + statusCounts["Out for Delivery"];

  return {
    totalOrders: orders.length,
    placedToday,
    deliveredToday,
    pendingActive,
    statusCounts,
    verifiedWebsiteSales,
    quotedPendingAmount,
    recentOrders: orders.slice(0, Math.min(10, Number(args.limit || 5))).map((o) => ({
      id: o.id,
      customerName: o.customerName,
      phone: o.phone,
      jars: o.jars,
      amount: o.amount,
      status: normalizeOrderStatus(o.status),
      paymentMethod: o.paymentMethod,
      isoDate: o.isoDate || today,
      khataLinked: Boolean(o.khataLinked),
    })),
  };
}
