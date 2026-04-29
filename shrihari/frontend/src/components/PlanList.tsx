import { motion, AnimatePresence } from "framer-motion";
import { SubtopicResult } from "../types";

interface Props {
  subtopics: SubtopicResult[];
  currentIndex: number;
}

export default function PlanList({ subtopics, currentIndex }: Props) {
  if (subtopics.length === 0) return null;

  return (
    <div
      className="rounded-2xl px-6 py-5 mb-5"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
      }}
    >
      <div
        className="text-[0.62rem] tracking-[0.22em] font-mono uppercase font-semibold mb-4 flex items-center gap-2"
        style={{ color: "var(--accent)" }}
      >
        <span
          className="w-1 h-3 rounded-sm"
          style={{ background: "var(--accent)" }}
        />
        Curriculum · {subtopics.length} chapters
      </div>

      <ol className="space-y-2">
        <AnimatePresence initial={false}>
          {subtopics.map((s) => (
            <motion.li
              key={s.index}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: s.index * 0.04 }}
              className="flex items-start gap-3 py-1.5"
            >
              <ChapterBadge index={s.index} status={s.status} active={s.index === currentIndex} />
              <div className="flex-1 min-w-0">
                <div
                  className="text-[0.92rem] font-semibold leading-tight"
                  style={{
                    color:
                      s.status === "done" ? "var(--accent-2)"
                        : s.status === "active" ? "var(--text)"
                        : "var(--text-soft)",
                  }}
                >
                  {s.title}
                </div>
                <div
                  className="text-[0.78rem] leading-snug mt-0.5"
                  style={{ color: "var(--muted)" }}
                >
                  {s.focus}
                </div>
                {s.status === "done" && s.depth_improvement > 0 && (
                  <div
                    className="text-[0.65rem] font-mono tracking-wide mt-1"
                    style={{ color: "var(--accent)" }}
                  >
                    +{s.depth_improvement}% depth · {s.questions.length}{" "}
                    {s.questions.length === 1 ? "gap" : "gaps"} resolved
                  </div>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}

function ChapterBadge({
  index,
  status,
  active,
}: {
  index: number;
  status: "pending" | "active" | "done";
  active: boolean;
}) {
  const fg =
    status === "done" ? "var(--accent-2)"
      : status === "active" ? "var(--accent)"
      : "var(--muted)";
  const ring =
    status === "done" ? "var(--accent-2)"
      : status === "active" ? "var(--accent)"
      : "var(--border-strong)";
  const bg =
    status === "done" || status === "active" ? "var(--accent-soft)" : "transparent";

  return (
    <div className="relative shrink-0 mt-0.5">
      {active && status === "active" && (
        <motion.div
          className="absolute inset-0 rounded-full"
          initial={{ scale: 1, opacity: 0.4 }}
          animate={{ scale: 1.6, opacity: 0 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
          style={{ boxShadow: "0 0 0 2px var(--accent)" }}
        />
      )}
      <div
        className="relative w-7 h-7 rounded-full flex items-center justify-center text-[0.7rem] font-mono font-semibold transition-colors"
        style={{
          color: fg,
          border: `1.5px solid ${ring}`,
          background: bg,
        }}
      >
        {status === "done" ? (
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5L20 7" />
          </svg>
        ) : (
          index
        )}
      </div>
    </div>
  );
}
