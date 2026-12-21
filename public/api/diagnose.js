const MAX_BASE64_CHARS = 8_000_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set on server" });
  }

  try {
    const { prompt, imageBase64, imageMime, audioBase64, audioMime, mode } = req.body || {};
    if (
      (imageBase64 && imageBase64.length > MAX_BASE64_CHARS) ||
      (audioBase64 && audioBase64.length > MAX_BASE64_CHARS)
    ) {
      return res.status(413).json({ error: "Media file too large" });
    }

    const parts = [];
    if (imageBase64 && imageMime) {
      parts.push({ inline_data: { mime_type: imageMime, data: imageBase64 } });
    }
    if (audioBase64 && audioMime) {
      parts.push({ inline_data: { mime_type: audioMime, data: audioBase64 } });
    }
    parts.push({
      text:
        prompt ||
        `You are FixLens by AKD Industry. Diagnose the issue (${mode || "multimodal"}) and return JSON.`,
    });

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "Gemini API error" });
    }
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: "Proxy failure", detail: err.message });
  }
}
