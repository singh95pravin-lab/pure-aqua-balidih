"use client";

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

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

export function localTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function localOffsetIso(deltaDays) {
  const d = new Date();
  d.setDate(d.getDate() + deltaDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function resolveIso(tx) {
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
      const now = new Date();
      let year = now.getFullYear();
      if (Number(mon) > now.getMonth() + 2) year -= 1;
      return `${year}-${mon}-${day}`;
    }
  }
  return "";
}

function parseIsoMs(iso) {
  const parts = String(iso || "").split("-");
  if (parts.length !== 3) return NaN;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
}

function diffDaysIso(fromIso, toIso) {
  const a = parseIsoMs(fromIso);
  const b = parseIsoMs(toIso);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

// Preserves exact KhataBook summarizeCustomer math + traceable adjustment support
export function summarizeForIntelligence(customer) {
  const txs = Array.isArray(customer?.transactions) ? customer.transactions : [];
  const currentMonthPrefix = localTodayIso().slice(0, 7);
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
    const txIso = resolveIso(tx);
    if (given > 0 && (!txIso || txIso.startsWith(currentMonthPrefix))) {
      jarsThisMonth += given;
    }
  });

  if (totalJarsDelivered === 0 && emptyJarsReturned === 0 && Number(customer?.jarsWithCustomer || 0) > 0) {
    totalJarsDelivered = Number(customer.jarsWithCustomer);
  }

  emptyJarsReturned = Math.max(0, emptyJarsReturned);
  const due = totalBill - totalPaid;
  const pendingEmptyJars = Math.max(0, totalJarsDelivered - emptyJarsReturned);
  const today = localTodayIso();
  const isOverdue = due > 0 && Boolean(customer?.dueDate) && customer.dueDate <= today;

  return {
    totalBill,
    totalPaid,
    due,
    totalJarsDelivered,
    emptyJarsReturned,
    pendingEmptyJars,
    jarsThisMonth,
    jarBalance: pendingEmptyJars,
    isOverdue,
  };
}

export function computePeriodStats(customers = [], startIso, endIso) {
  let billed = 0;
  let collected = 0;
  let jarsDelivered = 0;
  let jarsReturned = 0;
  let billCount = 0;
  let paymentCount = 0;

  customers.forEach((cust) => {
    (cust.transactions || []).forEach((tx) => {
      const iso = resolveIso(tx);
      if (!iso || iso < startIso || iso > endIso) return;
      const amt = Number(tx.amount || 0);
      if (tx.type === "bill") {
        billed += amt;
        billCount += 1;
      } else if (tx.type === "payment") {
        collected += amt;
        paymentCount += 1;
      } else if (tx.type === "adjustment") {
        if (tx.adjustmentDirection === "credit") collected += amt;
        else billed += amt;
      }
      jarsDelivered += Number(tx.jarsGiven || 0);
      jarsReturned += Number(tx.jarsReturned || 0);
    });
  });

  return {
    billed,
    collected,
    outstandingChange: billed - collected,
    jarsDelivered,
    jarsReturned,
    jarBalanceChange: jarsDelivered - jarsReturned,
    billCount,
    paymentCount,
  };
}

function getMonthBounds(offsetMonths = 0) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const startIso = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endIso = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return {
    startIso,
    endIso,
    label: d.toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
  };
}

export function computeFinancialComparisons(customers = []) {
  const today = localTodayIso();
  const yesterday = localOffsetIso(-1);
  const thisWeekStart = localOffsetIso(-6);
  const lastWeekStart = localOffsetIso(-13);
  const lastWeekEnd = localOffsetIso(-7);
  const thisMonth = getMonthBounds(0);
  const lastMonth = getMonthBounds(-1);

  const todayStats = computePeriodStats(customers, today, today);
  const yesterdayStats = computePeriodStats(customers, yesterday, yesterday);
  const thisWeekStats = computePeriodStats(customers, thisWeekStart, today);
  const lastWeekStats = computePeriodStats(customers, lastWeekStart, lastWeekEnd);
  const thisMonthStats = computePeriodStats(customers, thisMonth.startIso, thisMonth.endIso);
  const lastMonthStats = computePeriodStats(customers, lastMonth.startIso, lastMonth.endIso);

  return {
    today: todayStats,
    yesterday: yesterdayStats,
    thisWeek: thisWeekStats,
    lastWeek: lastWeekStats,
    thisMonth: { ...thisMonthStats, label: thisMonth.label },
    lastMonth: { ...lastMonthStats, label: lastMonth.label },
  };
}

export function analyzeCustomerIntelligence(customer, summary) {
  const txs = Array.isArray(customer?.transactions) ? customer.transactions : [];
  const today = localTodayIso();

  const paymentTxs = txs.filter((t) => t.type === "payment");
  const billTxs = txs.filter((t) => t.type === "bill");

  // Sort payment dates descending
  let lastPaymentIso = "";
  let lastPaymentDisplay = "";
  let upiPayments = 0;
  let cashPayments = 0;

  paymentTxs.forEach((t) => {
    const iso = resolveIso(t);
    if (iso && (!lastPaymentIso || iso > lastPaymentIso)) {
      lastPaymentIso = iso;
      lastPaymentDisplay = t.date || iso;
    } else if (!lastPaymentDisplay && t.date) {
      lastPaymentDisplay = t.date;
    }
    const m = String(t.mode || "").toLowerCase();
    if (m.includes("upi")) upiPayments += Number(t.amount || 0);
    else cashPayments += Number(t.amount || 0);
  });

  const daysSinceLastPayment = lastPaymentIso ? diffDaysIso(lastPaymentIso, today) : null;
  const overdueDays =
    summary.due > 0 && customer?.dueDate && customer.dueDate < today
      ? diffDaysIso(customer.dueDate, today)
      : summary.due > 0 && customer?.dueDate === today
      ? 0
      : null;

  let riskLevel = "low";
  let riskLabel = "Healthy";
  let riskReason = "Payments on track";

  if (summary.due <= 0 && summary.pendingEmptyJars <= 2) {
    riskLevel = "low";
    riskLabel = "Clear / Low Risk";
    riskReason = summary.due < 0 ? "Advance balance jama hai" : "No pending udhaar";
  } else if ((overdueDays !== null && overdueDays >= 5) || summary.due >= 2000 || (daysSinceLastPayment !== null && daysSinceLastPayment >= 15 && summary.due > 0)) {
    riskLevel = "high";
    riskLabel = "High Risk";
    riskReason =
      overdueDays !== null && overdueDays >= 5
        ? `${overdueDays} din se due date paar hai`
        : summary.due >= 2000
        ? `Bada udhaar (${money(summary.due)}) baaki`
        : `${daysSinceLastPayment} din se koi payment nahi`;
  } else if (summary.isOverdue || summary.due >= 500 || summary.pendingEmptyJars >= 4 || (paymentTxs.length === 0 && summary.due > 0)) {
    riskLevel = "medium";
    riskLabel = "Watch / Medium";
    riskReason =
      overdueDays === 0
        ? "Aaj vasooli due date hai"
        : paymentTxs.length === 0 && summary.due > 0
        ? "Abhi tak koi payment jama nahi"
        : summary.pendingEmptyJars >= 4
        ? `${summary.pendingEmptyJars} khali jars market mein hain`
        : `Udhaar ${money(summary.due)} follow-up karein`;
  }

  let delayTrend = "Regular";
  if (summary.due <= 0) delayTrend = "Settled";
  else if (overdueDays !== null && overdueDays > 0) delayTrend = `${overdueDays}d Overdue`;
  else if (overdueDays === 0) delayTrend = "Due Today";
  else if (daysSinceLastPayment !== null && daysSinceLastPayment > 10) delayTrend = `${daysSinceLastPayment}d since last pay`;
  else if (paymentTxs.length === 0) delayTrend = "No payment yet";

  return {
    lastPaymentIso,
    lastPaymentDisplay: lastPaymentDisplay || "No payment yet",
    daysSinceLastPayment,
    paymentCount: paymentTxs.length,
    billCount: billTxs.length,
    upiPayments,
    cashPayments,
    overdueDays,
    delayTrend,
    riskLevel,
    riskLabel,
    riskReason,
  };
}

export function buildFollowUpQueue(customers = [], siteSettings = {}) {
  const ownerUpi = siteSettings.upiId || "Q607690620@ybl";
  const brand = siteSettings.brandTitle || "Pure Aqua";
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return customers
    .map((customer) => {
      const summary = summarizeForIntelligence(customer);
      const intel = analyzeCustomerIntelligence(customer, summary);
      if (summary.due <= 0 && summary.pendingEmptyJars < 3) return null;

      let priority = "low";
      let score = 0;
      if (intel.riskLevel === "high") {
        priority = "high";
        score = 300 + summary.due / 10 + (intel.overdueDays || 0) * 15;
      } else if (intel.riskLevel === "medium") {
        priority = "medium";
        score = 150 + summary.due / 10 + summary.pendingEmptyJars * 10;
      } else {
        priority = "low";
        score = 50 + summary.due / 10;
      }

      const payQuery = new URLSearchParams({
        name: customer.name || "Customer",
        bill: String(summary.totalBill || 0),
        paid: String(summary.totalPaid || 0),
        due: String(Math.max(0, summary.due)),
        jars: String(summary.jarBalance || 0),
      }).toString();
      const payUrl = origin ? `${origin}/pay?${payQuery}` : `/pay?${payQuery}`;

      const parts = [
        `Namaste *${customer.name}* ji (${brand} Balidih) 💧`,
        summary.due > 0
          ? `Aapka pending udhaar balance *${money(summary.due)}* hai (Kul Bill: ${money(summary.totalBill)}, Jama: ${money(summary.totalPaid)}).`
          : "",
        summary.pendingEmptyJars > 0
          ? `Kripya *${summary.pendingEmptyJars} khali 20L RO jar* bhi wapas kar dein.`
          : "",
        summary.due > 0 ? `Online UPI (${ownerUpi}) ya link se pay karein: ${payUrl}` : "",
        `Dhanyavaad!`,
      ].filter(Boolean);

      return {
        customer,
        summary,
        intel,
        priority,
        score,
        draftMessage: parts.join("\n"),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
}

export function auditKhataHealth(customers = [], orders = [], firebaseStatus = "connecting") {
  const duplicates = [];
  const unusualBalances = [];
  const incompleteRecords = [];
  const syncIssues = [];

  customers.forEach((cust) => {
    const summary = summarizeForIntelligence(cust);
    const txs = Array.isArray(cust.transactions) ? cust.transactions : [];

    // 1. Duplicate transactions detection (same type, amount, jars, and date)
    const seen = new Map();
    txs.forEach((tx) => {
      if (tx.reversesTxId) return;
      const iso = resolveIso(tx) || tx.date || "";
      const sig = `${tx.type}|${tx.adjustmentDirection || ""}|${Number(tx.amount || 0)}|${Number(tx.jarsGiven || 0)}|${Number(tx.jarsReturned || 0)}|${iso}`;
      if (seen.has(sig)) {
        duplicates.push({
          customerId: cust.id,
          customerName: cust.name,
          txId: tx.id,
          detail: `${tx.type === "payment" ? "Payment" : tx.type === "bill" ? "Bill" : "Jar"} ${
            Number(tx.amount || 0) > 0 ? money(tx.amount) : `${tx.jarsGiven || tx.jarsReturned} jars`
          } on ${iso || "same day"}`,
        });
      } else {
        seen.set(sig, tx.id);
      }

      // Unusual single transaction (> ₹5,000 or > 150 jars)
      if (Number(tx.amount || 0) >= 5000 || Number(tx.jarsGiven || 0) >= 150) {
        unusualBalances.push({
          customerId: cust.id,
          customerName: cust.name,
          detail: `Large ${tx.type} entry: ${money(tx.amount)} (${tx.jarsGiven || 0} jars)`,
        });
      }
    });

    // 2. Unusual balance states
    if (summary.due < 0) {
      unusualBalances.push({
        customerId: cust.id,
        customerName: cust.name,
        detail: `Advance / Overpaid balance of ${money(summary.due)}`,
      });
    }
    if (summary.emptyJarsReturned > summary.totalJarsDelivered && summary.totalJarsDelivered > 0) {
      unusualBalances.push({
        customerId: cust.id,
        customerName: cust.name,
        detail: `Returned jars (${summary.emptyJarsReturned}) exceed delivered (${summary.totalJarsDelivered})`,
      });
    }

    // 3. Incomplete records
    const phone = cleanPhone10(cust.phone);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      incompleteRecords.push({
        customerId: cust.id,
        customerName: cust.name,
        detail: `Invalid or missing 10-digit phone (${cust.phone || "empty"})`,
      });
    }
    if (!cust.address || !cust.address.trim()) {
      incompleteRecords.push({
        customerId: cust.id,
        customerName: cust.name,
        detail: "Missing customer address",
      });
    }
    if (summary.due > 0 && !cust.dueDate) {
      incompleteRecords.push({
        customerId: cust.id,
        customerName: cust.name,
        detail: `Pending due (${money(summary.due)}) without a vasooli due date`,
      });
    }
  });

  // 4. Synchronization issues
  if (firebaseStatus !== "connected") {
    syncIssues.push({
      detail:
        firebaseStatus === "connecting"
          ? "Firebase sync is still connecting..."
          : "Firebase is offline — changes are saved in local browser cache only.",
    });
  }

  // Check un-synced website orders
  const importedOrderIds = new Set();
  customers.forEach((c) => {
    (c.transactions || []).forEach((t) => {
      if (typeof t.id === "string" && t.id.startsWith("ORD-")) {
        importedOrderIds.add(t.id.slice(4));
      }
    });
  });
  const unsyncedOrders = (orders || []).filter((o) => o?.id && !importedOrderIds.has(o.id));
  if (unsyncedOrders.length > 0) {
    syncIssues.push({
      detail: `${unsyncedOrders.length} website order(s) are not yet synced into Khata Book.`,
    });
  }

  const totalIssues = duplicates.length + unusualBalances.length + incompleteRecords.length + syncIssues.length;
  const healthScore = Math.max(40, 100 - duplicates.length * 10 - unusualBalances.length * 5 - incompleteRecords.length * 4 - syncIssues.length * 10);

  return {
    duplicates,
    unusualBalances,
    incompleteRecords,
    syncIssues,
    totalIssues,
    healthScore,
  };
}

export function answerKhataQuery(rawQuery, customers = [], orders = []) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return null;

  const summaries = customers.map((c) => ({
    customer: c,
    summary: summarizeForIntelligence(c),
    intel: analyzeCustomerIntelligence(c, summarizeForIntelligence(c)),
  }));

  // 1. Check if query mentions a specific customer name or phone
  const matched = summaries.filter(({ customer }) => {
    const nameTokens = String(customer.name || "")
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    const phone = cleanPhone10(customer.phone);
    return (
      (phone && q.includes(phone)) ||
      String(customer.name || "").toLowerCase().includes(q) ||
      nameTokens.some((tok) => q.includes(tok))
    );
  });

  if (matched.length > 0 && !q.includes("sabhi") && !q.includes("all")) {
    const top = matched[0];
    const { customer, summary, intel } = top;
    return {
      title: `${customer.name} — Balance & Jar Summary`,
      answerLines: [
        `Total Bill: ${money(summary.totalBill)} | Total Paid: ${money(summary.totalPaid)} → ${
          summary.due > 0
            ? `Outstanding Due: ${money(summary.due)}`
            : summary.due < 0
            ? `Advance Paid: ${money(summary.due)}`
            : "Account Settled (₹0)"
        }`,
        `Pending Empty Jars: ${summary.pendingEmptyJars} jars (${summary.totalJarsDelivered} delivered − ${summary.emptyJarsReturned} returned).`,
        `Last Payment: ${intel.lastPaymentDisplay} • Risk: ${intel.riskLabel} (${intel.riskReason}).`,
      ],
      matchedCustomers: matched.map((m) => m.customer),
    };
  }

  // 2. Overdue / Due / Highest Udhaar
  if (q.includes("overdue") || q.includes("udhaar") || q.includes("baaki") || q.includes("due") || q.includes("pending")) {
    const dueList = summaries
      .filter((s) => s.summary.due > 0)
      .sort((a, b) => b.summary.due - a.summary.due);
    const overdueList = dueList.filter((s) => s.summary.isOverdue);
    const totalDue = dueList.reduce((acc, s) => acc + s.summary.due, 0);

    return {
      title: `Outstanding & Overdue Summary (${dueList.length} customers)`,
      answerLines: [
        `Total market udhaar: ${money(totalDue)} across ${dueList.length} customers (${overdueList.length} overdue).`,
        dueList.length > 0
          ? `Top pending: ${dueList
              .slice(0, 3)
              .map((d) => `${d.customer.name} (${money(d.summary.due)})`)
              .join(", ")}.`
          : "All customer accounts are settled.",
      ],
      matchedCustomers: (q.includes("overdue") && overdueList.length > 0 ? overdueList : dueList)
        .slice(0, 5)
        .map((d) => d.customer),
    };
  }

  // 3. Jar balances
  if (q.includes("jar") || q.includes("khali") || q.includes("empty")) {
    const jarList = summaries
      .filter((s) => s.summary.pendingEmptyJars > 0)
      .sort((a, b) => b.summary.pendingEmptyJars - a.summary.pendingEmptyJars);
    const totalJarsOut = jarList.reduce((acc, s) => acc + s.summary.pendingEmptyJars, 0);

    return {
      title: `Empty Jar Circulation (${totalJarsOut} Jars Pending)`,
      answerLines: [
        `Total pending empty jars in market: ${totalJarsOut} jars across ${jarList.length} customers.`,
        jarList.length > 0
          ? `Highest pending: ${jarList
              .slice(0, 3)
              .map((j) => `${j.customer.name} (${j.summary.pendingEmptyJars} jars)`)
              .join(", ")}.`
          : "No empty jars are pending with customers.",
      ],
      matchedCustomers: jarList.slice(0, 5).map((j) => j.customer),
    };
  }

  // 4. Collection trends / Today / Week / Month
  const cmp = computeFinancialComparisons(customers);
  if (q.includes("collection") || q.includes("trend") || q.includes("aaj") || q.includes("today") || q.includes("month") || q.includes("week") || q.includes("hisaab")) {
    return {
      title: "Collection & Billing Trends",
      answerLines: [
        `Today: Billed ${money(cmp.today.billed)}, Collected ${money(cmp.today.collected)} (Yesterday collected: ${money(cmp.yesterday.collected)}).`,
        `Last 7 Days: Billed ${money(cmp.thisWeek.billed)}, Collected ${money(cmp.thisWeek.collected)} (Prior 7 days: ${money(cmp.lastWeek.collected)}).`,
        `This Month (${cmp.thisMonth.label}): Billed ${money(cmp.thisMonth.billed)}, Collected ${money(cmp.thisMonth.collected)} (Last month: ${money(cmp.lastMonth.collected)}).`,
      ],
      matchedCustomers: [],
    };
  }

  // Default helpful summary
  const totalDue = summaries.reduce((s, x) => s + Math.max(0, x.summary.due), 0);
  const totalPaid = summaries.reduce((s, x) => s + x.summary.totalPaid, 0);
  const totalJarsOut = summaries.reduce((s, x) => s + x.summary.pendingEmptyJars, 0);
  return {
    title: "Khata Book Overview",
    answerLines: [
      `${customers.length} customers tracked · Total Collected: ${money(totalPaid)} · Pending Udhaar: ${money(totalDue)} · Empty Jars Out: ${totalJarsOut}.`,
      `Website orders synced/available: ${orders.length}. Try asking about a customer name, "overdue", "collection trends", or "empty jars".`,
    ],
    matchedCustomers: [],
  };
}
