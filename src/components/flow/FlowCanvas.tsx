"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  useNodesState,
  useEdgesState,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type NodeTypes,
  type OnConnect,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import {
  InputNode,
  PromptNode,
  LLMNode,
  OutputNode,
  ConditionNode,
} from "./Nodes";
import type { FlowEdge, FlowNode, NodeKind } from "@/lib/flow-types";
import { createNode } from "@/lib/node-factory";

const nodeTypes: NodeTypes = {
  input: InputNode,
  prompt: PromptNode,
  llm: LLMNode,
  condition: ConditionNode,
  output: OutputNode,
};

interface FlowCanvasProps {
  initialNodes: FlowNode[];
  initialEdges: FlowEdge[];
  onNodesChange: (nodes: FlowNode[]) => void;
  onEdgesChange: (edges: FlowEdge[]) => void;
  onSelectionChange: (nodeId: string | null) => void;
  selectedId: string | null;
  /** Imperative ref to drop a node at canvas coordinates. */
  registerAddNode: (fn: (kind: NodeKind, x?: number, y?: number) => void) => void;
  registerFitView: (fn: () => void) => void;
}

export function FlowCanvas({
  initialNodes,
  initialEdges,
  onNodesChange,
  onEdgesChange,
  onSelectionChange,
  selectedId,
  registerAddNode,
  registerFitView,
}: FlowCanvasProps) {
  const [nodes, setNodes, onNodesChangeInternal] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChangeInternal] = useEdgesState(initialEdges);

  const rfRef = useRef<ReactFlowInstance | null>(null);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      const next = applyNodeChanges(changes, nodes) as FlowNode[];
      setNodes(next);
      onNodesChange(next);
    },
    [nodes, setNodes, onNodesChange]
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      const next = applyEdgeChanges(changes, edges) as FlowEdge[];
      setEdges(next);
      onEdgesChange(next);
    },
    [edges, setEdges, onEdgesChange]
  );

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const next = addEdge(
        {
          ...connection,
          animated: true,
          style: { stroke: "#10b981", strokeWidth: 2 },
        },
        edges
      ) as FlowEdge[];
      setEdges(next);
      onEdgesChange(next);
    },
    [edges, setEdges, onEdgesChange]
  );

  // Register imperative callbacks in effects (not during render) to avoid
  // the react-hooks/refs rule.
  const addNodeFn = useCallback(
    (kind: NodeKind, x?: number, y?: number) => {
      let position = { x: x ?? 200, y: y ?? 200 };
      if (rfRef.current && x === undefined) {
        const bounds = rfRef.current.screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
        position = { x: bounds.x - 130, y: bounds.y - 50 };
      }
      const newNode = createNode(kind, position);
      const next = [...nodes, newNode];
      setNodes(next);
      onNodesChange(next);
    },
    [nodes, setNodes, onNodesChange]
  );

  const fitViewFn = useCallback(() => {
    rfRef.current?.fitView({ padding: 0.2, duration: 300 });
  }, []);

  useEffect(() => {
    registerAddNode(addNodeFn);
  }, [registerAddNode, addNodeFn]);

  useEffect(() => {
    registerFitView(fitViewFn);
  }, [registerFitView, fitViewFn]);

  return (
    <div className="flex-1 relative bg-zinc-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        onInit={(inst) => {
          rfRef.current = inst;
        }}
        onNodeClick={(_, n) => onSelectionChange(n.id)}
        onPaneClick={() => onSelectionChange(null)}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: "#10b981", strokeWidth: 2 },
        }}
        proOptions={{ hideAttribution: true }}
        className="bg-zinc-950"
        colorMode="dark"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#27272a"
        />
        <Controls
          showInteractive={false}
          className="!bg-zinc-900 !border-zinc-700"
        />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => {
            switch (n.type) {
              case "input":
                return "#0ea5e9";
              case "prompt":
                return "#8b5cf6";
              case "llm":
                return "#10b981";
              case "condition":
                return "#f59e0b";
              case "output":
                return "#f43f5e";
              default:
                return "#71717a";
            }
          }}
          maskColor="rgba(0,0,0,0.6)"
          className="!bg-zinc-900 !border-zinc-700"
        />

        {selectedId && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 px-2.5 py-1 rounded-md bg-zinc-900/80 backdrop-blur border border-zinc-700 text-[10px] font-mono text-zinc-400">
            Selected: {selectedId.split("_")[0]}
          </div>
        )}
      </ReactFlow>
    </div>
  );
}
