import "@xyflow/react/dist/style.css";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Connection,
  type FinalConnectionState,
  type NodeProps,
} from "@xyflow/react";
import { useContext } from "react";
import { toast } from "sonner";
import RoadmapNodeCard from "@/components/roadmap/RoadmapNodeCard";
import { InvalidTopics, linkProblem, type RoadmapGraphApi, type TopicNode } from "./useRoadmapGraph";

/*
 * Editable roadmap canvas (F-012): drag topics, drag from a topic's bottom dot to another topic to link them
 * (the lower one needs the upper one first), Delete / Backspace removes the selection. Sub-topics are edited
 * in the topic panel; a card only shows how many it has.
 * Everything here also has a keyboard path in the topic panel (fields, prerequisites, sub-topics, delete).
 */

const TopicNodeView = ({ id, data, selected }: NodeProps<TopicNode>) => {
  const invalid = useContext(InvalidTopics).has(id);
  return (
    <>
      <Handle id="top" type="target" position={Position.Top} className="roadmap-handle" />
      <RoadmapNodeCard
        node={data}
        state={null}
        selected={selected}
        invalid={invalid}
        checklist={data.subtopics.length}
        className="cursor-grab"
      />
      <Handle id="bottom" type="source" position={Position.Bottom} className="roadmap-handle" />
    </>
  );
};

const NODE_TYPES = { topic: TopicNodeView };

const FIT = { padding: { top: "28px", left: "28px", right: "64px", bottom: "112px" }, maxZoom: 1 } as const;

interface EditorCanvasProps {
  api: RoadmapGraphApi;
  label: string;
}

const EditorCanvas = ({ api, label }: EditorCanvasProps) => {
  /** Add a prerequisite link; a refusal explains itself. */
  const attach = ({ source, target }: Pick<Connection, "source" | "target">) => {
    const problem = api.connect(source, target);
    if (problem) toast.error(problem);
  };

  // valid drops land in onConnect; a refused drop on a card still runs `attach` so the toast says why
  const onConnectEnd = (_: MouseEvent | TouchEvent, state: FinalConnectionState) => {
    if (state.isValid !== false || !state.fromNode || !state.toNode) return;
    const fromIsSource = state.fromHandle?.type !== "target";
    attach({
      source: fromIsSource ? state.fromNode.id : state.toNode.id,
      target: fromIsSource ? state.toNode.id : state.fromNode.id,
    });
  };

  return (
    <ReactFlow<TopicNode>
      nodes={api.nodes}
      edges={api.edges}
      nodeTypes={NODE_TYPES}
      onNodesChange={api.onNodesChange}
      onEdgesChange={api.onEdgesChange}
      onConnect={attach}
      onConnectEnd={onConnectEnd}
      isValidConnection={(c) => linkProblem(api.graph, c.source, c.target) === null}
      onNodeDragStart={api.remember}
      onBeforeDelete={() => {
        api.remember();
        return Promise.resolve(true);
      }}
      deleteKeyCode={["Backspace", "Delete"]}
      snapToGrid
      snapGrid={[10, 10]}
      fitView
      fitViewOptions={FIT}
      minZoom={0.3}
      maxZoom={1.6}
      zoomOnScroll={false}
      zoomOnDoubleClick={false}
      preventScrolling={false}
      className="roadmap-flow roadmap-editor"
      aria-label={label}
    >
      <Background variant={BackgroundVariant.Dots} gap={20} size={1.4} />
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

export default EditorCanvas;
