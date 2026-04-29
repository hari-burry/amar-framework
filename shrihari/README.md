# Deep Research Engine

Multi-agent topic-deepening pipeline. The Streamlit prototype has been split
into a **FastAPI backend** and a **React (Vite + TypeScript + Tailwind)
frontend** that talk to each other over **Server-Sent Events**.

```
shrihari/
├── backend/      ← FastAPI + the LLM pipeline (formerly app2.py)
├── frontend/     ← Vite + React + TS + Tailwind
└── app2.py       ← old Streamlit app (kept for reference, can be deleted)
```

## ⚠ Rotate the leaked Groq API key first

`app2.py:19` hardcoded a Groq API key. Treat it as compromised:

1. Log into the Groq console and revoke that key.
2. Generate a new one and put it in `backend/.env` (see `backend/.env.example`).

---

## Backend — FastAPI

```bash
cd backend
python -m venv .venv
# Windows (cmd):
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env          # then edit .env and add your Groq key
uvicorn main:app --reload --port 8000
```

Endpoints:

| Method | Path                | Purpose                                                |
|--------|---------------------|--------------------------------------------------------|
| GET    | `/health`           | Liveness check                                         |
| GET    | `/research?topic=…` | **SSE stream** of pipeline events (`status`, `trace`, `cycle_start`, `cycle_end`, `done`) |
| POST   | `/transcribe`       | multipart audio → `{ transcript }`                     |
| POST   | `/extract-topic`    | multipart image (+ optional `hint`) → `{ topic }`      |
| POST   | `/export-pdf`       | JSON `{ topic, markdown }` → PDF bytes                 |

The pipeline itself lives in `pipeline.py` as a generator yielding events —
swap the FastAPI layer for anything else (CLI, queue worker, websocket, etc.)
without touching the agent code.

---

## Frontend — Vite + React

```bash
cd frontend
npm install
npm run dev
# open http://localhost:5173
```

Vite is configured to proxy `/api/*` → `http://127.0.0.1:8000/*`, so you don't
need to think about CORS in development. For production set
`VITE_API_BASE=https://your-backend.example.com` in `frontend/.env`.

### Component map

| File                                    | Responsibility                                          |
|-----------------------------------------|---------------------------------------------------------|
| `src/App.tsx`                           | Layout, theme, ties everything together                 |
| `src/hooks/useResearch.ts`              | Opens the SSE stream, reduces events into UI state      |
| `src/components/Composer.tsx`           | Bottom input card (text · image · audio · lang · send)  |
| `src/components/ChatBubble.tsx`         | User & assistant bubbles (assistant uses `react-markdown`) |
| `src/components/PipelineViz.tsx`        | Animated 5-agent pipeline (Framer Motion)              |
| `src/components/StatusBadge.tsx`        | Live status pill ("Cycle 2/3 · validating depth…")      |
| `src/components/TraceLog.tsx`           | Collapsible event log                                   |
| `src/components/DepthChart.tsx`         | Cycle stats + Chart.js depth charts                     |
| `src/components/ResultActions.tsx`      | Total-depth pill · Markdown / PDF download buttons      |

---

## How the SSE stream works

`useResearch.start(topic, lang)` opens an `EventSource` against
`/api/research`. The backend's `run_research_pipeline` is a Python generator
that yields events; FastAPI's `StreamingResponse` formats each as

```
event: <kind>
data: <json payload>
```

The hook reduces those events into `ResearchState`. No polling, no
WebSockets, no extra deps — and the back end stays a plain HTTP server.

---

## Old Streamlit app

`app2.py`, `redefined.py`, and the root-level `utils.py` are no longer
required. Delete them once you've confirmed the new architecture works for you.
