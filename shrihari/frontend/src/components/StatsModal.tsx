import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SubtopicResult, TraceEntry } from "../types";
import DepthChart from "./DepthChart";
import Icon from "./Icon";
import Timer from "./Timer";

interface Props {
  open: boolean;
  onClose: () => void;
  subtopics: SubtopicResult[];
  totalDepth: number;
  totalQuestions: number;
  topic: string;
  trace: TraceEntry[];
  startedAt: number | null;
  finishedAt: number | null;
}

export default function StatsModal({
  open,
  onClose,
  subtopics,
  totalDepth,
  totalQuestions,
  topic,
  trace,
  startedAt,
  finishedAt,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-8"
          style={{
            background: "rgba(15,23,42,0.55)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[920px] max-h-[88vh] flex flex-col rounded-2xl overflow-hidden"
            style={{
              background: "var(--bg)",
              border: "1px solid var(--border)",
              boxShadow:
                "0 24px 64px rgba(15,23,42,0.18), 0 4px 12px rgba(15,23,42,0.06)",
            }}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between gap-4 px-6 py-4 sticky top-0 z-10 backdrop-blur-md"
              style={{
                background: "var(--bg-glass)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div className="min-w-0 flex-1">
                <div
                  className="text-[0.6rem] tracking-[0.18em] font-mono uppercase font-semibold mb-1 flex items-center gap-1.5"
                  style={{ color: "var(--accent)" }}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" />
                    <path d="M7 14l4-4 4 4 5-5" />
                  </svg>
                  Stats for Nerds
                </div>
                <h2
                  className="text-[1.1rem] font-semibold leading-tight truncate"
                  style={{ color: "var(--text)" }}
                  title={topic}
                >
                  {topic}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors shrink-0"
                style={{
                  color: "var(--muted)",
                  border: "1px solid var(--border)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "var(--accent)";
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.color = "var(--muted)";
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                }}
                title="Close (Esc)"
              >
                <Icon name="x" size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-6 py-5 flex-1">
              {/* Stat cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                <StatCard label="Chapters" value={subtopics.length.toString()} />
                <StatCard label="Total depth gain" value={`+${totalDepth}%`} />
                <StatCard label="Gaps resolved" value={totalQuestions.toString()} />
                <StatCard
                  label="Generation time"
                  valueNode={
                    <Timer
                      startedAt={startedAt}
                      finishedAt={finishedAt}
                      variant="compact"
                    />
                  }
                />
              </div>

              {/* Charts */}
              <DepthChart subtopics={subtopics} />

              {/* Per-chapter analysis */}
              {subtopics.some((s) => s.depth_analysis) && (
                <div className="mt-2 mb-5">
                  <SectionLabel>Per-chapter depth analysis</SectionLabel>
                  <div className="space-y-2">
                    {subtopics.map((s) => (
                      <div
                        key={s.index}
                        className="rounded-xl px-4 py-3"
                        style={{
                          background: "var(--surface)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="text-[0.6rem] font-mono px-2 py-0.5 rounded-full"
                            style={{
                              color: "var(--accent-2)",
                              background: "var(--accent-soft)",
                            }}
                          >
                            Ch. {s.index}
                          </span>
                          <span
                            className="text-[0.85rem] font-semibold truncate"
                            style={{ color: "var(--text)" }}
                          >
                            {s.title}
                          </span>
                          <span className="flex-1" />
                          {s.depth_improvement > 0 && (
                            <span
                              className="text-[0.65rem] font-mono"
                              style={{ color: "var(--accent)" }}
                            >
                              +{s.depth_improvement}%
                            </span>
                          )}
                        </div>
                        {s.depth_analysis && (
                          <div
                            className="text-[0.78rem] leading-snug"
                            style={{ color: "var(--text-soft)" }}
                          >
                            {s.depth_analysis}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Trace */}
              {trace.length > 0 && (
                <div className="mt-2">
                  <SectionLabel>Trace · {trace.length} events</SectionLabel>
                  <div
                    className="rounded-xl overflow-hidden"
                    style={{
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <div className="px-4 py-2 max-h-[280px] overflow-y-auto">
                      {trace.map((t, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 py-1.5 text-[0.72rem] font-mono"
                          style={{
                            borderTop: i === 0 ? "none" : "1px solid var(--border)",
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                            style={{
                              background:
                                t.dot === "done" ? "var(--accent-2)"
                                : t.dot === "warn" ? "var(--warn)"
                                : "var(--accent)",
                            }}
                          />
                          <span
                            className="min-w-[58px] tabular-nums"
                            style={{ color: "var(--muted)" }}
                          >
                            {t.ts}
                          </span>
                          <span
                            className="min-w-[100px] font-medium"
                            style={{ color: "var(--accent-2)" }}
                          >
                            {t.agent}
                          </span>
                          <span className="flex-1" style={{ color: "var(--text-soft)" }}>
                            {t.event}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="text-[0.62rem] tracking-[0.22em] font-mono uppercase font-semibold mb-3 flex items-center gap-2"
      style={{ color: "var(--accent)" }}
    >
      <span className="w-1 h-3 rounded-sm" style={{ background: "var(--accent)" }} />
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  valueNode,
}: {
  label: string;
  value?: string;
  valueNode?: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-center"
      style={{
        background: "var(--accent-soft)",
        border: "1px solid var(--border)",
      }}
    >
      <div
        className="text-[0.55rem] font-mono uppercase tracking-[0.14em] mb-1"
        style={{ color: "var(--accent-2)" }}
      >
        {label}
      </div>
      {valueNode ? (
        <div className="flex justify-center">{valueNode}</div>
      ) : (
        <div
          className="text-2xl font-bold leading-none"
          style={{ color: "var(--accent)" }}
        >
          {value}
        </div>
      )}
    </div>
  );
}
