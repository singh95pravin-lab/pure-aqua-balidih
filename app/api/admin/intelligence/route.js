import { verifyAdminRequest } from "../_auth";
import {
  fetchAuthorizedFirebaseSnapshot,
  saveVerifiedExpenseToFirebase,
  toolDraftFollowUpReminders,
  toolGetCustomerIntelligence,
  toolGetDailyBriefing,
  toolGetDataHealthAndAnomalies,
  toolGetFinancialSummary,
  toolGetHistoricalComparison,
  toolGetJarIntelligence,
  toolGetOrdersIntelligence,
} from "./tools";

// Simple sliding-window rate limiter per IP (25 requests / 60s)
const RATE_BUCKET = new Map();
const RATE_LIMIT = 25;
const RATE_WINDOW_MS = 60_000;

function checkRateLimit(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const entry = RATE_BUCKET.get(ip) || [];
  const recent = entry.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    RATE_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  RATE_BUCKET.set(ip, recent);
  return true;
}

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

const TOOL_DECLARATIONS = [
  {
    name: "get_daily_briefing",
    description: "Get today's business briefing: today's billing & collections, overdue customers, empty jar market balance, dispatch leakage alerts, and parent plans count.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_financial_summary",
    description: "Get financial summary for a date range distinguishing sales/billed, collections, receivables (udhaar), jars, verified expenses, and profit.",
    parameters: {
      type: "object",
      properties: {
        range: {
          type: "string",
          enum: ["today", "yesterday", "7d", "month", "last_month", "all"],
          description: "Date range to analyze",
        },
      },
      required: ["range"],
    },
  },
  {
    name: "get_customer_intelligence",
    description: "Search or rank customers by outstanding udhaar, overdue status, last payment date, or pending empty jars.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional customer name, phone, or area" },
        filter: { type: "string", enum: ["all", "due", "overdue", "jars"] },
        limit: { type: "number" },
      },
    },
  },
  {
    name: "get_jar_intelligence",
    description: "Analyze 20L RO jar circulation: total empty jars in market, top jar holders, unusual jar returns, and dispatch empty jar shortages.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_historical_comparison",
    description: "Compare Today vs Yesterday, Last 7 Days, and This Month vs Last Month.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_data_health",
    description: "Inspect Khata data for possible duplicate transactions, unusual balances, incomplete records, and sync status.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "draft_followup_reminders",
    description: "Generate read-only WhatsApp reminder drafts for overdue/due customers. Never sends messages automatically.",
    parameters: {
      type: "object",
      properties: {
        customerIds: { type: "array", items: { type: "string" } },
      },
    },
  },
  {
    name: "get_orders_intelligence",
    description: "Analyze website orders: orders placed today, delivered today, pending active orders by status, and verified website sales.",
    parameters: {
      type: "object",
      properties: { limit: { type: "number" } },
    },
  },
];

function executeReadOnlyTool(name, args, data) {
  switch (name) {
    case "get_daily_briefing":
      return toolGetDailyBriefing(data);
    case "get_financial_summary":
      return toolGetFinancialSummary(data, args);
    case "get_customer_intelligence":
      return toolGetCustomerIntelligence(data, args);
    case "get_jar_intelligence":
      return toolGetJarIntelligence(data);
    case "get_historical_comparison":
      return toolGetHistoricalComparison(data);
    case "get_data_health":
      return toolGetDataHealthAndAnomalies(data);
    case "draft_followup_reminders":
      return toolDraftFollowUpReminders(data, args);
    case "get_orders_intelligence":
      return toolGetOrdersIntelligence(data, args);
    default:
      return { error: `Unknown read-only tool: ${name}` };
  }
}

const SYSTEM_INSTRUCTION = `You are PURE AQUA INTELLIGENCE, a senior business intelligence analyst exclusively for the owner of Pure Aqua Balidih (20L RO drinking water business).

STRICT ACCURACY & SAFETY RULES:
1. Understand Hindi, Hinglish, and English naturally, and reply in the user's preferred language (Hinglish/Hindi/English).
2. NEVER invent financial numbers, customer names, or dates. Use ONLY the exact numbers returned by the read-only tools.
3. Always distinguish between:
   - Sales / Billed (Khata bills)
   - Collections (Khata payments + Dispatch cash/UPI)
   - Receivables / Outstanding Udhaar (Total Bill - Total Paid)
   - Verified Expenses & Profit (if verifiedExpensesAvailable is false, explicitly state that verified cost/expense data is unavailable and DO NOT invent profit).
4. Always state the relevant date range and briefly explain how key figures were calculated.
5. You are strictly READ-ONLY. You cannot delete customers, alter transactions, modify balances, issue refunds, or send WhatsApp messages. If follow-up reminders are requested, provide drafts via draft_followup_reminders and state that owner confirmation is required.

Return ONLY valid JSON matching this schema:
{
  "headline": "Short executive title",
  "dateRange": "Exact date range analyzed",
  "replyText": "Clear, structured analyst response in user's language (Hindi/Hinglish/English)",
  "metrics": [{ "label": "Metric name", "value": "Formatted value", "sub": "Short context" }],
  "explanation": "Brief explanation of formulas/calculations used",
  "disclosures": ["Any missing data, e.g., unlogged expenses or cache fallback"],
  "recommendations": ["Concrete, data-backed owner action"]
}`;

async function callGeminiWithTools({ query, history, data, apiKey }) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = [];
  (history || []).slice(-6).forEach((turn) => {
    if (turn?.role && turn?.text) {
      contents.push({
        role: turn.role === "assistant" ? "model" : "user",
        parts: [{ text: String(turn.text).slice(0, 800) }],
      });
    }
  });
  contents.push({ role: "user", parts: [{ text: query }] });

  let collectedDrafts = [];

  for (let round = 0; round < 3; round += 1) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents,
        tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: round === 2 ? "application/json" : undefined,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 180)}`);
    }

    const json = await res.json();
    const candidate = json?.candidates?.[0]?.content;
    if (!candidate || !Array.isArray(candidate.parts)) {
      throw new Error("Empty response from Gemini");
    }

    const functionCalls = candidate.parts.filter((p) => p.functionCall);
    if (functionCalls.length === 0) {
      const textPart = candidate.parts.map((p) => p.text || "").join("\n").trim();
      const cleaned = textPart.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      try {
        const parsed = JSON.parse(cleaned);
        return {
          ...parsed,
          followUpDrafts: collectedDrafts,
          mode: "gemini_live",
        };
      } catch {
        return {
          headline: "Pure Aqua Intelligence Analysis",
          dateRange: "Live Firebase Snapshot",
          replyText: textPart,
          metrics: [],
          explanation: "Computed from live Firebase Khata & Dispatch records.",
          disclosures: [],
          recommendations: [],
          followUpDrafts: collectedDrafts,
          mode: "gemini_live",
        };
      }
    }

    contents.push(candidate);
    const responseParts = functionCalls.map((fc) => {
      const toolName = fc.functionCall.name;
      const toolArgs = fc.functionCall.args || {};
      const result = executeReadOnlyTool(toolName, toolArgs, data);
      if (toolName === "draft_followup_reminders" && Array.isArray(result)) {
        collectedDrafts = result;
      }
      return {
        functionResponse: {
          name: toolName,
          response: { result },
        },
      };
    });
    contents.push({ role: "user", parts: responseParts });
  }

  throw new Error("Exceeded maximum tool-call rounds");
}

function runStructuredAnalystFallback(query, data) {
  const q = query.toLowerCase();
  const disclosures = [
    "Server-side GEMINI_API_KEY is not configured yet — running deterministic server-side analytics on live Firebase data.",
  ];
  if (data.source !== "firebase_live") {
    disclosures.push(`Data source: ${data.source}`);
  }

  // 0. Read-only Voice Navigation Commands
  let navigateTo = null;
  if ((q.includes("open") || q.includes("kholo") || q.includes("dikhao")) && q.includes("order")) {
    navigateTo = "orders";
  } else if ((q.includes("open") || q.includes("kholo")) && q.includes("khata")) {
    navigateTo = "khata";
  } else if ((q.includes("open") || q.includes("kholo")) && q.includes("dispatch")) {
    navigateTo = "dispatch";
  } else if ((q.includes("open") || q.includes("kholo")) && q.includes("command")) {
    navigateTo = "command";
  }

  // 0b. Website Orders Queries
  if (q.includes("order") || q.includes("aaye") || q.includes("deliver") || q.includes("pending")) {
    if (!q.includes("udhaar") && !q.includes("overdue") && !q.includes("baaki")) {
      const ord = toolGetOrdersIntelligence(data, { limit: 6 });
      const recentLines = ord.recentOrders.length > 0
        ? ord.recentOrders
            .map((o) => `• #${o.id} ${o.customerName}: ${o.jars} jars (${money(o.amount)}) · Status: ${o.status}`)
            .join("\n")
        : "No website orders recorded yet.";
      return {
        mode: "deterministic_server",
        navigateTo,
        headline: `Website Orders Intelligence (${ord.totalOrders} Total)`,
        dateRange: "Today & Cumulative Website Orders",
        replyText: `Today: ${ord.placedToday} order(s) placed on website, ${ord.deliveredToday} order(s) delivered & verified. Currently ${ord.pendingActive} order(s) are active/pending (New: ${ord.statusCounts.New}, Confirmed: ${ord.statusCounts.Confirmed}, Preparing: ${ord.statusCounts.Preparing}, Out for Delivery: ${ord.statusCounts["Out for Delivery"]}). Verified Website Sales (Delivered only): ${money(ord.verifiedWebsiteSales)}.\n\nRecent Orders:\n${recentLines}`,
        metrics: [
          { label: "Placed Today", value: `${ord.placedToday}`, sub: `${ord.totalOrders} total` },
          { label: "Delivered Today", value: `${ord.deliveredToday}`, sub: `${ord.statusCounts.Delivered} total delivered` },
          { label: "Pending Active", value: `${ord.pendingActive}`, sub: `${ord.statusCounts.New} New · ${ord.statusCounts["Out for Delivery"]} Out` },
          { label: "Verified Sales", value: money(ord.verifiedWebsiteSales), sub: "Delivered orders only" },
        ],
        explanation: "Orders Placed ≠ Sales. Sales count only orders verified as Delivered & linked to Khata.",
        disclosures,
        recommendations: [
          ord.pendingActive > 0
            ? `Process ${ord.pendingActive} pending order(s) in Website Orders and verify delivery before Khata entry.`
            : "All website orders are processed.",
        ],
        followUpDrafts: [],
      };
    }
  }

  // 1. Customer specific lookup
  const custMatches = toolGetCustomerIntelligence(data, { query: q, limit: 5 });
  const isSpecificCustomer =
    custMatches.totalMatched > 0 &&
    !q.includes("all") &&
    !q.includes("sabhi") &&
    !q.includes("overdue") &&
    !q.includes("briefing");

  if (isSpecificCustomer) {
    const c = custMatches.customers[0];
    return {
      mode: "deterministic_server",
      headline: `Customer Intelligence: ${c.name}`,
      dateRange: "All Recorded Transactions",
      replyText: `${c.name} (+91 ${c.phone}) ka total bill ${money(c.totalBill)} hai aur abhi tak ${money(
        c.totalPaid
      )} jama hua hai. Pending Udhaar (Receivable): ${money(c.due)}. Market mein ${
        c.pendingEmptyJars
      } khali jars baaki hain (${c.totalJarsDelivered} delivered − ${c.emptyJarsReturned} returned). Last payment: ${
        c.lastPaymentDate
      }.`,
      metrics: [
        { label: "Total Billed", value: money(c.totalBill), sub: "Khata bills" },
        { label: "Total Collected", value: money(c.totalPaid), sub: `${c.paymentCount} payments` },
        { label: "Outstanding Due", value: money(c.due), sub: c.isOverdue ? `${c.overdueDays}d overdue` : "Current" },
        { label: "Pending Empty Jars", value: `${c.pendingEmptyJars} Jars`, sub: `${c.totalJarsDelivered} del − ${c.emptyJarsReturned} ret` },
      ],
      explanation: "Receivable = Total Bill − Total Paid. Empty Jar Balance = Jars Delivered − Empty Jars Returned.",
      disclosures,
      recommendations:
        c.due > 0
          ? [`Send a WhatsApp payment reminder for ${money(c.due)} (requires owner approval).`]
          : ["Account is settled; monitor empty jar return on next delivery."],
      followUpDrafts: c.due > 0 ? toolDraftFollowUpReminders(data, { customerIds: [c.id] }) : [],
    };
  }

  // 2. Profit / Expense / Financial Summary
  if (
    q.includes("profit") ||
    q.includes("expense") ||
    q.includes("kharch") ||
    q.includes("munafa") ||
    q.includes("kamai") ||
    q.includes("revenue") ||
    q.includes("collection") ||
    q.includes("aaj") ||
    q.includes("month") ||
    q.includes("mahine")
  ) {
    const range = q.includes("month") || q.includes("mahine")
      ? "month"
      : q.includes("week") || q.includes("hafte")
      ? "7d"
      : q.includes("yesterday") || q.includes("kal")
      ? "yesterday"
      : "today";
    const fin = toolGetFinancialSummary(data, { range });
    if (!fin.verifiedExpensesAvailable) {
      disclosures.push("Verified cost/expense records are not logged for this period, so Net Profit cannot be calculated.");
    }
    return {
      mode: "deterministic_server",
      headline: `Financial Intelligence (${fin.dateRange})`,
      dateRange: fin.dateRange,
      replyText: `${fin.dateRange} mein Khata Sales (Billed) ${money(
        fin.salesBilledKhata
      )} aur Khata Collection ${money(fin.collectionsKhata)} hai. Daily Dispatch se ${money(
        fin.collectionsDispatch
      )} (Cash: ${money(fin.dispatchCash)}, UPI: ${money(
        fin.dispatchUpi
      )}) collect hua. Total Market Receivables (All-time Udhaar): ${money(fin.totalReceivablesAllTime)}. ${
        fin.verifiedExpensesAvailable
          ? `Verified Expenses: ${money(fin.totalVerifiedExpenses)} → Net Profit: ${money(fin.profitAmount)}.`
          : "Profit calculation ke liye verified expenses log karna zaroori hai."
      }`,
      metrics: [
        { label: "Sales (Billed)", value: money(fin.salesBilledKhata), sub: `${fin.billCount} bills` },
        { label: "Collections (Khata)", value: money(fin.collectionsKhata), sub: `${fin.paymentCount} payments` },
        { label: "Collections (Dispatch)", value: money(fin.collectionsDispatch), sub: `Cash + UPI` },
        { label: "Market Receivables", value: money(fin.totalReceivablesAllTime), sub: "Total pending udhaar" },
      ],
      explanation: `Sales = sum of bills; Collections = sum of payments; Receivables = cumulative (Bill − Paid). ${
        fin.verifiedExpensesAvailable ? "Profit = Verified Revenue − Verified Expenses." : "Profit undisclosed (no verified expense logs)."
      }`,
      disclosures,
      recommendations: [
        fin.verifiedExpensesAvailable
          ? "Review expense categories and compare cash vs UPI collection ratio."
          : "Log plant electricity, diesel, and staff expenses in Verified Expenses below to unlock exact profit calculation.",
      ],
      followUpDrafts: [],
    };
  }

  // 3. Jar intelligence
  if (q.includes("jar") || q.includes("khali") || q.includes("empty") || q.includes("bottle")) {
    const jars = toolGetJarIntelligence(data);
    const holdersList = jars.topJarHolders.filter((h) => h.pendingEmpty > 0);
    const holdersBreakdown = holdersList.length > 0
      ? holdersList
          .map((h) => `• ${h.name} (+91 ${h.phone}): ${h.pendingEmpty} pending (${h.delivered} delivered − ${h.returned} returned)`)
          .join("\n")
      : "No customers currently hold pending empty jars.";

    return {
      mode: "deterministic_server",
      headline: "Jar Circulation & Customer-Wise Market Balance",
      dateRange: "Current Cumulative Balance",
      replyText: `Total ${jars.totalPendingEmptyJarsInMarket} empty 20L RO jars are currently pending in the market across ${jars.customersHoldingJars} customer(s). Dispatch records show ${jars.dispatchCumulativeEmptyShortage} empty jar shortage (${jars.dispatchLeakageEntries} leakage entries).\n\nCustomer-wise breakdown:\n${holdersBreakdown}`,
      metrics: [
        { label: "Market Empty Jars", value: `${jars.totalPendingEmptyJarsInMarket} Jars`, sub: `${jars.customersHoldingJars} customers` },
        { label: "Dispatch Jar Shortage", value: `${jars.dispatchCumulativeEmptyShortage} Jars`, sub: `${jars.dispatchLeakageEntries} leakage entries` },
        {
          label: "Top Holder",
          value: jars.topJarHolders[0] ? `${jars.topJarHolders[0].name}` : "None",
          sub: jars.topJarHolders[0] ? `${jars.topJarHolders[0].pendingEmpty} jars` : "",
        },
        { label: "Unusual Jar Records", value: `${jars.unusualJarRecords.length}`, sub: "Returned > Delivered" },
      ],
      explanation: "Pending Empty Jars = Total Jars Delivered − Total Empty Jars Returned per customer.",
      disclosures,
      recommendations: [
        jars.topJarHolders[0]
          ? `Prioritize empty jar recovery from ${jars.topJarHolders[0].name} (${jars.topJarHolders[0].pendingEmpty} jars).`
          : "Jar circulation looks balanced.",
      ],
      followUpDrafts: [],
    };
  }

  // 4. Overdue / Follow-up / Reminder
  if (q.includes("overdue") || q.includes("udhaar") || q.includes("follow") || q.includes("reminder") || q.includes("due")) {
    const overdue = toolGetCustomerIntelligence(data, { filter: "overdue", limit: 10 });
    const dueAll = toolGetCustomerIntelligence(data, { filter: "due", limit: 10 });
    const drafts = toolDraftFollowUpReminders(data);
    const listToShow = overdue.customers.length > 0 ? overdue.customers : dueAll.customers;
    const customerLines = listToShow.length > 0
      ? listToShow
          .map(
            (c) =>
              `• ${c.name} (+91 ${c.phone}): ${money(c.due)} due${
                c.isOverdue ? ` (${c.overdueDays}d overdue)` : ""
              } · ${c.pendingEmptyJars} empty jars · Last payment: ${c.lastPaymentDate}`
          )
          .join("\n")
      : "No overdue or pending customer balances found.";

    return {
      mode: "deterministic_server",
      headline: `Overdue & Receivables Intelligence (${overdue.totalMatched} Overdue)`,
      dateRange: "As of Today",
      replyText: `Currently ${overdue.totalMatched} customer(s) are overdue and ${dueAll.totalMatched} customer(s) have pending balances. Highest pending account: ${
        dueAll.customers[0] ? `${dueAll.customers[0].name} (${money(dueAll.customers[0].due)})` : "None"
      }.\n\nCustomer-wise details:\n${customerLines}`,
      metrics: dueAll.customers.slice(0, 4).map((c) => ({
        label: c.name,
        value: money(c.due),
        sub: c.isOverdue ? `${c.overdueDays}d overdue · ${c.pendingEmptyJars} jars` : `${c.pendingEmptyJars} jars`,
      })),
      explanation: "Overdue = Customer due > ₹0 and dueDate <= today. Ranked by highest outstanding amount.",
      disclosures,
      recommendations: ["Review and approve the WhatsApp reminder drafts below before sending."],
      followUpDrafts: drafts,
    };
  }

  // 5. Default: Full Daily Briefing
  const brief = toolGetDailyBriefing(data);
  const cmp = toolGetHistoricalComparison(data);
  const topOverdueText = brief.overdueTop.length > 0
    ? brief.overdueTop.map((c) => `${c.name} (${money(c.due)})`).join(", ")
    : "None";

  return {
    mode: "deterministic_server",
    headline: `Daily Executive Briefing (${brief.date})`,
    dateRange: `Today (${brief.date}) & ${brief.monthSummary.dateRange}`,
    replyText: `Today (${brief.date}): Khata Sales (Billed) is ${money(brief.todaySummary.salesBilledKhata)} and Khata Collection is ${money(
      brief.todaySummary.collectionsKhata
    )} (Yesterday collection: ${money(cmp.todayVsYesterday.yesterdayCollected)}). Daily Dispatch collected ${money(
      brief.todaySummary.collectionsDispatch
    )}.\nTotal Market Receivables: ${money(brief.todaySummary.totalReceivablesAllTime)} (${
      brief.overdueCustomersCount
    } overdue: ${topOverdueText}).\nMarket Empty Jars: ${brief.jarsSummary.totalPendingMarket} jars pending (${
      brief.jarsSummary.dispatchLeakageEntries
    } dispatch leakage alerts).`,
    metrics: [
      { label: "Today's Billed", value: money(brief.todaySummary.salesBilledKhata), sub: `${brief.todaySummary.billCount} bills` },
      { label: "Today's Collected", value: money(brief.todaySummary.collectionsKhata), sub: `Dispatch: ${money(brief.todaySummary.collectionsDispatch)}` },
      { label: "Market Receivables", value: money(brief.todaySummary.totalReceivablesAllTime), sub: `${brief.overdueCustomersCount} overdue` },
      { label: "Market Empty Jars", value: `${brief.jarsSummary.totalPendingMarket} Jars`, sub: `${brief.jarsSummary.dispatchEmptyShortage} dispatch shortage` },
    ],
    explanation: "Aggregated from live Firestore settings/liveStatus (khataCustomersJson & dailyDispatchesJson).",
    disclosures,
    recommendations: [
      brief.overdueCustomersCount > 0
        ? `Follow up with ${brief.overdueCustomersCount} overdue customer(s) today.`
        : "No overdue accounts today.",
      brief.jarsSummary.dispatchLeakageEntries > 0
        ? `Investigate ${brief.jarsSummary.dispatchLeakageEntries} Daily Dispatch leakage alert(s).`
        : "All Daily Dispatch tallies are clear.",
    ],
    followUpDrafts: toolDraftFollowUpReminders(data),
  };
}

async function loadAuthorizedContext(request, body = null) {
  const session = verifyAdminRequest(request);
  if (!session.valid) {
    return { error: Response.json({ ok: false, error: "Unauthorized" }, { status: 401 }) };
  }
  const snap = await fetchAuthorizedFirebaseSnapshot();
  if (!snap.ok) {
    return { error: Response.json({ ok: false, error: `Firebase error: ${snap.error}` }, { status: 502 }) };
  }

  // Merge client fallback ONLY if Firebase has no customers yet, and disclose clearly
  let data = snap;
  if (snap.customers.length === 0 && Array.isArray(body?.fallbackCustomers) && body.fallbackCustomers.length > 0) {
    data = {
      ...snap,
      source: "client_cache_fallback",
      customers: body.fallbackCustomers,
      dispatches: Array.isArray(body?.fallbackDispatches) ? body.fallbackDispatches : snap.dispatches,
    };
  }
  return { data };
}

export async function GET(request) {
  if (!checkRateLimit(request)) {
    return Response.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  const { data, error } = await loadAuthorizedContext(request);
  if (error) return error;

  const briefing = toolGetDailyBriefing(data);
  const comparison = toolGetHistoricalComparison(data);
  const health = toolGetDataHealthAndAnomalies(data);
  const aiProviderConfigured = Boolean(
    String(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "").trim()
  );

  return Response.json({
    ok: true,
    aiProviderConfigured,
    dataSource: data.source,
    briefing,
    comparison,
    health,
    expenses: data.expenses || [],
  });
}

export async function POST(request) {
  if (!checkRateLimit(request)) {
    return Response.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  const session = verifyAdminRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON request body" }, { status: 400 });
  }

  const { data, error } = await loadAuthorizedContext(request, body);
  if (error) return error;

  const action = String(body?.action || "ask");

  // Explicit owner-confirmed expense logging (for verified profit calculation)
  if (action === "log_expense") {
    const amount = Math.round(Number(body?.expense?.amount || 0));
    const category = String(body?.expense?.category || "").trim().slice(0, 40);
    const date = String(body?.expense?.date || "").trim();
    const note = String(body?.expense?.note || "").trim().slice(0, 120);

    if (!Number.isFinite(amount) || amount <= 0 || !category || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return Response.json(
        { ok: false, error: "Valid date (YYYY-MM-DD), category, and positive amount required." },
        { status: 400 }
      );
    }

    const newExpense = {
      id: `EXP-${Date.now()}`,
      date,
      category,
      amount,
      note,
      verifiedByOwner: true,
      createdAt: new Date().toISOString(),
    };
    const nextExpenses = [newExpense, ...(data.expenses || [])];
    const saved = await saveVerifiedExpenseToFirebase(nextExpenses);
    if (!saved.ok) {
      return Response.json({ ok: false, error: `Failed to save expense to Firebase: ${saved.error}` }, { status: 502 });
    }
    return Response.json({ ok: true, expenses: nextExpenses, savedAt: saved.updatedAt });
  }

  if (action === "delete_expense") {
    const id = String(body?.expenseId || "");
    const nextExpenses = (data.expenses || []).filter((e) => e.id !== id);
    const saved = await saveVerifiedExpenseToFirebase(nextExpenses);
    if (!saved.ok) {
      return Response.json({ ok: false, error: `Failed to update Firebase: ${saved.error}` }, { status: 502 });
    }
    return Response.json({ ok: true, expenses: nextExpenses, savedAt: saved.updatedAt });
  }

  // Analytical AI Query
  const query = String(body?.query || "").trim();
  if (!query || query.length > 600) {
    return Response.json({ ok: false, error: "Query must be between 1 and 600 characters." }, { status: 400 });
  }

  const history = Array.isArray(body?.history) ? body.history : [];
  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "").trim();

  if (apiKey) {
    try {
      const aiResult = await callGeminiWithTools({ query, history, data, apiKey });
      return Response.json({ ok: true, ...aiResult });
    } catch (err) {
      const fallback = runStructuredAnalystFallback(query, data);
      return Response.json({
        ok: true,
        ...fallback,
        disclosures: [
          `AI provider fallback triggered (${err?.message || "network error"}) — answered with deterministic server analytics.`,
          ...(fallback.disclosures || []),
        ],
      });
    }
  }

  const result = runStructuredAnalystFallback(query, data);
  return Response.json({ ok: true, ...result });
}
