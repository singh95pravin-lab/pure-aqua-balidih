import { verifyOwnerRequest } from "../_auth";
import { reasonBusinessQuery } from "./agent";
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

async function loadAuthorizedContext(request, body = null) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return { error: Response.json({ ok: false, error: session.error }, { status: session.status }) };
  }
  const dbStart = Date.now();
  const snap = await fetchAuthorizedFirebaseSnapshot();
  const dbLatencyMs = Date.now() - dbStart;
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
  return { data, dbLatencyMs, cacheHit: Boolean(snap.cacheHit) };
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

  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON request body" }, { status: 400 });
  }

  const totalStart = Date.now();
  const { data, dbLatencyMs, cacheHit, error } = await loadAuthorizedContext(request, body);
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

    const nowIso = new Date().toISOString();
    const newExpense = {
      id: `EXP-${Date.now()}`,
      date,
      isoDate: date,
      monthKey: date.slice(0, 7),
      year: Number(date.slice(0, 4)),
      category,
      title: note || category,
      amount,
      note,
      paymentMode: String(body?.expense?.paymentMode || "Cash").trim().slice(0, 24) || "Cash",
      verifiedByOwner: true,
      createdAtIso: nowIso,
      createdAt: nowIso,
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

  const context = body?.context && typeof body.context === "object" ? body.context : {};
  const reasonStart = Date.now();
  const reasoned = reasonBusinessQuery(query, data, context);
  const reasoningLatencyMs = Date.now() - reasonStart;

  const geminiApiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "").trim();
  const shouldTryGemini =
    Boolean(geminiApiKey) &&
    (body?.preferGemini === true || reasoned.response?.intent === "general_business");

  let finalResponse = reasoned.response;
  let aiModelLatencyMs = 0;

  if (shouldTryGemini) {
    const aiStart = Date.now();
    try {
      const geminiResult = await callGeminiWithTools({
        query,
        history: body?.history,
        data,
        apiKey: geminiApiKey,
      });
      aiModelLatencyMs = Date.now() - aiStart;
      if (geminiResult && geminiResult.answer) {
        finalResponse = {
          ...reasoned.response,
          ...geminiResult,
          mode: "gemini_with_tools",
        };
      }
    } catch {
      aiModelLatencyMs = Date.now() - aiStart;
      // Gracefully keep fast deterministic reasoned.response
    }
  }

  const totalLatencyMs = Date.now() - totalStart;

  return Response.json({
    ok: true,
    ...finalResponse,
    nextContext: reasoned.nextContext,
    telemetry: {
      dbLatencyMs,
      reasoningLatencyMs,
      aiModelLatencyMs,
      totalLatencyMs,
      cacheHit,
      dataUpdatedAt: data.updatedAt || null,
    },
  });
}
