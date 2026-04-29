import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SubtopicResult } from "../types";
import Icon from "./Icon";

interface Props {
  subtopic: SubtopicResult | null;
  onClose: () => void;
}

export default function ChapterModal({ subtopic, onClose }: Props) {
  useEffect(() => {
    if (!subtopic) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";
    };
  }, [subtopic, onClose]);

  return (
    <AnimatePresence>
      {subtopic && (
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
            className="relative w-full max-w-[760px] max-h-[88vh] flex flex-col rounded-2xl overflow-hidden"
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
                  className="text-[0.6rem] tracking-[0.18em] font-mono uppercase font-semibold mb-1"
                  style={{ color: "var(--accent)" }}
                >
                  Chapter {subtopic.index}
                </div>
                <h2
                  className="text-[1.15rem] font-semibold leading-tight truncate"
                  style={{ color: "var(--text)" }}
                >
                  {subtopic.title}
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
              {subtopic.chapter ? (
                <div className="md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {subtopic.chapter}
                  </ReactMarkdown>
                </div>
              ) : (
                <div
                  className="text-sm py-8 text-center"
                  style={{ color: "var(--muted)" }}
                >
                  Chapter content not available.
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              className="px-6 py-3 flex items-center justify-between text-[0.7rem] font-mono"
              style={{
                borderTop: "1px solid var(--border)",
                color: "var(--muted)",
                background: "var(--surface)",
              }}
            >
              <span>
                {subtopic.questions.length}{" "}
                {subtopic.questions.length === 1 ? "gap" : "gaps"} resolved
              </span>
              {subtopic.depth_improvement > 0 && (
                <span style={{ color: "var(--accent)" }}>
                  +{subtopic.depth_improvement}% depth gain
                </span>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
