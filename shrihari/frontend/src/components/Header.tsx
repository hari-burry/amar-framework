import { Theme } from "../types";
import Icon from "./Icon";

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  onReset: () => void;
  hasResult: boolean;
}

export default function Header({ theme, onToggleTheme, onReset, hasResult }: Props) {
  return (
    <header
      className="flex items-center justify-between py-3 mb-6 sticky top-0 z-30 backdrop-blur-md"
      style={{
        background: "var(--bg-glass)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <div className="flex items-center gap-2.5">
        <Logo />
        <div>
          <div
            className="text-[0.92rem] font-semibold tracking-tight leading-tight"
            style={{ color: "var(--text)" }}
          >
            Deep Research
          </div>
          <div
            className="text-[0.62rem] font-mono tracking-[0.06em] leading-tight"
            style={{ color: "var(--muted)" }}
          >
            multi-agent · 3 deepening cycles
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {hasResult && (
          <button
            onClick={onReset}
            className="text-[0.7rem] font-mono px-3 h-8 rounded-lg transition-colors tracking-wide"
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
          >
            New research
          </button>
        )}
        <button
          onClick={onToggleTheme}
          className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
          style={{
            color: "var(--muted)",
            border: "1px solid var(--border)",
          }}
          title={theme === "light" ? "Switch to dark" : "Switch to light"}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--accent)";
            (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.color = "var(--muted)";
            (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
          }}
        >
          <Icon name={theme === "light" ? "moon" : "sun"} size={16} />
        </button>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <div
      className="w-9 h-9 rounded-xl flex items-center justify-center relative overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, var(--accent), var(--accent-2))",
        boxShadow: "0 2px 8px rgba(79,70,229,0.28)",
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
           stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <circle cx="12" cy="12" r="9" opacity="0.5" />
        <path d="M12 3v3" />
        <path d="M12 18v3" />
        <path d="M3 12h3" />
        <path d="M18 12h3" />
      </svg>
    </div>
  );
}
