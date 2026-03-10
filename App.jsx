import { useState, useEffect, useRef } from "react";

const API = "http://localhost:8000";

// ── Palette ─────────────────────────────────────────────────────────────────
const C = {
  bg: "#0F1117",
  panel: "#1A1D27",
  card: "#21253A",
  border: "#2E3350",
  accent: "#6C63FF",
  accentLight: "#8B85FF",
  green: "#22C55E",
  amber: "#F59E0B",
  red: "#EF4444",
  text: "#E8EAF6",
  muted: "#8892B0",
};

// ── Mastery bar ──────────────────────────────────────────────────────────────
function MasteryBar({ value }) {
  const pct = Math.round(value);
  const color = pct >= 70 ? C.green : pct >= 40 ? C.amber : C.red;
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: C.muted }}>Concept Mastery</span>
        <span style={{ fontSize: 13, fontWeight: 700, color }}>{pct}%</span>
      </div>
      <div style={{ background: C.border, borderRadius: 99, height: 8, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 99, transition: "width 0.6s ease" }} />
      </div>
    </div>
  );
}

// ── Chat bubble ───────────────────────────────────────────────────────────────
function Bubble({ role, content }) {
  const isUser = role === "user";
  return (
    <div style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", marginBottom: 14 }}>
      {!isUser && (
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, marginRight: 10, flexShrink: 0, marginTop: 2 }}>
          🧠
        </div>
      )}
      <div style={{
        maxWidth: "72%", padding: "12px 16px", borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
        background: isUser ? C.accent : C.card, color: C.text, fontSize: 14, lineHeight: 1.6,
        boxShadow: "0 2px 8px rgba(0,0,0,0.3)"
      }}>
        {content}
      </div>
      {isUser && (
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.border, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, marginLeft: 10, flexShrink: 0, marginTop: 2 }}>
          👤
        </div>
      )}
    </div>
  );
}

// ── Setup screen ──────────────────────────────────────────────────────────────
function SetupScreen({ onSetup }) {
  const [name, setName] = useState("");
  const [exam, setExam] = useState("JEE");
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      const r = await fetch(`${API}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), exam })
      });
      const data = await r.json();
      onSetup(data.id, name.trim(), exam);
    } catch {
      alert("Could not connect to backend. Make sure it's running on port 8000.");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', sans-serif" }}>
      <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 20, padding: 48, width: 420, boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🧠</div>
          <h1 style={{ color: C.text, fontSize: 28, fontWeight: 800, margin: 0 }}>PeerMind</h1>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 8 }}>Your Socratic learning companion</p>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ color: C.muted, fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Your Name</label>
          <input
            value={name} onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleStart()}
            placeholder="Enter your name"
            style={{ width: "100%", padding: "12px 16px", background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, fontSize: 15, outline: "none", boxSizing: "border-box" }}
          />
        </div>

        <div style={{ marginBottom: 32 }}>
          <label style={{ color: C.muted, fontSize: 12, fontWeight: 600, display: "block", marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>Target Exam</label>
          <select
            value={exam} onChange={e => setExam(e.target.value)}
            style={{ width: "100%", padding: "12px 16px", background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, fontSize: 15, outline: "none", boxSizing: "border-box" }}
          >
            {["JEE", "NEET", "UPSC", "CAT", "GATE", "Other"].map(e => <option key={e}>{e}</option>)}
          </select>
        </div>

        <button
          onClick={handleStart} disabled={loading || !name.trim()}
          style={{ width: "100%", padding: "14px", background: C.accent, color: "#fff", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: "pointer", opacity: loading || !name.trim() ? 0.5 : 1 }}
        >
          {loading ? "Setting up..." : "Start Learning →"}
        </button>

        <p style={{ color: C.muted, fontSize: 12, textAlign: "center", marginTop: 20 }}>
          PeerMind guides you to answers — it never just tells you.
        </p>
      </div>
    </div>
  );
}

// ── New Session Panel ─────────────────────────────────────────────────────────
function NewSessionPanel({ userId, onSessionStart }) {
  const [subject, setSubject] = useState("Physics");
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);

  const subjects = ["Physics", "Chemistry", "Mathematics", "Biology", "History", "Economics", "Geography", "Polity"];

  const handleStart = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const r = await fetch(`${API}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, topic: topic.trim(), subject })
      });
      const data = await r.json();
      onSessionStart(data.session_id, topic.trim(), subject, data.opening_message, data.mastery);
    } catch {
      alert("Failed to start session. Check backend.");
    }
    setLoading(false);
  };

  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24, marginBottom: 20 }}>
      <h3 style={{ color: C.text, margin: "0 0 16px 0", fontSize: 16, fontWeight: 700 }}>✨ New Study Session</h3>
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <select value={subject} onChange={e => setSubject(e.target.value)}
          style={{ flex: 1, padding: "10px 12px", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 14, outline: "none" }}>
          {subjects.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <input value={topic} onChange={e => setTopic(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleStart()}
          placeholder="Enter topic (e.g. Newton's Laws, Photosynthesis)"
          style={{ flex: 1, padding: "10px 14px", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, color: C.text, fontSize: 14, outline: "none" }}
        />
        <button onClick={handleStart} disabled={loading || !topic.trim()}
          style={{ padding: "10px 20px", background: C.accent, color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer", opacity: loading || !topic.trim() ? 0.5 : 1, fontSize: 14 }}>
          {loading ? "..." : "Go"}
        </button>
      </div>
    </div>
  );
}

// ── Dashboard Panel ───────────────────────────────────────────────────────────
function DashboardPanel({ userId }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch(`${API}/users/${userId}/dashboard`)
      .then(r => r.json())
      .then(setData)
      .catch(() => {});
  }, [userId]);

  if (!data) return null;

  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20, marginBottom: 20 }}>
      <h3 style={{ color: C.text, margin: "0 0 16px 0", fontSize: 15, fontWeight: 700 }}>📊 Your Progress</h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
        {[
          { label: "Sessions", value: data.stats.total_sessions },
          { label: "Exchanges", value: data.stats.total_exchanges },
          { label: "Avg Mastery", value: `${data.stats.avg_mastery_pct}%` }
        ].map(s => (
          <div key={s.label} style={{ background: C.panel, borderRadius: 10, padding: "12px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.accentLight }}>{s.value}</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>
      {data.weak_topics.length > 0 && (
        <>
          <p style={{ color: C.muted, fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, margin: "0 0 8px 0" }}>Needs Work</p>
          {data.weak_topics.map((t, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 13, color: C.text }}>{t.topic}</span>
              <span style={{ fontSize: 12, color: C.red, fontWeight: 700 }}>{Math.round(t.mastery * 100)}%</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// ── Chat Screen ───────────────────────────────────────────────────────────────
function ChatScreen({ userId, sessionId, topic, subject, initialMessage, initialMastery, onBack }) {
  const [messages, setMessages] = useState([{ role: "assistant", content: initialMessage }]);
  const [input, setInput] = useState("");
  const [mastery, setMastery] = useState(initialMastery || 0);
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState(0);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(m => [...m, { role: "user", content: userMsg }]);
    setLoading(true);
    try {
      const r = await fetch(`${API}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, user_message: userMsg })
      });
      const data = await r.json();
      setMessages(m => [...m, { role: "assistant", content: data.response }]);
      setMastery(data.mastery || mastery);
      setTurns(data.turns || turns + 1);
    } catch {
      setMessages(m => [...m, { role: "assistant", content: "Sorry, I couldn't connect. Check that the backend is running." }]);
    }
    setLoading(false);
  };

  const hints = [
    "What do you already know about this?",
    "Can you break the problem into smaller parts?",
    "Think about it from first principles.",
    "What formula or concept might apply here?",
    "Try working through an example."
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: C.bg, fontFamily: "'Inter', sans-serif" }}>
      {/* Header */}
      <div style={{ background: C.panel, borderBottom: `1px solid ${C.border}`, padding: "14px 20px", display: "flex", alignItems: "center", gap: 14 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: C.muted, fontSize: 20, cursor: "pointer" }}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ color: C.text, fontWeight: 700, fontSize: 15 }}>{topic}</div>
          <div style={{ color: C.muted, fontSize: 12 }}>{subject} · Session #{sessionId}</div>
        </div>
        <div style={{ width: 180 }}>
          <MasteryBar value={mastery} />
        </div>
      </div>

      {/* Session info bar */}
      <div style={{ background: C.card, borderBottom: `1px solid ${C.border}`, padding: "8px 20px", display: "flex", gap: 16, alignItems: "center" }}>
        <span style={{ fontSize: 12, color: C.muted }}>🔄 {turns} exchanges</span>
        <span style={{ fontSize: 12, color: C.muted }}>|</span>
        <span style={{ fontSize: 12, color: C.muted }}>💡 PeerMind never gives direct answers — it guides you there.</span>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
        {messages.map((m, i) => <Bubble key={i} role={m.role} content={m.content} />)}
        {loading && (
          <div style={{ display: "flex", marginBottom: 14 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, marginRight: 10 }}>🧠</div>
            <div style={{ background: C.card, borderRadius: "18px 18px 18px 4px", padding: "12px 16px", color: C.muted, fontSize: 14 }}>Thinking...</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick hints */}
      <div style={{ padding: "8px 20px", display: "flex", gap: 8, overflowX: "auto" }}>
        {hints.map((h, i) => (
          <button key={i} onClick={() => setInput(h)}
            style={{ flexShrink: 0, padding: "6px 12px", background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, color: C.muted, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}>
            {h}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding: "12px 20px 20px", background: C.panel, borderTop: `1px solid ${C.border}`, display: "flex", gap: 10 }}>
        <input
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Type your answer or question..."
          style={{ flex: 1, padding: "13px 16px", background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, color: C.text, fontSize: 15, outline: "none" }}
        />
        <button onClick={send} disabled={loading || !input.trim()}
          style={{ padding: "13px 24px", background: C.accent, color: "#fff", border: "none", borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: "pointer", opacity: loading || !input.trim() ? 0.5 : 1 }}>
          Send
        </button>
      </div>
    </div>
  );
}

// ── Home Screen ────────────────────────────────────────────────────────────────
function HomeScreen({ userId, userName, exam }) {
  const [activeSession, setActiveSession] = useState(null);

  if (activeSession) {
    return (
      <ChatScreen
        userId={userId}
        sessionId={activeSession.sessionId}
        topic={activeSession.topic}
        subject={activeSession.subject}
        initialMessage={activeSession.openingMessage}
        initialMastery={activeSession.mastery}
        onBack={() => setActiveSession(null)}
      />
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Inter', sans-serif" }}>
      <div style={{ background: C.panel, borderBottom: `1px solid ${C.border}`, padding: "16px 24px", display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 22 }}>🧠</span>
        <div>
          <span style={{ color: C.text, fontWeight: 800, fontSize: 18 }}>PeerMind</span>
          <span style={{ color: C.muted, fontSize: 13, marginLeft: 12 }}>Welcome, {userName} · {exam}</span>
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "32px 20px" }}>
        <div style={{ background: `linear-gradient(135deg, ${C.accent}22, ${C.card})`, border: `1px solid ${C.accent}44`, borderRadius: 16, padding: "24px 28px", marginBottom: 24 }}>
          <h2 style={{ color: C.text, margin: "0 0 8px 0", fontSize: 20, fontWeight: 800 }}>How PeerMind works</h2>
          <p style={{ color: C.muted, fontSize: 14, lineHeight: 1.7, margin: 0 }}>
            Pick a topic → PeerMind asks you a guiding question → you reason through it → PeerMind nudges you forward.
            <strong style={{ color: C.accentLight }}> It never just gives you the answer</strong> — research shows this builds 3× stronger retention.
          </p>
        </div>

        <NewSessionPanel userId={userId} onSessionStart={(sessionId, topic, subject, openingMessage, mastery) =>
          setActiveSession({ sessionId, topic, subject, openingMessage, mastery })} />

        <DashboardPanel userId={userId} />
      </div>
    </div>
  );
}

// ── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);

  if (!user) {
    return <SetupScreen onSetup={(id, name, exam) => setUser({ id, name, exam })} />;
  }

  return <HomeScreen userId={user.id} userName={user.name} exam={user.exam} />;
}
