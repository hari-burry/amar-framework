export type Lang = "english" | "tamil" | "tanglish";

export type Theme = "light" | "dark";

export type TraceDot = "" | "done" | "warn";

export type AgentName =
  | "SYSTEM"
  | "Planner"
  | "Scrutinizer"
  | "Generator"
  | "Validator"
  | "Refiner";

export interface SubtopicPlan {
  index: number;
  title: string;
  focus: string;
}

export interface SubtopicResult extends SubtopicPlan {
  questions: string[];
  depth_improvement: number;
  depth_analysis: string;
  chapter?: string; // chapter markdown when complete
  status: "pending" | "active" | "done";
}

export type ResearchEvent =
  | { kind: "status"; ts: string; message: string }
  | { kind: "trace"; ts: string; agent: AgentName | string; event: string; dot?: TraceDot }
  | { kind: "plan"; ts: string; subtopics: SubtopicPlan[] }
  | { kind: "subtopic_start"; ts: string; index: number; title: string; focus: string; total: number }
  | {
      kind: "subtopic_end";
      ts: string;
      index: number;
      title: string;
      total: number;
      depth_improvement: number;
      depth_analysis: string;
      questions: string[];
      chapter: string;
    }
  | { kind: "agent_reset"; ts: string }
  | {
      kind: "done";
      ts: string;
      topic: string;
      result: string;
      subtopics: {
        index: number;
        title: string;
        focus: string;
        questions: string[];
        depth_improvement: number;
        depth_analysis: string;
      }[];
      total_depth_improvement: number;
      total_questions: number;
    }
  | { kind: "error"; ts: string; message: string };

export interface TraceEntry {
  ts: string;
  agent: string;
  event: string;
  dot: TraceDot;
}

export type AgentStatus = "idle" | "active" | "done";
