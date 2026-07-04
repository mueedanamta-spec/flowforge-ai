"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Keyboard,
  FileText,
  Sparkles,
  Monitor,
  GitBranch,
  CircleCheck,
  Loader2,
  AlertTriangle,
  Circle,
} from "lucide-react";
import type {
  InputNodeData,
  PromptNodeData,
  LLMNodeData,
  OutputNodeData,
  ConditionNodeData,
  NodeStatus,
} from "@/lib/flow-types";

const STATUS_CONFIG: Record<
  NodeStatus,
  { icon: React.ReactNode; color: string }
> = {
  idle: { icon: <Circle className="h-3 w-3" />, color: "text-zinc-500" },
  running: {
    icon: <Loader2 className="h-3 w-3 animate-spin" />,
    color: "text-amber-400",
  },
  done: {
    icon: <CircleCheck className="h-3 w-3" />,
    color: "text-emerald-400",
  },
  error: {
    icon: <AlertTriangle className="h-3 w-3" />,
    color: "text-rose-400",
  },
};

const KIND_META: Record<
  string,
  {
    icon: React.ReactNode;
    gradient: string;
    ring: string;
    title: string;
    text: string;
  }
> = {
  input: {
    icon: <Keyboard className="h-3.5 w-3.5" />,
    gradient: "from-sky-500/15 via-sky-600/5 to-transparent",
    ring: "border-sky-500/40",
    text: "text-sky-300",
    title: "INPUT",
  },
  prompt: {
    icon: <FileText className="h-3.5 w-3.5" />,
    gradient: "from-violet-500/15 via-violet-600/5 to-transparent",
    ring: "border-violet-500/40",
    text: "text-violet-300",
    title: "PROMPT",
  },
  llm: {
    icon: <Sparkles className="h-3.5 w-3.5" />,
    gradient: "from-emerald-500/15 via-emerald-600/5 to-transparent",
    ring: "border-emerald-500/40",
    text: "text-emerald-300",
    title: "LLM",
  },
  condition: {
    icon: <GitBranch className="h-3.5 w-3.5" />,
    gradient: "from-amber-500/15 via-amber-600/5 to-transparent",
    ring: "border-amber-500/40",
    text: "text-amber-300",
    title: "CONDITION",
  },
  output: {
    icon: <Monitor className="h-3.5 w-3.5" />,
    gradient: "from-rose-500/15 via-rose-600/5 to-transparent",
    ring: "border-rose-500/40",
    text: "text-rose-300",
    title: "OUTPUT",
  },
};

function NodeShell({
  kind,
  label,
  status,
  hasTarget,
  hasSource,
  children,
}: {
  kind: string;
  label: string;
  status: NodeStatus;
  hasTarget: boolean;
  hasSource: boolean;
  children: React.ReactNode;
}) {
  const meta = KIND_META[kind];
  const statusCfg = STATUS_CONFIG[status];

  return (
    <div
      className={`flow-node-wrapper w-64 rounded-xl border ${meta.ring} bg-zinc-950/95 backdrop-blur-sm overflow-hidden shadow-lg shadow-black/40`}
    >
      {hasTarget && (
        <Handle
          type="target"
          position={Position.Left}
          className="!bg-zinc-400 !border-zinc-900"
        />
      )}

      {/* Header */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 bg-gradient-to-b ${meta.gradient} border-b border-white/5`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={meta.text}>{meta.icon}</span>
          <span className="text-[10px] font-mono font-semibold tracking-wider text-zinc-400">
            {meta.title}
          </span>
        </div>
        <div className={`flex items-center gap-1 ${statusCfg.color}`}>
          {statusCfg.icon}
        </div>
      </div>

      {/* Label + body */}
      <div className="px-3 py-2.5">
        <div className="text-sm font-medium text-zinc-100 truncate mb-1.5">
          {label}
        </div>
        {children}
      </div>

      {hasSource && (
        <Handle
          type="source"
          position={Position.Right}
          className="!bg-zinc-400 !border-zinc-900"
        />
      )}
    </div>
  );
}

function OutputPreview({ text }: { text?: string }) {
  if (!text) return null;
  const preview = text.length > 100 ? text.slice(0, 100) + "…" : text;
  return (
    <div className="mt-2 px-2 py-1.5 rounded-md bg-black/40 border border-white/5 text-[11px] text-zinc-400 font-mono break-words whitespace-pre-wrap">
      {preview}
    </div>
  );
}

export const InputNode = memo(function InputNode({
  data,
}: NodeProps & { data: InputNodeData }) {
  return (
    <NodeShell
      kind="input"
      label={data.label}
      status={data.status}
      hasTarget={false}
      hasSource
    >
      <div className="text-[11px] text-zinc-500">
        {data.inputValue
          ? `↳ ${data.inputValue.slice(0, 50)}${data.inputValue.length > 50 ? "…" : ""}`
          : "(no input yet)"}
      </div>
      <OutputPreview text={data.output} />
    </NodeShell>
  );
});

export const PromptNode = memo(function PromptNode({
  data,
}: NodeProps & { data: PromptNodeData }) {
  return (
    <NodeShell
      kind="prompt"
      label={data.label}
      status={data.status}
      hasTarget
      hasSource
    >
      <div className="text-[11px] text-zinc-500 font-mono break-words whitespace-pre-wrap line-clamp-3">
        {data.template || "(empty template)"}
      </div>
      <OutputPreview text={data.output} />
    </NodeShell>
  );
});

export const LLMNode = memo(function LLMNode({
  data,
}: NodeProps & { data: LLMNodeData }) {
  return (
    <NodeShell
      kind="llm"
      label={data.label}
      status={data.status}
      hasTarget
      hasSource
    >
      <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
        <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 truncate max-w-[140px]">
          {data.model.split("-").slice(0, 3).join("-")}
        </span>
        <span>T:{data.temperature.toFixed(1)}</span>
        <span>max:{data.maxTokens}</span>
      </div>
      <OutputPreview text={data.output} />
    </NodeShell>
  );
});

export const ConditionNode = memo(function ConditionNode({
  data,
}: NodeProps & { data: ConditionNodeData }) {
  return (
    <NodeShell
      kind="condition"
      label={data.label}
      status={data.status}
      hasTarget
      hasSource
    >
      <div className="text-[11px] text-zinc-500 font-mono">
        contains: <span className="text-amber-300">&quot;{data.contains || "…"}&quot;</span>
      </div>
      <OutputPreview text={data.output} />
    </NodeShell>
  );
});

export const OutputNode = memo(function OutputNode({
  data,
}: NodeProps & { data: OutputNodeData }) {
  return (
    <NodeShell
      kind="output"
      label={data.label}
      status={data.status}
      hasTarget
      hasSource={false}
    >
      {data.output ? (
        <div className="px-2 py-1.5 rounded-md bg-rose-500/5 border border-rose-500/20 text-[11px] text-zinc-300 font-mono break-words whitespace-pre-wrap max-h-24 overflow-y-auto">
          {data.output}
        </div>
      ) : (
        <div className="text-[11px] text-zinc-500">(awaiting input)</div>
      )}
    </NodeShell>
  );
});
