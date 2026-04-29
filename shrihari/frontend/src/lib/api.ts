/**
 * Thin API client. In dev, Vite proxies `/api/*` → `http://127.0.0.1:8000/*`.
 * In production you can either keep the proxy (e.g. via nginx) or set
 * VITE_API_BASE to an absolute URL.
 */

export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";

export async function transcribeAudio(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${API_BASE}/transcribe`, { method: "POST", body: fd });
  if (!res.ok) throw new Error(`Transcribe failed: ${res.status}`);
  const data = await res.json();
  return data.transcript as string;
}

export async function extractTopicFromImage(file: File, hint = "", lang = "english"): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("hint", hint);
  fd.append("lang", lang);
  const res = await fetch(`${API_BASE}/extract-topic`, { method: "POST", body: fd });
  if (!res.ok) throw new Error(`Extract-topic failed: ${res.status}`);
  const data = await res.json();
  return data.topic as string;
}

export async function downloadPdf(topic: string, markdown: string): Promise<void> {
  const res = await fetch(`${API_BASE}/export-pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic, markdown }),
  });
  if (!res.ok) throw new Error(`PDF export failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safe = topic.slice(0, 40).replace(/[^a-zA-Z0-9]+/g, "_") || "research";
  a.download = `${safe}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadMarkdown(topic: string, markdown: string): void {
  const blob = new Blob([`# ${topic}\n\n${markdown}`], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safe = topic.slice(0, 40).replace(/[^a-zA-Z0-9]+/g, "_") || "research";
  a.download = `${safe}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function researchEventSourceUrl(topic: string, lang: string): string {
  const params = new URLSearchParams({ topic, lang });
  return `${API_BASE}/research?${params.toString()}`;
}
