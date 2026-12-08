import { MarkerType, useEdgesState, useNodesState, type Edge, type Node } from "@xyflow/react";
import { createContext, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { wouldCreateCycle } from "@/lib/roadmap";
import type { RoadmapEdge, RoadmapNode, RoadmapSubtopic } from "@/types/path";

/*
 * The editor's graph (F-012). React Flow owns the topics and the prerequisite edges (positions, sizes, selection);
 * `graph` is the same data as plain RoadmapNode / RoadmapEdge lists, ready to validate and save.
 * Each topic carries its ordered sub-topic checklist in its data.
 */

export type TopicData = Pick<RoadmapNode, "title" | "summary" | "courseId" | "lessonId" | "subtopics">;
export type TopicNode = Node<TopicData, "topic">;
export type TopicPatch = Partial<Pick<TopicData, "title" | "summary" | "courseId" | "lessonId">>;
export type SubtopicPatch = Partial<Omit<RoadmapSubtopic, "id">>;

export interface Graph {
  nodes: RoadmapNode[];
  edges: RoadmapEdge[];
}

const HISTORY_LIMIT = 50;

/** Ids of topics with a validation error (drawn with a red border on the canvas). */
export const InvalidTopics = createContext<ReadonlySet<string>>(new Set());

export const edgeIdOf = (from: string, to: string) => `${from}>${to}`;

const label = (n: Pick<RoadmapNode, "title">) => n.title || "Untitled topic";

const toFlowNode = (n: RoadmapNode): TopicNode => ({
  id: n.id,
  type: "topic",
  position: { x: n.x, y: n.y },
  ariaLabel: label(n),
  data: { title: n.title, summary: n.summary, courseId: n.courseId, lessonId: n.lessonId, subtopics: n.subtopics },
});

const toFlowEdge = (e: RoadmapEdge): Edge => ({
  id: e.id,
  source: e.from,
  target: e.to,
  type: "smoothstep",
  style: { stroke: "var(--brand-text)", strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: "var(--brand-text)", width: 16, height: 16 },
});

export const fromFlow = (nodes: readonly TopicNode[], edges: readonly Edge[]): Graph => ({
  nodes: nodes.map((n) => ({ id: n.id, ...n.data, x: Math.round(n.position.x), y: Math.round(n.position.y) })),
  edges: edges.map((e) => ({ id: e.id, from: e.source, to: e.target })),
});

/** Why the prerequisite link from → to can't be added, or null when it can. */
export const linkProblem = (graph: Graph, from: string, to: string) => {
  if (from === to) return "A topic can't be its own prerequisite";
  if (graph.edges.some((e) => e.from === from && e.to === to)) return "Those topics are already linked";
  if (wouldCreateCycle(graph.edges, from, to)) return "That link would make a loop";
  return null;
};

const newTopicId = () => `t-${crypto.randomUUID().slice(0, 8)}`;

export const useRoadmapGraph = (initial: Graph) => {
  const [nodes, setNodes, onNodesChange] = useNodesState<TopicNode>(initial.nodes.map(toFlowNode));
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges.map(toFlowEdge));
  const graph = useMemo(() => fromFlow(nodes, edges), [nodes, edges]);
  const selected = useMemo(() => {
    const picked = nodes.filter((n) => n.selected);
    return picked.length === 1 ? graph.nodes.find((n) => n.id === picked[0]?.id) : undefined;
  }, [nodes, graph]);

  // undo: snapshots taken before each change to the graph's shape (typing in a field is not one)
  const history = useRef<Graph[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const current = useRef(graph);
  const selectedId = useRef(selected?.id);
  useLayoutEffect(() => {
    current.current = graph;
    selectedId.current = selected?.id;
  });

  const remember = useCallback(() => {
    history.current = [...history.current, current.current].slice(-HISTORY_LIMIT);
    setUndoCount(history.current.length);
  }, []);

  const restore = useCallback(
    (g: Graph, selectId?: string) => {
      setNodes(g.nodes.map((n) => ({ ...toFlowNode(n), selected: n.id === selectId })));
      setEdges(g.edges.map(toFlowEdge));
    },
    [setNodes, setEdges]
  );

  const undo = useCallback(() => {
    const prev = history.current.at(-1);
    if (!prev) return;
    history.current = history.current.slice(0, -1);
    setUndoCount(history.current.length);
    // keep the topic being edited selected, if it is still there
    restore(prev, selectedId.current);
  }, [restore]);

  /** Forget the undo history, e.g. after a save. */
  const clearHistory = useCallback(() => {
    history.current = [];
    setUndoCount(0);
  }, []);

  const select = useCallback((id: string | null) => setNodes((ns) => ns.map((n) => ({ ...n, selected: n.id === id }))), [setNodes]);

  const patchData = useCallback(
    (id: string, patch: Partial<TopicData>) =>
      setNodes((ns) =>
        ns.map((n) => {
          if (n.id !== id) return n;
          const data = { ...n.data, ...patch };
          return { ...n, data, ariaLabel: label(data) };
        })
      ),
    [setNodes]
  );

  const insert = useCallback(
    (node: RoadmapNode) => {
      remember();
      setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), { ...toFlowNode(node), selected: true }]);
      return node.id;
    },
    [remember, setNodes]
  );

  const addNode = useCallback(
    (at: { x: number; y: number }) =>
      insert({ id: newTopicId(), title: "", summary: "", courseId: null, lessonId: null, subtopics: [], ...at }),
    [insert]
  );

  const updateNode = useCallback(
    (id: string, patch: TopicPatch, { record = false } = {}) => {
      if (record) remember();
      patchData(id, patch);
    },
    [remember, patchData]
  );

  /** Change a topic's checklist (record it for Undo). */
  const editSubtopics = useCallback(
    (id: string, change: (subs: RoadmapSubtopic[]) => RoadmapSubtopic[], record = true) => {
      if (record) remember();
      setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, subtopics: change(n.data.subtopics) } } : n)));
    },
    [remember, setNodes]
  );

  /** A new, empty sub-topic at the end of a topic's checklist. Returns its id. */
  const addSubtopic = useCallback(
    (id: string) => {
      const sub: RoadmapSubtopic = { id: newTopicId(), title: "", summary: "", courseId: null, lessonId: null, videoUrl: null };
      editSubtopics(id, (subs) => [...subs, sub]);
      return sub.id;
    },
    [editSubtopics]
  );

  /** Edit one sub-topic. Typing isn't recorded for Undo; picking a course or lesson is. */
  const updateSubtopic = useCallback(
    (id: string, subId: string, patch: SubtopicPatch, { record = false } = {}) =>
      editSubtopics(id, (subs) => subs.map((s) => (s.id === subId ? { ...s, ...patch } : s)), record),
    [editSubtopics]
  );

  const removeSubtopic = useCallback(
    (id: string, subId: string) => editSubtopics(id, (subs) => subs.filter((s) => s.id !== subId)),
    [editSubtopics]
  );

  const moveSubtopic = useCallback(
    (id: string, from: number, to: number) =>
      editSubtopics(id, (subs) => {
        const next = [...subs];
        const [moved] = next.splice(from, 1);
        if (moved) next.splice(to, 0, moved);
        return next;
      }),
    [editSubtopics]
  );

  /** Delete a topic with its links and its sub-topics. */
  const removeNode = useCallback(
    (id: string) => {
      remember();
      setNodes((ns) => ns.filter((n) => n.id !== id));
      setEdges((es) => es.filter((e) => e.source !== id && e.target !== id));
    },
    [remember, setNodes, setEdges]
  );

  /** Add the prerequisite link from → to. Returns why it was refused, or null. */
  const connect = useCallback(
    (from: string, to: string) => {
      const problem = linkProblem(current.current, from, to);
      if (problem) return problem;
      remember();
      setEdges((es) => [...es, toFlowEdge({ id: edgeIdOf(from, to), from, to })]);
      return null;
    },
    [remember, setEdges]
  );

  const disconnect = useCallback(
    (from: string, to: string) => {
      remember();
      setEdges((es) => es.filter((e) => !(e.source === from && e.target === to)));
    },
    [remember, setEdges]
  );

  return {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    graph,
    selected,
    select,
    addNode,
    updateNode,
    removeNode,
    addSubtopic,
    updateSubtopic,
    removeSubtopic,
    moveSubtopic,
    connect,
    disconnect,
    remember,
    undo,
    canUndo: undoCount > 0,
    clearHistory,
  };
};

export type RoadmapGraphApi = ReturnType<typeof useRoadmapGraph>;
