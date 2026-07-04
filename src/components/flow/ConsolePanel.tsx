"use client";

import { useEffect, useRef } from "react";
import { Terminal, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface LogEntry {
  id: string;
  time: string;
  message: string;
  level: "info" | "warn" | "error";
}

interface ConsolePanelProps {
  logs: LogEntry[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onClear: () => void;
}

const LEVEL_COLORS: Record<LogEntry["level"], string> = {
  info: "text-zinc-300",
  warn: "text-amber-300",
  error: "text-rose-300",
};

export function ConsolePanel({
  logs,
  collapsed,
  onToggleCollapsed,
  onClear,
}: ConsolePanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!collapsed && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, collapsed]);

  return (
    <div
      className={`shrink-0 border-t border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md flex flex-col transition-all ${
        collapsed ? "h-9" : "h-48"
      }`}
    >
      <div className="h-9 shrink-0 flex items-center justify-between px-3 border-b border-zinc-800/60">
        <button
          onClick={onToggleCollapsed}
          className="flex items-center gap-2 text-[11px] font-mono font-semibold tracking-wider text-zinc-400 uppercase hover:text-zinc-200 transition-colors"
        >
          <Terminal className="h-3.5 w-3.5" />
          Console
          <span className="text-zinc-600 normal-case font-normal">
            ({logs.length})
          </span>
          {collapsed ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>
        <Button
          onClick={onClear}
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-[10px] text-zinc-500 hover:text-zinc-300"
        >
          <Trash2 className="h-3 w-3 mr-1" />
          Clear
        </Button>
      </div>

      {!collapsed && (
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-3 py-2 font-mono text-[11px] space-y-0.5"
        >
          {logs.length === 0 ? (
            <div className="text-zinc-600 italic">
              Logs will appear here when you run your flow…
            </div>
          ) : (
            logs.map((entry) => (
              <div key={entry.id} className="flex gap-2 leading-relaxed">
                <span className="text-zinc-600 shrink-0">{entry.time}</span>
                <span className={`shrink-0 ${LEVEL_COLORS[entry.level]}`}>
                  {entry.level === "error" ? "✗" : entry.level === "warn" ? "!" : "›"}
                </span>
                <span className={`${LEVEL_COLORS[entry.level]} break-words`}>
                  {entry.message}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
