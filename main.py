from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import sqlite3, json, os, httpx
from datetime import datetime

app = FastAPI(title="PeerMind API - Socratic Learning Companion")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
MODEL = "llama3-8b-8192"

# ── Database ─────────────────────────────────────────────────────────────────
def get_db():
    conn = sqlite3.connect("peermind.db")
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    db = get_db()
    db.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            exam TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY,
            user_id INTEGER NOT NULL,
            topic TEXT NOT NULL,
            subject TEXT NOT NULL,
            status TEXT DEFAULT 'active',
            mastery_score REAL DEFAULT 0.0,
            turns INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY,
            session_id INTEGER NOT NULL,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(session_id) REFERENCES sessions(id)
        );

        CREATE TABLE IF NOT EXISTS concept_mastery (
            id INTEGER PRIMARY KEY,
            user_id INTEGER NOT NULL,
            topic TEXT NOT NULL,
            subject TEXT NOT NULL,
            mastery REAL DEFAULT 0.0,
            sessions_count INTEGER DEFAULT 0,
            last_updated TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
    """)
    db.commit()
    db.close()

init_db()

# ── Groq LLM ─────────────────────────────────────────────────────────────────
async def call_groq(messages: list, temperature: float = 0.7) -> str:
    if not GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not set. Add it to your .env file.")
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            GROQ_URL,
            headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
            json={"model": MODEL, "messages": messages, "temperature": temperature, "max_tokens": 600}
        )
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]

SOCRATIC_SYSTEM = """You are PeerMind, a Socratic learning tutor for competitive exam students (JEE/NEET/UPSC).

YOUR CORE RULE: Never directly give the answer. Always guide the student to discover it themselves.

HOW TO RESPOND:
1. If the student is stuck or wrong — ask a simpler guiding question that breaks the problem down
2. If the student is on the right track — affirm and push them one step further with another question  
3. If the student has reasoned correctly — celebrate briefly, confirm the concept, then ask a follow-up to deepen understanding
4. If the student asks you to just tell them the answer — gently refuse and give a strong hint instead

TONE: Warm, encouraging, patient. Like a brilliant senior student helping a friend.

MASTERY SIGNAL: At the END of your response, on a new line, always include:
MASTERY: <0-100> (your estimate of student's current grasp of this topic, as a number)

Keep responses concise — 3-5 sentences max before the mastery signal."""

# ── Models ────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    exam: str

class SessionCreate(BaseModel):
    user_id: int
    topic: str
    subject: str

class ChatMessage(BaseModel):
    session_id: int
    user_message: str

# ── Helpers ───────────────────────────────────────────────────────────────────
def extract_mastery(text: str):
    """Parse MASTERY: <score> from LLM response."""
    lines = text.strip().split("\n")
    mastery = None
    clean_lines = []
    for line in lines:
        if line.strip().startswith("MASTERY:"):
            try:
                mastery = float(line.split(":")[1].strip().split()[0])
                mastery = max(0, min(100, mastery))
            except:
                mastery = None
        else:
            clean_lines.append(line)
    return "\n".join(clean_lines).strip(), mastery

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "PeerMind API running", "version": "1.0.0"}

@app.post("/users")
def create_user(u: UserCreate):
    db = get_db()
    cur = db.execute("INSERT INTO users (name, exam) VALUES (?,?)", (u.name, u.exam))
    db.commit()
    uid = cur.lastrowid
    db.close()
    return {"id": uid, "name": u.name, "message": "Welcome to PeerMind!"}

@app.get("/users/{user_id}")
def get_user(user_id: int):
    db = get_db()
    user = db.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone()
    db.close()
    if not user:
        raise HTTPException(404, "User not found")
    return dict(user)

@app.post("/sessions")
async def create_session(s: SessionCreate):
    db = get_db()
    cur = db.execute(
        "INSERT INTO sessions (user_id, topic, subject) VALUES (?,?,?)",
        (s.user_id, s.topic, s.subject)
    )
    db.commit()
    session_id = cur.lastrowid

    # Generate opening Socratic question
    opening_prompt = [
        {"role": "system", "content": SOCRATIC_SYSTEM},
        {"role": "user", "content": f"I want to study: {s.topic} (Subject: {s.subject}). Start the session."}
    ]
    response = await call_groq(opening_prompt)
    clean_response, mastery = extract_mastery(response)

    db.execute(
        "INSERT INTO messages (session_id, role, content) VALUES (?,?,?)",
        (session_id, "assistant", clean_response)
    )
    db.commit()
    db.close()
    return {
        "session_id": session_id,
        "opening_message": clean_response,
        "mastery": mastery or 0
    }

@app.post("/chat")
async def chat(msg: ChatMessage):
    db = get_db()
    session = db.execute("SELECT * FROM sessions WHERE id=?", (msg.session_id,)).fetchone()
    if not session:
        db.close()
        raise HTTPException(404, "Session not found")

    # Load full conversation history
    history = db.execute(
        "SELECT role, content FROM messages WHERE session_id=? ORDER BY id",
        (msg.session_id,)
    ).fetchall()

    messages = [{"role": "system", "content": SOCRATIC_SYSTEM}]
    messages += [{"role": h["role"], "content": h["content"]} for h in history]
    messages.append({"role": "user", "content": msg.user_message})

    response = await call_groq(messages)
    clean_response, mastery = extract_mastery(response)

    # Save user message and assistant response
    db.execute("INSERT INTO messages (session_id, role, content) VALUES (?,?,?)",
               (msg.session_id, "user", msg.user_message))
    db.execute("INSERT INTO messages (session_id, role, content) VALUES (?,?,?)",
               (msg.session_id, "assistant", clean_response))

    # Update session mastery and turn count
    if mastery is not None:
        db.execute("UPDATE sessions SET mastery_score=?, turns=turns+1 WHERE id=?",
                   (mastery / 100.0, msg.session_id))
    else:
        db.execute("UPDATE sessions SET turns=turns+1 WHERE id=?", (msg.session_id,))
    db.commit()

    # Update concept mastery table
    if mastery is not None:
        existing = db.execute(
            "SELECT * FROM concept_mastery WHERE user_id=? AND topic=?",
            (session["user_id"], session["topic"])
        ).fetchone()
        if existing:
            db.execute(
                "UPDATE concept_mastery SET mastery=?, sessions_count=sessions_count+1, last_updated=? WHERE id=?",
                (mastery / 100.0, datetime.now().isoformat(), existing["id"])
            )
        else:
            db.execute(
                "INSERT INTO concept_mastery (user_id, topic, subject, mastery) VALUES (?,?,?,?)",
                (session["user_id"], session["topic"], session["subject"], mastery / 100.0)
            )
        db.commit()

    db.close()
    return {
        "response": clean_response,
        "mastery": mastery or 0,
        "turns": (session["turns"] or 0) + 1
    }

@app.get("/sessions/{session_id}/history")
def get_history(session_id: int):
    db = get_db()
    messages = db.execute(
        "SELECT role, content, created_at FROM messages WHERE session_id=? ORDER BY id",
        (session_id,)
    ).fetchall()
    session = db.execute("SELECT * FROM sessions WHERE id=?", (session_id,)).fetchone()
    db.close()
    return {
        "session": dict(session) if session else {},
        "messages": [dict(m) for m in messages]
    }

@app.get("/users/{user_id}/mastery")
def get_mastery(user_id: int):
    db = get_db()
    mastery = db.execute(
        "SELECT * FROM concept_mastery WHERE user_id=? ORDER BY mastery DESC",
        (user_id,)
    ).fetchall()
    sessions = db.execute(
        "SELECT * FROM sessions WHERE user_id=? ORDER BY created_at DESC LIMIT 10",
        (user_id,)
    ).fetchall()
    db.close()
    return {
        "concept_mastery": [dict(m) for m in mastery],
        "recent_sessions": [dict(s) for s in sessions]
    }

@app.get("/users/{user_id}/dashboard")
def get_dashboard(user_id: int):
    db = get_db()
    user = db.execute("SELECT * FROM users WHERE id=?", (user_id,)).fetchone()
    total_sessions = db.execute("SELECT COUNT(*) as c FROM sessions WHERE user_id=?", (user_id,)).fetchone()["c"]
    total_turns = db.execute("SELECT SUM(turns) as t FROM sessions WHERE user_id=?", (user_id,)).fetchone()["t"] or 0
    avg_mastery = db.execute("SELECT AVG(mastery) as m FROM concept_mastery WHERE user_id=?", (user_id,)).fetchone()["m"] or 0
    weak_topics = db.execute(
        "SELECT topic, subject, mastery FROM concept_mastery WHERE user_id=? AND mastery < 0.6 ORDER BY mastery ASC LIMIT 5",
        (user_id,)
    ).fetchall()
    strong_topics = db.execute(
        "SELECT topic, subject, mastery FROM concept_mastery WHERE user_id=? AND mastery >= 0.7 ORDER BY mastery DESC LIMIT 5",
        (user_id,)
    ).fetchall()
    db.close()
    return {
        "user": dict(user) if user else {},
        "stats": {
            "total_sessions": total_sessions,
            "total_exchanges": total_turns,
            "avg_mastery_pct": round(avg_mastery * 100, 1)
        },
        "weak_topics": [dict(t) for t in weak_topics],
        "strong_topics": [dict(t) for t in strong_topics]
    }
