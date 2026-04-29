import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";

interface Props {
  role: "user" | "assistant";
  text: string;
}

export default function ChatBubble({ role, text }: Props) {
  const isUser = role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex w-full mb-4 ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[88%] rounded-2xl px-4 py-3 text-[0.95rem] leading-relaxed ${
          isUser ? "rounded-br-md" : "rounded-bl-md border"
        }`}
        style={{
          background: isUser ? "var(--user-bg)" : "var(--assistant-bg)",
          color: isUser ? "var(--user-text)" : "var(--text)",
          borderColor: isUser ? "transparent" : "var(--border)",
        }}
      >
        {isUser ? (
          <span className="whitespace-pre-wrap">{text}</span>
        ) : (
          <div className="md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
          </div>
        )}
      </div>
    </motion.div>
  );
}
