import { describe, expect, it } from "vitest";
import { SEED_PATHS } from "@/api/mock/db/paths";
import { CAREER_QUIZ } from "@/constants/career";
import type { CareerTrait, LearningPath } from "@/types/path";
import { formatAnswers, hoursPerWeek, matchCareers, parseAnswers, weeksAt } from "./careerMatch";

/** The index of the option with this label, per question, in order. */
const answer = (...labels: string[]) =>
  labels.map((label, i) => {
    const index = CAREER_QUIZ[i]?.options.findIndex((o) => o.label === label) ?? -1;
    if (index < 0) throw new Error(`No option "${label}" in question ${i + 1}`);
    return index;
  });

const BUILDER = answer(
  "Building something people can click and use",
  "Computer science or ICT",
  "Build a small app or website",
  "It runs fast and never breaks",
  "Alone, deep in focus",
  "Trace it step by step to the cause",
  "A little: a course or two",
  "6–10 hours"
);

const DESIGNER = answer(
  "Making a screen look clean and beautiful",
  "Art, design or architecture",
  "Redesign a poster or an app you use",
  "People say it's a joy to use",
  "Talking with users and the team",
  "Sketch a better way of doing it",
  "None yet",
  "3–5 hours"
);

const withTraits = (p: LearningPath, traits: CareerTrait[]): LearningPath => ({
  ...p,
  career: p.career ? { ...p.career, traits } : null,
});

describe("career quiz matching (F-014)", () => {
  it("reads and writes answers, ignoring anything malformed", () => {
    expect(parseAnswers("0.3.1")).toEqual([0, 3, 1]);
    expect(formatAnswers([0, 3, 1])).toBe("0.3.1");
    expect(parseAnswers(null)).toEqual([]);
    expect(parseAnswers("")).toEqual([]);
    expect(parseAnswers("0.x")).toEqual([]);
    // question 7 has three options
    expect(parseAnswers("0.0.0.0.0.0.3")).toEqual([]);
    expect(
      parseAnswers(
        Array(CAREER_QUIZ.length + 1)
          .fill("0")
          .join(".")
      )
    ).toEqual([]);
  });

  it("puts the closest roadmap first, with the person's own answers as reasons", () => {
    const [first, ...rest] = matchCareers(SEED_PATHS(), BUILDER);
    expect(first?.path.id).toBe("backend-developer");
    expect(first?.strength).toBe("strong");
    expect(first?.reasons).toEqual(["Building something people can click and use", "Computer science or ICT"]);
    expect(rest.length).toBeLessThanOrEqual(2);

    expect(matchCareers(SEED_PATHS(), DESIGNER)[0]?.path.id).toBe("product-designer");
  });

  it("leaves out drafts, roadmaps without traits and roadmaps no answer points to", () => {
    const paths = SEED_PATHS().map((p) =>
      p.id === "backend-developer" ? { ...p, status: "draft" as const } : p.id === "ai-engineer" ? withTraits(p, []) : p
    );
    const ids = matchCareers(paths, BUILDER).map((m) => m.path.id);
    expect(ids).not.toContain("backend-developer");
    expect(ids).not.toContain("ai-engineer");
    // nothing matches visual-only answers when no roadmap is visual
    const noVisual = SEED_PATHS().filter((p) => p.id !== "product-designer");
    const onlyVisual = answer(
      "Making a screen look clean and beautiful",
      "Art, design or architecture",
      "Redesign a poster or an app you use",
      "People say it's a joy to use",
      "A bit of everything",
      "Sketch a better way of doing it",
      "None yet",
      "3–5 hours"
    );
    expect(
      matchCareers(
        noVisual.map((p) => withTraits(p, ["logic"])),
        onlyVisual
      )
    ).toEqual([]);
  });

  it("uses the level fit to break a tie, then the roadmaps' own order", () => {
    const [a, b] = SEED_PATHS();
    if (!a || !b) throw new Error("seeds");
    const twins = [withTraits({ ...a, level: "Advanced" }, ["logic"]), withTraits({ ...b, level: "Beginner" }, ["logic"])];
    // "None yet" prefers the Beginner roadmap
    expect(
      matchCareers(
        twins,
        BUILDER.map((v, i) => (i === 6 ? 0 : v))
      )[0]?.path.id
    ).toBe(b.id);
    // same level: the first one stays first
    const same = twins.map((p) => ({ ...p, level: "Beginner" as const }));
    expect(matchCareers(same, BUILDER)[0]?.path.id).toBe(a.id);
  });

  it("estimates weeks from the hours a week", () => {
    expect(hoursPerWeek(BUILDER)).toBe(8);
    expect(hoursPerWeek(BUILDER.slice(0, 3))).toBeNull();
    expect(weeksAt(40, 8)).toBe(5);
    expect(weeksAt(41, 8)).toBe(6);
    expect(weeksAt(0, 8)).toBe(1);
  });
});
