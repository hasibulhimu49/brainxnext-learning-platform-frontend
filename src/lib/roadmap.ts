import type { CourseProgress, Enrollment } from "@/types/learning";
import type { RoadmapEdge, RoadmapNode, RoadmapSubtopic } from "@/types/path";

/*
 * Roadmap graph rules (F-012), shared by the pages and the mock API. Pure functions only.
 *
 * Topic (node) states, highest first:
 *   completed   — marked complete, its linked course / lesson is finished, or all its sub-topics are done
 *   in_progress — its linked course (or lesson) has been started, or one of its sub-topics is done or started
 *   locked      — a prerequisite isn't completed yet
 *   available   — none of the above
 * A started topic shows "in progress" even if a prerequisite is missing: the lock is soft.
 *
 * Sub-topics are a topic's checklist. Each has the same four states (marked, or its own course / lesson),
 * and is locked while its topic's prerequisites aren't done. A topic with sub-topics completes through them.
 */

export type NodeState = "completed" | "in_progress" | "available" | "locked";

/** Anything that can be done: a topic or a sub-topic. */
type Item = Pick<RoadmapSubtopic, "id" | "courseId" | "lessonId">;

/** What is known about the learner. Empty for a guest. */
export interface LearnerFacts {
  /** topic and sub-topic ids the learner marked complete */
  marked: ReadonlySet<string>;
  /** enrolled course ids → started / finished */
  courses: ReadonlyMap<string, { started: boolean; completed: boolean }>;
  /** course id → completed lesson ids and the lesson last opened (only for courses that lesson links point to) */
  lessons: ReadonlyMap<string, { completed: ReadonlySet<string>; last: string | null }>;
}

export const NO_FACTS: LearnerFacts = { marked: new Set(), courses: new Map(), lessons: new Map() };

/** Topics and their sub-topics in one list. */
const allItems = (nodes: readonly RoadmapNode[]): Item[] => nodes.flatMap((n) => [n, ...n.subtopics]);

/** Course ids that lesson links point to: their lesson progress is needed for the states. */
export const lessonCourseIds = (nodes: readonly RoadmapNode[]) => [
  ...new Set(allItems(nodes).flatMap((n) => (n.courseId && n.lessonId ? [n.courseId] : []))),
];

/** Build the facts from the API's own shapes (used by the page and by the mock, so both agree). */
export const learnerFacts = (
  marked: readonly string[],
  enrollments: readonly Pick<Enrollment, "courseId" | "pct" | "completedAt">[],
  progress: readonly Pick<CourseProgress, "courseId" | "completed" | "lastLessonId">[]
): LearnerFacts => ({
  marked: new Set(marked),
  courses: new Map(enrollments.map((e) => [e.courseId, { started: e.pct > 0, completed: !!e.completedAt }])),
  lessons: new Map(progress.map((p) => [p.courseId, { completed: new Set(p.completed), last: p.lastLessonId }])),
});

/** Prerequisite ids of every topic. */
export const parentsOf = (edges: readonly RoadmapEdge[]) => {
  const map = new Map<string, string[]>();
  for (const e of edges) map.set(e.to, [...(map.get(e.to) ?? []), e.from]);
  return (id: string) => map.get(id) ?? [];
};

export const childrenOf = (edges: readonly RoadmapEdge[]) => {
  const map = new Map<string, string[]>();
  for (const e of edges) map.set(e.from, [...(map.get(e.from) ?? []), e.to]);
  return (id: string) => map.get(id) ?? [];
};

/** Done through the learner's own work (course / lesson finished), not counting a manual mark. */
const doneByLearning = (item: Item, facts: LearnerFacts) => {
  if (!item.courseId) return false;
  if (item.lessonId) return facts.lessons.get(item.courseId)?.completed.has(item.lessonId) ?? false;
  return facts.courses.get(item.courseId)?.completed ?? false;
};

const isStarted = (item: Item, facts: LearnerFacts) => {
  if (!item.courseId) return false;
  if (item.lessonId) return facts.lessons.get(item.courseId)?.last === item.lessonId;
  return facts.courses.get(item.courseId)?.started ?? false;
};

/** A sub-topic is done when marked or learned. */
export const isSubtopicDone = (sub: Item, facts: LearnerFacts) => facts.marked.has(sub.id) || doneByLearning(sub, facts);

/** A topic is done when marked, learned, or every one of its sub-topics is done. */
export const isNodeDone = (node: RoadmapNode, facts: LearnerFacts) =>
  facts.marked.has(node.id) ||
  doneByLearning(node, facts) ||
  (node.subtopics.length > 0 && node.subtopics.every((s) => isSubtopicDone(s, facts)));

/** Done / total sub-topics of a topic (for its badge). */
export const subtopicProgress = (node: RoadmapNode, facts: LearnerFacts) => ({
  done: node.subtopics.filter((s) => isSubtopicDone(s, facts)).length,
  total: node.subtopics.length,
});

/** The state of every topic and every sub-topic, by id. */
export const nodeStates = (nodes: readonly RoadmapNode[], edges: readonly RoadmapEdge[], facts: LearnerFacts) => {
  const parents = parentsOf(edges);
  const done = new Set(nodes.filter((n) => isNodeDone(n, facts)).map((n) => n.id));
  const states = new Map<string, NodeState>();
  for (const n of nodes) {
    const locked = parents(n.id).some((p) => !done.has(p));
    const subStarted = n.subtopics.some((s) => isSubtopicDone(s, facts) || isStarted(s, facts));
    states.set(n.id, done.has(n.id) ? "completed" : isStarted(n, facts) || subStarted ? "in_progress" : locked ? "locked" : "available");
    for (const s of n.subtopics) {
      states.set(s.id, isSubtopicDone(s, facts) ? "completed" : isStarted(s, facts) ? "in_progress" : locked ? "locked" : "available");
    }
  }
  return states;
};

/** The topic a sub-topic id belongs to (or the topic itself), with the sub-topic when it is one. */
export const findItem = (nodes: readonly RoadmapNode[], id: string) => {
  for (const node of nodes) {
    if (node.id === id) return { node, sub: undefined };
    const sub = node.subtopics.find((s) => s.id === id);
    if (sub) return { node, sub };
  }
  return undefined;
};

/** Prerequisites not done yet for a topic, or for a sub-topic's topic (what blocks "Mark complete"). */
export const missingPrerequisites = (id: string, nodes: readonly RoadmapNode[], edges: readonly RoadmapEdge[], facts: LearnerFacts) => {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const topicId = findItem(nodes, id)?.node.id ?? id;
  return parentsOf(edges)(topicId)
    .map((p) => byId.get(p))
    .filter((n): n is RoadmapNode => !!n && !isNodeDone(n, facts));
};

/** True when `to` can already reach `from`, so adding from → to would close a loop. */
export const wouldCreateCycle = (edges: readonly RoadmapEdge[], from: string, to: string) => {
  if (from === to) return true;
  const children = childrenOf(edges);
  const seen = new Set<string>();
  const stack = [to];
  while (stack.length) {
    const id = stack.pop() ?? "";
    if (id === from) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...children(id));
  }
  return false;
};

/** True when the graph has a loop. */
export const hasCycle = (nodes: readonly Pick<RoadmapNode, "id">[], edges: readonly RoadmapEdge[]) => depthsOf(nodes, edges) === null;

/**
 * Stage of each topic: 0 for topics without prerequisites, otherwise one more than its deepest prerequisite.
 * null when the graph has a loop.
 */
export const depthsOf = (nodes: readonly Pick<RoadmapNode, "id">[], edges: readonly RoadmapEdge[]): Map<string, number> | null => {
  const ids = new Set(nodes.map((n) => n.id));
  const valid = edges.filter((e) => ids.has(e.from) && ids.has(e.to));
  const indegree = new Map(nodes.map((n) => [n.id, 0]));
  for (const e of valid) indegree.set(e.to, (indegree.get(e.to) ?? 0) + 1);
  const children = childrenOf(valid);
  const depth = new Map<string, number>();
  const queue = nodes.filter((n) => indegree.get(n.id) === 0).map((n) => n.id);
  for (const id of queue) depth.set(id, 0);
  let visited = 0;
  while (queue.length) {
    const id = queue.shift() ?? "";
    visited++;
    for (const c of children(id)) {
      depth.set(c, Math.max(depth.get(c) ?? 0, (depth.get(id) ?? 0) + 1));
      const left = (indegree.get(c) ?? 0) - 1;
      indegree.set(c, left);
      if (left === 0) queue.push(c);
    }
  }
  return visited === nodes.length ? depth : null;
};

/** Topics in learning order: by stage, then top-to-bottom and left-to-right. Loops fall back to position order. */
export const orderedNodes = (nodes: readonly RoadmapNode[], edges: readonly RoadmapEdge[]) => {
  const depth = depthsOf(nodes, edges);
  return [...nodes].sort((a, b) => (depth?.get(a.id) ?? 0) - (depth?.get(b.id) ?? 0) || a.y - b.y || a.x - b.x);
};

/** Topics grouped by stage (for the list view). */
export const stagesOf = (nodes: readonly RoadmapNode[], edges: readonly RoadmapEdge[]) => {
  const depth = depthsOf(nodes, edges);
  const stages: RoadmapNode[][] = [];
  for (const n of orderedNodes(nodes, edges)) {
    const d = depth?.get(n.id) ?? 0;
    (stages[d] ??= []).push(n);
  }
  return stages.filter(Boolean);
};
