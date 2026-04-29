import { useState } from "react";
import { downloadMarkdown, downloadPdf } from "../lib/api";
import Icon from "./Icon";
import Timer from "./Timer";

interface Props {
  topic: string;
  markdown: string;
  startedAt: number | null;
  finishedAt: number | null;
  onOpenStats: () => void;
}

export default function ResultActions({
  topic,
  markdown,
  startedAt,
  finishedAt,
  onOpenStats,
}: Props) {
  const [pdfBusy, setPdfBusy] = useState(false);

  const onPdf = async () => {
    setPdfBusy(true);
    try {
      await downloadPdf(topic, markdown);
    } catch (err: any) {
      alert("PDF export failed: " + (err?.message ?? "unknown"));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap mb-4">
      <Timer startedAt={startedAt} finishedAt={finishedAt} />

      <div className="flex-1" />

      <ActionBtn onClick={onOpenStats} icon="chart">
        Stats for Nerds
      </ActionBtn>
      <ActionBtn onClick={() => downloadMarkdown(topic, markdown)} icon="fileText">
        Markdown
      </ActionBtn>
      <ActionBtn onClick={onPdf} disabled={pdfBusy} icon="filePdf" busy={pdfBusy}>
        {pdfBusy ? "Building PDF…" : "PDF"}
      </ActionBtn>
    </div>
  );
}

function ActionBtn({
  children,
  onClick,
  disabled,
  icon,
  busy,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  icon: "fileText" | "filePdf" | "chart";
  busy?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 text-[0.72rem] font-mono px-3 h-8 rounded-lg transition-colors disabled:opacity-50 tracking-wide"
      style={{
        color: "var(--text-soft)",
        border: "1px solid var(--border)",
        background: "var(--surface)",
      }}
      onMouseEnter={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLElement).style.color = "var(--accent)";
        (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.color = "var(--text-soft)";
        (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
      }}
    >
      <span className={busy ? "animate-spin" : ""}>
        {icon === "chart" ? (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 3v18h18" />
            <rect x="7"  y="11" width="3" height="6" rx="0.5" />
            <rect x="12" y="7"  width="3" height="10" rx="0.5" />
            <rect x="17" y="14" width="3" height="3"  rx="0.5" />
          </svg>
        ) : (
          <Icon name={busy ? "circle" : (icon as any)} size={13} />
        )}
      </span>
      {children}
    </button>
  );
}
