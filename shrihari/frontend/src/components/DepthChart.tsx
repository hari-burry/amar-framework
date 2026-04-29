import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Title,
  Filler,
} from "chart.js";
import { SubtopicResult } from "../types";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Title,
  Filler
);

interface Props {
  subtopics: SubtopicResult[];
}

export default function DepthChart({ subtopics }: Props) {
  const completed = subtopics.filter((s) => s.status === "done");
  if (completed.length === 0) return null;

  const labels      = completed.map((s) => `Ch. ${s.index}`);
  const depthValues = completed.map((s) => s.depth_improvement);
  const qCounts     = completed.map((s) => s.questions.length);

  const cumulative: number[] = [];
  let running = 0;
  for (const v of depthValues) {
    running += v;
    cumulative.push(running);
  }

  const cumulData = {
    labels: ["Start", ...labels],
    datasets: [
      {
        data: [0, ...cumulative],
        backgroundColor: ["#e0e7ff", "#a5b4fc", "#818cf8", "#6366f1", "#4f46e5", "#4338ca", "#3730a3"],
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  };

  const perChapterData = {
    labels,
    datasets: [
      {
        type: "bar" as const,
        label: "Depth gain %",
        data: depthValues,
        backgroundColor: ["#c4b5fd", "#a78bfa", "#8b5cf6", "#7c3aed", "#6d28d9", "#5b21b6"],
        borderRadius: 6,
        borderSkipped: false,
        yAxisID: "yDepth",
      },
      {
        type: "line" as const,
        label: "Gaps resolved",
        data: qCounts,
        borderColor: "#6366f1",
        backgroundColor: "rgba(99,102,241,0.15)",
        pointBackgroundColor: "#6366f1",
        pointRadius: 4,
        tension: 0.35,
        fill: true,
        yAxisID: "yGaps",
      },
    ],
  };

  const tickColor = "#94a3b8";
  const grid      = "rgba(15,23,42,0.06)";

  const cumulOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: { label: (ctx: any) => `+${ctx.parsed.y}% cumulative` },
      },
    },
    scales: {
      x: { ticks: { color: tickColor, font: { size: 10 } }, grid: { color: grid } },
      y: {
        beginAtZero: true,
        ticks: { color: tickColor, font: { size: 10 }, callback: (v: any) => v + "%" },
        grid: { color: grid },
      },
    },
  };

  const perChapterOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top" as const,
        labels: { font: { size: 10 }, color: tickColor, boxWidth: 12 },
      },
    },
    scales: {
      x: { ticks: { color: tickColor, font: { size: 10 } }, grid: { color: grid } },
      yDepth: {
        type: "linear" as const,
        position: "left" as const,
        beginAtZero: true,
        ticks: { color: tickColor, font: { size: 10 }, callback: (v: any) => v + "%" },
        grid: { color: grid },
      },
      yGaps: {
        type: "linear" as const,
        position: "right" as const,
        beginAtZero: true,
        ticks: { color: tickColor, font: { size: 10 }, stepSize: 1 },
        grid: { display: false },
      },
    },
  };

  return (
    <div
      className="rounded-2xl p-5 mb-4"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
      <div
        className="text-[0.62rem] tracking-[0.22em] font-mono uppercase font-semibold mb-4 flex items-center gap-2"
        style={{ color: "var(--accent)" }}
      >
        <span className="w-1 h-3 rounded-sm" style={{ background: "var(--accent)" }} />
        Per-chapter Analytics
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {completed.map((s) => (
          <div
            key={s.index}
            className="flex-1 min-w-[110px] rounded-xl p-3 text-center"
            style={{
              background: "var(--accent-soft)",
              border: "1px solid var(--border)",
            }}
          >
            <div
              className="text-[0.55rem] font-mono uppercase tracking-[0.12em] truncate"
              style={{ color: "var(--accent-2)" }}
              title={s.title}
            >
              Ch. {s.index}
            </div>
            <div
              className="text-2xl font-bold leading-none mt-1"
              style={{ color: "var(--accent)" }}
            >
              +{s.depth_improvement}%
            </div>
            <div className="text-[0.55rem] mt-1" style={{ color: "var(--muted)" }}>
              {s.questions.length}{" "}
              {s.questions.length === 1 ? "gap" : "gaps"}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          className="rounded-xl p-3"
          style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
        >
          <div
            className="text-[0.55rem] font-mono uppercase tracking-[0.12em] mb-2"
            style={{ color: "var(--muted)" }}
          >
            Cumulative depth gain
          </div>
          <div className="h-[200px]">
            <Bar data={cumulData} options={cumulOpts} />
          </div>
        </div>
        <div
          className="rounded-xl p-3"
          style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
        >
          <div
            className="text-[0.55rem] font-mono uppercase tracking-[0.12em] mb-2"
            style={{ color: "var(--muted)" }}
          >
            Per-chapter gain vs gaps
          </div>
          <div className="h-[200px]">
            <Bar data={perChapterData as any} options={perChapterOpts as any} />
          </div>
        </div>
      </div>
    </div>
  );
}
