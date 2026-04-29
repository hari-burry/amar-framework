import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";

interface Props {
  topic: string;
  markdown: string;
}

/**
 * Full-width "research artifact" panel — replaces the chat-bubble look on the
 * left side of the split when the run is complete. Shows the topic as a
 * polished header, then the chaptered markdown beneath.
 */
export default function AnswerPanel({ topic, markdown }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: "var(--bg)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-md)",
      }}
    >
      {/* Banner */}
      <div
        className="px-7 py-5 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, var(--accent-soft) 0%, transparent 70%)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          className="absolute top-0 left-0 right-0 h-[3px]"
          style={{
            background:
              "linear-gradient(90deg, var(--accent), var(--accent-2))",
          }}
        />
        <div
          className="text-[0.6rem] tracking-[0.22em] font-mono uppercase font-semibold mb-1"
          style={{ color: "var(--accent)" }}
        >
          Research Artifact
        </div>
        <h2
          className="text-[1.5rem] font-display font-bold leading-tight tracking-tight"
          style={{ color: "var(--text)", letterSpacing: "-0.02em" }}
        >
          {topic}
        </h2>
      </div>

      {/* Body — chaptered markdown */}
      <div className="px-7 py-6 md">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
      </div>
    </motion.div>
  );
}
