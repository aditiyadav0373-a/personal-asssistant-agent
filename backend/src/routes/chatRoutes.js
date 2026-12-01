import express from "express";

const router = express.Router();
const recentRequests = new Map();
const windowMs = 60_000;
const maxRequestsPerWindow = 15;
const maxMessages = 20;
const maxMessageLength = 4_000;
const defaultModel = "gemini-3.8-flash";

router.post("/", async (req, res) => {
  const now = Date.now();
  const ip = req.ip || "unknown";
  const recent = (recentRequests.get(ip) || []).filter((time) => now - time < windowMs);

  if (recent.length >= maxRequestsPerWindow) {
    return res.status(429).json({ error: "Too many messages. Wait a minute and try again." });
  }

  recent.push(now);
  recentRequests.set(ip, recent);
  if (recentRequests.size > 1_000) {
    for (const [address, times] of recentRequests) {
      if (times.every((time) => now - time >= windowMs)) recentRequests.delete(address);
    }
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error: "Gemini is not configured yet. Add GEMINI_API_KEY to the backend environment and redeploy."
    });
  }

  const { messages } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > maxMessages) {
    return res.status(400).json({ error: `Send between 1 and ${maxMessages} chat messages.` });
  }

  const validMessages = messages.every((message) =>
    message &&
    ["user", "assistant"].includes(message.role) &&
    typeof message.content === "string" &&
    message.content.trim().length > 0 &&
    message.content.length <= maxMessageLength
  );

  if (!validMessages || messages.at(-1).role !== "user") {
    return res.status(400).json({ error: "The chat messages are not in a valid format." });
  }

  const configuredModel = process.env.GEMINI_MODEL || defaultModel;
  const model = /^[a-zA-Z0-9._-]+$/.test(configuredModel) ? configuredModel : defaultModel;
  const recentMessages = messages.slice(-maxMessages);
  if (recentMessages[0].role === "assistant") recentMessages.shift();
  const contents = recentMessages.map(({ role, content }) => ({
    role: role === "assistant" ? "model" : "user",
    parts: [{ text: content.trim() }]
  }));

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: "You are Mitra, a helpful personal assistant. Be warm, clear, and concise. Keep advice suitable for teenagers. Ask a short clarifying question when it would help. Never claim to have completed an action outside this chat." }]
          },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
        }),
        signal: AbortSignal.timeout(45_000)
      }
    );

    if (!response.ok) {
      console.error(`Gemini request failed with HTTP ${response.status}`);
      if (response.status === 401 || response.status === 403) {
        return res.status(502).json({ error: "Gemini rejected the API key. Check the key in the backend environment." });
      }
      if (response.status === 429) {
        return res.status(429).json({ error: "Gemini is busy or its quota is used up. Try again later." });
      }
      return res.status(502).json({ error: "Gemini could not answer right now. Try again in a moment." });
    }

    const result = await response.json();
    const reply = result.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({ error: "Gemini returned an empty reply. Please try again." });
    }

    return res.json({ reply });
  } catch (error) {
    console.error("Gemini request could not be completed:", error.name);
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return res.status(504).json({ error: "Gemini took too long to reply. Please try again." });
    }
    return res.status(502).json({ error: "Could not reach Gemini. Check the backend connection and try again." });
  }
});

export default router;
