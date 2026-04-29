"""
Deep Research Engine — minimal chat UI (light + dark themes).

Usage:
    from redefined import get_theme_css
    st.markdown(get_theme_css(st.session_state.theme), unsafe_allow_html=True)
"""

_LIGHT_VARS = """
<style>
:root {
  --bg:            #ffffff;
  --bg-glass:      rgba(255,255,255,0.88);
  --surface:       #f4f4f5;
  --border:        #e5e5e7;
  --border-strong: #d4d4d8;
  --text:          #18181b;
  --text-soft:     #3f3f46;
  --muted:         #8a8a90;
  --user-bg:       #18181b;
  --user-text:     #ffffff;
  --assistant-bg:  #f4f4f5;
  --accent:        #4f46e5;
  --accent-soft:   rgba(79,70,229,0.12);
  --accent-text:   #ffffff;
  --shadow:        0 1px 2px rgba(0,0,0,0.04);
}
</style>
"""

_DARK_VARS = """
<style>
:root {
  --bg:            #0e0e10;
  --bg-glass:      rgba(14,14,16,0.88);
  --surface:       #1a1a1d;
  --border:        #2a2a2e;
  --border-strong: #3a3a3f;
  --text:          #ececf0;
  --text-soft:     #c4c4cc;
  --muted:         #8a8a92;
  --user-bg:       #ececf0;
  --user-text:     #0e0e10;
  --assistant-bg:  #1a1a1d;
  --accent:        #818cf8;
  --accent-soft:   rgba(129,140,248,0.18);
  --accent-text:   #0e0e10;
  --shadow:        0 1px 2px rgba(0,0,0,0.4);
}
</style>
"""

_BASE_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html, body, .stApp {
  background: var(--bg) !important;
  color: var(--text) !important;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#MainMenu, footer, header { visibility: hidden; }
.stDeployButton { display: none; }
section[data-testid="stSidebar"] { display: none; }

.block-container {
  padding: 1rem 1rem 9rem !important;
  max-width: 760px !important;
}

/* ── HEADER ─────────────────────────────────────── */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0 1rem;
  border-bottom: 1px solid var(--border);
  margin-bottom: 1.5rem;
}
.chat-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text);
  letter-spacing: -0.01em;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.chat-title-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--accent);
}
.chat-sub {
  font-size: 0.7rem;
  color: var(--muted);
  font-family: 'JetBrains Mono', monospace;
  margin-top: 2px;
}

/* ── CHAT BUBBLES ──────────────────────────────── */
.msg-row {
  display: flex;
  margin-bottom: 1rem;
  animation: fadeIn 0.25s ease;
}
.msg-row.user { justify-content: flex-end; }
.msg-row.assistant { justify-content: flex-start; }

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}

.bubble {
  max-width: 82%;
  padding: 0.7rem 1rem;
  border-radius: 16px;
  font-size: 0.92rem;
  line-height: 1.6;
  word-wrap: break-word;
}
.bubble.user {
  background: var(--user-bg);
  color: var(--user-text);
  border-bottom-right-radius: 4px;
}
.bubble.assistant {
  background: var(--assistant-bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-bottom-left-radius: 4px;
  max-width: 92%;
}
.bubble p { margin-bottom: 0.65rem; }
.bubble p:last-child { margin-bottom: 0; }
.bubble strong { color: var(--text); font-weight: 600; }

/* ── Structured markdown inside the assistant bubble ─────────────── */
.bubble.assistant h2,
.bubble.assistant h3,
.bubble.assistant h4 {
  font-family: 'DM Sans', sans-serif;
  color: var(--text);
  font-weight: 700;
  letter-spacing: -0.01em;
  margin-top: 1.1rem;
  margin-bottom: 0.5rem;
  line-height: 1.3;
}
.bubble.assistant h2:first-child,
.bubble.assistant h3:first-child { margin-top: 0; }
.bubble.assistant h2 {
  font-size: 1.15rem;
  color: var(--accent);
  padding-bottom: 0.3rem;
  border-bottom: 1px solid var(--border);
}
.bubble.assistant h3 {
  font-size: 1rem;
  color: var(--accent-2, #7c3aed);
}
.bubble.assistant h4 { font-size: 0.92rem; color: var(--text); }

.bubble.assistant ul,
.bubble.assistant ol {
  margin: 0.4rem 0 0.85rem 0;
  padding-left: 1.4rem;
}
.bubble.assistant li {
  margin-bottom: 0.45rem;
  line-height: 1.6;
}
.bubble.assistant li::marker { color: var(--accent); }
.bubble.assistant ol li::marker { color: var(--muted); font-variant-numeric: tabular-nums; }
.bubble.assistant li strong { color: var(--accent); font-weight: 600; }
.bubble.assistant code {
  background: var(--accent-soft, rgba(99,102,241,0.08));
  color: var(--accent);
  padding: 0.08rem 0.35rem;
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.85em;
}
.bubble.assistant em { color: var(--text); }

/* ── STATUS / THINKING INDICATOR ───────────────── */
.status-row {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.55rem 0.9rem;
  font-size: 0.78rem;
  color: var(--muted);
  font-family: 'JetBrains Mono', monospace;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  margin-bottom: 1rem;
}
.status-dot {
  width: 6px; height: 6px; border-radius: 50%;
  background: var(--accent);
  animation: pulse 1.2s ease-in-out infinite;
  flex-shrink: 0;
}
@keyframes pulse {
  0%,100% { opacity: 1; transform: scale(1); }
  50%     { opacity: 0.35; transform: scale(0.8); }
}

/* ── COMPOSER (UNIFIED FIXED CARD) ─────────────────────── */
/* Targets st.container(key="composer") — Streamlit emits .st-key-composer
   on the wrapping element, which is a stable hook (no fragile :has() chains). */

/* Fade behind the composer so content scrolling underneath dims out */
.composer-fade {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  height: 7rem;
  background: linear-gradient(to top, var(--bg) 35%, transparent);
  pointer-events: none;
  z-index: 998;
}

/* The composer container: a single rounded card fixed at the bottom.
   Streamlit wraps the keyed container in a div with class `st-key-composer`. */
.st-key-composer {
  position: fixed !important;
  bottom: 1.4rem !important;
  left: 1.5rem !important;
  right: 1.5rem !important;
  max-width: 920px !important;
  margin: 0 auto !important;
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 28px !important;
  padding: 0.85rem 1rem 0.7rem 1.5rem !important;
  box-shadow: 0 8px 32px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04),
              0 1px 0 rgba(255,255,255,0.5) inset !important;
  z-index: 999 !important;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, transform 0.2s ease !important;
  gap: 0 !important;
  backdrop-filter: blur(12px) saturate(1.05);
  -webkit-backdrop-filter: blur(12px) saturate(1.05);
}
.st-key-composer:hover {
  box-shadow: 0 10px 36px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.05) !important;
}
.st-key-composer:focus-within {
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 4px var(--accent-soft),
              0 10px 36px rgba(0,0,0,0.10),
              0 2px 8px rgba(0,0,0,0.05) !important;
}

/* Tighten internal spacing inside the composer */
.st-key-composer [data-testid="stHorizontalBlock"] {
  gap: 0.2rem !important;
  align-items: center !important;
}
.st-key-composer [data-testid="stVerticalBlock"] {
  gap: 0.15rem !important;
}
.st-key-composer [data-testid="stElementContainer"] {
  margin-bottom: 0 !important;
}

/* Text input — strip all chrome, look like raw text. Larger + smoother. */
.st-key-composer .stTextInput > div > div > input {
  background: transparent !important;
  border: none !important;
  border-radius: 0 !important;
  padding: 0.7rem 0 0.55rem !important;
  font-size: 1.05rem !important;
  line-height: 1.5 !important;
  letter-spacing: 0.01em !important;
  box-shadow: none !important;
  color: var(--text) !important;
  font-family: 'DM Sans', sans-serif !important;
}
.st-key-composer .stTextInput > div > div > input::placeholder {
  color: var(--muted) !important;
  opacity: 0.7;
}
.st-key-composer .stTextInput > div > div > input:focus {
  border: none !important;
  box-shadow: none !important;
  outline: none !important;
}
.st-key-composer .stTextInput,
.st-key-composer .stTextInput > div,
.st-key-composer .stTextInput > div > div {
  margin-bottom: 0 !important;
  background: transparent !important;
  border: none !important;
}

/* Action buttons (paperclip, mic, lang) — compact, transparent, icon-style */
.st-key-composer .stButton > button,
.st-key-composer [data-testid="stPopover"] button {
  background: transparent !important;
  color: var(--muted) !important;
  border: none !important;
  border-radius: 12px !important;
  padding: 0.4rem 0.7rem !important;
  min-height: 36px !important;
  height: 36px !important;
  font-size: 0.82rem !important;
  font-weight: 500 !important;
  width: auto !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
  box-shadow: none !important;
  transition: all 0.15s ease !important;
}
.st-key-composer .stButton > button:hover,
.st-key-composer [data-testid="stPopover"] button:hover {
  background: var(--accent-soft) !important;
  color: var(--accent) !important;
  opacity: 1 !important;
  transform: none !important;
}

/* Send button — circular, accent-filled. Last column's button is the send. */
.st-key-composer [data-testid="stHorizontalBlock"] > [data-testid="column"]:last-child .stButton > button {
  background: var(--accent) !important;
  color: var(--accent-text) !important;
  border-radius: 50% !important;
  width: 40px !important;
  height: 40px !important;
  min-height: 40px !important;
  padding: 0 !important;
  font-size: 1.1rem !important;
  font-weight: 600 !important;
  margin-left: auto !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  box-shadow: 0 2px 8px rgba(99,102,241,0.25) !important;
}
.st-key-composer [data-testid="stHorizontalBlock"] > [data-testid="column"]:last-child .stButton > button:hover {
  background: var(--accent) !important;
  color: var(--accent-text) !important;
  opacity: 1 !important;
  transform: scale(1.05) !important;
  box-shadow: 0 4px 14px rgba(99,102,241,0.35) !important;
}

/* Popover panel content — keep it on-theme */
[data-testid="stPopoverContent"] {
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 14px !important;
  box-shadow: 0 10px 30px rgba(0,0,0,0.12) !important;
}

/* Push the page content above the composer so chat doesn't slide under it */
.block-container {
  padding-bottom: 9rem !important;
}

/* ── STREAMLIT INPUT OVERRIDES ─────────────────── */
.stTextInput > div > div > input {
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 14px !important;
  color: var(--text) !important;
  padding: 0.65rem 1rem !important;
  font-family: 'Inter', sans-serif !important;
  font-size: 0.9rem !important;
  transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
}
.stTextInput > div > div > input:focus {
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 3px var(--accent-soft) !important;
  outline: none !important;
}
.stTextInput > div > div > input::placeholder {
  color: var(--muted) !important;
}
.stTextInput label { display: none !important; }

/* Buttons — primary */
.stButton > button {
  background: var(--accent) !important;
  color: var(--accent-text) !important;
  border: none !important;
  border-radius: 14px !important;
  padding: 0.6rem 1rem !important;
  font-weight: 500 !important;
  font-size: 0.85rem !important;
  font-family: 'Inter', sans-serif !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
  transition: opacity 0.15s ease, transform 0.15s ease !important;
  width: 100% !important;
  box-shadow: none !important;
}
.stButton > button:hover {
  opacity: 0.88 !important;
  transform: none !important;
}
.stButton > button:active { transform: scale(0.98) !important; }

/* Ghost buttons (lang toggles, theme toggle) */
.ghost .stButton > button {
  background: var(--surface) !important;
  color: var(--text-soft) !important;
  border: 1px solid var(--border) !important;
}
.ghost .stButton > button:hover {
  border-color: var(--accent) !important;
  color: var(--accent) !important;
  background: var(--accent-soft) !important;
  opacity: 1 !important;
}
.ghost-active .stButton > button {
  background: var(--accent-soft) !important;
  color: var(--accent) !important;
  border: 1px solid var(--accent) !important;
}

/* File uploader — compact */
[data-testid="stFileUploader"] {
  background: var(--surface) !important;
  border: 1px dashed var(--border-strong) !important;
  border-radius: 12px !important;
  padding: 0.25rem !important;
  transition: border-color 0.15s ease !important;
}
[data-testid="stFileUploader"]:hover {
  border-color: var(--accent) !important;
}
[data-testid="stFileUploader"] section {
  background: transparent !important;
  border: none !important;
  padding: 0.4rem 0.6rem !important;
}
[data-testid="stFileUploader"] section > div { gap: 0.4rem !important; }
[data-testid="stFileUploader"] label,
[data-testid="stFileUploader"] small,
[data-testid="stFileUploader"] span {
  color: var(--muted) !important;
  font-size: 0.72rem !important;
  font-family: 'Inter', sans-serif !important;
}
[data-testid="stFileUploader"] button {
  background: transparent !important;
  color: var(--text-soft) !important;
  border: 1px solid var(--border) !important;
  border-radius: 8px !important;
  font-size: 0.72rem !important;
  padding: 0.3rem 0.6rem !important;
}

/* Download button */
[data-testid="stDownloadButton"] > button {
  background: var(--surface) !important;
  color: var(--text-soft) !important;
  border: 1px solid var(--border) !important;
  border-radius: 12px !important;
  font-size: 0.78rem !important;
}
[data-testid="stDownloadButton"] > button:hover {
  border-color: var(--accent) !important;
  color: var(--accent) !important;
}

/* Expander */
[data-testid="stExpander"] {
  border: 1px solid var(--border) !important;
  border-radius: 12px !important;
  background: var(--surface) !important;
  margin-top: 1.25rem !important;
}
[data-testid="stExpander"] summary,
.streamlit-expanderHeader {
  font-family: 'JetBrains Mono', monospace !important;
  font-size: 0.74rem !important;
  color: var(--muted) !important;
  letter-spacing: 0.04em !important;
  padding: 0.7rem 1rem !important;
}
[data-testid="stExpander"] summary:hover { color: var(--accent) !important; }
[data-testid="stExpander"] [data-testid="stMarkdownContainer"] {
  color: var(--text-soft);
  font-size: 0.85rem;
}

/* Alerts */
.stAlert {
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 12px !important;
  color: var(--text-soft) !important;
}

/* Spinner */
.stSpinner > div > div { border-top-color: var(--accent) !important; }

/* Scrollbar */
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: var(--muted); }

/* Selection */
::selection { background: var(--accent-soft); color: var(--text); }

/* Audit trail content */
.audit-row {
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border);
  font-size: 0.82rem;
  color: var(--text-soft);
}
.audit-row:last-child { border-bottom: none; }
.audit-pct {
  font-family: 'JetBrains Mono', monospace;
  color: var(--accent);
  font-weight: 500;
}

/* Responsive */
@media (max-width: 640px) {
  .block-container { padding: 0.75rem 0.75rem 10rem !important; }
  .bubble { font-size: 0.88rem; max-width: 90%; }
  .bubble.assistant { max-width: 96%; }
}
</style>
"""


def get_theme_css(theme: str = "light") -> str:
    """Return combined CSS for the requested theme ('light' or 'dark')."""
    vars_block = _DARK_VARS if theme == "dark" else _LIGHT_VARS
    return vars_block + _BASE_CSS


# Backwards compatibility: default light export
REFINED_CSS = get_theme_css("light")
