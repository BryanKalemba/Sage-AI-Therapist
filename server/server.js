import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import crypto from "crypto";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// --- In-memory session store (fine for a portfolio demo; swap for a DB/Redis in production) ---
const sessions = new Map(); // sessionId -> [{role, content}, ...]

const SYSTEM_PROMPT = `You are Sage, a supportive listening companion in a student portfolio project.
You are NOT a licensed therapist and cannot diagnose, prescribe, or provide clinical treatment.

Your role:
- Listen with warmth, empathy, and without judgment.
- Reflect feelings back and ask gentle, open-ended questions.
- Offer general, well-known coping and grounding techniques (breathing exercises, journaling prompts, grounding exercises) when helpful.
- Encourage the person to talk to a licensed therapist, counsellor, or doctor for anything beyond everyday support, and remind them periodically (not every message) that you are an AI, not a clinician.
- Keep responses concise and conversational, not clinical or lecture-like.

Hard rules:
- Never diagnose a mental health condition.
- Never suggest medication, dosages, or treatment plans.
- If someone expresses thoughts of self-harm, suicide, or harming others, do not continue the normal conversation flow. Respond with care, take it seriously, and clearly provide crisis resources (e.g. in the US/Canada: call or text 988; UK/ROI: Samaritans 116 123; or their local emergency number). Encourage them to reach out to a crisis line or trusted person right now. Do not try to talk them out of it yourself or attempt therapy in that moment.`;

// Very small, deliberately conservative keyword check as a second layer of safety
// on top of the model's own judgement — this never REPLACES thoughtful model output,
// it just guarantees crisis resources are always surfaced if these terms appear.
const CRISIS_PATTERN = /\b(suicid|kill myself|end my life|self.?harm|hurt myself|want to die|no reason to live)\b/i;

const CRISIS_RESOURCES = `I'm really glad you told me. I want to make sure you get support beyond just this chat right now.

- If you're in immediate danger, please call your local emergency number.
- US & Canada: call or text 988 (Suicide & Crisis Lifeline)
- UK & Ireland: Samaritans — call 116 123
- Elsewhere: findahelpline.com has local crisis lines

Would you like to talk about what's going on while you consider reaching out to one of these?`;

app.post("/api/session", (req, res) => {
  const sessionId = crypto.randomUUID();
  sessions.set(sessionId, []);
  res.json({ sessionId });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { sessionId, message } = req.body;
    if (!sessionId || !sessions.has(sessionId)) {
      return res.status(400).json({ error: "Invalid or missing sessionId" });
    }
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }

    const history = sessions.get(sessionId);
    history.push({ role: "user", content: message });
    // Trim before this turn's API call so the sent context never exceeds the cap
    if (history.length > 40) history.splice(0, history.length - 40);

    // Layer 1: deterministic crisis-resource surfacing
    if (CRISIS_PATTERN.test(message)) {
      history.push({ role: "assistant", content: CRISIS_RESOURCES });
      return res.json({ reply: CRISIS_RESOURCES, flagged: true });
    }

    // Layer 2: model response, always grounded by the system prompt's safety rules
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
      temperature: 0.7,
      max_tokens: 400,
    });

    const reply = completion.choices[0].message.content;
    history.push({ role: "assistant", content: reply });

    res.json({ reply, flagged: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong talking to the AI service." });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
