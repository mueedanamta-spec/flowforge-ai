"use client";

import type { FlowNode, FlowEdge } from "./flow-types";
import { makeNodeData } from "./node-factory";

/**
 * Starter flow shown on first visit:
 *
 *   [Input]  →  [Prompt]  →  [LLM]  →  [Output]
 *
 * Demonstrates the four core node types in a typical chain.
 */
export function createStarterFlow(): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const input: FlowNode = {
    id: "starter_input",
    type: "input",
    position: { x: 80, y: 240 },
    data: {
      ...makeNodeData("input", "User Question"),
      inputValue: "What is the capital of France?",
    },
  };

  const prompt: FlowNode = {
    id: "starter_prompt",
    type: "prompt",
    position: { x: 420, y: 240 },
    data: {
      ...makeNodeData("prompt", "Format Prompt"),
      template:
        "Answer the following question in one short sentence.\n\nQuestion: {{starter_input}}",
    },
  };

  const llm: FlowNode = {
    id: "starter_llm",
    type: "llm",
    position: { x: 760, y: 240 },
    data: {
      ...makeNodeData("llm", "AI Answer"),
      model: "Llama-3.2-1B-Instruct-q4f32_1-MLC",
      temperature: 0.3,
      maxTokens: 128,
      systemPrompt: "You are a concise assistant. Answer in one sentence.",
    },
  };

  const output: FlowNode = {
    id: "starter_output",
    type: "output",
    position: { x: 1100, y: 240 },
    data: { ...makeNodeData("output", "Final Answer") },
  };

  const edges: FlowEdge[] = [
    {
      id: "e_input_prompt",
      source: "starter_input",
      target: "starter_prompt",
      animated: true,
      style: { stroke: "#10b981", strokeWidth: 2 },
    },
    {
      id: "e_prompt_llm",
      source: "starter_prompt",
      target: "starter_llm",
      animated: true,
      style: { stroke: "#10b981", strokeWidth: 2 },
    },
    {
      id: "e_llm_output",
      source: "starter_llm",
      target: "starter_output",
      animated: true,
      style: { stroke: "#10b981", strokeWidth: 2 },
    },
  ];

  return { nodes: [input, prompt, llm, output], edges };
}
