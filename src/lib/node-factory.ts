"use client";

import type { FlowNode, NodeKind, FlowNodeData } from "./flow-types";
import { DEFAULT_MODEL } from "./flow-types";

let idCounter = 0;
export function genId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

/**
 * Default data factory for each node kind.
 */
export function makeNodeData(kind: NodeKind, label?: string): FlowNodeData {
  const base = {
    status: "idle" as const,
    output: "",
    error: "",
  };

  switch (kind) {
    case "input":
      return {
        ...base,
        kind: "input",
        label: label ?? "Input",
        inputValue: "",
        inputType: "textarea",
      };
    case "prompt":
      return {
        ...base,
        kind: "prompt",
        label: label ?? "Prompt Template",
        template: "Summarize the following text:\n\n{{input}}",
      };
    case "llm":
      return {
        ...base,
        kind: "llm",
        label: label ?? "LLM",
        model: DEFAULT_MODEL,
        temperature: 0.7,
        maxTokens: 512,
        systemPrompt: "You are a helpful assistant. Answer concisely.",
      };
    case "output":
      return {
        ...base,
        kind: "output",
        label: label ?? "Output",
      };
    case "condition":
      return {
        ...base,
        kind: "condition",
        label: label ?? "Condition",
        contains: "",
      };
  }
}

/**
 * Create a new flow node at the given position.
 */
export function createNode(
  kind: NodeKind,
  position: { x: number; y: number },
  label?: string
): FlowNode {
  const data = makeNodeData(kind, label);
  return {
    id: genId(kind),
    type: kind, // maps to the registered React Flow node type
    position,
    data,
  };
}

/**
 * Node catalog shown in the sidebar.
 */
export const NODE_CATALOG: Array<{
  kind: NodeKind;
  name: string;
  description: string;
  icon: string;
  accent: string; // tailwind gradient classes
}> = [
  {
    kind: "input",
    name: "Input",
    description: "User-provided text input",
    icon: "Keyboard",
    accent: "from-sky-500/20 to-sky-600/5 text-sky-300 border-sky-500/30",
  },
  {
    kind: "prompt",
    name: "Prompt Template",
    description: "Templated text with {{variables}}",
    icon: "FileText",
    accent: "from-violet-500/20 to-violet-600/5 text-violet-300 border-violet-500/30",
  },
  {
    kind: "llm",
    name: "LLM",
    description: "Browser-based AI model (WebLLM)",
    icon: "Sparkles",
    accent: "from-emerald-500/20 to-emerald-600/5 text-emerald-300 border-emerald-500/30",
  },
  {
    kind: "condition",
    name: "Condition",
    description: "Branch flow on substring match",
    icon: "GitBranch",
    accent: "from-amber-500/20 to-amber-600/5 text-amber-300 border-amber-500/30",
  },
  {
    kind: "output",
    name: "Output",
    description: "Final result display",
    icon: "Monitor",
    accent: "from-rose-500/20 to-rose-600/5 text-rose-300 border-rose-500/30",
  },
];
