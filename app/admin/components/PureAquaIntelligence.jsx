"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Info,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  PlusCircle,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PageHeader, SectionCard, StatCard } from "./AdminUI";

const money = (v) => `₹${Math.abs(Number(v || 0)).toLocaleString("en-IN")}`;

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PureAquaIntelligence({
  customers = [],
  dispatches = [],
  focusAskTick = 0,
  onNavigate = null,
}) {
  const [loadingBriefing, setLoadingBriefing] = useState(true);
  const [briefingData, setBriefingData] = useState(null);
  const [briefingError, setBriefingError] = useState("");
  const [expenses, setExpenses] = useState([]);

  // Analyst chat state
  const [query, setQuery] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [analyses, setAnalyses] = useState([]);
  const [aiContext, setAiContext] = useState({});
  const [voiceReplyOn, setVoiceReplyOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceLang, setVoiceLang] = useState("hi-IN"); // hi-IN | en-IN
  const [micLevel, setMicLevel] = useState(0);
  const askSectionRef = useRef(null);
  const queryInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioAnimRef = useRef(null);
  const audioCtxRef = useRef(null);
  const listeningRef = useRef(false);
  const finalizedTranscriptRef = useRef("");
  const [approvedDrafts, setApprovedDrafts] = useState({});
  const [draftEdits, setDraftEdits] = useState({});

  // Verified expense form state
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseBusy, setExpenseBusy] = useState(false);
  const [expenseMsg, setExpenseMsg] = useState("");
  const [expenseForm, setExpenseForm] = useState({
    date: todayIso(),
    category: "Diesel & Tempo",
    amount: "",
    note: "",
  });

  const loadBriefing = useCallback(async () => {
    setLoadingBriefing(true);
    setBriefingError("");
    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setBriefingError(json?.error || "Failed to load intelligence briefing.");
      } else {
        setBriefingData(json);
        setExpenses(Array.isArray(json.expenses) ? json.expenses : []);
      }
    } catch (err) {
      setBriefingError(err?.message || "Network error loading intelligence briefing.");
    } finally {
      setLoadingBriefing(false);
    }
  }, []);

  useEffect(() => {
    loadBriefing();
  }, [loadBriefing]);

  useEffect(() => {
    if (focusAskTick > 0) {
      window.setTimeout(() => {
        askSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        queryInputRef.current?.focus();
      }, 60);
    }
  }, [focusAskTick]);

  const handleAsk = useCallback(async (promptText, overrideContext = null) => {
    const q = String(promptText ?? query).trim();
    if (!q || asking) return;
    setAsking(true);
    setAskError("");

    const history = analyses
      .slice(0, 1)
      .flatMap((item) => [
        { role: "user", text: item.query },
        { role: "assistant", text: item.result?.replyText || "" },
      ]);

    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "ask",
          query: q,
          history,
          context: overrideContext || aiContext,
          fallbackCustomers: customers,
          fallbackDispatches: dispatches,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAskError(json?.error || "Analysis request failed.");
      } else {
        // Show only the latest answer so previous question clears cleanly
        setAnalyses([{ id: Date.now(), query: q, result: json }]);
        if (json?.nextContext) setAiContext(json.nextContext);
        setQuery("");
        if (voiceReplyOn && json?.replyText && typeof window !== "undefined" && "speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(String(json.replyText).slice(0, 400));
            utter.lang = voiceLang;
            window.speechSynthesis.speak(utter);
          } catch {
            // Ignore TTS error
          }
        }
        if (json?.navigateTo && typeof onNavigate === "function") {
          onNavigate(json.navigateTo);
        }
      }
    } catch (err) {
      setAskError(err?.message || "Network error calling Pure Aqua Intelligence.");
    } finally {
      setAsking(false);
    }
  }, [query, asking, analyses, aiContext, customers, dispatches, voiceReplyOn, voiceLang, onNavigate]);

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      if (audioAnimRef.current) cancelAnimationFrame(audioAnimRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function transcribeRecordedAudio(chunks, mimeType) {
    if (!chunks || chunks.length === 0) return;
    if (!briefingData?.aiProviderConfigured) {
      // No GEMINI_API_KEY on server yet — rely on live SpeechRecognition text already in box
      return;
    }
    const blob = new Blob(chunks, { type: mimeType || "audio/webm" });
    if (blob.size < 500) return;

    setTranscribing(true);
    try {
      const fd = new FormData();
      fd.append("audio", blob, "voice-query.webm");
      fd.append("lang", voiceLang);
      const res = await fetch("/api/admin/transcribe", {
        method: "POST",
        credentials: "same-origin",
        body: fd,
      });
      const json = await res.json();
      if (res.ok && json?.ok && json?.transcript) {
        setQuery(json.transcript);
        finalizedTranscriptRef.current = json.transcript;
      } else if (json?.error && !finalizedTranscriptRef.current.trim()) {
        setAskError(json.error);
      }
    } catch {
      // Keep browser speech transcript if network transcription fails
    } finally {
      setTranscribing(false);
    }
  }

  function stopVoiceMic() {
    listeningRef.current = false;
    setListening(false);
    setMicLevel(0);

    if (audioAnimRef.current) {
      cancelAnimationFrame(audioAnimRef.current);
      audioAnimRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }

  async function toggleVoiceMic() {
    if (listeningRef.current) {
      stopVoiceMic();
      return;
    }

    setAskError("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setAskError("Microphone access is not available in this browser. Please use Chrome or Edge on localhost/HTTPS.");
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      setAskError(`Microphone permission denied or unavailable (${err?.message || "check browser mic settings"}).`);
      return;
    }

    mediaStreamRef.current = stream;
    audioChunksRef.current = [];
    finalizedTranscriptRef.current = query.trim() ? `${query.trim()} ` : "";
    listeningRef.current = true;
    setListening(true);

    // 1. Live Audio Volume Meter
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        audioCtxRef.current = ctx;
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!listeningRef.current) return;
          analyser.getByteFrequencyData(dataArr);
          const avg = dataArr.reduce((a, b) => a + b, 0) / dataArr.length;
          setMicLevel(Math.min(100, Math.round((avg / 80) * 100)));
          audioAnimRef.current = requestAnimationFrame(tick);
        };
        tick();
      }
    } catch {
      // Non-fatal if AudioContext is restricted
    }

    // 2. MediaRecorder for Server-Side Gemini Transcription (when GEMINI_API_KEY is set)
    if (typeof MediaRecorder !== "undefined") {
      try {
        const recorder = new MediaRecorder(stream);
        const mimeType = recorder.mimeType || "audio/webm";
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          transcribeRecordedAudio(audioChunksRef.current, mimeType);
        };
        recorder.start(250);
        mediaRecorderRef.current = recorder;
      } catch {
        // Fallback to SpeechRecognition only
      }
    }

    // 3. Browser SpeechRecognition for live typing preview
    const SpeechRec =
      typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (SpeechRec) {
      const startRec = () => {
        if (!listeningRef.current) return;
        const rec = new SpeechRec();
        rec.lang = voiceLang;
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onresult = (event) => {
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const text = res?.[0]?.transcript || "";
            if (res.isFinal) {
              finalizedTranscriptRef.current += `${text.trim()} `;
            } else {
              interim += text;
            }
          }
          const combined = `${finalizedTranscriptRef.current}${interim}`.replace(/\s+/g, " ").trimStart();
          setQuery(combined);
        };

        rec.onerror = (event) => {
          const err = event?.error;
          if (err === "network" && !briefingData?.aiProviderConfigured) {
            setAskError(
              "Browser speech service could not connect (network error). Add GEMINI_API_KEY in .env.local for reliable server-side Hindi/English voice transcription."
            );
          } else if (err === "not-allowed" || err === "service-not-allowed") {
            setAskError("Microphone permission blocked. Please allow mic access in browser settings.");
          }
        };

        rec.onend = () => {
          if (listeningRef.current) {
            window.setTimeout(() => {
              if (listeningRef.current) {
                try {
                  startRec();
                } catch {
                  // Ignore restart error
                }
              }
            }, 180);
          }
        };

        recognitionRef.current = rec;
        try {
          rec.start();
        } catch {
          // Ignore start error
        }
      };
      startRec();
    } else if (!briefingData?.aiProviderConfigured) {
      setAskError("Browser SpeechRecognition is unavailable. Add GEMINI_API_KEY in .env.local for server-side voice transcription.");
    }
  }

  async function handleLogExpense(e) {
    e.preventDefault();
    if (expenseBusy) return;
    if (!window.confirm(`Confirm logging verified expense of ₹${expenseForm.amount} (${expenseForm.category})?`)) {
      return;
    }
    setExpenseBusy(true);
    setExpenseMsg("");
    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "log_expense",
          expense: expenseForm,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setExpenseMsg(`⚠️ ${json?.error || "Failed to save expense."}`);
      } else {
        setExpenses(json.expenses || []);
        setExpenseForm((p) => ({ ...p, amount: "", note: "" }));
        setShowExpenseForm(false);
        setExpenseMsg("✅ Verified expense saved to Firebase.");
        loadBriefing();
      }
    } catch (err) {
      setExpenseMsg(`⚠️ ${err?.message || "Network error."}`);
    } finally {
      setExpenseBusy(false);
    }
  }

  async function handleDeleteExpense(expenseId) {
    if (!window.confirm("Remove this verified expense record from Firebase?")) return;
    try {
      const res = await fetch("/api/admin/intelligence", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "delete_expense", expenseId }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setExpenses(json.expenses || []);
        loadBriefing();
      }
    } catch {
      // Ignore transient error
    }
  }

  const brief = briefingData?.briefing;
  const totalVerifiedExpenses = expenses.reduce((s, e) => s + Math.max(0, Number(e.amount || 0)), 0);

  const quickPrompts = [
    "Give me today's complete business briefing and recommendations",
    "Which customers have the highest overdue balance?",
    "Show this month's sales, collections, expenses, and profit",
    "How many empty jars are pending in the market customer-wise?",
    "Draft WhatsApp reminders for overdue customers",
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BrainCircuit}
        badge={briefingData?.aiProviderConfigured ? "Gemini AI Analyst · Read-Only Tools" : "Server-Side Business Intelligence"}
        title="Pure Aqua Intelligence"
        description="Executive daily briefing, Hindi/Hinglish/English financial analyst, jar & customer risk insights, and verified profit tracking."
        actions={
          <button
            type="button"
            onClick={loadBriefing}
            disabled={loadingBriefing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-sky-950 shadow-xs transition hover:bg-sky-50 disabled:opacity-60"
          >
            <RefreshCw className={`size-3.5 ${loadingBriefing ? "animate-spin" : ""}`} />
            Refresh Briefing
          </button>
        }
      />

      {briefingError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {briefingError}
        </div>
      )}

      {/* Executive Daily Briefing KPIs */}
      {brief && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Today's Sales (Billed)"
            value={money(brief.todaySummary?.salesBilledKhata)}
            hint={`${brief.todaySummary?.billCount || 0} Khata bills (${brief.date})`}
            icon={Receipt}
            tone="blue"
          />
          <StatCard
            label="Today's Collections"
            value={money((brief.todaySummary?.collectionsKhata || 0) + (brief.todaySummary?.collectionsDispatch || 0))}
            hint={`Khata: ${money(brief.todaySummary?.collectionsKhata)} · Dispatch: ${money(brief.todaySummary?.collectionsDispatch)}`}
            icon={CheckCircle2}
            tone="emerald"
          />
          <StatCard
            label="Market Receivables"
            value={money(brief.todaySummary?.totalReceivablesAllTime)}
            hint={`${brief.overdueCustomersCount || 0} overdue customer(s)`}
            icon={AlertTriangle}
            tone={brief.overdueCustomersCount > 0 ? "rose" : "emerald"}
            alert={brief.overdueCustomersCount > 0}
          />
          <StatCard
            label="Market Empty Jars"
            value={`${brief.jarsSummary?.totalPendingMarket || 0} Jars`}
            hint={`${brief.jarsSummary?.dispatchLeakageEntries || 0} dispatch leakage alerts`}
            icon={Sparkles}
            tone={brief.jarsSummary?.dispatchLeakageEntries > 0 ? "amber" : "blue"}
          />
        </div>
      )}

      {/* Main Split: AI Analyst Workspace + Briefing & Verified Expenses */}
      <div className="grid gap-6 xl:grid-cols-[1.35fr_.85fr]">
        {/* Left: AI Business Analyst */}
        <div ref={askSectionRef} id="ask-pure-aqua-intelligence" className="scroll-mt-20">
        <SectionCard
          title="Ask Pure Aqua Intelligence"
          subtitle="Type or use Voice Mic in English, Hindi, or Hinglish. Read-only access to live Firebase data."
          icon={BrainCircuit}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (listeningRef.current) stopVoiceMic();
              handleAsk();
            }}
            className="space-y-3"
          >
            <textarea
              ref={queryInputRef}
              rows={3}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                finalizedTranscriptRef.current = e.target.value;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (listeningRef.current) stopVoiceMic();
                  handleAsk();
                }
              }}
              maxLength={600}
              placeholder={
                listening
                  ? "🎤 Listening... speak freely, your words will appear here. Click Stop Mic when done, then click Analyze."
                  : "Type or click the Mic button to speak your business question (e.g. 'How is today\\'s business?', 'Which customers are overdue?', 'How many jars are pending?')..."
              }
              className={`w-full resize-y rounded-2xl border px-4 py-3 text-sm leading-relaxed outline-none transition ${
                listening
                  ? "border-rose-300 bg-rose-50/30 ring-4 ring-rose-100"
                  : "border-slate-200 bg-white focus:border-sky-500 focus:ring-4 focus:ring-sky-50"
              }`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleVoiceMic}
                  disabled={transcribing}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition ${
                    listening
                      ? "border-rose-300 bg-rose-600 text-white shadow-xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50"
                  }`}
                >
                  {listening ? <MicOff className="size-4" /> : <Mic className="size-4 text-sky-700" />}
                  {transcribing
                    ? "Transcribing audio..."
                    : listening
                    ? "Stop Mic (Listening...)"
                    : "Speak (Voice Mic)"}
                </button>

                <select
                  aria-label="Voice recognition language"
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value)}
                  disabled={listening}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 outline-none focus:border-sky-500"
                >
                  <option value="hi-IN">Hindi / Hinglish</option>
                  <option value="en-IN">English (India)</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (voiceReplyOn && typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                    }
                    setVoiceReplyOn((v) => !v);
                  }}
                  title="Toggle spoken AI voice response"
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                    voiceReplyOn
                      ? "border-sky-200 bg-sky-50 text-sky-900"
                      : "border-slate-200 bg-white text-slate-500"
                  }`}
                >
                  {voiceReplyOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                  {voiceReplyOn ? "Voice Reply ON" : "Muted"}
                </button>

                {listening && (
                  <div className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1">
                    <span className="size-2 animate-ping rounded-full bg-rose-600" />
                    <div className="h-2 w-16 overflow-hidden rounded-full bg-rose-100">
                      <div
                        style={{ width: `${Math.max(12, micLevel)}%` }}
                        className="h-full rounded-full bg-rose-600 transition-all duration-75"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={asking || transcribing || !query.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-950 px-6 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-sky-900 disabled:opacity-50 sm:text-sm"
              >
                {asking ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4 text-cyan-300" />}
                {asking ? "Analyzing..." : "Analyze"}
              </button>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleAsk(p)}
                disabled={asking}
                className="rounded-full border border-sky-200 bg-sky-50/70 px-3 py-1 text-[11px] font-bold text-sky-900 transition hover:bg-sky-100 disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          {askError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800">
              {askError}
            </div>
          )}

          {/* Structured Analysis Results */}
          <div className="mt-5 space-y-4">
            {analyses.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-10 text-center">
                <BrainCircuit className="mx-auto size-8 text-sky-400" />
                <p className="mt-2 text-sm font-bold text-slate-700">Ready for Business Analysis</p>
                <p className="mt-1 text-xs text-slate-500">
                  Click a quick prompt above or ask any question in Hindi, Hinglish, or English.
                </p>
              </div>
            )}

            {analyses.map((item) => {
              const r = item.result;
              return (
                <article key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
                    <div>
                      <p className="text-[11px] font-bold text-slate-400">Query: &ldquo;{item.query}&rdquo;</p>
                      <h3 className="mt-0.5 text-base font-black text-sky-950">{r.headline}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.dateRange && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                          <Calendar className="size-3 text-sky-600" />
                          {r.dateRange}
                        </span>
                      )}
                      <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[10px] font-extrabold text-sky-800">
                        {r.mode === "gemini_live" ? "Gemini AI" : r.mode === "agent_reasoning" ? "AI Agent" : "Server Analytics"}
                      </span>
                      {r.telemetry && (
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">
                          DB {r.telemetry.dbLatencyMs}ms{r.telemetry.cacheHit ? " (cached)" : ""} · Total {r.telemetry.totalLatencyMs}ms
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-800">{r.replyText}</p>

                  {Array.isArray(r.ambiguousCustomers) && r.ambiguousCustomers.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {r.ambiguousCustomers.map((cand) => (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() =>
                            handleAsk(aiContext?.pendingQuery || item.query, {
                              activeCustomerId: cand.id,
                              activeCustomerName: cand.name,
                            })
                          }
                          className="rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-extrabold text-sky-900 hover:bg-sky-50"
                        >
                          {cand.name} (+91 {cand.phone})
                        </button>
                      ))}
                    </div>
                  )}

                  {Array.isArray(r.metrics) && r.metrics.length > 0 && (
                    <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                      {r.metrics.map((m, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200/80 bg-white p-3">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {m.label}
                          </span>
                          <strong className="mt-0.5 block text-lg font-black text-slate-900 tabular-nums">
                            {m.value}
                          </strong>
                          {m.sub && <span className="text-[11px] text-slate-500">{m.sub}</span>}
                        </div>
                      ))}
                    </div>
                  )}

                  {r.explanation && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
                      <Info className="mt-0.5 size-3.5 shrink-0 text-sky-600" />
                      <span>
                        <strong>Calculation:</strong> {r.explanation}
                      </span>
                    </div>
                  )}

                  {Array.isArray(r.disclosures) && r.disclosures.length > 0 && (
                    <div className="mt-3 space-y-1 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-900">
                      {r.disclosures.map((d, idx) => (
                        <p key={idx}>• {d}</p>
                      ))}
                    </div>
                  )}

                  {Array.isArray(r.recommendations) && r.recommendations.length > 0 && (
                    <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3 py-2.5 text-xs text-emerald-900">
                      <p className="flex items-center gap-1.5 font-extrabold">
                        <Lightbulb className="size-3.5 text-emerald-600" />
                        Recommended Owner Actions
                      </p>
                      <ul className="mt-1 space-y-1 pl-5 list-disc">
                        {r.recommendations.map((rec, idx) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Read-only Follow-up Drafts requiring explicit owner approval */}
                  {Array.isArray(r.followUpDrafts) && r.followUpDrafts.length > 0 && (
                    <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-3">
                      <p className="text-xs font-extrabold text-slate-800">
                        Proposed WhatsApp Follow-up Drafts (Owner Approval Required)
                      </p>
                      {r.followUpDrafts.map((d) => {
                        const key = `${item.id}-${d.customerId}`;
                        const isApproved = Boolean(approvedDrafts[key]);
                        const textVal = draftEdits[key] ?? d.draftText;
                        return (
                          <div key={d.customerId} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                            <div className="flex items-center justify-between">
                              <strong className="text-slate-900">{d.customerName}</strong>
                              <span className="font-bold text-rose-700">Due: {money(d.due)}</span>
                            </div>
                            <textarea
                              rows={2}
                              value={textVal}
                              onChange={(e) => setDraftEdits((p) => ({ ...p, [key]: e.target.value }))}
                              className="mt-2 w-full rounded-lg border border-slate-200 p-2 text-xs outline-none focus:border-sky-500"
                            />
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-slate-700">
                                <input
                                  type="checkbox"
                                  checked={isApproved}
                                  onChange={(e) => setApprovedDrafts((p) => ({ ...p, [key]: e.target.checked }))}
                                  className="size-3.5 accent-emerald-600"
                                />
                                <ShieldCheck className="size-3.5 text-emerald-600" />
                                Approve Draft
                              </label>
                              <button
                                type="button"
                                disabled={!isApproved}
                                onClick={() =>
                                  window.open(
                                    `https://wa.me/91${d.phone}?text=${encodeURIComponent(textVal)}`,
                                    "_blank",
                                    "noopener,noreferrer"
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-700 disabled:bg-slate-300"
                              >
                                <Send className="size-3" />
                                Open WhatsApp
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </SectionCard>
        </div>

        {/* Right: Daily Briefing Alerts + Verified Expenses Ledger */}
        <div className="space-y-6">
          <SectionCard
            title="Daily Briefing & Alerts"
            subtitle={brief ? `Live snapshot for ${brief.date}` : "Loading snapshot..."}
            icon={AlertTriangle}
          >
            {brief ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="font-extrabold text-slate-800">Pending Tasks &amp; Follow-ups</p>
                  <ul className="mt-1.5 space-y-1 text-slate-600">
                    <li>• Overdue customers: <strong>{brief.overdueCustomersCount}</strong></li>
                    <li>• Dispatch leakage alerts: <strong>{brief.jarsSummary?.dispatchLeakageEntries || 0}</strong></li>
                    <li>• Monthly Parents Plans saved: <strong>{brief.parentPlansCount || 0}</strong></li>
                    <li>• Data health notices: <strong>{brief.healthAlerts || 0}</strong></li>
                  </ul>
                </div>

                {Array.isArray(brief.overdueTop) && brief.overdueTop.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                    <p className="font-extrabold text-rose-900">Top Overdue Accounts</p>
                    <ul className="mt-1.5 space-y-1 text-rose-800">
                      {brief.overdueTop.map((c) => (
                        <li key={c.id} className="flex justify-between">
                          <span className="truncate font-semibold">{c.name}</span>
                          <strong className="shrink-0">{money(c.due)}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Fetching live briefing from Firebase...</p>
            )}
          </SectionCard>

          <SectionCard
            title="Verified Expenses (For Profit)"
            subtitle={`Total logged: ${money(totalVerifiedExpenses)} (${expenses.length} entries)`}
            icon={Receipt}
            action={
              <button
                type="button"
                onClick={() => setShowExpenseForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-950 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-sky-900"
              >
                <PlusCircle className="size-3.5" />
                {showExpenseForm ? "Close" : "Log Expense"}
              </button>
            }
          >
            {expenseMsg && (
              <p className="mb-3 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800">{expenseMsg}</p>
            )}

            {showExpenseForm && (
              <form onSubmit={handleLogExpense} className="mb-4 space-y-2.5 rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm((p) => ({ ...p, date: e.target.value }))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold outline-none"
                    required
                  />
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold outline-none"
                  >
                    <option value="Diesel & Tempo">Diesel &amp; Tempo</option>
                    <option value="Electricity">Electricity</option>
                    <option value="Staff Salary">Staff Salary</option>
                    <option value="RO Maintenance">RO Maintenance</option>
                    <option value="Jar Purchase">Jar Purchase</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="grid grid-cols-[1fr_1.4fr] gap-2">
                  <input
                    type="number"
                    min="1"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))}
                    placeholder="Amount ₹"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold outline-none"
                    required
                  />
                  <input
                    type="text"
                    value={expenseForm.note}
                    onChange={(e) => setExpenseForm((p) => ({ ...p, note: e.target.value }))}
                    placeholder="Note (Optional)"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={expenseBusy}
                  className="w-full rounded-lg bg-sky-950 py-2 font-extrabold text-white hover:bg-sky-900 disabled:opacity-50"
                >
                  {expenseBusy ? "Saving..." : "Confirm & Save Verified Expense"}
                </button>
              </form>
            )}

            {expenses.length === 0 ? (
              <p className="text-xs leading-relaxed text-slate-500">
                No verified expenses logged yet. Profit calculations will disclose missing cost data until real expenses are recorded here.
              </p>
            ) : (
              <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
                {expenses.map((exp) => (
                  <div key={exp.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800">{exp.category}</p>
                      <p className="text-[11px] text-slate-400">
                        {exp.date}
                        {exp.note ? ` · ${exp.note}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <strong className="font-black text-rose-700">{money(exp.amount)}</strong>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        aria-label="Delete expense"
                        className="text-slate-300 hover:text-rose-600"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
