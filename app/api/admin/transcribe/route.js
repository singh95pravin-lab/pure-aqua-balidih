import { verifyOwnerRequest } from "../_auth";

export async function POST(request) {
  const session = verifyOwnerRequest(request);
  if (!session.valid) {
    return Response.json({ ok: false, error: session.error }, { status: session.status });
  }

  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "").trim();
  if (!apiKey) {
    return Response.json(
      {
        ok: false,
        requiresGeminiKey: true,
        error: "Server-side voice transcription requires GEMINI_API_KEY in .env.local.",
      },
      { status: 503 }
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "Invalid multipart form data" }, { status: 400 });
  }

  const audioFile = formData.get("audio");
  if (!audioFile || typeof audioFile.arrayBuffer !== "function") {
    return Response.json({ ok: false, error: "Missing audio file" }, { status: 400 });
  }

  const arrayBuffer = await audioFile.arrayBuffer();
  if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > 10 * 1024 * 1024) {
    return Response.json({ ok: false, error: "Audio must be between 1 byte and 10 MB" }, { status: 400 });
  }

  const base64Audio = Buffer.from(arrayBuffer).toString("base64");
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
                text: "Transcribe the owner's spoken business question accurately. The speaker may use Hindi, Hinglish, or English (about water jars, Khata, udhaar, collections, expenses, profit, customers). Return ONLY the exact transcribed text with no extra notes or quotes.",
              },
              {
                inlineData: {
                  mimeType,
                  data: base64Audio,
                },
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return Response.json(
        { ok: false, error: `Gemini transcription error (HTTP ${res.status}): ${errText.slice(0, 140)}` },
        { status: 502 }
      );
    }

    const json = await res.json();
    const transcript = (json?.candidates?.[0]?.content?.parts || [])
      .map((p) => p.text || "")
      .join(" ")
      .trim();

    if (!transcript) {
      return Response.json({ ok: false, error: "No speech detected in audio recording." }, { status: 422 });
    }

    return Response.json({ ok: true, transcript });
  } catch (err) {
    return Response.json(
      { ok: false, error: err?.message || "Transcription network error" },
      { status: 502 }
    );
  }
}
