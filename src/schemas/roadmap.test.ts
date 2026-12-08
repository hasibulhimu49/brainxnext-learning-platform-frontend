import { describe, expect, it } from "vitest";
import type { RoadmapNode } from "@/types/path";
import { defaultRoadmapDetails, roadmapDraftSchema, roadmapPublishSchema } from "./roadmap";

const topic = (id: string, extra: Partial<RoadmapNode> = {}) => ({
  id,
  title: id,
  summary: "",
  courseId: null,
  lessonId: null,
  x: 0,
  y: 0,
  ...extra,
});
const values = (nodes: object[], edges: { id: string; from: string; to: string }[] = [], extra = {}) => ({
  ...defaultRoadmapDetails(),
  title: "T",
  tagline: "Tag",
  nodes,
  edges,
  ...extra,
});
const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => r.error?.issues.map((i) => i.path) ?? [];

describe("roadmap schemas (F-012)", () => {
  it("gives topics without sub-topics an empty checklist", () => {
    const r = roadmapDraftSchema.parse(values([topic("a")]));
    expect(r.nodes[0]?.subtopics).toEqual([]);
  });

  it("drafts may be empty; publishing needs a title, a tagline and titled topics", () => {
    expect(roadmapDraftSchema.safeParse(values([], [], { title: "", tagline: "" })).success).toBe(true);
    const r = roadmapPublishSchema.safeParse(values([topic("a", { title: " " })], [], { title: "", tagline: "" }));
    expect(paths(r)).toEqual(expect.arrayContaining([["title"], ["tagline"], ["nodes", 0, "title"]]));
    expect(paths(roadmapPublishSchema.safeParse(values([])))).toContainEqual(["nodes"]);
  });

  it("refuses loops, self links, duplicates and dangling links", () => {
    const nodes = [topic("a"), topic("b")];
    const loop = [
      { id: "1", from: "a", to: "b" },
      { id: "2", from: "b", to: "a" },
    ];
    expect(paths(roadmapDraftSchema.safeParse(values(nodes, loop)))).toContainEqual(["edges"]);
    expect(paths(roadmapDraftSchema.safeParse(values(nodes, [{ id: "1", from: "a", to: "a" }])))).toContainEqual(["edges", 0]);
    expect(paths(roadmapDraftSchema.safeParse(values(nodes, [loop[0], { ...loop[0], id: "x" }] as typeof loop)))).toContainEqual([
      "edges",
      1,
    ]);
    expect(paths(roadmapDraftSchema.safeParse(values(nodes, [{ id: "1", from: "a", to: "zz" }])))).toContainEqual(["edges", 0]);
  });

  it("needs a lesson's course", () => {
    expect(paths(roadmapDraftSchema.safeParse(values([topic("a", { lessonId: "1-1" })])))).toContainEqual(["nodes", 0, "courseId"]);
  });

  it("checks sub-topics: titles to publish, unique ids, a lesson's course, a YouTube or Vimeo link", () => {
    const sub = (id: string, extra = {}) => ({ id, title: id, summary: "", courseId: null, lessonId: null, videoUrl: null, ...extra });
    const ok = values([
      topic("a", { subtopics: [sub("a1", { videoUrl: "  https://youtu.be/ircakgWb5qY " }), sub("a2", { videoUrl: "" })] }),
    ]);
    const parsed = roadmapPublishSchema.parse(ok);
    expect(parsed.nodes[0]?.subtopics.map((s) => s.videoUrl)).toEqual(["https://youtu.be/ircakgWb5qY", null]);

    const at = (j: number, field: string) => ["nodes", 0, "subtopics", j, field];
    expect(paths(roadmapPublishSchema.safeParse(values([topic("a", { subtopics: [sub("a1", { title: " " })] })])))).toContainEqual(
      at(0, "title")
    );
    // a draft may hold an untitled step
    expect(roadmapDraftSchema.safeParse(values([topic("a", { subtopics: [sub("a1", { title: "" })] })])).success).toBe(true);
    expect(
      paths(roadmapDraftSchema.safeParse(values([topic("a", { subtopics: [sub("a1", { videoUrl: "https://example.com/v" })] })])))
    ).toContainEqual(at(0, "videoUrl"));
    expect(paths(roadmapDraftSchema.safeParse(values([topic("a", { subtopics: [sub("a1", { lessonId: "1-1" })] })])))).toContainEqual(
      at(0, "courseId")
    );
    expect(roadmapDraftSchema.safeParse(values([topic("a", { subtopics: [sub("a")] })])).success).toBe(false);
    const tooMany = Array.from({ length: 13 }, (_, k) => sub(`s${k}`));
    expect(roadmapDraftSchema.safeParse(values([topic("a", { subtopics: tooMany })])).success).toBe(false);
  });
});
