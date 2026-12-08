import { describe, expect, it } from "vitest";
import type { RoadmapEdge, RoadmapNode } from "@/types/path";
import {
  depthsOf,
  hasCycle,
  learnerFacts,
  missingPrerequisites,
  NO_FACTS,
  nodeStates,
  orderedNodes,
  stagesOf,
  findItem,
  subtopicProgress,
  wouldCreateCycle,
} from "./roadmap";

/* a → b, a → c, (b, c) → d;  c links a course, d one lesson of it */
const node = (id: string, x: number, y: number, courseId: string | null = null, lessonId: string | null = null): RoadmapNode => ({
  id,
  title: id.toUpperCase(),
  summary: "",
  courseId,
  lessonId,
  subtopics: [],
  x,
  y,
});
const NODES = [node("d", 100, 300, "js", "2-1"), node("c", 200, 150, "js"), node("b", 0, 150), node("a", 100, 0)];
const edge = (from: string, to: string): RoadmapEdge => ({ id: `${from}>${to}`, from, to });
const EDGES = [edge("a", "b"), edge("a", "c"), edge("b", "d"), edge("c", "d")];

const facts = (marked: string[], course?: { pct: number; done?: boolean }, lessons?: { completed: string[]; last: string | null }) =>
  learnerFacts(
    marked,
    course ? [{ courseId: "js", pct: course.pct, completedAt: course.done ? "2026-12-01T00:00:00.000Z" : null }] : [],
    lessons ? [{ courseId: "js", completed: lessons.completed, lastLessonId: lessons.last }] : []
  );

describe("node states (F-012)", () => {
  it("guests: roots are available, everything else locked", () => {
    expect(Object.fromEntries(nodeStates(NODES, EDGES, NO_FACTS))).toEqual({
      a: "available",
      b: "locked",
      c: "locked",
      d: "locked",
    });
  });

  it("marking a parent unlocks its children; a join needs every parent", () => {
    const states = nodeStates(NODES, EDGES, facts(["a", "b"]));
    expect(Object.fromEntries(states)).toEqual({ a: "completed", b: "completed", c: "available", d: "locked" });
  });

  it("a started course is in progress even before its prerequisites are done (soft lock)", () => {
    expect(nodeStates(NODES, EDGES, facts([], { pct: 20 })).get("c")).toBe("in_progress");
    expect(nodeStates(NODES, EDGES, facts([], { pct: 0 })).get("c")).toBe("locked");
  });

  it("a finished course or lesson completes its node without a mark", () => {
    const states = nodeStates(NODES, EDGES, facts(["a"], { pct: 100, done: true }, { completed: ["2-1"], last: "2-1" }));
    expect(states.get("c")).toBe("completed");
    expect(states.get("d")).toBe("completed");
  });

  it("a lesson node is in progress while it is the lesson last opened", () => {
    expect(nodeStates(NODES, EDGES, facts([], { pct: 10 }, { completed: [], last: "2-1" })).get("d")).toBe("in_progress");
  });

  it("lists the prerequisites still missing", () => {
    expect(missingPrerequisites("d", NODES, EDGES, facts(["a", "b"])).map((n) => n.id)).toEqual(["c"]);
    expect(missingPrerequisites("a", NODES, EDGES, NO_FACTS)).toEqual([]);
  });
});

describe("graph helpers", () => {
  it("finds loops before they are made", () => {
    expect(wouldCreateCycle(EDGES, "d", "a")).toBe(true);
    expect(wouldCreateCycle(EDGES, "b", "b")).toBe(true);
    expect(wouldCreateCycle(EDGES, "b", "c")).toBe(false);
    expect(hasCycle(NODES, EDGES)).toBe(false);
    expect(hasCycle(NODES, [...EDGES, edge("d", "a")])).toBe(true);
  });

  it("orders by stage, then position", () => {
    expect(Object.fromEntries(depthsOf(NODES, EDGES) ?? [])).toEqual({ a: 0, b: 1, c: 1, d: 2 });
    expect(orderedNodes(NODES, EDGES).map((n) => n.id)).toEqual(["a", "b", "c", "d"]);
    expect(stagesOf(NODES, EDGES).map((s) => s.map((n) => n.id))).toEqual([["a"], ["b", "c"], ["d"]]);
    // a loop still gives an order (by position) instead of throwing
    expect(orderedNodes(NODES, [...EDGES, edge("d", "a")])).toHaveLength(4);
  });
});

describe("sub-topics (F-012)", () => {
  const sub = (id: string, courseId: string | null = null, lessonId: string | null = null) => ({
    id,
    title: id.toUpperCase(),
    summary: "",
    courseId,
    lessonId,
    videoUrl: null,
  });
  // b has a two-step checklist; the second step is a lesson of js
  const B = { ...node("b", 0, 150), subtopics: [sub("b1"), sub("b2", "js", "1-1")] };
  const WITH_SUBS = NODES.map((n) => (n.id === "b" ? B : n));

  it("share their topic's lock", () => {
    expect(nodeStates(WITH_SUBS, EDGES, NO_FACTS).get("b1")).toBe("locked"); // b needs a
    expect(nodeStates(WITH_SUBS, EDGES, facts(["a"])).get("b1")).toBe("available");
    expect(missingPrerequisites("b1", WITH_SUBS, EDGES, NO_FACTS).map((n) => n.id)).toEqual(["a"]);
    expect(missingPrerequisites("b1", WITH_SUBS, EDGES, facts(["a"]))).toEqual([]);
  });

  it("a ticked step puts the topic in progress; the last one completes it and unlocks what follows", () => {
    const one = nodeStates(WITH_SUBS, EDGES, facts(["a", "b1"]));
    expect(one.get("b1")).toBe("completed");
    expect(one.get("b")).toBe("in_progress");
    expect(subtopicProgress(B, facts(["a", "b1"]))).toEqual({ done: 1, total: 2 });

    // b2 is done by finishing its lesson, without a mark
    const all = nodeStates(WITH_SUBS, EDGES, facts(["a", "b1", "c"], { pct: 30 }, { completed: ["1-1"], last: "1-1" }));
    expect(all.get("b2")).toBe("completed");
    expect(all.get("b")).toBe("completed");
    expect(all.get("d")).toBe("available");
  });

  it("are found by id with their topic; stages and order hold topics only", () => {
    expect(findItem(WITH_SUBS, "b2")).toMatchObject({ node: { id: "b" }, sub: { id: "b2" } });
    expect(findItem(WITH_SUBS, "b")?.sub).toBeUndefined();
    expect(findItem(WITH_SUBS, "zz")).toBeUndefined();
    expect(orderedNodes(WITH_SUBS, EDGES).map((n) => n.id)).toEqual(["a", "b", "c", "d"]);
    expect(stagesOf(WITH_SUBS, EDGES).map((s) => s.map((n) => n.id))).toEqual([["a"], ["b", "c"], ["d"]]);
  });
});
