"use client";

import {
  Keyboard,
  FileText,
  Sparkles,
  Monitor,
  GitBranch,
  Workflow,
  Cpu,
} from "lucide-react";
import { NODE_CATALOG } from "@/lib/node-factory";
import type { NodeKind } from "@/lib/flow-types";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Keyboard,
  FileText,
  Sparkles,
  Monitor,
  GitBranch,
};

interface NodeSidebarProps {
  onDragStart: (event: React.DragEvent, kind: NodeKind) => void;
  onAddNode: (kind: NodeKind) => void;
}

export function NodeSidebar({ onDragStart, onAddNode }: NodeSidebarProps) {
  return (
    <aside className="w-60 shrink-0 border-r border-zinc-800/80 bg-zinc-950/60 backdrop-blur-sm flex flex-col">
      {/* Brand */}
      <div className="px-4 py-4 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/40 blur-md rounded-lg" />
            <div className="relative h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg">
              <Workflow className="h-4 w-4 text-zinc-950" strokeWidth={2.5} />
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-zinc-100">
              FlowForge
            </div>
            <div className="text-[10px] text-emerald-400 font-mono tracking-wider">
              FREE • 100% LOCAL
            </div>
          </div>
        </div>
      </div>

      {/* Node catalog */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="text-[10px] font-mono font-semibold tracking-wider text-zinc-500 uppercase mb-2 px-1">
          Nodes
        </div>
        <div className="space-y-2">
          {NODE_CATALOG.map((entry) => {
            const Icon = ICONS[entry.icon] ?? Keyboard;
            return (
              <button
                key={entry.kind}
                draggable
                onDragStart={(e) => onDragStart(e, entry.kind)}
                onClick={() => onAddNode(entry.kind)}
                className={`group w-full text-left rounded-lg border bg-gradient-to-br ${entry.accent} p-2.5 transition-all hover:scale-[1.02] hover:shadow-lg cursor-grab active:cursor-grabbing`}
              >
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 p-1 rounded-md bg-black/30 border border-white/10">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-zinc-100">
                      {entry.name}
                    </div>
                    <div className="text-[10px] text-zinc-400 leading-tight mt-0.5">
                      {entry.description}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tips */}
        <div className="mt-6 p-3 rounded-lg bg-zinc-900/60 border border-zinc-800">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Cpu className="h-3 w-3 text-emerald-400" />
            <span className="text-[10px] font-mono font-semibold tracking-wider text-zinc-400 uppercase">
              How it works
            </span>
          </div>
          <ul className="space-y-1 text-[10px] text-zinc-500 leading-relaxed">
            <li>• Drag nodes onto the canvas</li>
            <li>• Connect output → input handles</li>
            <li>• Click a node to configure it</li>
            <li>• Press <span className="text-zinc-300 font-mono">Run</span> to execute</li>
            <li>• Flows auto-save to your browser</li>
          </ul>
        </div>
      </div>

      <div className="px-4 py-3 border-t border-zinc-800/80 text-[10px] text-zinc-600 font-mono">
        WebLLM · React Flow · No API keys
      </div>
    </aside>
  );
}
