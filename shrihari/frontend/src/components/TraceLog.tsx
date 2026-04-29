import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TraceEntry } from "../types";
import Icon from "./Icon";

interface Props {
  trace: TraceEntry[];
}

export default function TraceLog({ trace }: Props) {
  const [open, setOpen] = useState(false);

  if (trace.length === 0) return null;

  return (
    <div
      className="rounded-2xl mb-4 overflow-hidden"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
      }}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-3 text-left transition-colors"
        style={{ color: "var(--muted)" }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.color = "var(--text-soft)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.color = "var(--muted)";
        }}
      >
        <span className="text-[0.62rem] tracking-[0.22em] font-mono uppercase font-semibold flex items-center gap-2">
          <span
            className="w-1 h-3 rounded-sm"
            style={{ background: "var(--accent)" }}
          />
          Trace Log · {trace.length} events
        </span>
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ duration: 0.18 }}
          className="flex items-center"
        >
          <Icon name="chevronRight" size={14} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div
              className="px-5 pb-3 pt-1 max-h-72 overflow-y-auto"
              style={{ borderTop: "1px solid var(--border)" }}
            >
              {trace.map((t, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 py-2 text-[0.72rem] font-mono"
                  style={{ borderTop: i === 0 ? "none" : "1px solid var(--border)" }}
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
