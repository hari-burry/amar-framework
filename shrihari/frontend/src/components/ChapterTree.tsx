import { motion } from "framer-motion";
import { SubtopicResult } from "../types";

interface Props {
  topic: string;
  subtopics: SubtopicResult[];
  onSelect: (idx: number) => void;
}

/**
 * Graphical chapter tree.
 *
 * Layout:
 *   [topic node — gradient pill at the top]
 *           │
 *           │   (vertical accent spine, with a "progress fill" overlay)
 *           ├──╮
 *           │  │  (curved SVG branch hooks into each chapter card)
 *           │  └─[ chapter 1 ]
 *           ├──╮
 *           │  └─[ chapter 2 ]
 *           ...
 *
 * The spine and branches are drawn as inline SVG so they pick up theme
 * variables. The chapter cards live in DOM next to the SVG so they remain
 * accessible / clickable.
 */
const ROOT_HEIGHT = 70;     // px allocated for the root node block
const NODE_HEIGHT = 78;     // px per chapter row (incl. vertical gap)
const NODE_GAP    = 14;     // px between chapter cards
const SPINE_X     = 24;     // x-position of the vertical spine
const BRANCH_END_X = 56;    // x where the branch reaches the card

export default function ChapterTree({ topic, subtopics, onSelect }: Props) {
  if (subtopics.length === 0) return null;

  const total = subtopics.length;
  const doneCount = subtopics.filter((s) => s.status === "done").length;
  const activeIdx  = subtopics.findIndex((s) => s.status === "active");
  // Fraction of the spine that should be "filled" with the gradient progress.
  const progress =
    activeIdx >= 0
      ? (activeIdx + 0.5) / total
      : doneCount / total;

  const treeHeight = ROOT_HEIGHT + total * (NODE_HEIGHT + NODE_GAP);
  const spineTop    = ROOT_HEIGHT - 4;
  const spineBottom = ROOT_HEIGHT + total * (NODE_HEIGHT + NODE_GAP) - NODE_HEIGHT / 2;
  const spineLen    = spineBottom - spineTop;

  return (
    <div
      className="rounded-2xl px-5 py-5"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow)",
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
        Chapter Map
      </div>

      <div className="relative" style={{ height: treeHeight }}>
        {/* ── SVG layer: spine + curved branches ─────────────────── */}
        <svg
          width="100%"
          height={treeHeight}
          className="absolute inset-0 pointer-events-none"
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="spineGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"  stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--accent-2)" />
            </linearGradient>
            <linearGradient id="branchGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%"  stopColor="var(--accent-2)" />
              <stop offset="100%" stopColor="var(--accent)" />
            </linearGradient>
          </defs>

          {/* base spine — soft */}
          <line
            x1={SPINE_X}
            y1={spineTop}
            x2={SPINE_X}
            y2={spineBottom}
            stroke="var(--border-strong)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* progress spine fill */}
          <motion.line
            x1={SPINE_X}
            y1={spineTop}
            x2={SPINE_X}
            y2={spineTop + spineLen * progress}
            stroke="url(#spineGradient)"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={false}
            animate={{ y2: spineTop + spineLen * progress }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* curved branches into each chapter card */}
          {subtopics.map((s, i) => {
            const cy =
              ROOT_HEIGHT + i * (NODE_HEIGHT + NODE_GAP) + NODE_HEIGHT / 2;
            const isActive = s.status === "active";
            const isDone   = s.status === "done";
            const stroke   = isDone
              ? "url(#branchGradient)"
              : isActive
                ? "var(--accent)"
                : "var(--border-strong)";
            const strokeOp = isDone ? 1 : isActive ? 0.95 : 0.55;
            return (
              <motion.path
                key={s.index}
                d={`M ${SPINE_X} ${cy - 16} C ${SPINE_X} ${cy}, ${SPINE_X + 12} ${cy}, ${BRANCH_END_X} ${cy}`}
                stroke={stroke}
                strokeWidth={isDone || isActive ? 2 : 1.5}
                strokeLinecap="round"
                fill="none"
                opacity={strokeOp}
                initial={false}
                animate={{ opacity: strokeOp }}
                transition={{ duration: 0.3 }}
              />
            );
          })}
        </svg>

        {/* ── Topic root node ────────────────────────────────────── */}
        <div className="absolute left-0 right-0 top-0">
          <div className="flex items-center gap-2.5 pl-0">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 relative overflow-hidden"
              style={{
                background:
                  "linear-gradient(135deg, var(--accent), var(--accent-2))",
                boxShadow: "0 6px 18px rgba(79,70,229,0.30)",
              }}
            >
              {/* Subtle radial highlight */}
              <span
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.35), transparent 60%)",
                }}
              />
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                   stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5a3 3 0 0 1 3-3h11v18H7a3 3 0 0 1-3-3V5z" />
                <path d="M8 2v18" opacity="0.55" />
              </svg>
            </div>
            <div className="min-w-0">
              <div
                className="text-[0.55rem] tracking-[0.18em] font-mono uppercase font-semibold"
                style={{ color: "var(--muted)" }}
              >
                Topic
              </div>
              <div
                className="text-[0.95rem] font-semibold leading-tight truncate"
                style={{ color: "var(--text)" }}
                title={topic}
              >
                {topic}
              </div>
            </div>
          </div>
        </div>

        {/* ── Chapter cards ─────────────────────────────────────── */}
        {subtopics.map((s, i) => {
          const top = ROOT_HEIGHT + i * (NODE_HEIGHT + NODE_GAP);
          return (
            <div
              key={s.index}
              className="absolute"
              style={{
                top,
                left: BRANCH_END_X,
                right: 0,
                height: NODE_HEIGHT,
              }}
            >
              <ChapterCard subtopic={s} onClick={() => onSelect(s.index)} />
            </div>
          );
        })}
      </div>

      {/* Legend / footnote */}
      <div
        className="mt-3 pt-3 flex items-center gap-3 text-[0.62rem] font-mono"
        style={{
          borderTop: "1px solid var(--border)",
          color: "var(--muted)",
        }}
      >
        <LegendDot color="var(--border-strong)" /> pending
        <LegendDot color="var(--accent)" pulsing /> active
        <LegendDot color="var(--accent-2)" /> done · click to open
      </div>
    </div>
  );
}

function LegendDot({ color, pulsing }: { color: string; pulsing?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="relative flex h-1.5 w-1.5">
        {pulsing && (
          <motion.span
            className="absolute inline-flex h-full w-full rounded-full"
            animate={{ scale: [1, 2.4, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.4, repeat: Infinity }}
            style={{ background: color }}
          />
        )}
        <span
          className="relative inline-flex rounded-full h-1.5 w-1.5"
          style={{ background: color }}
        />
      </span>
    </span>
  );
}

function ChapterCard({
  subtopic,
  onClick,
}: {
  subtopic: SubtopicResult;
  onClick: () => void;
}) {
  const enabled = !!subtopic.chapter && subtopic.status === "done";
  const isActive = subtopic.status === "active";
  const isDone   = subtopic.status === "done";

  const ring =
    isDone ? "var(--accent-2)" : isActive ? "var(--accent)" : "var(--border)";
  const titleColor =
    isDone || isActive ? "var(--text)" : "var(--text-soft)";

  return (
    <motion.button
      onClick={onClick}
      disabled={!enabled}
      whileHover={enabled ? { x: 2, scale: 1.01 } : {}}
      transition={{ duration: 0.18 }}
      className="group relative flex items-center gap-3 w-full h-full text-left rounded-xl px-3.5 py-2.5 transition-colors disabled:cursor-default"
      style={{
        background: "var(--bg)",
        border: `1px solid ${ring}`,
        boxShadow: isActive
          ? "0 0 0 3px rgba(79,70,229,0.10)"
          : isDone
            ? "0 2px 6px rgba(15,23,42,0.04)"
            : "none",
      }}
      onMouseEnter={(e) => {
        if (!enabled) return;
        (e.currentTarget as HTMLElement).style.background = "var(--accent-soft)";
        (e.currentTarget as HTMLElement).style.boxShadow =
          "0 6px 18px rgba(79,70,229,0.14), 0 0 0 1px var(--accent)";
      }}
      onMouseLeave={(e) => {
        if (!enabled) return;
        (e.currentTarget as HTMLElement).style.background = "var(--bg)";
        (e.currentTarget as HTMLElement).style.boxShadow =
          "0 2px 6px rgba(15,23,42,0.04)";
      }}
    >
      <NodeBadge index={subtopic.index} status={subtopic.status} />

      <div className="min-w-0 flex-1">
        <div
          className="text-[0.88rem] font-semibold leading-tight truncate"
          style={{ color: titleColor }}
        >
          {subtopic.title}
        </div>
        <div
          className="text-[0.7rem] mt-0.5 line-clamp-2"
          style={{ color: "var(--muted)" }}
        >
          {subtopic.focus}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {subtopic.depth_improvement > 0 && (
          <span
            className="text-[0.6rem] font-mono px-2 py-0.5 rounded-full tabular-nums"
            style={{
              color: "var(--accent)",
              background: "var(--accent-soft)",
            }}
          >
            +{subtopic.depth_improvement}%
          </span>
        )}
        {enabled && (
          <svg
            className="opacity-50 group-hover:opacity-100 transition-opacity"
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: "var(--accent)" }}
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
        )}
      </div>
    </motion.button>
  );
}

function NodeBadge({
  index,
  status,
}: {
  index: number;
  status: "pending" | "active" | "done";
}) {
  const ring =
    status === "done" ? "var(--accent-2)"
      : status === "active" ? "var(--accent)"
      : "var(--border-strong)";
  const fg =
    status === "done" ? "var(--accent-2)"
      : status === "active" ? "var(--accent)"
      : "var(--muted)";
  const bg =
    status === "done" || status === "active" ? "var(--accent-soft)" : "transparent";

  return (
    <div className="relative shrink-0">
      {status === "active" && (
        <motion.div
          className="absolute inset-0 rounded-full"
          initial={{ scale: 1, opacity: 0.45 }}
          animate={{ scale: 1.85, opacity: 0 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
          style={{ boxShadow: "0 0 0 2px var(--accent)" }}
        />
      )}
      <div
        className="relative w-8 h-8 rounded-full flex items-center justify-center text-[0.72rem] font-mono font-semibold"
        style={{
          color: fg,
          background: bg,
          border: `1.5px solid ${ring}`,
        }}
      >
        {status === "done" ? (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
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
