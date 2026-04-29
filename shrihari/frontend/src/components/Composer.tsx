import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Lang } from "../types";
import { extractTopicFromImage, transcribeAudio } from "../lib/api";
import Icon from "./Icon";

interface Props {
  lang: Lang;
  onLangChange: (l: Lang) => void;
  onSubmit: (topic: string) => void;
  disabled?: boolean;
}

export default function Composer({ lang, onLangChange, onSubmit, disabled }: Props) {
  const [text, setText] = useState("");
  const [busyImage, setBusyImage] = useState(false);
  const [busyAudio, setBusyAudio] = useState(false);
  const fileImageRef = useRef<HTMLInputElement>(null);
  const fileAudioRef = useRef<HTMLInputElement>(null);

  const submit = (override?: string) => {
    const t = (override ?? text).trim();
    if (!t || disabled) return;
    onSubmit(t);
    setText("");
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyImage(true);
    try {
      const topic = await extractTopicFromImage(file, text, lang);
      submit(topic);
    } catch (err: any) {
      alert("Image extraction failed: " + (err?.message ?? "unknown"));
    } finally {
      setBusyImage(false);
      if (fileImageRef.current) fileImageRef.current.value = "";
    }
  };

  const handleAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyAudio(true);
    try {
      const transcript = await transcribeAudio(file);
      setText(transcript);
    } catch (err: any) {
      alert("Transcription failed: " + (err?.message ?? "unknown"));
    } finally {
      setBusyAudio(false);
      if (fileAudioRef.current) fileAudioRef.current.value = "";
    }
  };

  return (
    <motion.div
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="fixed bottom-6 left-6 right-6 z-50 max-w-[920px] mx-auto"
    >
      <div
        className="rounded-[28px] px-5 py-3 backdrop-blur-md"
        style={{
          background: "var(--bg-glass)",
          border: "1px solid var(--border)",
          boxShadow:
            "0 12px 40px rgba(15,23,42,0.10), 0 2px 6px rgba(15,23,42,0.04), inset 0 1px 0 rgba(255,255,255,0.5)",
        }}
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={
            disabled ? "Researching…" : "Ask about any topic to research deeply…"
          }
          disabled={disabled}
          className="w-full bg-transparent border-none outline-none text-[1.05rem] py-2 placeholder:font-light"
          style={{ color: "var(--text)", fontFamily: "Inter, sans-serif" }}
        />

        <div className="flex items-center gap-1 mt-1">
          <IconBtn
            title="Attach image"
            onClick={() => fileImageRef.current?.click()}
            disabled={disabled || busyImage}
            spinning={busyImage}
          >
            <Icon name="paperclip" size={17} />
          </IconBtn>
          <input
            ref={fileImageRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleImage}
          />

          <IconBtn
            title="Attach audio"
            onClick={() => fileAudioRef.current?.click()}
            disabled={disabled || busyAudio}
            spinning={busyAudio}
          >
            <Icon name="mic" size={17} />
          </IconBtn>
          <input
            ref={fileAudioRef}
            type="file"
            accept="audio/*"
            hidden
            onChange={handleAudio}
          />

          <div className="w-px h-5 mx-2" style={{ background: "var(--border)" }} />

          <LangPill active={lang === "english"} onClick={() => onLangChange("english")}>
            EN
          </LangPill>
          <LangPill active={lang === "tamil"} onClick={() => onLangChange("tamil")}>
            TA
          </LangPill>
          <LangPill active={lang === "tanglish"} onClick={() => onLangChange("tanglish")}>
            TG
          </LangPill>

          <div className="flex-1" />

          <motion.button
            whileTap={{ scale: 0.94 }}
            whileHover={!disabled && text.trim() ? { scale: 1.04 } : {}}
            onClick={() => submit()}
            disabled={disabled || !text.trim()}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-opacity disabled:opacity-30"
            style={{
              background: "var(--accent)",
              color: "var(--accent-text)",
              boxShadow: "0 4px 14px rgba(79,70,229,0.32)",
            }}
            title="Send"
          >
            <Icon name="arrowRight" size={18} strokeWidth={2.2} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

function IconBtn({
  children,
  title,
  onClick,
  disabled,
  spinning,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  spinning?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors disabled:opacity-40"
      style={{ color: "var(--muted)" }}
      onMouseEnter={(e) => {
        if (disabled) return;
        (e.currentTarget as HTMLElement).style.background = "var(--accent-soft)";
        (e.currentTarget as HTMLElement).style.color = "var(--accent)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.background = "transparent";
        (e.currentTarget as HTMLElement).style.color = "var(--muted)";
      }}
    >
      <span className={spinning ? "animate-spin" : ""}>{children}</span>
    </button>
  );
}

function LangPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="px-2.5 h-8 rounded-lg text-[0.7rem] font-mono font-medium tracking-wider transition-colors"
      style={{
        background: active ? "var(--accent-soft)" : "transparent",
        color: active ? "var(--accent)" : "var(--muted)",
        border: active ? "1px solid var(--accent)" : "1px solid transparent",
      }}
    >
      {children}
    </button>
  );
}
