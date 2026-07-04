"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, MousePointerClick } from "lucide-react";
import type {
  FlowNode,
  FlowNodeData,
  InputNodeData,
  PromptNodeData,
  LLMNodeData,
  ConditionNodeData,
} from "@/lib/flow-types";
import { FREE_MODELS } from "@/lib/flow-types";

interface NodeConfigPanelProps {
  node: FlowNode | null;
  onUpdate: (id: string, patch: Partial<FlowNodeData>) => void;
  onDelete: (id: string) => void;
}

export function NodeConfigPanel({
  node,
  onUpdate,
  onDelete,
}: NodeConfigPanelProps) {
  if (!node) {
    return (
      <aside className="w-72 shrink-0 border-l border-zinc-800/80 bg-zinc-950/60 backdrop-blur-sm flex flex-col items-center justify-center px-6 text-center">
        <MousePointerClick className="h-8 w-8 text-zinc-700 mb-3" />
        <div className="text-sm text-zinc-400 font-medium mb-1">
          No node selected
        </div>
        <p className="text-[11px] text-zinc-600 leading-relaxed">
          Click any node on the canvas to edit its configuration here.
        </p>
      </aside>
    );
  }

  // Key the inner editor by node id so it remounts cleanly when the user
  // switches nodes — avoids sync setState-in-effect.
  return (
    <NodeEditor
      key={node.id}
      node={node}
      onUpdate={onUpdate}
      onDelete={onDelete}
    />
  );
}

function NodeEditor({
  node,
  onUpdate,
  onDelete,
}: {
  node: FlowNode;
  onUpdate: (id: string, patch: Partial<FlowNodeData>) => void;
  onDelete: (id: string) => void;
}) {
  const data = node.data;

  // Initialize local text state from props (runs once per mount = once per node id).
  const [localLabel, setLocalLabel] = useState(data.label);
  const [localTemplate, setLocalTemplate] = useState(
    data.kind === "prompt" ? (data as PromptNodeData).template : ""
  );
  const [localInput, setLocalInput] = useState(
    data.kind === "input" ? (data as InputNodeData).inputValue : ""
  );
  const [localSystem, setLocalSystem] = useState(
    data.kind === "llm" ? (data as LLMNodeData).systemPrompt : ""
  );
  const [localContains, setLocalContains] = useState(
    data.kind === "condition" ? (data as ConditionNodeData).contains : ""
  );

  // Debounced sync of local text → global state.
  useDebouncedEffect(() => onUpdate(node.id, { label: localLabel }), 250, [
    localLabel,
  ]);
  useDebouncedEffect(() => {
    if (data.kind !== "prompt") return;
    onUpdate(node.id, { template: localTemplate } as Partial<PromptNodeData>);
  }, 250, [localTemplate]);
  useDebouncedEffect(() => {
    if (data.kind !== "input") return;
    onUpdate(node.id, { inputValue: localInput } as Partial<InputNodeData>);
  }, 250, [localInput]);
  useDebouncedEffect(() => {
    if (data.kind !== "llm") return;
    onUpdate(node.id, { systemPrompt: localSystem } as Partial<LLMNodeData>);
  }, 250, [localSystem]);
  useDebouncedEffect(() => {
    if (data.kind !== "condition") return;
    onUpdate(node.id, { contains: localContains } as Partial<ConditionNodeData>);
  }, 250, [localContains]);

  return (
    <aside className="w-72 shrink-0 border-l border-zinc-800/80 bg-zinc-950/60 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800/80 flex items-center justify-between">
        <div>
          <div className="text-[10px] font-mono font-semibold tracking-wider text-zinc-500 uppercase">
            {data.kind} node
          </div>
          <div className="text-sm font-semibold text-zinc-100">Configure</div>
        </div>
        <Button
          onClick={() => onDelete(node.id)}
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Label */}
        <div className="space-y-1.5">
          <Label
            htmlFor="label"
            className="text-[11px] font-mono uppercase tracking-wider text-zinc-400"
          >
            Label
          </Label>
          <Input
            id="label"
            value={localLabel}
            onChange={(e) => setLocalLabel(e.target.value)}
            className="h-8 bg-zinc-900 border-zinc-800 text-sm"
          />
        </div>

        {/* Per-kind editors */}
        {data.kind === "input" && (
          <div className="space-y-1.5">
            <Label
              htmlFor="inputValue"
              className="text-[11px] font-mono uppercase tracking-wider text-zinc-400"
            >
              Input Text
            </Label>
            <Textarea
              id="inputValue"
              value={localInput}
              onChange={(e) => setLocalInput(e.target.value)}
              placeholder="Type the text this node will pass downstream…"
              className="bg-zinc-900 border-zinc-800 text-sm min-h-[120px] resize-y"
            />
            <p className="text-[10px] text-zinc-600 leading-tight">
              This value is the starting point of your flow. Connect this
              node&apos;s output to a Prompt or LLM node.
            </p>
          </div>
        )}

        {data.kind === "prompt" && (
          <div className="space-y-1.5">
            <Label
              htmlFor="template"
              className="text-[11px] font-mono uppercase tracking-wider text-zinc-400"
            >
              Template
            </Label>
            <Textarea
              id="template"
              value={localTemplate}
              onChange={(e) => setLocalTemplate(e.target.value)}
              placeholder={"Summarize this:\n{{input}}"}
              className="bg-zinc-900 border-zinc-800 text-sm min-h-[140px] resize-y font-mono text-[12px]"
            />
            <p className="text-[10px] text-zinc-600 leading-tight">
              Use <code className="text-zinc-400 bg-zinc-900 px-1 rounded">{`{{nodeId}}`}</code> or
              <code className="text-zinc-400 bg-zinc-900 px-1 rounded ml-1">{`{{label}}`}</code> to
              inject upstream outputs.
            </p>
          </div>
        )}

        {data.kind === "llm" && (
          <>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                Model (Free)
              </Label>
              <Select
                value={(data as LLMNodeData).model}
                onValueChange={(v) =>
                  onUpdate(node.id, { model: v } as Partial<LLMNodeData>)
                }
              >
                <SelectTrigger className="h-8 bg-zinc-900 border-zinc-800 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800">
                  {FREE_MODELS.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-zinc-600 leading-tight">
                All models run locally in your browser. Smaller = faster first
                load.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                System Prompt
              </Label>
              <Textarea
                value={localSystem}
                onChange={(e) => setLocalSystem(e.target.value)}
                placeholder="You are a helpful assistant…"
                className="bg-zinc-900 border-zinc-800 text-xs min-h-[80px] resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Temperature
                </Label>
                <span className="text-[11px] font-mono text-emerald-300">
                  {(data as LLMNodeData).temperature.toFixed(2)}
                </span>
              </div>
              <Slider
                value={[(data as LLMNodeData).temperature]}
                onValueChange={([v]) =>
                  onUpdate(node.id, { temperature: v } as Partial<LLMNodeData>)
                }
                min={0}
                max={2}
                step={0.05}
              />
              <div className="flex justify-between text-[9px] text-zinc-600 font-mono">
                <span>precise</span>
                <span>creative</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Max Tokens
                </Label>
                <span className="text-[11px] font-mono text-emerald-300">
                  {(data as LLMNodeData).maxTokens}
                </span>
              </div>
              <Slider
                value={[(data as LLMNodeData).maxTokens]}
                onValueChange={([v]) =>
                  onUpdate(node.id, { maxTokens: v } as Partial<LLMNodeData>)
                }
                min={64}
                max={2048}
                step={64}
              />
            </div>
          </>
        )}

        {data.kind === "condition" && (
          <div className="space-y-1.5">
            <Label
              htmlFor="contains"
              className="text-[11px] font-mono uppercase tracking-wider text-zinc-400"
            >
              Match if output contains
            </Label>
            <Input
              id="contains"
              value={localContains}
              onChange={(e) => setLocalContains(e.target.value)}
              placeholder="e.g. yes"
              className="h-8 bg-zinc-900 border-zinc-800 text-sm"
            />
            <p className="text-[10px] text-zinc-600 leading-tight">
              If the upstream output contains this substring (case-insensitive),
              the node outputs{" "}
              <code className="text-emerald-300">TRUE</code>; otherwise
              <code className="text-rose-300 ml-1">FALSE</code>.
            </p>
          </div>
        )}

        {data.kind === "output" && (
          <div className="p-3 rounded-md bg-rose-500/5 border border-rose-500/20 text-[11px] text-zinc-400 leading-relaxed">
            The Output node displays the final result of your flow. Connect any
            upstream node to it. No configuration needed.
          </div>
        )}

        {/* Last output (read-only) */}
        {data.output ? (
          <div className="space-y-1.5">
            <Label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
              Last Output
            </Label>
            <div className="p-2 rounded-md bg-black/40 border border-white/5 text-[11px] text-zinc-300 font-mono break-words whitespace-pre-wrap max-h-48 overflow-y-auto">
              {data.output}
            </div>
          </div>
        ) : null}

        {data.error ? (
          <div className="p-2 rounded-md bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300 break-words">
            {data.error}
          </div>
        ) : null}
      </div>
    </aside>
  );
}

/** Tiny inline debounced-effect helper. */
function useDebouncedEffect(
  fn: () => void,
  ms: number,
  deps: React.DependencyList
) {
  useEffect(() => {
    const t = setTimeout(fn, ms);
    return () => clearTimeout(t);
  }, deps);
}
