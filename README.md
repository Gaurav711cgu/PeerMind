# 🧠 PeerMind — Socratic AI Learning Companion

> *An AI tutor that never gives you the answer. It guides you to find it yourself.*

PeerMind is a Socratic learning companion for competitive exam students (JEE, NEET, UPSC, CAT, GATE). Instead of dumping answers, it uses the Socratic method — asking targeted guiding questions to help students reason through concepts independently, building deeper retention and real understanding.

Built for **Dev Clash Hackathon 2025** in 12 hours.

---

## ✨ Features

- **Socratic Dialogue Engine** — LLM-powered tutor that guides with questions, never direct answers
- **Real-time Mastery Tracking** — estimates concept mastery (0–100%) after every exchange
- **Session History** — full conversation log per topic session
- **Progress Dashboard** — weak topics, strong topics, session stats
- **Multi-subject Support** — Physics, Chemistry, Maths, Biology, History, Economics, and more
- **Fast responses** — powered by Groq (LLaMA 3, ~200ms latency)

---

## 🏗️ Architecture

```
peermind/
├── backend/
│   ├── main.py           # FastAPI app — all endpoints
│   ├── requirements.txt
│   └── peermind.db       # SQLite (auto-created on first run)
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── package.json
    └── src/
        ├── main.jsx
        └── App.jsx       # Full React UI
```

**Stack:**
- **Backend:** Python · FastAPI · SQLite · httpx
- **Frontend:** React 18 · Vite (no CSS framework, pure inline styles)
- **LLM:** Groq API — `llama3-8b-8192` model (~200ms, free tier available)

---

## 🚀 Quick Start

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/peermind.git
cd peermind
```

### 2. Get a Groq API Key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up (free) → Create API Key
3. Copy the key

### 3. Run the Backend

```bash
cd backend
pip install -r requirements.txt
export GROQ_API_KEY=your_key_here   # Linux/Mac
# set GROQ_API_KEY=your_key_here    # Windows CMD
uvicorn main:app --reload --port 8000
```

Backend runs at: `http://localhost:8000`
API docs at: `http://localhost:8000/docs`

### 4. Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:3000`

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users` | Create a new user profile |
| GET | `/users/{id}` | Get user info |
| POST | `/sessions` | Start a new study session (returns opening Socratic question) |
| POST | `/chat` | Send a message, get Socratic response + mastery score |
| GET | `/sessions/{id}/history` | Full conversation history for a session |
| GET | `/users/{id}/mastery` | All concept mastery records for a user |
| GET | `/users/{id}/dashboard` | Stats, weak topics, strong topics |

### Example: Start a session

```bash
curl -X POST http://localhost:8000/sessions \
  -H "Content-Type: application/json" \
  -d '{"user_id": 1, "topic": "Newton'\''s Laws of Motion", "subject": "Physics"}'
```

### Example: Chat

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"session_id": 1, "user_message": "I think F = ma means force equals mass times acceleration"}'
```

---

## 🧠 How the Socratic Engine Works

The LLM is given a carefully crafted system prompt that:

1. **Forbids direct answers** — the model must always respond with a guiding question or hint
2. **Rewards correct reasoning** — affirms progress and deepens with follow-up questions
3. **Estimates mastery** — every response includes a `MASTERY: <0-100>` signal parsed by the backend
4. **Maintains conversation context** — full session history is passed on each call

```python
SOCRATIC_SYSTEM = """You are PeerMind, a Socratic learning tutor...
YOUR CORE RULE: Never directly give the answer. Always guide the student to discover it.
...
MASTERY SIGNAL: At the END of your response include: MASTERY: <0-100>"""
```

---

## 📊 Database Schema

```sql
users           -- name, exam target
sessions        -- topic, subject, mastery_score, turns
messages        -- role (user/assistant), content, session_id
concept_mastery -- per-topic mastery aggregated across sessions
```

---

## 🔮 Future Improvements

- [ ] Spaced repetition scheduling for weak topics
- [ ] Voice input (Whisper API)
- [ ] PDF syllabus upload to auto-generate topic list
- [ ] Peer comparison leaderboard
- [ ] Mobile app (React Native)

---

## 👥 Team

Built at Dev Clash Hackathon 2025 — 12 hours, one idea, zero sleep.

---

## 📄 License

MIT
