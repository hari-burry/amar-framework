"""
FastAPI backend for the Deep Research Engine.

Endpoints:
  GET  /health                 — liveness check
  GET  /research               — SSE stream of pipeline events (query: topic, lang)
  POST /transcribe             — multipart audio → transcript
  POST /extract-topic          — multipart image (+ optional hint) → research topic
  POST /export-pdf             — JSON {topic, markdown} → PDF bytes
"""

from __future__ import annotations

import json
import os
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel

load_dotenv()

# Accept either GROQ_API_KEYS (comma-separated, preferred for round-robin) or
# the legacy single GROQ_API_KEY. At least one must be present.
if not (os.environ.get("GROQ_API_KEYS") or os.environ.get("GROQ_API_KEY")):
    raise RuntimeError(
        "Set GROQ_API_KEYS=key1,key2,key3 (comma-separated) or GROQ_API_KEY=your_key "
        "in backend/.env before launching uvicorn."
    )

# Imported AFTER load_dotenv so ChatGroq sees the key at construction time.
from pipeline import (  # noqa: E402
    run_research_pipeline,
    extract_topic_from_image,
    transcribe_audio_bytes,
    markdown_to_pdf_bytes,
)

app = FastAPI(title="Deep Research Engine API")

# Allow Vite dev server + any localhost port during development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"ok": True}


# =======================================================================
# /research — Server-Sent Events stream of pipeline events.
#
# Each event in the SSE stream uses its `kind` as the event type, so the
# React EventSource side can listen with `addEventListener("trace", ...)`,
# etc. The data payload is JSON. A final "done" event carries the result.
# =======================================================================
def _sse_format(event: dict) -> str:
    kind = event.get("kind", "message")
    data = json.dumps(event, ensure_ascii=False)
    return f"event: {kind}\ndata: {data}\n\n"


@app.get("/research")
def research(topic: str = Query(..., min_length=1),
             lang: str = Query("english")):
    if lang not in {"english", "tamil", "tanglish"}:
        lang = "english"

    def event_stream():
        try:
            for event in run_research_pipeline(topic, lang=lang):
                yield _sse_format(event)
        except Exception as e:
            yield _sse_format({"kind": "error", "message": str(e)})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",       # disable nginx buffering if proxied
            "Connection": "keep-alive",
        },
    )


# =======================================================================
# /transcribe — audio file → text
# =======================================================================
@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio file")
    suffix = "." + (file.filename.rsplit(".", 1)[-1] if file.filename and "." in file.filename else "webm")
    text = transcribe_audio_bytes(audio_bytes, suffix=suffix)
    return {"transcript": text}


# =======================================================================
# /extract-topic — image (+ optional hint) → research topic
# =======================================================================
@app.post("/extract-topic")
async def extract_topic(file: UploadFile = File(...),
                        hint: str = Form(""),
                        lang: str = Form("english")):
    img = await file.read()
    if not img:
        raise HTTPException(status_code=400, detail="Empty image file")
    topic = extract_topic_from_image(img, hint=hint, lang=lang)
    return {"topic": topic}


# =======================================================================
# /export-pdf — { topic, markdown } → PDF bytes
# =======================================================================
class PdfRequest(BaseModel):
    topic: str
    markdown: str


@app.post("/export-pdf")
def export_pdf(req: PdfRequest):
    pdf_bytes = markdown_to_pdf_bytes(req.topic, req.markdown)
    safe_name = ("".join(c if c.isalnum() else "_" for c in req.topic[:40]) or "research").strip("_")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.pdf"'},
    )
