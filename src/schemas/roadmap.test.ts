import { describe, expect, it } from "vitest";
import type { RoadmapNode } from "@/types/path";
import { defaultRoadmapDetails, emptyCareer, roadmapDraftSchema, roadmapPublishSchema } from "./roadmap";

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

describe("career information (F-014)", () => {
  const career = (extra = {}) => ({ career: { ...emptyCareer(), ...extra } });
  const fresher = { min: 30000, max: 45000 };

  it("saves a blank career as null, and accepts payloads without one", () => {
    expect(roadmapDraftSchema.parse(values([topic("a")], [], career())).career).toBeNull();
    const { career: _none, ...withoutCareer } = values([topic("a")]);
    expect(roadmapDraftSchema.parse(withoutCareer).career).toBeNull();
    const filled = roadmapDraftSchema.parse(values([topic("a")], [], career({ dayToDay: " APIs all day ", traits: ["logic"] })));
    expect(filled.career).toMatchObject({ dayToDay: "APIs all day", traits: ["logic"] });
  });

  it("checks ranges and traits", () => {
    const at = (r: Parameters<typeof paths>[0]) => paths(r);
    expect(at(roadmapDraftSchema.safeParse(values([], [], career({ jobReadyMonths: { min: 9, max: 6 } }))))).toContainEqual([
      "career",
      "jobReadyMonths",
    ]);
    expect(
      at(
        roadmapDraftSchema.safeParse(values([], [], career({ salary: { fresher: { min: Number.NaN, max: 5 }, mid: null, senior: null } })))
      )
    ).toContainEqual(["career", "salary", "fresher", "min"]);
    expect(at(roadmapDraftSchema.safeParse(values([], [], career({ traits: ["logic", "data", "build", "visual"] }))))).toContainEqual([
      "career",
      "traits",
    ]);
    expect(at(roadmapDraftSchema.safeParse(values([], [], career({ traits: ["logic", "logic"] }))))).toContainEqual(["career", "traits"]);
  });

  it("publishes salary figures only with their source", () => {
    const salary = { fresher, mid: null, senior: null };
    // a draft may hold figures without a source
    expect(roadmapDraftSchema.safeParse(values([topic("a")], [], career({ salary }))).success).toBe(true);
    expect(paths(roadmapPublishSchema.safeParse(values([topic("a")], [], career({ salary }))))).toEqual([["career", "salarySource"]]);
    expect(roadmapPublishSchema.safeParse(values([topic("a")], [], career({ salary, salarySource: "Team survey 2026" }))).success).toBe(
      true
    );
  });
});

describe("interview questions (F-015)", () => {
  const withQuestions = (interview: object[]) =>
    values([{ id: "a", title: "a", summary: "", courseId: null, lessonId: null, x: 0, y: 0 }], [], {
      career: { ...emptyCareer(), interview },
    });

  it("drafts may hold unfinished questions; publishing needs the text and a key point", () => {
    const unfinished = withQuestions([{ id: "q1", question: "", points: [] }]);
    expect(roadmapDraftSchema.safeParse(unfinished).success).toBe(true);
    expect(paths(roadmapPublishSchema.safeParse(unfinished))).toEqual([
      ["career", "interview", 0, "question"],
      ["career", "interview", 0, "points"],
    ]);
    expect(roadmapPublishSchema.safeParse(withQuestions([{ id: "q1", question: "Why SQL?", points: ["Data lives there"] }])).success).toBe(
      true
    );
  });

  it("limits questions and points, and needs unique ids", () => {
    const q = (id: string, points = ["x"]) => ({ id, question: "Q", points });
    expect(roadmapDraftSchema.safeParse(withQuestions(Array.from({ length: 16 }, (_, i) => q(`q${i}`)))).success).toBe(false);
    expect(roadmapDraftSchema.safeParse(withQuestions([q("q1", ["1", "2", "3", "4", "5", "6"])])).success).toBe(false);
    expect(roadmapDraftSchema.safeParse(withQuestions([q("q1"), q("q1")])).success).toBe(false);
  });
});
