"use client";

import type { CreateMLCEngine } from "@mlc-ai/web-llm";

/**
 * WebLLM singleton manager.
 *
 * WebLLM runs LLMs entirely inside the browser using WebGPU — 100% free,
 * no API keys, no server-side calls. We use dynamic import so the heavy
 * WebLLM lib only loads when the user actually runs a flow.
 *
 * The engine is cached by model id so switching flows doesn't reload.
 */

type ProgressReporter = (report: {
  progress: number;
  text: string;
  timeElapsed: number;
}) => void;

interface LoadedEngine {
  engine: Awaited<ReturnType<typeof CreateMLCEngine>>;
  modelId: string;
}

let currentEngine: LoadedEngine | null = null;
let loadingPromise: Promise<LoadedEngine> | null = null;

/**
 * Load (or return cached) WebLLM engine for the given model id.
 * Calls onProgress with download/init progress (0..1).
 */
export async function getEngine(
  modelId: string,
  onProgress?: ProgressReporter
): Promise<LoadedEngine> {
  if (currentEngine && currentEngine.modelId === modelId) {
    return currentEngine;
  }

  // If a different model is loading, await it then re-check.
  if (loadingPromise) {
    await loadingPromise.catch(() => null);
  }

  if (currentEngine && currentEngine.modelId === modelId) {
    return currentEngine;
  }

  // Unload previous engine first to free GPU memory.
  if (currentEngine) {
    try {
      await currentEngine.engine.unload();
    } catch {
      /* ignore */
    }
    currentEngine = null;
  }

  loadingPromise = (async () => {
    // Dynamic import keeps WebLLM out of the initial bundle.
    const webllm = await import("@mlc-ai/web-llm");

    const engine = await webllm.CreateMLCEngine(modelId, {
      initProgressCallback: (report: ProgressReport) => {
        onProgress?.({
          progress: report.progress,
          text: report.text,
          timeElapsed: report.timeElapsed,
        });
      },
    });

    currentEngine = { engine, modelId };
    return currentEngine;
  })();

  try {
    return await loadingPromise;
  } finally {
    loadingPromise = null;
  }
}

interface ProgressReport {
  progress: number;
  text: string;
  timeElapsed: number;
}

export interface ChatOptions {
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

/**
 * Run a single chat completion against the (cached) engine.
 */
export async function chat(
  modelId: string,
  userMessage: string,
  opts: ChatOptions = {},
  onProgress?: (chunk: string) => void
): Promise<string> {
  const { engine } = await getEngine(modelId);

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [];
  if (opts.systemPrompt && opts.systemPrompt.trim()) {
    messages.push({ role: "system", content: opts.systemPrompt });
  }
  messages.push({ role: "user", content: userMessage });

  const stream = await engine.chat.completions.create({
    messages,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.maxTokens ?? 512,
    stream: true,
  });

  let full = "";
  for await (const chunk of stream) {
    const delta = chunk.choices?.[0]?.delta?.content ?? "";
    if (delta) {
      full += delta;
      onProgress?.(delta);
    }
  }

  return full;
}

/**
 * Quick feature-detect: returns true if the browser exposes WebGPU
 * (required by WebLLM).
 */
export function isWebGPUAvailable(): boolean {
  if (typeof navigator === "undefined") return false;
  return "gpu" in navigator;
}

/**
 * Unload the current engine (frees GPU memory).
 */
export async function unloadEngine(): Promise<void> {
  if (currentEngine) {
    try {
      await currentEngine.engine.unload();
    } catch {
      /* ignore */
    }
    currentEngine = null;
  }
}
