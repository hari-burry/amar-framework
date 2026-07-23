# 🧠 AMAR — Adversarial Multi-Agent Reasoning

> Four agents walk into a pipeline. One writes, one plans, one roasts, one fixes. Only the best answer walks out.

AMAR isn't your average "one-shot prompt and pray" LLM setup. It's a multi-agent system where models argue with each other until the output is actually good — think of it as building in a built-in devil's advocate that refuses to let a lazy answer through.

---

## ⚔️ How It Works

```
   ┌──────────┐     ┌───────────┐     ┌─────────────┐     ┌──────────┐
   │ Planner  │ --> │ Generator │ --> │ Scrutinizer │ --> │ Refiner  │
   └──────────┘     └───────────┘     └─────────────┘     └──────────┘
        │                                                       │
        └───────────────── iterate until 🔥 ─────────────────────┘
```

- 🧭 **Planner** — maps out the strategy before anyone starts typing
- ✍️ **Generator** — drops the first draft
- 🔍 **Scrutinizer** — the internal hater. Rips the draft apart, finds every hole, unsupported claim, and lazy logic jump
- 🛠️ **Refiner** — takes the roast on the chin and comes back with a stronger answer

Rinse and repeat. Every loop makes the output sharper — adversarial pressure doing the work that a single model pass never could.

---

## 🚀 Tech Stack

| Layer | Tool |
|---|---|
| Orchestration | LangGraph |
| Agent logic | LangChain |
| Inference | Groq API (Qwen-32B, blazing fast) |
| Observability | Langfuse (tokens, latency, trace quality, all tracked) |
| UI | Streamlit — the Deep Research Engine companion app with multimodal input + Chart.js analytics + persistent chat history |

---

## 📊 Does It Actually Work?

Evaluated on **TruthfulQA** + **LLM-as-Judge**, because vibes alone don't cut it. Spoiler: the adversarial loop measurably tightens up reasoning quality over a single-pass baseline.

Also — this isn't just a side project flexing in a repo. It's the backbone of an active research paper that got a **revise-and-resubmit** from an academic conference (we added a full convergence analysis to seal the deal). Currently still cooking on more iterations. 🍳

---

## 🛠️ Getting Started

```bash
git clone https://github.com/hari-burry/amar-framework.git
cd amar-framework
pip install -r requirements.txt
```

Drop your Groq + Langfuse keys into a `.env` file, then fire it up:

```bash
streamlit run app.py
```

---

## 🤝 Contributing

Found a bug? Have a better refinement strategy? PRs and issues welcome — bring receipts, the Scrutinizer would want it that way.

## 📜 License

Add your license of choice here.
