import { describe, expect, it } from "vitest";
import type { LearningPath, RoadmapNode, RoadmapSubtopic } from "@/types/path";
import { learnedTopics, remainingTopics, skillCheckChanges, topicHours, weeklyPlan, withDependents, withPrerequisites } from "./careerPlan";
import { learnerFacts, NO_FACTS, nodeStates } from "./roadmap";

const sub = (id: string): RoadmapSubtopic => ({ id, title: id, summary: "", courseId: null, lessonId: null, videoUrl: null });
const topic = (id: string, y: number, extra: Partial<RoadmapNode> = {}): RoadmapNode => ({
  id,
  title: id.toUpperCase(),
  summary: "",
  courseId: null,
  lessonId: null,
  subtopics: [],
  x: 0,
  y,
  ...extra,
});

/** a → b (with a checklist) → d, a → c (a 10-hour course) → d */
const PATH: LearningPath = {
  id: "p",
  title: "P",
  tagline: "",
  description: "",
  icon: "dns",
  grad: "",
  level: "Beginner",
  outcomes: [],
  status: "published",
  career: null,
  updatedAt: "2026-12-19T00:00:00.000Z",
  nodes: [
    topic("a", 0),
    topic("b", 1, { subtopics: [sub("b1"), sub("b2"), sub("b3")] }),
    topic("c", 1, { courseId: "course-c" }),
    topic("d", 2, { courseId: "course-d", lessonId: "1-1" }),
  ],
  edges: [
    { id: "1", from: "a", to: "b" },
    { id: "2", from: "a", to: "c" },
    { id: "3", from: "b", to: "d" },
    { id: "4", from: "c", to: "d" },
  ],
};
const HOURS = new Map([["course-c", 10]]);

const stateOf = (marked: string[], courses: { courseId: string; pct: number; completedAt: string | null }[] = []) => {
  const facts = learnerFacts(marked, courses, []);
  return { facts, states: nodeStates(PATH.nodes, PATH.edges, facts) };
};

describe("skill check (F-015)", () => {
  it("ticks a topic's prerequisites, and unticking clears what builds on it", () => {
    expect([...withPrerequisites(["d"], PATH.edges)].sort()).toEqual(["a", "b", "c", "d"]);
    expect([...withPrerequisites(["b"], PATH.edges)].sort()).toEqual(["a", "b"]);
    expect([...withDependents(["c"], PATH.edges)].sort()).toEqual(["c", "d"]);
  });

  it("saves in learning order, a checklist through its sub-topics, removals last", () => {
    const { facts, states } = stateOf(["b1", "c"]);
    const known = new Set(["a", "b"]);
    expect(skillCheckChanges(PATH, known, states, facts)).toEqual([
      { nodeId: "a", completed: true },
      { nodeId: "b2", completed: true },
      { nodeId: "b3", completed: true },
      // c was marked and is no longer known
      { nodeId: "c", completed: false },
    ]);
    // nothing to do when the ticks match the state
    const done = stateOf(["a", "c"]);
    expect(skillCheckChanges(PATH, new Set(["a", "c"]), done.states, done.facts)).toEqual([]);
  });

  it("never unticks what was finished by learning", () => {
    const { facts, states } = stateOf(["a"], [{ courseId: "course-c", pct: 100, completedAt: "2026-12-01" }]);
    expect(learnedTopics(PATH.nodes, facts)).toEqual(new Set(["c"]));
    expect(skillCheckChanges(PATH, new Set(), states, facts)).toEqual([{ nodeId: "a", completed: false }]);
    // marked as well as learned: still fixed, since removing the mark wouldn't undo it
    const both = stateOf(["a", "c"], [{ courseId: "course-c", pct: 100, completedAt: "2026-12-01" }]);
    expect(learnedTopics(PATH.nodes, both.facts)).toEqual(new Set(["c"]));
  });
});

describe("skill gap and weekly plan (F-015)", () => {
  it("counts a course's hours, 1 per open sub-topic, else the 2-hour estimate", () => {
    const [a, b, c, d] = PATH.nodes as [RoadmapNode, RoadmapNode, RoadmapNode, RoadmapNode];
    expect(topicHours(c, HOURS, NO_FACTS)).toMatchObject({ hours: 10, estimated: false });
    expect(topicHours(b, HOURS, stateOf(["b1"]).facts)).toMatchObject({ hours: 2, estimated: true });
    expect(topicHours(a, HOURS, NO_FACTS)).toMatchObject({ hours: 2, estimated: true });
    // a lesson link isn't the whole course
    expect(topicHours(d, HOURS, NO_FACTS)).toMatchObject({ hours: 2, estimated: true });
  });

  it("lists what is left in learning order", () => {
    const { facts, states } = stateOf(["a"]);
    expect(remainingTopics(PATH, states, HOURS, facts).map((t) => [t.node.id, t.hours])).toEqual([
      ["b", 3],
      ["c", 10],
      ["d", 2],
    ]);
  });

  it("packs topics into weeks from today; a long topic carries on into the next week", () => {
    const { facts, states } = stateOf(["a"]);
    const weeks = weeklyPlan(remainingTopics(PATH, states, HOURS, facts), 8, new Date(2026, 11, 19));
    expect(weeks.map((w) => [w.week, w.starts, w.items.map((i) => `${i.node.id}:${i.hours}${i.continues ? "+" : ""}`)])).toEqual([
      [1, "2026-12-19", ["b:3", "c:5+"]],
      [2, "2026-12-26", ["c:5", "d:2"]],
    ]);
    expect(weeks[1]?.items[0]?.continued).toBe(true);
    expect(weeklyPlan([], 8)).toEqual([]);
  });
});
