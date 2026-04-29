import { useEffect, useState } from "react";
import ChatBubble from "./components/ChatBubble";
import Composer from "./components/Composer";
import Header from "./components/Header";
import PipelineViz from "./components/PipelineViz";
import StatusBadge from "./components/StatusBadge";
import ResultActions from "./components/ResultActions";
import ChapterTree from "./components/ChapterTree";
import ChapterModal from "./components/ChapterModal";
import StatsModal from "./components/StatsModal";
import AnswerPanel from "./components/AnswerPanel";
import Timer from "./components/Timer";
import { useResearch } from "./hooks/useResearch";
import { Lang, Theme } from "./types";

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";
    return (localStorage.getItem("theme") as Theme) || "light";
  });
  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window === "undefined") return "english";
    return (localStorage.getItem("lang") as Lang) || "english";
  });

  const { state, start, reset } = useResearch();
  const [openChapterIdx, setOpenChapterIdx] = useState<number | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("lang", lang);
  }, [lang]);

  const hasResult     = !!state.result;
  const showSplit     = state.subtopics.length > 0;   // split appears after planner emits
  const showWelcome   = !state.isRunning && !hasResult && state.trace.length === 0;
  const currentTitle  = state.subtopics.find(
    (s) => s.index === state.currentSubtopicIndex
  )?.title;

  return (
    <div className="min-h-screen pb-32" style={{ background: "var(--bg)" }}>
      <div className="max-w-[1200px] mx-auto px-4">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
          onReset={reset}
          hasResult={hasResult}
        />

        {showWelcome && <Welcome />}

        {/* Topic + live timer header (visible during run and after) */}
        {state.topic && (
          <div className="flex items-start gap-3 mb-4">
            <div className="flex-1 min-w-0">
              <ChatBubble role="user" text={state.topic} />
            </div>
            {state.isRunning && (
              <div className="pt-1 shrink-0">
                <Timer
                  startedAt={state.startedAt}
                  finishedAt={state.finishedAt}
                />
              </div>
            )}
          </div>
        )}

        {state.error && (
          <div
            className="rounded-xl px-4 py-3 mb-4 text-sm flex items-center gap-2"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--warn)",
              color: "var(--warn)",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 3 10 18H2L12 3z" />
              <path d="M12 10v4" />
              <path d="M12 18h.01" />
            </svg>
            <span>{state.error}</span>
          </div>
        )}

        {/* While running but before plan is emitted, show pipeline alone */}
        {state.isRunning && !showSplit && (
          <>
            <PipelineViz
              agentStates={state.agentStates}
              currentSubtopic={state.currentSubtopicIndex}
              totalSubtopics={state.totalSubtopics}
              currentTitle={currentTitle}
            />
            <StatusBadge message={state.status} />
          </>
        )}

        {/* SPLIT-SCREEN — visible vertical partition between left and right */}
        {showSplit && (
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_24px_360px] gap-0 items-start">
              {/* LEFT panel */}
              <div className="min-w-0">
                {!hasResult && (
                  <>
                    <PipelineViz
                      agentStates={state.agentStates}
                      currentSubtopic={state.currentSubtopicIndex}
                      totalSubtopics={state.totalSubtopics}
                      currentTitle={currentTitle}
                    />
                    <StatusBadge message={state.status} />
                  </>
                )}

                {hasResult && state.result && (
                  <>
                    <ResultActions
                      topic={state.topic}
                      markdown={state.result}
                      startedAt={state.startedAt}
                      finishedAt={state.finishedAt}
                      onOpenStats={() => setStatsOpen(true)}
                    />
                    <AnswerPanel topic={state.topic} markdown={state.result} />
                  </>
                )}
              </div>

              {/* PARTITION — visible vertical separator */}
              <div className="hidden md:flex justify-center items-stretch">
                <div className="relative w-px h-full">
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to bottom, transparent, var(--border-strong) 12%, var(--border-strong) 88%, transparent)",
                    }}
                  />
                  {/* a soft accent dot at the top to anchor it visually */}
                  <div
                    className="absolute -left-[3px] top-0 w-[7px] h-[7px] rounded-full"
                    style={{
                      background:
                        "linear-gradient(135deg, var(--accent), var(--accent-2))",
                      boxShadow: "0 0 8px rgba(79,70,229,0.45)",
                    }}
                  />
                </div>
              </div>

              {/* RIGHT panel — sticky tree */}
              <div className="md:sticky md:top-[88px] md:pl-0">
                <ChapterTree
                  topic={state.topic}
                  subtopics={state.subtopics}
                  onSelect={(idx) => setOpenChapterIdx(idx)}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <Composer
        lang={lang}
        onLangChange={setLang}
        onSubmit={(topic) => start(topic, lang)}
        disabled={state.isRunning}
      />

      <ChapterModal
        subtopic={
          openChapterIdx
            ? state.subtopics.find((s) => s.index === openChapterIdx) ?? null
            : null
        }
        onClose={() => setOpenChapterIdx(null)}
      />

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        subtopics={state.subtopics}
        totalDepth={state.totalDepth}
        totalQuestions={state.totalQuestions}
        topic={state.topic}
        trace={state.trace}
        startedAt={state.startedAt}
        finishedAt={state.finishedAt}
      />
    </div>
  );
}

function Welcome() {
  return (
    <div className="text-center py-20">
      <div
        className="inline-flex items-center gap-2 text-[0.65rem] tracking-[0.28em] font-mono uppercase font-semibold mb-6"
        style={{ color: "var(--accent)" }}
      >
        <span className="w-1 h-3 rounded-sm" style={{ background: "var(--accent)" }} />
        Multi-agent · Chapter-by-chapter deepening
        <span className="w-1 h-3 rounded-sm" style={{ background: "var(--accent)" }} />
      </div>
      <h1
        className="font-display text-6xl font-bold mb-4 tracking-tight"
        style={{ color: "var(--text)", letterSpacing: "-0.025em" }}
      >
        Research{" "}
        <span
          style={{
            background: "linear-gradient(135deg, var(--accent), var(--accent-2))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          deeply
        </span>
        .
      </h1>
      <p
        className="text-[0.92rem] font-light max-w-md mx-auto leading-relaxed"
        style={{ color: "var(--muted)" }}
      >
        The Planner breaks your topic into ordered chapters. Each chapter then
        runs through the full agent loop — Scrutinizer, Generator, Validator,
        Refiner — into a structured study guide.
      </p>
    </div>
  );
}
