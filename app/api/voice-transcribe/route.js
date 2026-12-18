// Public rate-limited voice-to-text endpoint for customer order mic fallback
// Keeps GEMINI_API_KEY strictly on the server.
const VOICE_RATE_BUCKET = new Map();
const VOICE_LIMIT = 15;
const VOICE_WINDOW_MS = 60_000;

function checkVoiceRate(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (VOICE_RATE_BUCKET.get(ip) || []).filter((ts) => now - ts < VOICE_WINDOW_MS);
  if (recent.length >= VOICE_LIMIT) {
    VOICE_RATE_BUCKET.set(ip, recent);
    return false;
  }
  recent.push(now);
  VOICE_RATE_BUCKET.set(ip, recent);
  return true;
}

export async function POST(request) {
  if (!checkVoiceRate(request)) {
    return Response.json({ ok: false, error: "Too many voice requests. Please wait a minute." }, { status: 429 });
  }

  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "").trim();
  if (!apiKey) {
    return Response.json(
      { ok: false, requiresKey: true, error: "Server voice transcription not configured." },
      { status: 503 }
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "Invalid form data" }, { status: 400 });
  }

  const audioFile = formData.get("audio");
  if (!audioFile || typeof audioFile.arrayBuffer !== "function") {
    return Response.json({ ok: false, error: "Missing audio recording" }, { status: 400 });
  }

  const buf = await audioFile.arrayBuffer();
  if (buf.byteLength === 0 || buf.byteLength > 6 * 1024 * 1024) {
    return Response.json({ ok: false, error: "Audio must be under 6 MB" }, { status: 400 });
  }

  const base64Audio = Buffer.from(buf).toString("base64");
  const mimeType = String(audioFile.type || "audio/webm").split(";")[0] || "audio/webm";
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: "Transcribe the customer's 20L RO water jar order accurately in Hindi, Hinglish, or English (including their name, jar quantity, area/address, and payment method like Cash/UPI). Return ONLY the transcribed text.",
              },
              { inlineData: { mimeType, data: base64Audio } },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    });

    if (!res.ok) {
      return Response.json({ ok: false, error: `Transcription HTTP ${res.status}` }, { status: 502 });
    }

    const json = await res.json();
    const transcript = (json?.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || "")
      .join(" ")
      .trim();

    if (!transcript) {
      return Response.json({ ok: false, error: "No speech detected" }, { status: 422 });
    }

    return Response.json({ ok: true, transcript });
  } catch (err) {
    return Response.json({ ok: false, error: err?.message || "Transcription failed" }, { status: 502 });
  }
}
