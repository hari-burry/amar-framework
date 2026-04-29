import { motion } from "framer-motion";
import { AgentStatus } from "../types";
import Icon from "./Icon";

const AGENTS: { key: string; label: string; icon: React.ComponentProps<typeof Icon>["name"] }[] = [
  { key: "Planner",     label: "Planner",     icon: "compass" },
  { key: "Scrutinizer", label: "Scrutinizer", icon: "search" },
  { key: "Generator",   label: "Generator",   icon: "edit" },
  { key: "Validator",   label: "Validator",   icon: "ruler" },
  { key: "Refiner",     label: "Refiner",     icon: "sparkles" },
];

interface Props {
  agentStates: Record<string, AgentStatus>;
  currentSubtopic: number;
  totalSubtopics: number;
  currentTitle?: string;
}

export default function PipelineViz({
  agentStates,
  currentSubtopic,
  totalSubtopics,
  currentTitle,
}: Props) {
  return (
    <div
      className="rounded-2xl px-6 py-5 mb-5"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow)",
      }}
    >
      <div className="flex items-center justify-between mb-5 gap-4">
        <div
          className="text-[0.62rem] tracking-[0.22em] font-mono uppercase font-semibold flex items-center gap-2 shrink-0"
          style={{ color: "var(--accent)" }}
        >
          <span
            className="w-1 h-3 rounded-sm"
            style={{ background: "var(--accent)" }}
          />
          Pipeline
        </div>
        {currentSubtopic > 0 && totalSubtopics > 0 && (
          <div
            className="text-[0.62rem] tracking-[0.12em] font-mono uppercase truncate text-right"
            style={{ color: "var(--muted)" }}
          >
            Chapter{" "}
            <span style={{ color: "var(--text)" }}>
              {currentSubtopic}
            </span>{" "}
            / {totalSubtopics}
            {currentTitle && (
              <span style={{ color: "var(--text-soft)", marginLeft: 8 }}>
                · {currentTitle}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        {AGENTS.map((agent, i) => {
          const status = agentStates[agent.key] ?? "idle";
          return (
            <div key={agent.key} className="flex items-center flex-1 min-w-0">
              <AgentNode agent={agent} status={status} />
              {i < AGENTS.length - 1 && (
                <Connector status={agentStates[AGENTS[i + 1].key] ?? "idle"} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AgentNode({
  agent,
  status,
}: {
  agent: { key: string; label: string; icon: React.ComponentProps<typeof Icon>["name"] };
  status: AgentStatus;
}) {
  const ring =
    status === "active" ? "var(--accent)"
      : status === "done" ? "var(--accent-2)"
      : "var(--border-strong)";
  const bg =
    status === "active" ? "var(--accent-soft)"
      : status === "done" ? "var(--accent-soft)"
      : "var(--bg)";
  const fg =
    status === "active" ? "var(--accent)"
      : status === "done" ? "var(--accent-2)"
      : "var(--muted)";
  const labelColor =
    status === "idle" ? "var(--muted)" : "var(--text)";

  return (
    <div className="flex flex-col items-center gap-2 flex-1 min-w-[64px]">
      <div className="relative">
        {status === "active" && (
          <motion.div
            className="absolute inset-0 rounded-full"
            initial={{ scale: 1, opacity: 0.45 }}
            animate={{ scale: 1.45, opacity: 0 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
            style={{
              boxShadow: "0 0 0 2px var(--accent)",
            }}
          />
        )}
        <motion.div
          animate={status === "active" ? { y: [0, -1.5, 0] } : { y: 0 }}
          transition={{ duration: 1.6, repeat: status === "active" ? Infinity : 0 }}
          className="relative w-12 h-12 rounded-full flex items-center justify-center transition-colors"
          style={{
            border: `1.5px solid ${ring}`,
            background: bg,
            color: fg,
          }}
        >
          <Icon name={agent.icon} size={20} strokeWidth={1.6} />
          {status === "done" && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18 }}
              className="absolute -right-1 -bottom-1 w-4 h-4 rounded-full flex items-center justify-center"
              style={{ background: "var(--accent-2)", color: "var(--accent-text)" }}
            >
              <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12l5 5L20 7" />
              </svg>
            </motion.div>
          )}
        </motion.div>
      </div>
      <span
        className="text-[0.6rem] tracking-[0.06em] font-mono font-medium"
        style={{ color: labelColor }}
      >
        {agent.label}
      </span>
    </div>
  );
}

function Connector({ status }: { status: AgentStatus }) {
  const isActive = status === "active";
  const isDone   = status === "done";
  const baseColor = isDone ? "var(--accent-2)" : "var(--border-strong)";

  return (
    <div
      className="flex-1 h-px relative mx-1 sm:mx-2"
      style={{ background: baseColor }}
    >
      {isActive && (
        <motion.div
          className="absolute inset-0 h-px"
          initial={{ scaleX: 0, transformOrigin: "0% 50%" }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--accent) 50%, transparent)",
          }}
        />
      )}
    </div>
  );
}
