"""
Deep Research Engine — agent pipeline, decoupled from any UI framework.

The pipeline runs as a generator that yields structured events. The FastAPI
layer translates those events into Server-Sent Events for the React frontend.
"""

from __future__ import annotations

import base64
import json
import logging
import os
import re
import tempfile
import threading
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, Generator, Iterable, List, Optional, Tuple

logger = logging.getLogger(__name__)

from langchain_groq import ChatGroq


# =======================================================================
# KeyScheduler — round-robin Groq API keys with per-key cooldowns.
#
# The new planner-driven pipeline issues ~30 LLM calls per topic. Groq's free
# tier caps each key at ~6000 TPM, so a single key trips 429s mid-run. The
# scheduler holds N pre-built ChatGroq instances (one per key), hands them
# out round-robin, and parks any key that returned a 429 in cooldown for the
# duration the API suggested. While a key is cooling down, the scheduler skips
# it; if every key is cooling down it sleeps until the soonest one is ready.
# =======================================================================
_RATE_RETRY_RE = re.compile(r"try again in\s+([\d.]+)s", re.IGNORECASE)


class KeyScheduler:
    def __init__(self, keys: List[str], **chat_kwargs):
        if not keys:
            raise ValueError("KeyScheduler needs at least one key")
        self._keys = keys
        self._instances: List[ChatGroq] = [
            ChatGroq(api_key=k, **chat_kwargs) for k in keys
        ]
        self._cooldown_until: List[float] = [0.0] * len(keys)
        self._next: int = 0
        self._lock = threading.Lock()

    def __len__(self) -> int:
        return len(self._instances)

    def acquire(self) -> Tuple[ChatGroq, int]:
        """Return (instance, idx) for an available key. Blocks until one frees."""
        while True:
            wait = 0.0
            with self._lock:
                now = time.time()
                n = len(self._instances)
                for _ in range(n):
                    idx = self._next
                    self._next = (self._next + 1) % n
                    if self._cooldown_until[idx] <= now:
                        return self._instances[idx], idx
                # All keys cooling down — find the soonest and wait outside the lock.
                soonest = min(self._cooldown_until)
                wait = max(soonest - now, 0.4)
            logger.warning(
                "All %d keys cooling down. Sleeping %.2fs for the soonest one.",
                len(self._instances), wait,
            )
            time.sleep(wait + 0.2)

    def mark_cooldown(self, idx: int, seconds: float):
        with self._lock:
            self._cooldown_until[idx] = time.time() + max(seconds, 0.5)

    def status(self) -> List[Dict[str, Any]]:
        """For diagnostics."""
        with self._lock:
            now = time.time()
            return [
                {"idx": i, "cooldown_left": max(self._cooldown_until[i] - now, 0.0)}
                for i in range(len(self._instances))
            ]


def _invoke_with_backoff(scheduler: KeyScheduler, messages, max_attempts: int = 8):
    """Round-robin a key, retry on 429 by parking the offending key in cooldown
    and trying the next available one. Falls back to exponential backoff if no
    duration is reported."""
    last_exc: Optional[Exception] = None
    for attempt in range(max_attempts):
        instance, idx = scheduler.acquire()
        try:
            return instance.invoke(messages)
        except Exception as exc:
            text = str(exc)
            is_rate = ("rate_limit" in text) or ("429" in text) or ("Rate limit" in text)
            if not is_rate:
                last_exc = exc
                break
            m = _RATE_RETRY_RE.search(text)
            wait = float(m.group(1)) + 0.5 if m else min(2.0 + 1.5 * attempt, 25.0)
            scheduler.mark_cooldown(idx, wait)
            logger.warning(
                "Key #%d hit rate limit (attempt %d/%d). Cooling down %.2fs, trying next key.",
                idx, attempt + 1, max_attempts, wait,
            )
            last_exc = exc
            continue
    if last_exc:
        raise last_exc
    raise RuntimeError("Exhausted invoke retries")

from prompts import (
    PLANNER_PROMPT,
    CHAPTER_FORMATTER_PROMPT,
    BASAL_GENERATOR_PROMPT,
    GENERATOR_PROMPT,
    DEEPER_GENERATOR_PROMPT,
    SCRUTINIZER_PROMPT,
    DEPTH_VALIDATOR_PROMPT,
    REFINER_PROMPT,
    IMAGE_TOPIC_EXTRACTOR_PROMPT,
)
from utils import (
    safe_json_loads,
    extract_json_value,
    validate_llm_response,
    AGENT_SCHEMAS,
    robust_llm_call,
)


# =======================================================================
# Lazy scheduler singletons — initialized on first call so importing the
# module does not require the environment to be configured yet.
# =======================================================================
_llm_scheduler: Optional[KeyScheduler] = None
_vision_scheduler: Optional[KeyScheduler] = None
_whisper_model = None


def _load_keys() -> List[str]:
    """Pull comma-separated GROQ_API_KEYS, falling back to GROQ_API_KEY. Strip
    blanks and dedupe while preserving order."""
    raw = os.environ.get("GROQ_API_KEYS") or os.environ.get("GROQ_API_KEY", "")
    seen: set = set()
    keys: List[str] = []
    for k in raw.split(","):
        k = k.strip()
        if k and k not in seen:
            seen.add(k)
            keys.append(k)
    if not keys:
        raise RuntimeError(
            "No Groq API keys configured. Set GROQ_API_KEYS=k1,k2,k3 (preferred) "
            "or GROQ_API_KEY=k in backend/.env."
        )
    return keys


def get_llm() -> KeyScheduler:
    global _llm_scheduler
    if _llm_scheduler is None:
        _llm_scheduler = KeyScheduler(
            keys=_load_keys(),
            model="qwen/qwen3-32b",
            temperature=0,
            reasoning_format="parsed",
            max_retries=1,
        )
        logger.info("Initialized LLM scheduler with %d key(s).", len(_llm_scheduler))
    return _llm_scheduler


def get_vision_llm() -> KeyScheduler:
    global _vision_scheduler
    if _vision_scheduler is None:
        _vision_scheduler = KeyScheduler(
            keys=_load_keys(),
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            temperature=0,
        )
    return _vision_scheduler


def get_whisper_model():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel
        _whisper_model = WhisperModel("base")
    return _whisper_model


# =======================================================================
# Language modes — replaces the Streamlit session-state lookup.
# Each agent call accepts an explicit `lang` argument.
# =======================================================================
def lang_instruction(lang: str) -> str:
    if lang == "tamil":
        return "\n\nமுக்கியம்: உங்கள் முழு பதிலையும் தமிழிலேயே எழுதுங்கள்."
    if lang == "tanglish":
        return (
            "\n\nIMPORTANT: Reply fully in Tanglish (Tamil words written in English "
            "letters). Example: 'Itha paartha, oru system la rendu components irukku...'"
        )
    return ""


# =======================================================================
# Agent functions
# =======================================================================
@robust_llm_call
def generate_basal_explanation(subtopic: str, word_limit: int, lang: str = "english") -> str:
    note = lang_instruction(lang)
    prompt = BASAL_GENERATOR_PROMPT.format(word_limit=word_limit)
    msg = _invoke_with_backoff(get_llm(), [
        ("system", prompt + note),
        ("human", f"Subtopic:\n{subtopic}"),
    ])
    parsed = safe_json_loads(msg.content, {"new_content": "Error: Could not generate basal explanation"})
    return extract_json_value(parsed, "new_content", "Error: Could not generate basal explanation")


@robust_llm_call
def generate_new_content(subtopic: str, baseline: str, questions: List[str],
                         word_limit: int, cycle: int = 1, lang: str = "english") -> str:
    note = lang_instruction(lang)
    depth_levels = {
        1: "foundational concepts and basic relationships",
        2: "intermediate mechanisms and deeper relationships",
        3: "advanced theoretical foundations and complex interactions",
    }
    depth_instructions = {
        1: "deepen the explanation slightly with foundational concepts",
        2: "deepen significantly - explore mechanisms, relationships, and intermediate theory",
        3: "deepen substantially - investigate fundamental principles and complex interactions",
    }
    prompt = GENERATOR_PROMPT.format(
        word_limit=word_limit, cycle=cycle,
        depth_level=depth_levels.get(cycle, "advanced"),
        depth_instruction=depth_instructions.get(cycle, "deepen the explanation"),
    )
    msg = _invoke_with_backoff(get_llm(), [
        ("system", prompt + note),
        ("human", f"Subtopic:\n{subtopic}\n\nCurrent explanation:\n{baseline}\n\nUnresolved questions:\n{json.dumps(questions)}"),
    ])
    parsed = safe_json_loads(msg.content, {"new_content": "Error: Could not generate new content"})
    return extract_json_value(parsed, "new_content", "Error: Could not generate new content")


@robust_llm_call
def generate_deeper_content(subtopic: str, baseline: str, questions: List[str],
                            word_limit: int, cycle: int = 2, lang: str = "english") -> str:
    note = lang_instruction(lang)
    deeper_focus_areas = {
        2: "- Underlying mechanisms\n- Relationships between concepts\n- Intermediate principles\n- System dynamics",
        3: "- Fundamental theoretical principles\n- Complex interdependencies\n- Trade-offs and constraints\n- Emergent properties\n- Theoretical implications",
    }
    prompt = DEEPER_GENERATOR_PROMPT.format(
        word_limit=word_limit, cycle=cycle,
        deeper_focus=deeper_focus_areas.get(cycle, "advanced theoretical exploration"),
    )
    msg = _invoke_with_backoff(get_llm(), [
        ("system", prompt + note),
        ("human", f"Subtopic:\n{subtopic}\n\nCurrent explanation:\n{baseline}\n\nQuestions:\n{json.dumps(questions)}"),
    ])
    parsed = safe_json_loads(msg.content, {"new_content": "Error: Could not generate deeper content"})
    return extract_json_value(parsed, "new_content", "Error: Could not generate deeper content")


@robust_llm_call
def validate_depth(baseline: str, new_content: str, lang: str = "english") -> Dict[str, Any]:
    note = lang_instruction(lang)
    prompt = DEPTH_VALIDATOR_PROMPT.format(baseline=baseline, new_content=new_content)
    msg = _invoke_with_backoff(get_llm(), [("system", prompt + note), ("human", "Validate depth improvement")])
    parsed = safe_json_loads(msg.content, {
        "depth_improvement_percent": 0,
        "is_genuinely_deeper": False,
        "depth_analysis": "Validation failed",
        "recommendation": "accept",
    })
    return validate_llm_response(parsed, AGENT_SCHEMAS["validator"])


@robust_llm_call
def scrutinize(subtopic: str, explanation: str, asked_questions: Iterable[str],
               lang: str = "english") -> List[str]:
    note = lang_instruction(lang)
    prompt = SCRUTINIZER_PROMPT.format(asked_questions=json.dumps(list(asked_questions)))
    msg = _invoke_with_backoff(get_llm(), [
        ("system", prompt + note),
        ("human", f"Explanation:\n{explanation}"),
    ])
    parsed = safe_json_loads(msg.content.strip(), {"questions": []})
    questions = extract_json_value(parsed, "questions", [])
    if not isinstance(questions, list):
        questions = [str(questions)] if questions else []
    questions = [q.strip() for q in questions if q and q.strip()]
    asked_set = set(asked_questions)
    return [q for q in questions if q not in asked_set]


@robust_llm_call
def refine(baseline: str, new_content: str, word_limit: int, subtopic: str,
           cycle: int = 1, lang: str = "english") -> str:
    note = lang_instruction(lang)
    depth_strategies = {
        1: "Build foundational understanding first",
        2: "Expand with intermediate complexity",
        3: "Integrate advanced theoretical depth",
    }
    prompt = REFINER_PROMPT.format(
        word_limit=word_limit, topic=subtopic, baseline=baseline,
        new_content=new_content, cycle=cycle,
        depth_strategy=depth_strategies.get(cycle, "progressive deepening"),
    )
    msg = _invoke_with_backoff(get_llm(), [("system", prompt + note)])
    parsed = safe_json_loads(msg.content, {"refined_explanation": f"{baseline}\n\n{new_content}"})
    return extract_json_value(parsed, "refined_explanation", f"{baseline}\n\n{new_content}")


@robust_llm_call
def final_refine(explanation: str, subtopic: str, word_limit: int, lang: str = "english") -> str:
    """DEPRECATED — kept for backwards compatibility. New code calls
    plan_subtopics + format_chapter instead."""
    note = lang_instruction(lang)
    from prompts import FINAL_REFINER_PROMPT  # late import; prompt is deprecated
    prompt = FINAL_REFINER_PROMPT.format(word_limit=word_limit, topic=subtopic, explanation=explanation)
    msg = _invoke_with_backoff(get_llm(), [("system", prompt + note)])
    parsed = safe_json_loads(msg.content, {"refined_explanation": explanation})
    return extract_json_value(parsed, "refined_explanation", explanation)


# =======================================================================
# NEW: Planner and Chapter Formatter
# =======================================================================
@robust_llm_call
def plan_subtopics(topic: str, lang: str = "english") -> List[Dict[str, str]]:
    """Decompose the topic into 3-6 ordered subtopics, each with a title
    and a focus statement. Falls back to a single 'Overview' subtopic if
    the LLM returns nothing usable."""
    note = lang_instruction(lang)
    msg = _invoke_with_backoff(get_llm(), [
        ("system", PLANNER_PROMPT + note),
        ("human", f"Topic:\n{topic}"),
    ])
    parsed = safe_json_loads(msg.content, {"subtopics": []})
    subtopics_raw = extract_json_value(parsed, "subtopics", [])
    if not isinstance(subtopics_raw, list) or not subtopics_raw:
        return [{"title": topic, "focus": "Provide a complete conceptual map of the topic."}]
    cleaned: List[Dict[str, str]] = []
    for item in subtopics_raw:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title", "")).strip()
        focus = str(item.get("focus", "")).strip()
        if title:
            cleaned.append({"title": title, "focus": focus or title})
    # Clamp to 3..4 — keeps total LLM-call count bounded for free-tier Groq.
    if len(cleaned) > 4:
        cleaned = cleaned[:4]
    if not cleaned:
        cleaned = [{"title": topic, "focus": "Provide a complete conceptual map of the topic."}]
    return cleaned


@robust_llm_call
def format_chapter(topic: str, chapter_index: int, subtopic_title: str,
                   subtopic_focus: str, explanation: str, lang: str = "english") -> str:
    """Render one subtopic's refined explanation as a single chapter in
    chaptered-study-guide markdown."""
    note = lang_instruction(lang)
    prompt = CHAPTER_FORMATTER_PROMPT.format(
        topic=topic,
        chapter_index=chapter_index,
        subtopic_title=subtopic_title,
        subtopic_focus=subtopic_focus,
        explanation=explanation,
    )
    msg = _invoke_with_backoff(get_llm(), [("system", prompt + note)])
    parsed = safe_json_loads(msg.content, {})
    chapter_md = extract_json_value(parsed, "chapter", "")
    if not chapter_md or not str(chapter_md).strip():
        # Deterministic fallback so we never lose a chapter entirely.
        chapter_md = (
            f"# Chapter {chapter_index} — {subtopic_title}\n\n"
            f"*{subtopic_focus}*\n\n"
            f"{explanation}\n"
        )
    return str(chapter_md).strip()


# =======================================================================
# Multimodal helpers
# =======================================================================
def extract_topic_from_image(image_bytes: bytes, hint: str = "", lang: str = "english") -> str:
    note = lang_instruction(lang)
    try:
        b64 = base64.b64encode(image_bytes).decode("utf-8")
        msg = _invoke_with_backoff(get_vision_llm(), [
            ("system", IMAGE_TOPIC_EXTRACTOR_PROMPT + note),
            ("human", [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64}"}},
                {"type": "text", "text": f"Extract the research topic from this image.{' Hint: ' + hint if hint else ''}"},
            ]),
        ])
        parsed = safe_json_loads(msg.content.strip(), {"topic": ""})
        topic = extract_json_value(parsed, "topic", "").strip()
        banned = ["image", "analysis", "picture", "visual", "photo"]
        if not topic or any(w in topic.lower() for w in banned) or len(topic.split()) > 10:
            return hint or "objects and concepts in uploaded image"
        return topic
    except Exception:
        return hint or "objects in image"


def transcribe_audio_bytes(audio_bytes: bytes, suffix: str = ".webm") -> str:
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name
        segments, _ = get_whisper_model().transcribe(tmp_path)
        text = " ".join(seg.text for seg in segments)
        return text.strip() if text else "audio transcription failed"
    except Exception:
        return "audio transcription failed"


# =======================================================================
# Event types — what the pipeline yields
# =======================================================================
@dataclass
class SubtopicResult:
    index: int
    title: str
    focus: str
    questions: List[str]
    depth_improvement: float
    depth_analysis: str
    chapter_markdown: str


def _ts() -> str:
    return time.strftime("%H:%M:%S")


def _event(kind: str, **payload) -> Dict[str, Any]:
    """Build a structured event. `kind` is the SSE event type."""
    return {"kind": kind, "ts": _ts(), **payload}


# =======================================================================
# Main pipeline — Planner → ordered subtopics → per-subtopic deepening
#                 → chapter formatting → assembled chaptered document.
# =======================================================================
def run_research_pipeline(topic: str, lang: str = "english") -> Generator[Dict[str, Any], None, None]:
    # Word budgets — tightened so a 3-4 chapter run stays well under
    # ~30k tokens total, leaving headroom under Groq's free-tier TPM cap.
    BASAL_LIMIT   = 120     # was 150
    GEN_LIMIT     = 140     # was 200
    REFINE_LIMIT  = 220     # was 320

    # ── PHASE 0 — PLANNER ──────────────────────────────────────────
    yield _event("status", message="Planning chapter structure…")
    yield _event("trace", agent="Planner", event="Decomposing topic into ordered subtopics…")
    subtopics = plan_subtopics(topic, lang=lang)
    yield _event("trace", agent="Planner",
                 event=f"{len(subtopics)} subtopic(s) planned.", dot="done")
    yield _event("plan", subtopics=[
        {"index": i + 1, "title": s["title"], "focus": s["focus"]}
        for i, s in enumerate(subtopics)
    ])

    asked_questions: set[str] = set()
    results: List[SubtopicResult] = []

    # ── PHASE 1..N — PER-SUBTOPIC DEEPENING ───────────────────────
    for idx, sub in enumerate(subtopics, start=1):
        title = sub["title"]
        focus = sub["focus"]
        sub_label = f"Chapter {idx}/{len(subtopics)} · {title}"

        yield _event("subtopic_start", index=idx, title=title, focus=focus,
                     total=len(subtopics))
        yield _event("trace", agent="SYSTEM",
                     event=f"━━━ {sub_label} ━━━")

        # Reset agent ribbon for each chapter so the UI re-animates.
        yield _event("agent_reset")

        # The Basal/Scrutinizer/etc. agents take a "subtopic" string. Pass the
        # title + focus so they understand the chapter's assigned ground.
        agent_subtopic = f"{title}\n\nFocus: {focus}\n\n(This is one chapter of the parent topic: {topic})"

        # ── 1. Basal explanation for THIS subtopic ─────────────────
        yield _event("status", message=f"{sub_label} · building basal overview…")
        yield _event("trace", agent="Planner", event="Drafting chapter scaffold…")
        baseline = generate_basal_explanation(agent_subtopic, BASAL_LIMIT, lang=lang)
        yield _event("trace", agent="Planner", event="Scaffold ready.", dot="done")

        # ── 2. Scrutinize ─────────────────────────────────────────
        yield _event("status", message=f"{sub_label} · scrutinizing for gaps…")
        yield _event("trace", agent="Scrutinizer", event="Finding gaps…")
        questions = scrutinize(agent_subtopic, baseline, asked_questions, lang=lang)
        asked_questions.update(questions)
        yield _event("trace", agent="Scrutinizer",
                     event=f"{len(questions)} gap(s) identified." if questions else "No gaps — sufficient.",
                     dot="done")

        # ── 3. Generate net-new content ───────────────────────────
        yield _event("status", message=f"{sub_label} · generating depth…")
        yield _event("trace", agent="Generator", event="Generating net-new content…")
        new_content = generate_new_content(
            agent_subtopic, baseline, questions, GEN_LIMIT, cycle=1, lang=lang,
        )
        yield _event("trace", agent="Generator",
                     event=f"{len(new_content.split())} words generated.", dot="done")

        # ── 4. Validate depth gain ────────────────────────────────
        yield _event("status", message=f"{sub_label} · validating depth…")
        yield _event("trace", agent="Validator", event="Measuring depth improvement…")
        depth_check = validate_depth(baseline, new_content, lang=lang)
        imp = depth_check["depth_improvement_percent"]
        analysis = depth_check["depth_analysis"]

        # If the gain is anemic, regenerate with a deeper-mode prompt and a
        # bigger budget — still single-pass per subtopic.
        if imp < 25:
            yield _event("trace", agent="Validator",
                         event=f"Only {imp}% — regenerating deeper…", dot="warn")
            new_content = generate_deeper_content(
                agent_subtopic, baseline, questions, GEN_LIMIT + 50, cycle=2, lang=lang,
            )
            depth_check = validate_depth(baseline, new_content, lang=lang)
            imp = depth_check["depth_improvement_percent"]
            analysis = depth_check["depth_analysis"]
            yield _event("trace", agent="Validator",
                         event=f"After regen: +{imp}%.", dot="done")
        else:
            yield _event("trace", agent="Validator",
                         event=f"+{imp}% — {analysis[:64]}…", dot="done")

        # ── 5. Refine (merge baseline + new_content) ──────────────
        yield _event("status", message=f"{sub_label} · refining synthesis…")
        yield _event("trace", agent="Refiner", event="Merging into deeper baseline…")
        refined = refine(baseline, new_content, REFINE_LIMIT, agent_subtopic, cycle=1, lang=lang)
        yield _event("trace", agent="Refiner", event="Synthesis complete.", dot="done")

        # ── 6. Format as a Chapter ────────────────────────────────
        yield _event("status", message=f"{sub_label} · formatting chapter…")
        yield _event("trace", agent="Refiner", event="Formatting chapter markdown…")
        chapter_md = format_chapter(
            topic=topic, chapter_index=idx,
            subtopic_title=title, subtopic_focus=focus,
            explanation=refined, lang=lang,
        )
        yield _event("trace", agent="Refiner", event="Chapter ready.", dot="done")

        result = SubtopicResult(
            index=idx, title=title, focus=focus,
            questions=list(questions), depth_improvement=imp,
            depth_analysis=analysis, chapter_markdown=chapter_md,
        )
        results.append(result)

        yield _event(
            "subtopic_end",
            index=idx, title=title, total=len(subtopics),
            depth_improvement=imp, depth_analysis=analysis,
            questions=list(questions), chapter=chapter_md,
        )

    # ── ASSEMBLE ─────────────────────────────────────────────────
    yield _event("status", message="Assembling final document…")
    final_answer = "\n\n".join(r.chapter_markdown for r in results).strip()

    total_imp = sum(r.depth_improvement for r in results)
    yield _event(
        "done",
        topic=topic,
        result=final_answer,
        subtopics=[{
            "index": r.index, "title": r.title, "focus": r.focus,
            "questions": r.questions,
            "depth_improvement": r.depth_improvement,
            "depth_analysis": r.depth_analysis,
        } for r in results],
        total_depth_improvement=total_imp,
        total_questions=len(asked_questions),
    )


# =======================================================================
# Markdown → PDF (reportlab) — pure function, called by /export-pdf
# =======================================================================
def markdown_to_pdf_bytes(topic: str, markdown_text: str) -> bytes:
    """Render the chaptered final answer as a polished, textbook-style PDF.

    Recognised markdown shape:
      # Chapter ...           → H1, page break before, large chapter title
      *epigraph*               → italic epigraph beneath the H1
      ## Section               → H2, accent-colored section heading
      ### Subsection           → H3
      > Key Insight callout    → boxed pull-quote
      - bullet                 → bulleted list
      1. item                  → ordered list
      paragraph                → body prose
    """
    import io
    import re as _re
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.units import inch
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_LEFT
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, PageBreak, KeepTogether,
        Table, TableStyle,
    )

    INK         = colors.HexColor("#0f172a")
    BODY_INK    = colors.HexColor("#1f2937")
    SOFT_INK    = colors.HexColor("#475569")
    MUTED       = colors.HexColor("#94a3b8")
    ACCENT      = colors.HexColor("#4f46e5")
    ACCENT_2    = colors.HexColor("#7c3aed")
    ACCENT_SOFT = colors.HexColor("#eef2ff")
    RULE        = colors.HexColor("#e2e8f0")

    def inline_rl(s: str) -> str:
        s = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        s = _re.sub(r"`([^`]+)`", r'<font face="Courier" color="#4f46e5">\1</font>', s)
        s = _re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
        s = _re.sub(r"(?<![\*\w])\*(?!\*)([^*\n]+?)\*(?!\*)", r"<i>\1</i>", s)
        s = _re.sub(r"(?<!\w)_([^_\n]+?)_(?!\w)", r"<i>\1</i>", s)
        return s

    base = getSampleStyleSheet()

    cover_title = ParagraphStyle(
        "CoverTitle", parent=base["Title"], fontName="Helvetica-Bold",
        fontSize=30, leading=36, textColor=INK, spaceAfter=8, alignment=TA_LEFT,
    )
    cover_kicker = ParagraphStyle(
        "CoverKicker", parent=base["BodyText"], fontName="Helvetica-Bold",
        fontSize=8.5, leading=11, textColor=ACCENT, spaceAfter=22,
        textTransform="uppercase",
    )
    cover_meta = ParagraphStyle(
        "CoverMeta", parent=base["BodyText"], fontName="Helvetica",
        fontSize=9, leading=13, textColor=MUTED, spaceAfter=4,
    )

    chapter_kicker = ParagraphStyle(
        "ChapterKicker", parent=base["BodyText"], fontName="Helvetica-Bold",
        fontSize=8.5, leading=11, textColor=ACCENT, spaceAfter=4,
    )
    chapter_title = ParagraphStyle(
        "ChapterTitle", parent=base["Heading1"], fontName="Helvetica-Bold",
        fontSize=22, leading=28, textColor=INK, spaceBefore=0, spaceAfter=10,
    )
    epigraph = ParagraphStyle(
        "Epigraph", parent=base["BodyText"], fontName="Helvetica-Oblique",
        fontSize=11, leading=16, textColor=SOFT_INK, leftIndent=0,
        spaceBefore=0, spaceAfter=14,
    )
    h2 = ParagraphStyle(
        "H2X", parent=base["Heading2"], fontName="Helvetica-Bold",
        fontSize=13, leading=17, textColor=ACCENT, spaceBefore=18, spaceAfter=6,
    )
    h3 = ParagraphStyle(
        "H3X", parent=base["Heading3"], fontName="Helvetica-Bold",
        fontSize=11, leading=15, textColor=ACCENT_2, spaceBefore=12, spaceAfter=4,
    )
    body = ParagraphStyle(
        "BodyX", parent=base["BodyText"], fontName="Helvetica",
        fontSize=10.5, leading=16, textColor=BODY_INK, spaceAfter=8,
    )
    bullet = ParagraphStyle(
        "BulletX", parent=body, leftIndent=18, bulletIndent=6, spaceAfter=4,
    )
    callout_text = ParagraphStyle(
        "CalloutX", parent=body, fontName="Helvetica",
        fontSize=10.5, leading=16, textColor=INK, leftIndent=10, rightIndent=10,
        spaceBefore=2, spaceAfter=2,
    )

    flowables: List = []

    # ── Cover block ─────────────────────────────────────────────────
    flowables.append(Paragraph("DEEP RESEARCH ENGINE", cover_kicker))
    flowables.append(Paragraph(inline_rl(topic), cover_title))
    flowables.append(Spacer(1, 6))
    rule = Table([[""]], colWidths=[6.7 * inch], rowHeights=[1])
    rule.setStyle(TableStyle([("LINEABOVE", (0, 0), (-1, 0), 1.2, ACCENT)]))
    flowables.append(rule)
    flowables.append(Spacer(1, 14))

    # ── Markdown → flowables state machine ─────────────────────────
    para_buffer: List[str] = []
    callout_buffer: List[str] = []
    first_chapter = True

    def flush_para():
        if para_buffer:
            text = " ".join(p.strip() for p in para_buffer if p.strip())
            if text:
                flowables.append(Paragraph(inline_rl(text), body))
            para_buffer.clear()

    def flush_callout():
        if not callout_buffer:
            return
        text = " ".join(p.strip() for p in callout_buffer if p.strip())
        callout_buffer.clear()
        if not text:
            return
        # Strip a leading "> " marker if any line still has it
        text = _re.sub(r"^\s*>\s?", "", text)
        para = Paragraph(inline_rl(text), callout_text)
        tbl = Table([[para]], colWidths=[6.4 * inch])
        tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), ACCENT_SOFT),
            ("LINEBEFORE", (0, 0), (0, -1), 3, ACCENT),
            ("LEFTPADDING",  (0, 0), (-1, -1), 14),
            ("RIGHTPADDING", (0, 0), (-1, -1), 14),
            ("TOPPADDING",   (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING",(0, 0), (-1, -1), 10),
            ("ROUNDEDCORNERS", [6, 6, 6, 6]),
        ]))
        flowables.append(Spacer(1, 6))
        flowables.append(tbl)
        flowables.append(Spacer(1, 6))

    in_callout = False

    for raw in markdown_text.replace("\r\n", "\n").split("\n"):
        stripped = raw.strip()

        # Blockquote / Key-Insight callout ── collect contiguous `>` lines
        if stripped.startswith(">"):
            if not in_callout:
                flush_para()
                in_callout = True
            callout_buffer.append(_re.sub(r"^>\s?", "", stripped))
            continue
        elif in_callout:
            flush_callout()
            in_callout = False

        m = _re.match(r"^(#{1,6})\s+(.+?)\s*#*\s*$", stripped)
        if m:
            flush_para()
            level = len(m.group(1))
            heading_text = m.group(2).strip()

            if level == 1:
                # Chapter — page break before each chapter except the first.
                if not first_chapter:
                    flowables.append(PageBreak())
                first_chapter = False
                # Split "Chapter N — Title" so the kicker can render the label.
                kicker_label, title_text = "", heading_text
                m2 = _re.match(r"^(Chapter\s+[\w\d]+)(?:\s*[—\-:.]\s*)?(.*)$", heading_text, flags=_re.IGNORECASE)
                if m2:
                    kicker_label = m2.group(1).upper()
                    title_text = (m2.group(2).strip() or heading_text)
                if kicker_label:
                    flowables.append(Paragraph(kicker_label, chapter_kicker))
                flowables.append(Paragraph(inline_rl(title_text), chapter_title))
                # Underline the chapter title
                rule = Table([[""]], colWidths=[1.4 * inch], rowHeights=[1])
                rule.setStyle(TableStyle([("LINEABOVE", (0, 0), (-1, 0), 1.5, ACCENT)]))
                flowables.append(rule)
                flowables.append(Spacer(1, 10))
            elif level == 2:
                flowables.append(Paragraph(inline_rl(heading_text), h2))
            else:
                flowables.append(Paragraph(inline_rl(heading_text), h3))
            continue

        m = _re.match(r"^[-*+]\s+(.+)$", stripped)
        if m:
            flush_para()
            flowables.append(Paragraph("• " + inline_rl(m.group(1)), bullet))
            continue
        m = _re.match(r"^(\d+)\.\s+(.+)$", stripped)
        if m:
            flush_para()
            flowables.append(Paragraph(f"{m.group(1)}. " + inline_rl(m.group(2)), bullet))
            continue
        if not stripped:
            flush_para()
            continue
        # Lone italic line right after an H1 → epigraph
        m_epi = _re.match(r"^\*([^*].*)\*$", stripped)
        if m_epi and flowables and isinstance(flowables[-1], Spacer):
            flowables.append(Paragraph(inline_rl(m_epi.group(1)), epigraph))
            continue
        para_buffer.append(stripped)

    flush_para()
    if in_callout:
        flush_callout()

    # ── Footer rendering on every page ─────────────────────────────
    def _on_page(canvas, doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(0.85 * inch, 0.55 * inch, "Deep Research Engine")
        canvas.drawRightString(letter[0] - 0.85 * inch, 0.55 * inch, f"Page {doc.page}")
        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(0.4)
        canvas.line(0.85 * inch, 0.75 * inch, letter[0] - 0.85 * inch, 0.75 * inch)
        canvas.restoreState()

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=letter,
        leftMargin=0.95 * inch, rightMargin=0.95 * inch,
        topMargin=0.95 * inch, bottomMargin=0.95 * inch,
        title=topic[:80] or "Deep Research", author="Deep Research Engine",
    )
    doc.build(flowables, onFirstPage=_on_page, onLaterPages=_on_page)
    buf.seek(0)
    return buf.getvalue()
