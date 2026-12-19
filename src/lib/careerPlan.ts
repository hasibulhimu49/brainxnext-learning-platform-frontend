import { ESTIMATED_SUBTOPIC_HOURS, ESTIMATED_TOPIC_HOURS } from "@/constants/career";
import type { LearningPath, RoadmapEdge, RoadmapNode } from "@/types/path";
import { childrenOf, isNodeDone, isSubtopicDone, orderedNodes, parentsOf, type LearnerFacts, type NodeState } from "./roadmap";

/*
 * Career Compass phase 2 (F-015): skill check, skill gap and the weekly plan. Pure functions.
 */

/* ---------------- skill check ("I already know this") ---------------- */

const closure = (start: readonly string[], next: (id: string) => string[]) => {
  const seen = new Set<string>();
  const stack = [...start];
  while (stack.length) {
    const id = stack.pop() ?? "";
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...next(id));
  }
  return seen;
};

/** A topic and every prerequisite above it: what "I know this" ticks. */
export const withPrerequisites = (ids: readonly string[], edges: readonly RoadmapEdge[]) => closure(ids, parentsOf(edges));

/** A topic and every topic that builds on it: what unticking it clears. */
export const withDependents = (ids: readonly string[], edges: readonly RoadmapEdge[]) => closure(ids, childrenOf(edges));

export interface ProgressChange {
  nodeId: string;
  completed: boolean;
}

/**
 * The progress saves that turn the current state into `known` (topic ids), in an order the server accepts:
 * marks in learning order (prerequisites first), a topic with a checklist through its sub-topics,
 * then removals. Topics finished by learning are left alone.
 */
export const skillCheckChanges = (
  path: LearningPath,
  known: ReadonlySet<string>,
  states: ReadonlyMap<string, NodeState>,
  facts: LearnerFacts
) => {
  const changes: ProgressChange[] = [];
  const removals: ProgressChange[] = [];
  for (const node of orderedNodes(path.nodes, path.edges)) {
    const done = states.get(node.id) === "completed";
    if (known.has(node.id) && !done) {
      if (node.subtopics.length) {
        for (const s of node.subtopics) if (!isSubtopicDone(s, facts)) changes.push({ nodeId: s.id, completed: true });
      } else {
        changes.push({ nodeId: node.id, completed: true });
      }
    } else if (!known.has(node.id) && done) {
      // only the learner's own marks can be taken back
      for (const id of [node.id, ...node.subtopics.map((s) => s.id)]) {
        if (facts.marked.has(id)) removals.push({ nodeId: id, completed: false });
      }
    }
  }
  return [...changes, ...removals];
};

/**
 * Topics that are complete through learning alone (a finished course or lesson, or every sub-topic finished),
 * whatever the learner marked: unticking them in the skill check could never make them incomplete.
 */
export const learnedTopics = (nodes: readonly RoadmapNode[], facts: LearnerFacts) => {
  const withoutMarks: LearnerFacts = { ...facts, marked: new Set() };
  return new Set(nodes.filter((n) => isNodeDone(n, withoutMarks)).map((n) => n.id));
};

/* ---------------- skill gap and weekly plan ---------------- */

export interface TopicHours {
  node: RoadmapNode;
  hours: number;
  /** true when the hours are our estimate rather than a course's length */
  estimated: boolean;
}

/** Hours a topic still needs: its whole course's length, else 1 per sub-topic left, else the 2-hour estimate. */
export const topicHours = (node: RoadmapNode, courseHours: ReadonlyMap<string, number>, facts: LearnerFacts): TopicHours => {
  const course = node.courseId && !node.lessonId ? courseHours.get(node.courseId) : undefined;
  if (course) return { node, hours: course, estimated: false };
  if (node.subtopics.length) {
    const left = node.subtopics.filter((s) => !isSubtopicDone(s, facts)).length;
    return { node, hours: Math.max(1, left) * ESTIMATED_SUBTOPIC_HOURS, estimated: true };
  }
  return { node, hours: ESTIMATED_TOPIC_HOURS, estimated: true };
};

/** Topics not completed yet, in learning order, with their hours. */
export const remainingTopics = (
  path: LearningPath,
  states: ReadonlyMap<string, NodeState>,
  courseHours: ReadonlyMap<string, number>,
  facts: LearnerFacts
): TopicHours[] =>
  orderedNodes(path.nodes, path.edges)
    .filter((n) => states.get(n.id) !== "completed")
    .map((n) => topicHours(n, courseHours, facts));

export interface PlanWeek {
  /** 1 = this week */
  week: number;
  /** ISO date (yyyy-mm-dd) the week starts */
  starts: string;
  items: { node: RoadmapNode; hours: number; estimated: boolean; continued: boolean; continues: boolean }[];
}

const round = (n: number) => Math.round(n * 10) / 10;

/** The local date `days` after `from`, as yyyy-mm-dd (local, so it matches the learner's calendar). */
const addDays = (from: Date, days: number) => {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Pack the remaining topics into weeks of `perWeek` hours, starting this week (so a learner who fell behind
 * simply gets a fresh plan from today). A topic longer than what is left of a week carries on into the next.
 */
export const weeklyPlan = (topics: readonly TopicHours[], perWeek: number, today = new Date()): PlanWeek[] => {
  const cap = Math.max(1, perWeek);
  const weeks: PlanWeek[] = [];
  let cursor = 0;
  for (const t of topics) {
    let left = t.hours;
    let first = true;
    while (left > 1e-9) {
      const index = Math.floor(cursor / cap + 1e-9);
      const room = (index + 1) * cap - cursor;
      const used = Math.min(room, left);
      const week = (weeks[index] ??= { week: index + 1, starts: addDays(today, index * 7), items: [] });
      left -= used;
      week.items.push({ node: t.node, hours: round(used), estimated: t.estimated, continued: !first, continues: left > 1e-9 });
      cursor += used;
      first = false;
    }
  }
  return weeks.filter(Boolean);
};

export const totalHours = (topics: readonly TopicHours[]) => round(topics.reduce((sum, t) => sum + t.hours, 0));
