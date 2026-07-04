"use client";

import type {
  FlowNode,
  FlowEdge,
  ExecutionContext,
  InputNodeData,
  PromptNodeData,
  LLMNodeData,
  ConditionNodeData,
  OutputNodeData,
} from "./flow-types";
import { chat } from "./webllm-client";

/**
 * FlowForge AI — Execution engine.
 *
 * Strategy:
 * 1. Build adjacency list from edges (each edge: source -> target).
 * 2. Topologically sort nodes so upstream nodes run before downstream.
 * 3. For each node, gather inputs from upstream outputs, execute the
 *    node's logic, store result in context.
 * 4. Detect cycles / missing nodes — abort gracefully.
 *
 * The runner calls `onNodeStart` / `onNodeFinish` callbacks so the UI
 * can update node statuses live.
 */

export interface RunCallbacks {
  onNodeStart?: (nodeId: string) => void;
  onNodeFinish?: (
    nodeId: string,
    result: { output?: string; error?: string }
  ) => void;
  onLog?: (message: string, level?: "info" | "warn" | "error") => void;
}

/**
 * Resolve {{var}} placeholders in a template against the context.
 * Variables map to upstream node labels (sanitized) or node ids.
 */
function resolveTemplate(template: string, ctx: ExecutionContext): string {
  return template.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_match, key: string) => {
    const trimmed = key.trim();
    // Direct node id match wins first.
    if (ctx[trimmed] !== undefined) return ctx[trimmed];
    // Try matching by sanitized label (lowercase, no spaces).
    for (const [nodeId, value] of Object.entries(ctx)) {
      if (nodeId.toLowerCase().replace(/[^a-z0-9]/g, "") === trimmed.toLowerCase().replace(/[^a-z0-9]/g, "")) {
        return value;
      }
    }
    return _match; // leave placeholder if unresolved
  });
}

/**
 * Topological sort with cycle detection.
 */
function topoSort(nodes: FlowNode[], edges: FlowEdge[]): FlowNode[] | null {
  const ids = new Set(nodes.map((n) => n.id));
  const adj = new Map<string, string[]>();
  const inDeg = new Map<string, number>();
  for (const n of nodes) {
    adj.set(n.id, []);
    inDeg.set(n.id, 0);
  }
  for (const e of edges) {
    if (!ids.has(e.source) || !ids.has(e.target)) continue;
    adj.get(e.source)!.push(e.target);
    inDeg.set(e.target, (inDeg.get(e.target) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDeg.entries()) {
    if (deg === 0) queue.push(id);
  }

  const sorted: FlowNode[] = [];
  const idToNode = new Map(nodes.map((n) => [n.id, n]));
  while (queue.length) {
    const id = queue.shift()!;
    sorted.push(idToNode.get(id)!);
    for (const next of adj.get(id) ?? []) {
      inDeg.set(next, (inDeg.get(next) ?? 0) - 1);
      if (inDeg.get(next) === 0) queue.push(next);
    }
  }

  if (sorted.length !== nodes.length) return null; // cycle
  return sorted;
}

/**
 * Find input text from upstream nodes for a given node id.
 */
function gatherUpstreamOutput(
  nodeId: string,
  edges: FlowEdge[],
  ctx: ExecutionContext
): string {
  const upstreamIds = edges
    .filter((e) => e.target === nodeId)
    .map((e) => e.source);
  return upstreamIds
    .map((id) => ctx[id] ?? "")
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Execute a single node, given upstream output + global context.
 */
async function executeNode(
  node: FlowNode,
  upstream: string,
  ctx: ExecutionContext,
  callbacks: RunCallbacks
): Promise<string> {
  const data = node.data;

  switch (data.kind) {
    case "input": {
      const d = data as InputNodeData;
      const val = d.inputValue || "";
      callbacks.onLog?.(`[Input: ${d.label}] → ${val.slice(0, 80)}${val.length > 80 ? "…" : ""}`);
      return val;
    }

    case "prompt": {
      const d = data as PromptNodeData;
      const resolved = resolveTemplate(d.template, ctx);
      // If template references {{input}} implicitly and upstream exists, prepend.
      const finalText = upstream && !d.template.includes("{{")
        ? `${upstream}\n\n${resolved}`
        : resolved;
      callbacks.onLog?.(`[Prompt: ${d.label}] resolved ${finalText.length} chars`);
      return finalText;
    }

    case "llm": {
      const d = data as LLMNodeData;
      const userMessage = upstream || "Hello";
      callbacks.onLog?.(`[LLM: ${d.label}] calling ${d.model}…`);
      let streamed = "";
      const result = await chat(
        d.model,
        userMessage,
        {
          temperature: d.temperature,
          maxTokens: d.maxTokens,
          systemPrompt: d.systemPrompt,
        },
        (chunk) => {
          streamed += chunk;
          callbacks.onNodeFinish?.(node.id, { output: streamed });
        }
      );
      callbacks.onLog?.(`[LLM: ${d.label}] → ${result.slice(0, 80)}${result.length > 80 ? "…" : ""}`);
      return result;
    }

    case "condition": {
      const d = data as ConditionNodeData;
      const haystack = upstream.toLowerCase();
      const needle = d.contains.toLowerCase();
      const matched = needle ? haystack.includes(needle) : true;
      const verdict = matched ? "TRUE" : "FALSE";
      callbacks.onLog?.(`[Condition: ${d.label}] contains "${d.contains}" → ${verdict}`);
      return verdict;
    }

    case "output": {
      const _d = data as OutputNodeData;
      callbacks.onLog?.(`[Output: ${node.data.label}] ${upstream.slice(0, 120)}${upstream.length > 120 ? "…" : ""}`);
      return upstream;
    }

    default:
      return "";
  }
}

/**
 * Run the entire flow. Returns the final output of every node.
 */
export async function runFlow(
  nodes: FlowNode[],
  edges: FlowEdge[],
  callbacks: RunCallbacks = {}
): Promise<ExecutionContext> {
  if (nodes.length === 0) {
    callbacks.onLog?.("No nodes to run.", "warn");
    return {};
  }

  const ordered = topoSort(nodes, edges);
  if (!ordered) {
    callbacks.onLog?.("Cycle detected — flow contains a loop. Aborting.", "error");
    return {};
  }

  callbacks.onLog?.(`Starting flow execution (${ordered.length} nodes).`);

  const ctx: ExecutionContext = {};

  for (const node of ordered) {
    callbacks.onNodeStart?.(node.id);
    const upstream = gatherUpstreamOutput(node.id, edges, ctx);
    try {
      const out = await executeNode(node, upstream, ctx, callbacks);
      ctx[node.id] = out;
      callbacks.onNodeFinish?.(node.id, { output: out });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      ctx[node.id] = "";
      callbacks.onNodeFinish?.(node.id, { error: msg });
      callbacks.onLog?.(`Error in node "${node.data.label}": ${msg}`, "error");
      break;
    }
  }

  callbacks.onLog?.("Flow execution finished.");
  return ctx;
}
