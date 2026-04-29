import { useEffect, useState } from "react";

interface Props {
  startedAt: number | null;
  finishedAt: number | null;
  /** "pill" = small accent pill (default). "compact" = inline text. */
  variant?: "pill" | "compact";
}

/**
 * Live elapsed-time display. Ticks every 250ms while running, freezes the
 * moment `finishedAt` is set.
 */
export default function Timer({ startedAt, finishedAt, variant = "pill" }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [startedAt, finishedAt]);

  if (!startedAt) return null;
  const end = finishedAt ?? now;
  const elapsed = Math.max(0, end - startedAt);
  const text = formatElapsed(elapsed);
  const running = !finishedAt;

  if (variant === "compact") {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-[0.7rem] font-mono tabular-nums tracking-wide"
        style={{ color: running ? "var(--accent)" : "var(--text-soft)" }}
      >
        <ClockIcon spinning={running} />
        {text}
      </span>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-2 px-3 h-8 rounded-full text-[0.7rem] font-mono tabular-nums tracking-wide"
      style={{
        background: running ? "var(--accent-soft)" : "var(--surface)",
        color: running ? "var(--accent)" : "var(--text-soft)",
        border: `1px solid ${running ? "var(--accent)" : "var(--border)"}`,
      }}
    >
      <ClockIcon spinning={running} />
      {running ? `Researching · ${text}` : `Generated in ${text}`}
    </div>
  );
}

function ClockIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={spinning ? "animate-spin" : ""}
      style={{ animationDuration: "2.4s" }}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2.5" />
    </svg>
  );
}

function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m > 0) return `${m}:${s.toString().padStart(2, "0")}`;
  // Below 60s, show one decimal of seconds for a smooth tick.
  const decisec = Math.floor((ms % 1000) / 100);
  return `${s}.${decisec}s`;
}
