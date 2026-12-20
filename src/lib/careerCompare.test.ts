import { describe, expect, it } from "vitest";
import { COURSES as SEED_COURSES } from "@/api/mock/db/courses";
import { SEED_PATHS } from "@/api/mock/db/paths";
import type { LearningPath } from "@/types/path";
import { compareLink, compareRows, linkedCourses, NO_VALUE, parseCompareIds } from "./careerCompare";

const paths = SEED_PATHS();
const byId = (id: string) => {
  const p = paths.find((x) => x.id === id);
  if (!p) throw new Error(id);
  return p;
};
const valuesOf = (rows: ReturnType<typeof compareRows>, label: string) => rows.find((r) => r.label === label)?.values;

describe("compare careers (F-016)", () => {
  it("reads the roadmaps in the link: known ones, each once, at most three", () => {
    expect(parseCompareIds("data-analyst.backend-developer", paths).map((p) => p.id)).toEqual(["data-analyst", "backend-developer"]);
    expect(parseCompareIds("nope.data-analyst.data-analyst..", paths).map((p) => p.id)).toEqual(["data-analyst"]);
    expect(parseCompareIds("backend-developer.data-analyst.ai-engineer.product-designer", paths)).toHaveLength(3);
    expect(parseCompareIds(null, paths)).toEqual([]);
    expect(compareLink(["a", "b"])).toBe("/paths/compare?ids=a.b");
    expect(compareLink([])).toBe("/paths/compare");
  });

  it("builds a row per fact, one value per roadmap", () => {
    const chosen = [byId("backend-developer"), byId("data-analyst")];
    const rows = compareRows(chosen, SEED_COURSES, null);
    expect(valuesOf(rows, "Demand")).toEqual(["High demand", "Growing demand"]);
    expect(valuesOf(rows, "Ways of working")).toEqual(["Office · Remote · Freelance", "Office · Remote"]);
    expect(valuesOf(rows, "Time to job-ready")).toEqual(["8 – 12 months", "6 – 9 months"]);
    expect(valuesOf(rows, "Fresher salary (a month)")).toEqual(["৳25,000 – ৳40,000", "৳25,000 – ৳35,000"]);
    expect(valuesOf(rows, "Topics")).toEqual(chosen.map((p) => String(p.nodes.length)));
    const courses = linkedCourses(byId("backend-developer"), SEED_COURSES);
    expect(valuesOf(rows, "Courses")?.[0]).toBe(`${courses.length} (${courses.filter((c) => c.free).length} free)`);
    // the pace row needs the learner's hours
    expect(rows.some((r) => r.label.startsWith("At "))).toBe(false);
    expect(valuesOf(compareRows(chosen, SEED_COURSES, 8), "At 8 hours a week")?.[0]).toMatch(/^About \d+ weeks?$/);
  });

  it("shows a dash for what a roadmap doesn't have, and never a salary without its source", () => {
    const bare: LearningPath = { ...byId("product-designer"), career: null };
    const backend = byId("backend-developer");
    const unsourced: LearningPath = { ...backend, id: "x", career: backend.career && { ...backend.career, salarySource: "" } };
    const rows = compareRows([backend, bare, unsourced], SEED_COURSES, null);
    expect(valuesOf(rows, "Demand")).toEqual(["High demand", NO_VALUE, "High demand"]);
    expect(valuesOf(rows, "What the job is like")?.[1]).toBe(NO_VALUE);
    expect(valuesOf(rows, "Mid level salary (a month)")).toEqual(["৳60,000 – ৳1,20,000", NO_VALUE, NO_VALUE]);
    expect(valuesOf(rows, "Salary source")).toEqual(["Sample figures for the demo, not real market data", NO_VALUE, NO_VALUE]);
    // no roadmap can show a salary: the salary rows go
    const none = compareRows([bare, unsourced], SEED_COURSES, null);
    expect(none.some((r) => r.label.includes("alary"))).toBe(false);
  });
});
