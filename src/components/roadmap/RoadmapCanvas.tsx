import "@xyflow/react/dist/style.css";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useMemo, type FocusEvent } from "react";
import { orderedNodes, type NodeState } from "@/lib/roadmap";
import type { LearningPath, RoadmapNode } from "@/types/path";
import { NODE_SIZE, type ChecklistProgress } from "./nodeState";
import RoadmapNodeCard from "./RoadmapNodeCard";

/*
 * Read-only roadmap graph for learners (F-012): zoom (buttons, pinch, Ctrl + wheel), pan (drag), fit, minimap.
 * The mouse wheel scrolls the page, not the canvas, so the page never gets stuck.
 * Every node is a real button (Tab moves through them in learning order; Enter opens the drawer).
 * Only topics are drawn; a topic's sub-topics show as a "2/5" badge and live in its drawer.
 */

type FlowNode = Node<
  { node: RoadmapNode; state: NodeState; checklist: ChecklistProgress | undefined; onFocusNode: (id: string) => void },
  "roadmap"
>;

const LearnerNode = ({ data }: NodeProps<FlowNode>) => {
  const { node, state, checklist, onFocusNode } = data;
  const sub = checklist ? `, ${checklist.done} of ${checklist.total} sub-topics done` : "";
  return (
    <>
      <Handle type="target" position={Position.Top} isConnectable={false} className="opacity-0" />
      <button
        type="button"
        // the click (mouse, or Enter / Space on the focused button) bubbles to the canvas's onNodeClick
        onFocus={(e: FocusEvent<HTMLButtonElement>) => e.currentTarget.matches(":focus-visible") && onFocusNode(node.id)}
        aria-label={`${node.title}, ${state.replace("_", " ")}${sub}`}
        className="group block cursor-pointer rounded-2xl border-0 bg-transparent p-0"
      >
        <RoadmapNodeCard node={node} state={state} checklist={checklist} className="group-hover:border-brand group-hover:shadow-pop" />
      </button>
      <Handle type="source" position={Position.Bottom} isConnectable={false} className="opacity-0" />
    </>
  );
};

const NODE_TYPES = { roadmap: LearnerNode };

/** Room for the zoom buttons (right) and the minimap (bottom), so they never cover a node in the fitted view. */
const FIT = { padding: { top: "28px", left: "28px", right: "64px", bottom: "112px" }, maxZoom: 1 } as const;

const EDGE_COLOR: Record<"done" | "active" | "locked", string> = {
  done: "var(--success-text)",
  active: "var(--brand-text)",
  locked: "var(--soft)",
};

interface CanvasProps {
  path: LearningPath;
  states: ReadonlyMap<string, NodeState>;
  /** topic id → done / total sub-topics, for topics that have them */
  checklists: ReadonlyMap<string, ChecklistProgress>;
  onOpen: (id: string) => void;
}

const Canvas = ({ path, states, checklists, onOpen }: CanvasProps) => {
  const flow = useReactFlow();

  const nodes = useMemo<FlowNode[]>(() => {
    // keyboard focus: bring the node into view without changing the zoom
    const onFocusNode = (id: string) => {
      const n = path.nodes.find((x) => x.id === id);
      if (n) void flow.setCenter(n.x + NODE_SIZE.width / 2, n.y + NODE_SIZE.height / 2, { zoom: flow.getZoom(), duration: 200 });
    };
    // DOM (and so Tab) order follows the learning order
    return orderedNodes(path.nodes, path.edges).map((n) => ({
      id: n.id,
      type: "roadmap",
      position: { x: n.x, y: n.y },
      data: { node: n, state: states.get(n.id) ?? "available", checklist: checklists.get(n.id), onFocusNode },
      draggable: false,
      connectable: false,
      selectable: false,
      focusable: false,
    }));
  }, [path, states, checklists, flow]);

  const edges = useMemo<Edge[]>(
    () =>
      path.edges.map((e) => {
        const from = states.get(e.from);
        const to = states.get(e.to);
        const kind = from === "completed" ? "done" : to === "locked" ? "locked" : "active";
        return {
          id: e.id,
          source: e.from,
          target: e.to,
          type: "smoothstep",
          animated: to === "in_progress",
          focusable: false,
          selectable: false,
          style: { stroke: EDGE_COLOR[kind], strokeWidth: 2, strokeDasharray: kind === "locked" ? "6 5" : undefined },
          markerEnd: { type: MarkerType.ArrowClosed, color: EDGE_COLOR[kind], width: 16, height: 16 },
        };
      }),
    [path.edges, states]
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={NODE_TYPES}
      // a click handler also makes the library keep pointer events on nodes that can't be dragged or selected
      onNodeClick={(_, n) => onOpen(n.id)}
      fitView
      fitViewOptions={FIT}
      minZoom={0.3}
      maxZoom={1.6}
      nodesDraggable={false}
      nodesConnectable={false}
      nodesFocusable={false}
      edgesFocusable={false}
      elementsSelectable={false}
      zoomOnScroll={false}
      zoomOnDoubleClick={false}
      preventScrolling={false}
      className="roadmap-flow"
      aria-label={`${path.title} roadmap`}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} />
      <Controls showInteractive={false} position="top-right" fitViewOptions={FIT} />
      <MiniMap
        pannable
        zoomable
        position="bottom-right"
        style={{ width: 136, height: 84 }}
        className="max-sm:hidden!"
        nodeBorderRadius={12}
        ariaLabel="Roadmap overview"
      />
    </ReactFlow>
  );
};

/** The roadmap graph. Height is fixed so the page around it keeps its layout. */
const RoadmapCanvas = (props: CanvasProps) => (
  <div className="h-[560px] overflow-hidden rounded-3xl border border-line bg-surface2 max-sm:h-[460px]">
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  </div>
);

export default RoadmapCanvas;
