import { useState, useEffect, useRef } from "react";

const CRISIS_LINE = "In the US/Canada: call or text 988. In the UK/Ireland: Samaritans 116 123.";

function BreathOverlay({ onClose }) {
  const [phase, setPhase] = useState("Breathe in");

  useEffect(() => {
    const cycle = ["Breathe in", "Hold", "Breathe out", "Hold"];
    const durations = [4000, 7000, 8000, 2000];
    let i = 0;
    let timeout;
    const step = () => {
      setPhase(cycle[i]);
      timeout = setTimeout(() => {
        i = (i + 1) % cycle.length;
        step();
      }, durations[i]);
    };
    step();
    return () => clearTimeout(timeout);
  }, []);

  const scale = phase === "Breathe in" ? 1.4 : phase === "Breathe out" ? 0.75 : 1.1;
  const duration = phase === "Breathe in" ? 4 : phase === "Breathe out" ? 8 : phase === "Hold" ? 1 : 7;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="breathe-wrap">
        <div
          className="breathe-orb"
          style={{ transform: `scale(${scale})`, transitionDuration: `${duration}s` }}
        />
        <p className="breathe-phase">{phase}</p>
        <p className="breathe-hint">tap anywhere to close · 4-7-8 breathing</p>
      </div>
    </div>
  );
}

export default function App() {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi, I'm Sage. This is a quiet space to think out loud. What's on your mind today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showBreathe, setShowBreathe] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    fetch("/api/session", { method: "POST" })
      .then((r) => r.json())
      .then((d) => setSessionId(d.sessionId))
      .catch(() => {});
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading || !sessionId) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: "assistant", content: data.reply || data.error }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "I'm having trouble connecting right now. Please try again in a moment." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <div className="ambient-orb" aria-hidden="true" />

      <header className="header">
        <div className="brand">
          <span className="brand-mark" />
          <div>
            <h1>Sage</h1>
            <p className="tagline">a quiet place to talk</p>
          </div>
        </div>
        <button className="breathe-btn" onClick={() => setShowBreathe(true)}>
          Take a breath
        </button>
      </header>

      {showDisclaimer && (
        <div className="disclaimer">
          <p>
            Sage is an AI companion built for a portfolio project — not a therapist, and not a
            substitute for professional care. If you're in crisis, {CRISIS_LINE}
          </p>
          <button onClick={() => setShowDisclaimer(false)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <main className="chat" ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={`bubble-row ${m.role}`}>
            <div className="bubble">{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className="bubble-row assistant">
            <div className="bubble typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </main>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Share what's on your mind…"
          aria-label="Message"
        />
        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>

      <footer className="footer">
        <span>{CRISIS_LINE}</span>
      </footer>

      {showBreathe && <BreathOverlay onClose={() => setShowBreathe(false)} />}
    </div>
  );
}
