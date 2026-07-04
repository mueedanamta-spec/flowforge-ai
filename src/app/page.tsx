"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";

import { NodeSidebar } from "@/components/flow/NodeSidebar";
import { Toolbar } from "@/components/flow/Toolbar";
import { FlowCanvas } from "@/components/flow/FlowCanvas";
import { NodeConfigPanel } from "@/components/flow/NodeConfigPanel";
import { ConsolePanel, type LogEntry } from "@/components/flow/ConsolePanel";

import type {
  FlowEdge,
  FlowNode,
  FlowNodeData,
  NodeKind,
} from "@/lib/flow-types";
import { runFlow } from "@/lib/flow-engine";
import { createStarterFlow } from "@/lib/starter-flow";
import { isWebGPUAvailable } from "@/lib/webllm-client";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

const STORAGE_KEY = "flowforge:flow:v1";
const LOGS_KEY = "flowforge:logs:v1";

export default function Home() {
  return (
    <ReactFlowProvider>
      <FlowForgeApp />
      <Toaster />
    </ReactFlowProvider>
  );
}

function FlowForgeApp() {
  const { toast } = useToast();

  // ---- Flow state (loaded from localStorage or starter) ----
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const stopRequestedRef = useRef(false);

  // ---- Model loading state ----
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadText, setLoadText] = useState("");

  // ---- Console logs ----
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [consoleCollapsed, setConsoleCollapsed] = useState(false);

  // ---- WebGPU availability ----
  const [webgpuAvailable, setWebgpuAvailable] = useState(true);

  // ---- Imperative refs to FlowCanvas ----
  const addNodeRef = useRef<(kind: NodeKind, x?: number, y?: number) => void>(
    () => {}
  );
  const fitViewRef = useRef<() => void>(() => {});

  const registerAddNode = useCallback(
    (fn: (kind: NodeKind, x?: number, y?: number) => void) => {
      addNodeRef.current = fn;
    },
    []
  );
  const registerFitView = useCallback((fn: () => void) => {
    fitViewRef.current = fn;
  }, []);

  // ---- Hydration: load from localStorage on mount ----
  useEffect(() => {
    setWebgpuAvailable(isWebGPUAvailable());

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { nodes: FlowNode[]; edges: FlowEdge[] };
        if (parsed.nodes?.length) {
          // Reset all node statuses on load.
          const cleaned = parsed.nodes.map((n) => ({
            ...n,
            data: { ...n.data, status: "idle" as const, output: "", error: "" },
          }));
          setNodes(cleaned);
          setEdges(parsed.edges ?? []);
          setHydrated(true);
          return;
        }
      }
    } catch {
      /* ignore */
    }

    // Fall back to starter flow.
    const starter = createStarterFlow();
    setNodes(starter.nodes);
    setEdges(starter.edges);
    setHydrated(true);
  }, []);

  // ---- Autosave to localStorage (debounced) ----
  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ nodes, edges, savedAt: new Date().toISOString() })
        );
      } catch {
        /* ignore quota errors */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [nodes, edges, hydrated]);

  // ---- Logging helper ----
  const addLog = useCallback(
    (message: string, level: LogEntry["level"] = "info") => {
      setLogs((prev) => [
        ...prev.slice(-199), // cap at 200 entries
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          time: new Date().toLocaleTimeString([], {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          message,
          level,
        },
      ]);
    },
    []
  );

  // ---- Node operations ----
  const handleNodesChange = useCallback((next: FlowNode[]) => {
    setNodes(next);
  }, []);

  const handleEdgesChange = useCallback((next: FlowEdge[]) => {
    setEdges(next);
  }, []);

  const updateNodeData = useCallback(
    (id: string, patch: Partial<FlowNodeData>) => {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, ...patch } } : n
        )
      );
    },
    []
  );

  const deleteNode = useCallback(
    (id: string) => {
      setNodes((prev) => prev.filter((n) => n.id !== id));
      setEdges((prev) => prev.filter((e) => e.source !== id && e.target !== id));
      if (selectedId === id) setSelectedId(null);
    },
    [selectedId]
  );

  // ---- Drag-and-drop from sidebar ----
  const handleDragStart = useCallback(
    (event: React.DragEvent, kind: NodeKind) => {
      event.dataTransfer.setData("application/flowforge-node", kind);
      event.dataTransfer.effectAllowed = "move";
    },
    []
  );

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData(
        "application/flowforge-node"
      ) as NodeKind;
      if (!kind) return;
      // Use canvas-relative coords via the FlowCanvas ref.
      addNodeRef.current(kind);
    },
    []
  );

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleAddNode = useCallback((kind: NodeKind) => {
    addNodeRef.current(kind);
  }, []);

  // ---- File operations ----
  const handleSave = useCallback(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          nodes,
          edges,
          savedAt: new Date().toISOString(),
        })
      );
      toast({
        title: "Flow saved",
        description: `${nodes.length} nodes saved to your browser.`,
      });
    } catch {
      toast({
        title: "Save failed",
        description: "Could not write to localStorage.",
        variant: "destructive",
      });
    }
  }, [nodes, edges, toast]);

  const handleLoad = useCallback(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        toast({
          title: "Nothing to load",
          description: "You have no saved flows yet.",
        });
        return;
      }
      const parsed = JSON.parse(saved) as {
        nodes: FlowNode[];
        edges: FlowEdge[];
      };
      const cleaned = (parsed.nodes ?? []).map((n) => ({
        ...n,
        data: { ...n.data, status: "idle" as const, output: "", error: "" },
      }));
      setNodes(cleaned);
      setEdges(parsed.edges ?? []);
      setSelectedId(null);
      setTimeout(() => fitViewRef.current(), 50);
      toast({
        title: "Flow loaded",
        description: `${cleaned.length} nodes loaded.`,
      });
    } catch {
      toast({
        title: "Load failed",
        description: "Saved data was corrupted.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleExport = useCallback(() => {
    const blob = new Blob([JSON.stringify({ nodes, edges }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowforge-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: "Flow JSON downloaded." });
  }, [nodes, edges, toast]);

  const handleClear = useCallback(() => {
    setNodes([]);
    setEdges([]);
    setSelectedId(null);
    setLogs([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LOGS_KEY);
    } catch {
      /* ignore */
    }
    toast({ title: "Canvas cleared" });
  }, [toast]);

  // ---- Run flow ----
  const handleRun = useCallback(async () => {
    if (nodes.length === 0) {
      toast({
        title: "No nodes",
        description: "Add some nodes to the canvas first.",
        variant: "destructive",
      });
      return;
    }

    if (!isWebGPUAvailable()) {
      toast({
        title: "WebGPU not available",
        description:
          "Your browser doesn't support WebGPU. Try Chrome 113+ or Edge on desktop.",
        variant: "destructive",
      });
      return;
    }

    stopRequestedRef.current = false;
    setIsRunning(true);
    setLogs([]);

    // Reset all node statuses.
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        data: { ...n.data, status: "idle", output: "", error: "" },
      }))
    );

    addLog("▶ Flow execution started.");

    // Lazy-load WebLLM engine early if any LLM node exists (so the user sees progress).
    const hasLlm = nodes.some((n) => n.data.kind === "llm");
    if (hasLlm) {
      setIsModelLoading(true);
      setLoadProgress(0);
      setLoadText("Initializing WebLLM…");
      // Find first LLM node's model.
      const firstLlm = nodes.find((n) => n.data.kind === "llm");
      const modelId =
        firstLlm && firstLlm.data.kind === "llm" ? firstLlm.data.model : "";

      if (modelId) {
        try {
          const { getEngine } = await import("@/lib/webllm-client");
          await getEngine(modelId, (r) => {
            setLoadProgress(r.progress);
            setLoadText(r.text);
            if (r.progress > 0 && r.progress < 1) {
              addLog(`Loading model… ${Math.round(r.progress * 100)}%`, "info");
            }
          });
          addLog(`✓ Model ready: ${modelId}`, "info");
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          addLog(`Failed to load model: ${msg}`, "error");
          toast({
            title: "Model load failed",
            description: msg,
            variant: "destructive",
          });
          setIsModelLoading(false);
          setIsRunning(false);
          return;
        } finally {
          setIsModelLoading(false);
        }
      } else {
        setIsModelLoading(false);
      }
    }

    // Execute flow.
    try {
      await runFlow(nodes, edges, {
        onLog: (msg, level) => addLog(msg, level),
        onNodeStart: (id) => {
          setNodes((prev) =>
            prev.map((n) =>
              n.id === id
                ? { ...n, data: { ...n.data, status: "running", error: "" } }
                : n
            )
          );
        },
        onNodeFinish: (id, result) => {
          setNodes((prev) =>
            prev.map((n) =>
              n.id === id
                ? {
                    ...n,
                    data: {
                      ...n.data,
                      status: result.error ? "error" : "done",
                      output: result.output ?? n.data.output,
                      error: result.error ?? "",
                    },
                  }
                : n
            )
          );
        },
      });
      addLog("✓ Flow execution finished.");
      toast({ title: "Flow completed", description: "Check console for details." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      addLog(`Fatal error: ${msg}`, "error");
      toast({
        title: "Flow failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsRunning(false);
    }
  }, [nodes, edges, addLog, toast]);

  const handleStop = useCallback(() => {
    stopRequestedRef.current = true;
    setIsRunning(false);
    addLog("⏹ Execution stopped by user.", "warn");
    // Mark running nodes as idle.
    setNodes((prev) =>
      prev.map((n) =>
        n.data.status === "running"
          ? { ...n, data: { ...n.data, status: "idle" } }
          : n
      )
    );
  }, [addLog]);

  // ---- Keyboard shortcuts ----
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Skip when typing in inputs.
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)
        return;

      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          e.preventDefault();
          deleteNode(selectedId);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (!isRunning) handleRun();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedId, deleteNode, handleSave, handleRun, isRunning]);

  // ---- Selected node ----
  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) ?? null,
    [nodes, selectedId]
  );

  if (!hydrated) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-zinc-950 text-zinc-500">
        Loading FlowForge…
      </div>
    );
  }

  return (
    <div
      className="h-screen w-screen flex flex-col bg-zinc-950 overflow-hidden"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <Toolbar
        isRunning={isRunning}
        isModelLoading={isModelLoading}
        loadProgress={loadProgress}
        loadText={loadText}
        webgpuAvailable={webgpuAvailable}
        nodeCount={nodes.length}
        onRun={handleRun}
        onStop={handleStop}
        onSave={handleSave}
        onLoad={handleLoad}
        onExport={handleExport}
        onClear={handleClear}
      />

      <div className="flex-1 flex min-h-0">
        <NodeSidebar onDragStart={handleDragStart} onAddNode={handleAddNode} />

        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 flex min-h-0">
            <FlowCanvas
              initialNodes={nodes}
              initialEdges={edges}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onSelectionChange={setSelectedId}
              selectedId={selectedId}
              registerAddNode={registerAddNode}
              registerFitView={registerFitView}
            />
            <NodeConfigPanel
              node={selectedNode}
              onUpdate={updateNodeData}
              onDelete={deleteNode}
            />
          </div>

          <ConsolePanel
            logs={logs}
            collapsed={consoleCollapsed}
            onToggleCollapsed={() => setConsoleCollapsed((c) => !c)}
            onClear={() => setLogs([])}
          />
        </main>
      </div>
    </div>
  );
}
