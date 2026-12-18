import {
  get_business_profit_summary,
  get_customer_jar_history,
  get_customer_khata_summary,
  get_customer_outstanding,
  get_customer_payment_history,
  get_date_range_payments,
  get_delivered_orders,
  get_empty_jar_balance,
  get_failed_deliveries,
  get_latest_customer_payment,
  get_monthly_business_summary,
  get_pending_orders,
  get_today_payments,
  getOffsetIso,
  getTodayIso,
  toolDraftFollowUpReminders,
  toolGetCustomerIntelligence,
  toolGetDailyBriefing,
  toolGetDataHealthAndAnomalies,
  toolGetHistoricalComparison,
  toolGetOrdersIntelligence,
} from "./tools.js";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

const STOP_WORDS = new Set([
  "ne", "ka", "ki", "ke", "ko", "se", "me", "mein", "par", "pe", "aur", "ya", "hai", "hain", "tha", "thi", "the",
  "last", "latest", "kitna", "kitni", "kitne", "paisa", "paise", "diya", "diye", "kab", "payment", "payments",
  "method", "mode", "kya", "abhi", "aaj", "kal", "today", "yesterday", "total", "baki", "baaki", "outstanding",
  "due", "udhaar", "khata", "account", "complete", "full", "summary", "batao", "dikhao", "bataye", "transactions",
  "transaction", "jar", "jars", "empty", "khali", "cash", "upi", "bank", "online", "sirf", "only", "alag",
  "month", "mahine", "mahina", "week", "hafte", "time", "when", "how", "much", "what", "which", "who", "show",
  "tell", "give", "his", "her", "uska", "unki", "unke", "iska", "inki", "customer", "customers", "please", "bhai",
  "pure", "aqua", "order", "orders", "deliver", "delivered", "hue", "hua", "hui", "aaye", "pending", "overdue",
  "compare", "karo", "sales", "collection", "collections", "profit", "expense", "expenses", "business", "samjhao",
  "mujhe", "kaisa", "raha", "karna", "chahiye", "sabse", "pehle", "zyada", "kiska", "kiske", "paas", "top", "5",
]);

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;
  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function cleanPhone10(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

export function resolveCustomerEntity(query, customers = [], activeCustomerId = null) {
  const raw = String(query || "").trim();
  const lower = raw.toLowerCase();
  const digits = raw.replace(/\D/g, "");

  // 1. Direct phone or customer ID match
  if (digits.length >= 10) {
    const p10 = digits.slice(-10);
    const byPhone = customers.find((c) => cleanPhone10(c.phone) === p10);
    if (byPhone) return { customer: byPhone, ambiguous: false, candidates: [byPhone], fromContext: false };
  }
  const idMatch = raw.match(/\b(KH-\d+)\b/i);
  if (idMatch) {
    const byId = customers.find((c) => String(c.id || "").toLowerCase() === idMatch[1].toLowerCase());
    if (byId) return { customer: byId, ambiguous: false, candidates: [byId], fromContext: false };
  }

  // 2. Extract candidate name tokens (non-stop-words, length >= 3)
  const queryTokens = lower
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

  if (queryTokens.length > 0) {
    const scored = [];
    customers.forEach((cust) => {
      const custName = String(cust.name || "").toLowerCase();
      const custTokens = custName.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
      let bestScore = 0;

      if (custName && lower.includes(custName)) {
        bestScore = 100;
      } else {
        for (const qt of queryTokens) {
          for (const ct of custTokens) {
            if (ct === qt) {
              bestScore = Math.max(bestScore, 90);
            } else if (ct.startsWith(qt) || qt.startsWith(ct)) {
              bestScore = Math.max(bestScore, 78);
            } else if (qt.length >= 4 && ct.length >= 4) {
              const dist = levenshtein(qt, ct);
              if (dist <= 1) bestScore = Math.max(bestScore, 74);
              else if (dist <= 2 && Math.min(qt.length, ct.length) >= 5) bestScore = Math.max(bestScore, 65);
            }
          }
        }
      }

      if (bestScore >= 65) scored.push({ cust, score: bestScore });
    });

    scored.sort((a, b) => b.score - a.score);
    if (scored.length === 1) {
      return { customer: scored[0].cust, ambiguous: false, candidates: [scored[0].cust], fromContext: false };
    }
    if (scored.length > 1) {
      const topScore = scored[0].score;
      const tied = scored.filter((s) => s.score >= topScore - 5).map((s) => s.cust);
      if (tied.length > 1) {
        return { customer: null, ambiguous: true, candidates: tied.slice(0, 5), fromContext: false };
      }
      return { customer: scored[0].cust, ambiguous: false, candidates: [scored[0].cust], fromContext: false };
    }
  }

  // 3. Context follow-up resolution ("uska", "his", "aur", "last month", etc.)
  const hasPronounOrFollowUp =
    /\b(uska|unki|unke|iska|inki|his|her|him|their|aur|last month|pichhle month|total baki|kitna baki|sirf cash|upi|last 5)\b/i.test(
      lower
    );
  if (activeCustomerId && hasPronounOrFollowUp && !/\b(all|sabhi|market|total collection|aaj kitne order)\b/i.test(lower)) {
    const ctxCust = customers.find((c) => c.id === activeCustomerId);
    if (ctxCust) {
      return { customer: ctxCust, ambiguous: false, candidates: [ctxCust], fromContext: true };
    }
  }

  return { customer: null, ambiguous: false, candidates: [], fromContext: false };
}

function detectModeFilter(lower) {
  if (/\bcash\b|नकद|कैश/i.test(lower)) return "cash";
  if (/\bupi\b|phonepe|gpay|paytm/i.test(lower)) return "upi";
  if (/\bbank\b|neft|imps/i.test(lower)) return "bank";
  return "all";
}

function detectMonthRange(lower) {
  const today = getTodayIso();
  const [y, m] = today.split("-").map(Number);

  if (/\blast month\b|pichhle month|pichle month|pichhle mahine|pichle mahine/i.test(lower)) {
    const d = new Date(Date.UTC(y, m - 2, 1));
    const yy = d.getUTCFullYear();
    const mm = d.getUTCMonth() + 1;
    const lastDay = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    return {
      startIso: `${yy}-${String(mm).padStart(2, "0")}-01`,
      endIso: `${yy}-${String(mm).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    };
  }
  if (/\bthis month\b|is month|is mahine/i.test(lower)) {
    const d = new Date(Date.UTC(y, m - 1, 1));
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return {
      startIso: `${y}-${String(m).padStart(2, "0")}-01`,
      endIso: `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    };
  }
  if (/\baaj\b|\btoday\b/i.test(lower)) {
    return { startIso: today, endIso: today, label: `Today (${today})` };
  }
  if (/\bkal\b|\byesterday\b/i.test(lower)) {
    const yest = getOffsetIso(-1);
    return { startIso: yest, endIso: yest, label: `Yesterday (${yest})` };
  }
  return null;
}

export function reasonBusinessQuery(query, data, context = {}) {
  const raw = String(query || "").trim();
  const lower = raw.toLowerCase();
  const disclosures = [];
  if (data.source !== "firebase_live") disclosures.push(`Data source: ${data.source}`);

  // Navigation voice commands
  let navigateTo = null;
  if ((lower.includes("open") || lower.includes("kholo")) && lower.includes("order")) navigateTo = "orders";
  else if ((lower.includes("open") || lower.includes("kholo")) && lower.includes("khata")) navigateTo = "khata";
  else if ((lower.includes("open") || lower.includes("kholo")) && lower.includes("dispatch")) navigateTo = "dispatch";
  else if ((lower.includes("open") || lower.includes("kholo")) && lower.includes("command")) navigateTo = "command";

  const entity = resolveCustomerEntity(raw, data.customers || [], context?.activeCustomerId || null);

  // Ambiguous customer disambiguation
  if (entity.ambiguous) {
    return {
      response: {
        mode: "agent_reasoning",
        headline: "Which customer do you mean?",
        dateRange: "Customer Disambiguation",
        replyText: `Multiple customers match your query: ${entity.candidates
          .map((c) => `${c.name} (+91 ${c.phone})`)
          .join(", ")}. Please select the exact customer below.`,
        metrics: [],
        explanation: "Multiple similar customer names found; awaiting owner selection to prevent wrong-account reporting.",
        disclosures,
        recommendations: [],
        ambiguousCustomers: entity.candidates.map((c) => ({ id: c.id, name: c.name, phone: c.phone })),
        followUpDrafts: [],
        navigateTo: null,
      },
      nextContext: { ...context, pendingQuery: raw },
    };
  }

  // -------------------------------------------------------------------------
  // A. CUSTOMER-SPECIFIC INTENTS (Precise, non-dumping answers)
  // -------------------------------------------------------------------------
  if (entity.customer) {
    const cust = entity.customer;
    const modeFilter = detectModeFilter(lower);
    const dateRange = detectMonthRange(lower);
    const nextCtx = { activeCustomerId: cust.id, activeCustomerName: cust.name };

    // 1. Last N transactions ("Pravin ke last 5 transactions dikhao")
    const txMatch = lower.match(/\blast\s+(\d+)\s+trans/i) || (lower.includes("transaction") && !lower.includes("last payment"));
    if (txMatch) {
      const lim = Array.isArray(txMatch) && txMatch[1] ? Math.min(20, Math.max(1, Number(txMatch[1]))) : 5;
      const sum = get_customer_khata_summary(data, { customerId: cust.id, txLimit: lim });
      const lines = sum.recentTransactions.length > 0
        ? sum.recentTransactions.map(
            (t, i) =>
              `${i + 1}. ${t.date || "No date"} — ${t.type.toUpperCase()} ${money(t.amount)}${
                t.mode ? ` (${t.mode})` : ""
              }${t.jarsGiven ? ` · +${t.jarsGiven} jars` : ""}${t.jarsReturned ? ` · ♻️ ${t.jarsReturned} ret` : ""}`
          )
        : ["No transactions recorded yet."];
      return {
        response: {
          mode: "agent_reasoning",
          headline: `${cust.name} — Last ${sum.recentTransactions.length} Transactions`,
          dateRange: "Newest First (Sorted by Timestamp)",
          replyText: lines.join("\n"),
          metrics: [
            { label: "Shown Entries", value: `${sum.recentTransactions.length}`, sub: cust.id },
            { label: "Current Outstanding", value: money(sum.due), sub: sum.due > 0 ? "Due" : "Settled" },
          ],
          explanation: "Retrieved from customer's Khata transactions sorted newest-first by transaction timestamp.",
          disclosures,
          recommendations: [],
          followUpDrafts: [],
          navigateTo,
        },
        nextContext: nextCtx,
      };
    }

    // 2. Customer period payment ("Pravin ne aaj kitna cash diya?", "Last month kitna diya?")
    if (dateRange && (lower.includes("diya") || lower.includes("paid") || lower.includes("payment") || lower.includes("cash") || lower.includes("upi"))) {
      const hist = get_customer_payment_history(data, {
        customerId: cust.id,
        mode: modeFilter,
        startIso: dateRange.startIso,
        endIso: dateRange.endIso,
      });
      const modeLabel = modeFilter === "all" ? "" : ` (${modeFilter.toUpperCase()})`;
      return {
        response: {
          mode: "agent_reasoning",
          headline: `${cust.name} — Payments in ${dateRange.label}`,
          dateRange: dateRange.label,
          replyText:
            hist.totalMatchingPayments > 0
              ? `${cust.name} ne ${dateRange.label} mein total ${money(hist.totalAmount)}${modeLabel} payment kiya (${hist.totalMatchingPayments} entry).`
              : `${cust.name} ki ${dateRange.label} mein koi${modeLabel} payment record nahi mili.`,
          metrics: [
            { label: `Paid${modeLabel}`, value: money(hist.totalAmount), sub: `${hist.totalMatchingPayments} payment(s)` },
            { label: "Period", value: dateRange.label, sub: cust.id },
          ],
          explanation: `Filtered ${cust.name}'s payment transactions for ${dateRange.startIso} to ${dateRange.endIso}${modeLabel}.`,
          disclosures,
          recommendations: [],
          followUpDrafts: [],
          navigateTo,
        },
        nextContext: nextCtx,
      };
    }

    // 3. Latest customer payment ("Pravin ne last kitna paisa diya aur kab diya?", "last payment method?")
    if (
      (lower.includes("last") || lower.includes("latest") || lower.includes("kab") || lower.includes("method") || lower.includes("aakhiri") || lower.includes("akhiri")) &&
      (lower.includes("payment") || lower.includes("paisa") || lower.includes("diya") || lower.includes("paid") || lower.includes("pay") || lower.includes("method"))
    ) {
      const latest = get_latest_customer_payment(data, { customerId: cust.id });
      const out = get_customer_outstanding(data, { customerId: cust.id });
      const p = latest?.latestPayment;
      if (!p) {
        return {
          response: {
            mode: "agent_reasoning",
            headline: `${cust.name} — Latest Payment`,
            dateRange: "All Recorded Payments",
            replyText: `${cust.name} ki abhi tak koi payment transaction record nahi hai. Abhi pending balance: ${money(out?.outstandingDue || 0)}.`,
            metrics: [
              { label: "Pending Balance", value: money(out?.outstandingDue || 0), sub: "Current due" },
            ],
            explanation: "Checked all payment transactions for this customer; 0 payment records found.",
            disclosures,
            recommendations: [],
            followUpDrafts: [],
            navigateTo,
          },
          nextContext: nextCtx,
        };
      }
      if (!p.hasTimestamp) {
        disclosures.push("Payment timestamp/date was missing on this legacy entry.");
      }
      const pendingDue = out?.outstandingDue ?? 0;
      return {
        response: {
          mode: "agent_reasoning",
          headline: `${cust.name} — Latest Payment`,
          dateRange: p.date,
          replyText: `${cust.name} ne आखिरी payment ${money(p.amount)} (${p.mode}) kiya tha.\nDate: ${p.date}\nPayment method: ${p.mode}\nAbhi pending balance: ${
            pendingDue > 0 ? money(pendingDue) : "₹0 (Settled)"
          } hai.`,
          metrics: [
            { label: "Latest Payment", value: money(p.amount), sub: p.mode },
            { label: "Date / Time", value: p.date, sub: p.note || "Verified entry" },
            { label: "Pending Balance", value: money(pendingDue), sub: pendingDue > 0 ? "Remaining due" : "Settled" },
          ],
          explanation: "Sorted all verified payment/credit entries newest-first by timestamp and included current outstanding (Total Billed − Total Paid).",
          disclosures,
          recommendations: [],
          followUpDrafts: [],
          navigateTo,
        },
        nextContext: nextCtx,
      };
    }

    // 4. Customer total paid ("Pravin ka total kitna payment aaya?")
    if (lower.includes("total") && (lower.includes("payment") || lower.includes("paid") || lower.includes("aaya") || lower.includes("jama"))) {
      const hist = get_customer_payment_history(data, { customerId: cust.id, mode: modeFilter, limit: 100 });
      return {
        response: {
          mode: "agent_reasoning",
          headline: `${cust.name} — Total Payments Received`,
          dateRange: "All Recorded History",
          replyText: `${cust.name} se ab tak total ${money(hist.totalAmount)} payment receive hua hai (${hist.totalMatchingPayments} verified payment entries).`,
          metrics: [
            { label: "Total Paid", value: money(hist.totalAmount), sub: `${hist.totalMatchingPayments} entries` },
          ],
          explanation: "Sum of all verified payment transactions linked to this customer.",
          disclosures,
          recommendations: [],
          followUpDrafts: [],
          navigateTo,
        },
        nextContext: nextCtx,
      };
    }

    // 5. Customer outstanding ("Pravin ka abhi kitna outstanding hai?", "Aur uska total baki?")
    if (lower.includes("outstanding") || lower.includes("baki") || lower.includes("baaki") || lower.includes("due") || lower.includes("udhaar")) {
      const out = get_customer_outstanding(data, { customerId: cust.id });
      return {
        response: {
          mode: "agent_reasoning",
          headline: `${cust.name} — Current Outstanding`,
          dateRange: "As of Today",
          replyText:
            out.outstandingDue > 0
              ? `${cust.name} ka current outstanding ${money(out.outstandingDue)} hai (Total Bill: ${money(out.totalBill)} − Total Paid: ${money(out.totalPaid)}).${
                  out.isOverdue ? ` ⚠️ ${out.overdueDays} din overdue.` : ""
                }`
              : `${cust.name} ka hisaab clear hai (₹0 outstanding).`,
          metrics: [
            { label: "Outstanding Due", value: money(out.outstandingDue), sub: out.isOverdue ? `${out.overdueDays}d overdue` : "Current" },
            { label: "Total Billed", value: money(out.totalBill), sub: "Khata bills" },
            { label: "Total Paid", value: money(out.totalPaid), sub: "Received" },
          ],
          explanation: "Outstanding = Total Billed − Total Paid across customer's Khata ledger.",
          disclosures,
          recommendations: out.outstandingDue > 0 ? [`Send a WhatsApp payment reminder for ${money(out.outstandingDue)}.`] : [],
          followUpDrafts: out.outstandingDue > 0 ? toolDraftFollowUpReminders(data, { customerIds: [cust.id] }) : [],
          navigateTo,
        },
        nextContext: nextCtx,
      };
    }

    // 6. Customer jar balance
    if (lower.includes("jar") || lower.includes("khali") || lower.includes("empty")) {
      const j = get_customer_jar_history(data, { customerId: cust.id });
      return {
        response: {
          mode: "agent_reasoning",
          headline: `${cust.name} — Jar Balance`,
          dateRange: "Cumulative Balance",
          replyText: `${cust.name} ke paas abhi ${j.pendingEmptyJars} khali 20L jars pending hain (${j.totalJarsDelivered} delivered − ${j.emptyJarsReturned} returned).`,
          metrics: [
            { label: "Pending Empty Jars", value: `${j.pendingEmptyJars} Jars`, sub: `${j.totalJarsDelivered} del − ${j.emptyJarsReturned} ret` },
          ],
          explanation: "Pending Empty Jars = Total Delivered − Empty Returned.",
          disclosures,
          recommendations: [],
          followUpDrafts: [],
          navigateTo,
        },
        nextContext: nextCtx,
      };
    }

    // 7. Complete customer account summary ("Pravin ka complete account batao")
    const full = get_customer_khata_summary(data, { customerId: cust.id, txLimit: 5 });
    return {
      response: {
        mode: "agent_reasoning",
        headline: `${cust.name} — Complete Account`,
        dateRange: "All Recorded Data",
        replyText: `${cust.name} (+91 ${cust.phone}): Total Bill ${money(full.totalBill)}, Total Paid ${money(
          full.totalPaid
        )}, Outstanding ${money(full.due)}. Pending Empty Jars: ${full.pendingEmptyJars}. Website Orders: ${
          full.ordersCount
        }. Last payment: ${full.lastPaymentDate}.`,
        metrics: [
          { label: "Total Bill", value: money(full.totalBill), sub: `${full.ordersCount} orders` },
          { label: "Total Paid", value: money(full.totalPaid), sub: `${full.paymentCount} payments` },
          { label: "Outstanding", value: money(full.due), sub: full.isOverdue ? `${full.overdueDays}d overdue` : "Current" },
          { label: "Empty Jars", value: `${full.pendingEmptyJars} Jars`, sub: `${full.totalJarsDelivered} del − ${full.emptyJarsReturned} ret` },
        ],
        explanation: "Combined Khata ledger, jar balance, and linked website orders for this customer.",
        disclosures,
        recommendations: [],
        followUpDrafts: [],
        navigateTo,
      },
      nextContext: nextCtx,
    };
  }

  // -------------------------------------------------------------------------
  // B. BUSINESS-WIDE INTENTS
  // -------------------------------------------------------------------------

  // 1. Today's / Date-range collections ("Aaj total kitni collection hui?", "Sirf cash batao", "UPI alag dikhao")
  if (lower.includes("collection") || (lower.includes("aaj") && (lower.includes("cash") || lower.includes("upi"))) || lower.includes("sirf cash") || lower.includes("upi alag")) {
    const modeFilter = detectModeFilter(lower);
    const dr = detectMonthRange(lower) || { startIso: getTodayIso(), endIso: getTodayIso(), label: `Today (${getTodayIso()})` };
    const pay = get_date_range_payments(data, { startIso: dr.startIso, endIso: dr.endIso, mode: modeFilter });
    const combinedTotal = pay.khataTotal + pay.dispatchTotal;

    return {
      response: {
        mode: "agent_reasoning",
        headline: `Collections — ${dr.label}`,
        dateRange: dr.label,
        replyText: `${dr.label} mein total collection ${money(combinedTotal)} hui.\n• Khata Payments: ${money(
          pay.khataTotal
        )} (Cash: ${money(pay.khataCash)}, UPI: ${money(pay.khataUpi)})\n• Daily Dispatch: ${money(
          pay.dispatchTotal
        )} (Cash: ${money(pay.dispatchCash)}, UPI: ${money(pay.dispatchUpi)})`,
        metrics: [
          { label: "Total Collected", value: money(combinedTotal), sub: `${pay.khataCount} Khata entries` },
          { label: "Cash Total", value: money(pay.khataCash + pay.dispatchCash), sub: "Khata + Dispatch" },
          { label: "UPI Total", value: money(pay.khataUpi + pay.dispatchUpi), sub: "Khata + Dispatch" },
        ],
        explanation: "Sum of verified Khata payment entries plus Daily Dispatch cash/UPI collections in the date range.",
        disclosures,
        recommendations: [],
        followUpDrafts: [],
        navigateTo,
      },
      nextContext: context,
    };
  }

  // 2. Orders delivered / pending / failed ("Aaj kitne orders deliver hue?", "Kitne orders pending hain?")
  if (lower.includes("order") || lower.includes("deliver") || lower.includes("failed")) {
    const today = getTodayIso();
    const isToday = /\baaj\b|\btoday\b/i.test(lower);
    const deliv = get_delivered_orders(data, isToday ? { startIso: today, endIso: today } : {});
    const pend = get_pending_orders(data);
    const fail = get_failed_deliveries(data);
    const ordAll = toolGetOrdersIntelligence(data, { limit: 6 });

    return {
      response: {
        mode: "agent_reasoning",
        headline: isToday ? `Orders Summary (${today})` : "Website Orders Summary",
        dateRange: isToday ? `Today (${today})` : "All Website Orders",
        replyText: `${isToday ? "Aaj" : "Total"} ${deliv.count} order(s) deliver & verify hue (Verified Sales: ${money(
          deliv.verifiedSales
        )}). Abhi ${pend.count} order(s) pending hain aur ${fail.count} failed delivery hain.`,
        metrics: [
          { label: isToday ? "Delivered Today" : "Total Delivered", value: `${deliv.count}`, sub: money(deliv.verifiedSales) },
          { label: "Pending Active", value: `${pend.count}`, sub: `${ordAll.statusCounts.New} New` },
          { label: "Failed Delivery", value: `${fail.count}`, sub: "No sale recorded" },
        ],
        explanation: "Delivered count and sales include only delivery-verified orders; pending and failed orders are separated.",
        disclosures,
        recommendations: pend.count > 0 ? [`Open Website Orders to process ${pend.count} pending order(s).`] : [],
        followUpDrafts: [],
        navigateTo,
      },
      nextContext: context,
    };
  }

  // 3. Overdue / Top 5 customers
  if (lower.includes("overdue") || lower.includes("udhaar") || lower.includes("top 5")) {
    const overdue = toolGetCustomerIntelligence(data, { filter: "overdue", limit: 10 });
    const dueAll = toolGetCustomerIntelligence(data, { filter: "due", limit: 5 });
    const targetList = lower.includes("overdue") && overdue.customers.length > 0 ? overdue.customers : dueAll.customers;
    const lines = targetList.length > 0
      ? targetList.map((c, i) => `${i + 1}. ${c.name} — ${money(c.due)} due${c.isOverdue ? ` (${c.overdueDays}d overdue)` : ""}`)
      : ["No overdue or pending customer balances."];

    return {
      response: {
        mode: "agent_reasoning",
        headline: lower.includes("overdue") ? `Overdue Customers (${overdue.totalMatched})` : "Top Pending Balances",
        dateRange: "As of Today",
        replyText: lines.join("\n"),
        metrics: targetList.slice(0, 4).map((c) => ({
          label: c.name,
          value: money(c.due),
          sub: c.isOverdue ? `${c.overdueDays}d overdue` : `${c.pendingEmptyJars} jars`,
        })),
        explanation: "Ranked by outstanding balance (Total Bill − Total Paid).",
        disclosures,
        recommendations: targetList.length > 0 ? ["Approve and send WhatsApp reminders to priority accounts."] : [],
        followUpDrafts: toolDraftFollowUpReminders(data),
        navigateTo,
      },
      nextContext: context,
    };
  }

  // 4. Empty jar balance
  if (lower.includes("jar") || lower.includes("khali") || lower.includes("empty")) {
    const jars = get_empty_jar_balance(data);
    const holders = jars.topJarHolders.filter((h) => h.pendingEmpty > 0);
    const lines = holders.length > 0
      ? holders.map((h) => `• ${h.name}: ${h.pendingEmpty} jars (${h.delivered} del − ${h.returned} ret)`).join("\n")
      : "No pending empty jars with customers.";
    return {
      response: {
        mode: "agent_reasoning",
        headline: `Market Empty Jars (${jars.totalPendingEmptyJarsInMarket} Pending)`,
        dateRange: "Current Balance",
        replyText: `Market mein total ${jars.totalPendingEmptyJarsInMarket} empty jars ${jars.customersHoldingJars} customer(s) ke paas pending hain.\n${lines}`,
        metrics: [
          { label: "Market Empty Jars", value: `${jars.totalPendingEmptyJarsInMarket} Jars`, sub: `${jars.customersHoldingJars} customers` },
          { label: "Dispatch Shortage", value: `${jars.dispatchCumulativeEmptyShortage} Jars`, sub: `${jars.dispatchLeakageEntries} alerts` },
        ],
        explanation: "Pending Empty Jars = Total Delivered − Empty Returned.",
        disclosures,
        recommendations: [],
        followUpDrafts: [],
        navigateTo,
      },
      nextContext: context,
    };
  }

  // 5. Sales vs Collections comparison ("Is month ki sales aur collections compare karo", "Pichhle month se sales kitni badhi?")
  if (lower.includes("compare") || lower.includes("month") || lower.includes("mahine") || lower.includes("badhi") || lower.includes("profit") || lower.includes("expense")) {
    const m = get_monthly_business_summary(data);
    const cmp = toolGetHistoricalComparison(data);
    const growth = cmp.thisMonthVsLastMonth.thisMonthBilled - cmp.thisMonthVsLastMonth.lastMonthBilled;
    if (!m.verifiedExpensesAvailable) {
      disclosures.push("No verified expenses logged for this month; Net Profit cannot be calculated.");
    }
    return {
      response: {
        mode: "agent_reasoning",
        headline: `Monthly Sales & Collections (${m.dateRange})`,
        dateRange: m.dateRange,
        replyText: `${m.dateRange}: Billed Sales ${money(m.salesBilledKhata)} vs Khata Collections ${money(
          m.collectionsKhata
        )} (Dispatch Collections: ${money(m.collectionsDispatch)}). Last month sales: ${money(
          cmp.thisMonthVsLastMonth.lastMonthBilled
        )} (${growth >= 0 ? `+${money(growth)}` : `−${money(growth)}`}). ${
          m.verifiedExpensesAvailable
            ? `Verified Expenses: ${money(m.totalVerifiedExpenses)} → Net Profit: ${money(m.profitAmount)}.`
            : "Verified expenses are not logged yet."
        }`,
        metrics: [
          { label: "Month Sales (Billed)", value: money(m.salesBilledKhata), sub: `${m.billCount} bills` },
          { label: "Khata Collections", value: money(m.collectionsKhata), sub: `${m.paymentCount} payments` },
          { label: "Dispatch Collections", value: money(m.collectionsDispatch), sub: "Cash + UPI" },
          { label: "vs Last Month", value: growth >= 0 ? `+${money(growth)}` : `−${money(growth)}`, sub: `Last: ${money(cmp.thisMonthVsLastMonth.lastMonthBilled)}` },
        ],
        explanation: "Sales = sum of Khata bills; Collections = Khata payments + Dispatch cash/UPI; Profit = Revenue − Verified Expenses.",
        disclosures,
        recommendations: [],
        followUpDrafts: [],
        navigateTo,
      },
      nextContext: context,
    };
  }

  // 6. Action priorities / Daily briefing ("Aaj mujhe sabse pehle kya karna chahiye?", "Aaj ka business kaisa raha?")
  const brief = toolGetDailyBriefing(data);
  const pendOrd = get_pending_orders(data);
  const health = toolGetDataHealthAndAnomalies(data);
  const actions = [];
  if (pendOrd.count > 0) actions.push(`Process ${pendOrd.count} pending website order(s)`);
  if (brief.overdueCustomersCount > 0) actions.push(`Follow up with ${brief.overdueCustomersCount} overdue customer(s)`);
  if (brief.jarsSummary.dispatchLeakageEntries > 0) actions.push(`Check ${brief.jarsSummary.dispatchLeakageEntries} dispatch leakage alert(s)`);
  if (health.duplicateCount > 0) actions.push(`Review ${health.duplicateCount} possible duplicate transaction(s)`);

  return {
    response: {
      mode: "agent_reasoning",
      headline: `Daily Briefing & Priorities (${brief.date})`,
      dateRange: `Today (${brief.date})`,
      replyText: `Today: ${pendOrd.count} pending order(s), Khata Billed ${money(
        brief.todaySummary.salesBilledKhata
      )}, Khata Collected ${money(brief.todaySummary.collectionsKhata)}, Dispatch Collected ${money(
        brief.todaySummary.collectionsDispatch
      )}. Market Udhaar: ${money(brief.todaySummary.totalReceivablesAllTime)} (${
        brief.overdueCustomersCount
      } overdue). Empty Jars Out: ${brief.jarsSummary.totalPendingMarket}.`,
      metrics: [
        { label: "Today's Billed", value: money(brief.todaySummary.salesBilledKhata), sub: `${brief.todaySummary.billCount} bills` },
        { label: "Today's Collected", value: money(brief.todaySummary.collectionsKhata + brief.todaySummary.collectionsDispatch), sub: "Khata + Dispatch" },
        { label: "Pending Orders", value: `${pendOrd.count}`, sub: "Need processing" },
        { label: "Overdue Udhaar", value: `${brief.overdueCustomersCount}`, sub: money(brief.todaySummary.totalReceivablesAllTime) },
      ],
      explanation: "Aggregated from live Khata, Website Orders, and Daily Dispatch records.",
      disclosures,
      recommendations: actions.length > 0 ? actions : ["All operations look up to date."],
      followUpDrafts: [],
      navigateTo,
    },
    nextContext: context,
  };
}
