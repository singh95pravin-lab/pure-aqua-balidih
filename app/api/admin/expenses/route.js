import { logSecurityAudit, verifyOwnerRequest } from "../_auth.js";
import {
  fetchAuthorizedFirebaseSnapshot,
  getTodayIso,
  saveVerifiedExpenseToFirebase,
} from "../intelligence/tools.js";

export const dynamic = "force-dynamic";

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatMonthLabel(monthKey) {
  const [y, m] = String(monthKey || "").split("-");
  const idx = Number(m) - 1;
  if (!y || idx < 0 || idx > 11) return monthKey;
  return `${MONTH_NAMES[idx]} ${y}`;
}

function normalizeExpenseRecord(exp = {}) {
  const todayIst = getTodayIso();
  const rawDate = String(exp.isoDate || exp.date || "").trim();
  const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : String(exp.createdAtIso || exp.createdAt || "").slice(0, 10) || todayIst;
  const monthKey = isoDate.slice(0, 7);
  const year = Number(isoDate.slice(0, 4)) || Number(todayIst.slice(0, 4));
  const category = String(exp.category || "Other").trim().slice(0, 60);
  const note = String(exp.note || exp.title || "").trim().slice(0, 160);
  const title = String(exp.title || note || category).trim().slice(0, 160);
  const paymentMode = String(exp.paymentMode || "Cash").trim().slice(0, 24) || "Cash";
  const createdAtIso = String(exp.createdAtIso || exp.createdAt || new Date().toISOString());

  return {
    ...exp,
    id: String(exp.id || `EXP-${Date.now()}`),
    date: isoDate,
    isoDate,
    monthKey,
    year,
    category,
    title,
    note,
    amount: Math.max(0, Math.round(Number(exp.amount || 0))),
    paymentMode,
    createdAtIso,
    createdAt: createdAtIso,
  };
}

function buildExpenseAggregates(allExpenses = []) {
  const monthMap = new Map();
  const yearSet = new Set();
  const currentYear = Number(getTodayIso().slice(0, 4));
  for (let y = currentYear; y >= currentYear - 5; y -= 1) {
    yearSet.add(y);
  }

  for (const e of allExpenses) {
    if (e.year) yearSet.add(Number(e.year));
    if (!e.monthKey) continue;
    const prev = monthMap.get(e.monthKey) || {
      monthKey: e.monthKey,
      label: formatMonthLabel(e.monthKey),
      totalAmount: 0,
      count: 0,
    };
    prev.totalAmount += Number(e.amount || 0);
    prev.count += 1;
    monthMap.set(e.monthKey, prev);
  }

  const monthlySummaries = Array.from(monthMap.values()).sort((a, b) =>
    b.monthKey.localeCompare(a.monthKey)
  );
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  return { monthlySummaries, availableYears };
}

export async function GET(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  const snap = await fetchAuthorizedFirebaseSnapshot({ bypassCache: true });
  if (!snap.ok) {
    return Response.json({ ok: false, error: snap.error || "Firebase error" }, { status: 502 });
  }

  const allExpenses = (Array.isArray(snap.expenses) ? snap.expenses : [])
    .map(normalizeExpenseRecord)
    .sort((a, b) => String(b.isoDate || "").localeCompare(String(a.isoDate || "")) || String(b.createdAtIso || "").localeCompare(String(a.createdAtIso || "")));

  const { searchParams } = new URL(request.url);
  const monthFilter = String(searchParams.get("month") || "").trim();
  const yearFilter = String(searchParams.get("year") || "").trim();

  let filtered = allExpenses;
  if (/^\d{4}-\d{2}$/.test(monthFilter)) {
    filtered = allExpenses.filter((e) => e.monthKey === monthFilter);
  } else if (/^\d{4}$/.test(yearFilter)) {
    filtered = allExpenses.filter((e) => String(e.year) === yearFilter);
  }

  const { monthlySummaries, availableYears } = buildExpenseAggregates(allExpenses);

  return Response.json(
    {
      ok: true,
      expenses: filtered,
      allExpenses,
      allCount: allExpenses.length,
      monthlySummaries,
      availableYears,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const snap = await fetchAuthorizedFirebaseSnapshot({ bypassCache: true });
  if (!snap.ok) {
    return Response.json({ ok: false, error: snap.error || "Firebase error" }, { status: 502 });
  }

  const existing = (Array.isArray(snap.expenses) ? snap.expenses : []).map(normalizeExpenseRecord);
  const action = String(body?.action || "log_expense");

  if (action === "log_expense") {
    const expInput = body?.expense || body;
    const amount = Math.round(Number(expInput?.amount || 0));
    const category = String(expInput?.category || "").trim().slice(0, 60);
    const isoDate = String(expInput?.isoDate || expInput?.date || getTodayIso()).trim();
    const note = String(expInput?.note || expInput?.title || "").trim().slice(0, 160);
    const paymentMode = String(expInput?.paymentMode || "Cash").trim().slice(0, 24) || "Cash";

    if (!Number.isFinite(amount) || amount <= 0 || !category || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      return Response.json(
        { ok: false, error: "Valid date (YYYY-MM-DD), category, and positive amount required." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const newExpense = normalizeExpenseRecord({
      id: `EXP-${Date.now()}`,
      date: isoDate,
      isoDate,
      monthKey: isoDate.slice(0, 7),
      year: Number(isoDate.slice(0, 4)),
      category,
      title: note || category,
      note,
      amount,
      paymentMode,
      verifiedByOwner: true,
      createdAtIso: nowIso,
      createdAt: nowIso,
    });

    const nextExpenses = [newExpense, ...existing].sort((a, b) =>
      String(b.isoDate || "").localeCompare(String(a.isoDate || ""))
    );
    const saved = await saveVerifiedExpenseToFirebase(nextExpenses);
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error || "Failed to save expense" }, { status: 502 });
    }

    logSecurityAudit("admin_expense_logged", { id: newExpense.id, monthKey: newExpense.monthKey, amount });
    const { monthlySummaries, availableYears } = buildExpenseAggregates(nextExpenses);
    return Response.json(
      {
        ok: true,
        expense: newExpense,
        expenses: nextExpenses,
        monthlySummaries,
        availableYears,
        savedAt: saved.updatedAt,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  if (action === "delete_expense") {
    const id = String(body?.expenseId || "").trim();
    if (!id) {
      return Response.json({ ok: false, error: "Missing expenseId" }, { status: 400 });
    }
    const nextExpenses = existing.filter((e) => e.id !== id);
    const saved = await saveVerifiedExpenseToFirebase(nextExpenses);
    if (!saved.ok) {
      return Response.json({ ok: false, error: saved.error || "Failed to delete expense" }, { status: 502 });
    }

    logSecurityAudit("admin_expense_deleted", { id });
    const { monthlySummaries, availableYears } = buildExpenseAggregates(nextExpenses);
    return Response.json(
      {
        ok: true,
        expenses: nextExpenses,
        monthlySummaries,
        availableYears,
        savedAt: saved.updatedAt,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return Response.json({ ok: false, error: "Unsupported action" }, { status: 400 });
}
