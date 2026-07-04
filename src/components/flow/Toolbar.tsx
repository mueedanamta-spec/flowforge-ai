"use client";

import {
  Play,
  Square,
  Save,
  FolderOpen,
  Download,
  Trash2,
  Loader2,
  CircleCheck,
  AlertTriangle,
  Github,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ToolbarProps {
  isRunning: boolean;
  isModelLoading: boolean;
  loadProgress: number;
  loadText: string;
  webgpuAvailable: boolean;
  nodeCount: number;
  onRun: () => void;
  onStop: () => void;
  onSave: () => void;
  onLoad: () => void;
  onExport: () => void;
  onClear: () => void;
}

export function Toolbar({
  isRunning,
  isModelLoading,
  loadProgress,
  loadText,
  webgpuAvailable,
  nodeCount,
  onRun,
  onStop,
  onSave,
  onLoad,
  onExport,
  onClear,
}: ToolbarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md flex items-center px-4 gap-2">
      {/* Run / Stop */}
      {isRunning ? (
        <Button
          onClick={onStop}
          variant="destructive"
          size="sm"
          className="gap-1.5 h-8"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          Stop
        </Button>
      ) : (
        <Button
          onClick={onRun}
          disabled={isModelLoading || nodeCount === 0 || !webgpuAvailable}
          size="sm"
          className="gap-1.5 h-8 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium shadow-lg shadow-emerald-500/20"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Run Flow
        </Button>
      )}

      <div className="h-6 w-px bg-zinc-800 mx-1" />

      {/* File operations */}
      <Button
        onClick={onSave}
        variant="outline"
        size="sm"
        className="gap-1.5 h-8 border-zinc-700 bg-zinc-900 hover:bg-zinc-800 hover:text-zinc-100"
      >
        <Save className="h-3.5 w-3.5" />
        Save
      </Button>
      <Button
        onClick={onLoad}
        variant="outline"
        size="sm"
        className="gap-1.5 h-8 border-zinc-700 bg-zinc-900 hover:bg-zinc-800 hover:text-zinc-100"
      >
        <FolderOpen className="h-3.5 w-3.5" />
        Load
      </Button>
      <Button
        onClick={onExport}
        variant="outline"
        size="sm"
        className="gap-1.5 h-8 border-zinc-700 bg-zinc-900 hover:bg-zinc-800 hover:text-zinc-100"
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>
      <Button
        onClick={onClear}
        variant="outline"
        size="sm"
        className="gap-1.5 h-8 border-zinc-700 bg-zinc-900 hover:bg-rose-900/40 hover:text-rose-300 hover:border-rose-700"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Clear
      </Button>

      {/* Model loading indicator */}
      {isModelLoading && (
        <div className="ml-2 flex items-center gap-2 px-3 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span className="text-[11px] font-mono">
            {Math.round(loadProgress * 100)}% — {loadText.slice(0, 50)}
          </span>
        </div>
      )}

      <div className="ml-auto flex items-center gap-3">
        {/* WebGPU badge */}
        {webgpuAvailable ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            <CircleCheck className="h-3 w-3" />
            <span className="text-[10px] font-mono tracking-wider uppercase">
              WebGPU Ready
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-300">
            <AlertTriangle className="h-3 w-3" />
            <span className="text-[10px] font-mono tracking-wider uppercase">
              No WebGPU
            </span>
          </div>
        )}

        {/* Node counter */}
        <div className="text-[11px] font-mono text-zinc-500">
          {nodeCount} {nodeCount === 1 ? "node" : "nodes"}
        </div>

        <a
          href="https://github.com/mlc-ai/web-llm"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <Github className="h-3.5 w-3.5" />
          Powered by WebLLM
        </a>
      </div>
    </header>
  );
}
