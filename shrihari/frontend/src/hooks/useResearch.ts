import { useCallback, useEffect, useRef, useState } from "react";
import {
  AgentName,
  AgentStatus,
  Lang,
  ResearchEvent,
  SubtopicResult,
  TraceEntry,
} from "../types";
import { researchEventSourceUrl } from "../lib/api";

const AGENT_ORDER: AgentName[] = [
  "Planner",
  "Scrutinizer",
  "Generator",
  "Validator",
  "Refiner",
];

const idleAgents = (): Record<string, AgentStatus> =>
  Object.fromEntries(AGENT_ORDER.map((a) => [a, "idle" as AgentStatus]));

export interface ResearchState {
  isRunning: boolean;
  topic: string;
  status: string;
  trace: TraceEntry[];
  subtopics: SubtopicResult[];
  currentSubtopicIndex: number; // 1-based; 0 if not started
  totalSubtopics: number;
  agentStates: Record<string, AgentStatus>;
  result: string | null;
  totalDepth: number;
  totalQuestions: number;
  error: string | null;
  startedAt: number | null;   // epoch ms
  finishedAt: number | null;  // epoch ms
}

const initialState: ResearchState = {
  isRunning: false,
  topic: "",
  status: "",
  trace: [],
  subtopics: [],
  currentSubtopicIndex: 0,
  totalSubtopics: 0,
  agentStates: idleAgents(),
  result: null,
  totalDepth: 0,
  totalQuestions: 0,
  error: null,
  startedAt: null,
  finishedAt: null,
};

export function useResearch() {
  const [state, setState] = useState<ResearchState>(initialState);
  const sourceRef = useRef<EventSource | null>(null);

  const reset = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.close();
      sourceRef.current = null;
    }
    setState(initialState);
  }, []);

  const start = useCallback((topic: string, lang: Lang) => {
    if (sourceRef.current) sourceRef.current.close();

    setState({
      ...initialState,
      isRunning: true,
      topic,
      status: "Connecting…",
      startedAt: Date.now(),
      finishedAt: null,
    });

    const es = new EventSource(researchEventSourceUrl(topic, lang));
    sourceRef.current = es;

    const handle = (raw: MessageEvent) => {
      let evt: ResearchEvent;
      try {
        evt = JSON.parse(raw.data) as ResearchEvent;
      } catch {
        return;
      }
      setState((prev) => applyEvent(prev, evt, () => es.close()));
    };

    [
      "status",
      "trace",
      "plan",
      "subtopic_start",
      "subtopic_end",
      "agent_reset",
      "done",
      "error",
    ].forEach((kind) => es.addEventListener(kind, handle));

    es.onerror = () => {
      setState((prev) => {
        if (!prev.isRunning) return prev;
        return { ...prev, error: prev.error ?? "Connection lost.", isRunning: false };
      });
      es.close();
    };
  }, []);

  useEffect(() => () => {
    if (sourceRef.current) sourceRef.current.close();
  }, []);

  return { state, start, reset };
}

function applyEvent(
  prev: ResearchState,
  evt: ResearchEvent,
  closeStream: () => void
): ResearchState {
  switch (evt.kind) {
    case "status":
      return { ...prev, status: evt.message };

    case "trace": {
      const trace = [
        ...prev.trace,
        { ts: evt.ts, agent: evt.agent, event: evt.event, dot: evt.dot ?? "" },
      ];
      const agentStates = { ...prev.agentStates };
      if (AGENT_ORDER.includes(evt.agent as AgentName)) {
        agentStates[evt.agent] = evt.dot === "done" ? "done" : "active";
      }
      return { ...prev, trace, agentStates };
    }

    case "plan": {
      const subtopics: SubtopicResult[] = evt.subtopics.map((s) => ({
        ...s,
        questions: [],
        depth_improvement: 0,
        depth_analysis: "",
        status: "pending",
      }));
      return {
        ...prev,
        subtopics,
        totalSubtopics: subtopics.length,
      };
    }

    case "subtopic_start": {
      const subtopics = prev.subtopics.map((s) =>
        s.index === evt.index ? { ...s, status: "active" as const } : s
      );
      return {
        ...prev,
        currentSubtopicIndex: evt.index,
        totalSubtopics: evt.total,
        subtopics,
      };
    }

    case "subtopic_end": {
      const subtopics = prev.subtopics.map((s) =>
        s.index === evt.index
          ? {
              ...s,
              questions: evt.questions,
              depth_improvement: evt.depth_improvement,
              depth_analysis: evt.depth_analysis,
              chapter: evt.chapter,
              status: "done" as const,
            }
          : s
      );
      return { ...prev, subtopics };
    }

    case "agent_reset":
      return { ...prev, agentStates: idleAgents() };

    case "done":
      closeStream();
      return {
        ...prev,
        result: evt.result,
        totalDepth: evt.total_depth_improvement,
        totalQuestions: evt.total_questions,
        status: "",
        isRunning: false,
        finishedAt: Date.now(),
        agentStates: Object.fromEntries(
          AGENT_ORDER.map((a) => [a, "done" as AgentStatus])
        ),
      };

    case "error":
      closeStream();
      return {
        ...prev,
        error: evt.message,
        isRunning: false,
        finishedAt: Date.now(),
      };

    default:
      return prev;
  }
}
