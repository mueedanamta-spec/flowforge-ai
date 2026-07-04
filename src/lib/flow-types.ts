import type { Node, Edge } from "@xyflow/react";

/**
 * FlowForge AI — Type definitions
 *
 * All node "data" payloads extend BaseNodeData so we can uniformly render
 * the custom node shell (header, status, body slot) and persist them to
 * localStorage without serialization headaches.
 */

export type NodeKind = "input" | "prompt" | "llm" | "output" | "condition";

export type NodeStatus = "idle" | "running" | "done" | "error";

export interface BaseNodeData {
  kind: NodeKind;
  label: string;
  status: NodeStatus;
  /** Last computed output for this node (string). */
  output?: string;
  /** Error message if status === "error". */
  error?: string;
  [key: string]: unknown;
}

export interface InputNodeData extends BaseNodeData {
  kind: "input";
  inputValue: string;
  inputType: "text" | "textarea";
}

export interface PromptNodeData extends BaseNodeData {
  kind: "prompt";
  /** Template supports {{variable}} placeholders resolved from upstream outputs. */
  template: string;
}

export interface LLMNodeData extends BaseNodeData {
  kind: "llm";
  /** Model id used by WebLLM. */
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
}

export interface OutputNodeData extends BaseNodeData {
  kind: "output";
}

export interface ConditionNodeData extends BaseNodeData {
  kind: "condition";
  /** Substring to search for in upstream output. Case-insensitive. */
  contains: string;
}

export type FlowNodeData =
  | InputNodeData
  | PromptNodeData
  | LLMNodeData
  | OutputNodeData
  | ConditionNodeData;

export type FlowNode = Node<FlowNodeData>;
export type FlowEdge = Edge;

export interface FlowSnapshot {
  version: 1;
  nodes: FlowNode[];
  edges: FlowEdge[];
  savedAt: string;
}

/** Map of node id → computed output string, used by the execution engine. */
export type ExecutionContext = Record<string, string>;

/** Available free WebLLM models (small enough to load in-browser). */
export const FREE_MODELS = [
  {
    id: "Llama-3.2-1B-Instruct-q4f32_1-MLC",
    label: "Llama 3.2 1B (fastest, ~600MB)",
    size: "small",
  },
  {
    id: "Llama-3.2-3B-Instruct-q4f32_1-MLC",
    label: "Llama 3.2 3B (balanced, ~1.8GB)",
    size: "medium",
  },
  {
    id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
    label: "Qwen 2.5 0.5B (tiny, ~400MB)",
    size: "tiny",
  },
  {
    id: "Phi-3.5-mini-instruct-q4f16_1-MLC",
    label: "Phi 3.5 Mini (smart, ~2.2GB)",
    size: "medium",
  },
  {
    id: "gemma-2-2b-it-q4f16_1-MLC",
    label: "Gemma 2 2B (balanced, ~1.4GB)",
    size: "medium",
  },
] as const;

export const DEFAULT_MODEL = FREE_MODELS[0].id;
