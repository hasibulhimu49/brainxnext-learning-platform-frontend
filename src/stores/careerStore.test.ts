import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { watchSessionChanges } from "@/queries/auth";
import { useAuthStore } from "./authStore";
import { CAREER_STORAGE_KEY, sanitizeCareer, useCareerStore } from "./careerStore";

describe("careerStore (F-015)", () => {
  it("keeps one goal, the pace and the last quiz, in the browser", () => {
    const s = useCareerStore.getState();
    s.setGoal("data-analyst");
    s.setGoal("backend-developer");
    s.setHours(15);
    s.setHours(7); // not a choice: ignored
    s.saveQuiz([1, 2], null);
    const now = useCareerStore.getState();
    expect(now.goal?.pathId).toBe("backend-developer");
    expect(now.hours).toBe(15);
    expect(now.answers).toEqual([1, 2]);
    expect(localStorage.getItem(CAREER_STORAGE_KEY)).toContain('"pathId":"backend-developer"');
    useCareerStore.getState().saveQuiz([0], 4);
    expect(useCareerStore.getState().hours).toBe(4);
  });

  it("drops stored data that isn't valid", () => {
    expect(sanitizeCareer({ goal: { pathId: "x", setAt: "nope" }, hours: 99, answers: [1, -1] })).toEqual({
      goal: null,
      hours: null,
      answers: [],
    });
    expect(sanitizeCareer("junk")).toEqual({ goal: null, hours: null, answers: [] });
    expect(sanitizeCareer({ goal: { pathId: "x", setAt: "2026-12-19T00:00:00Z" }, hours: 8, answers: [0] })).toEqual({
      goal: { pathId: "x", setAt: "2026-12-19T00:00:00Z" },
      hours: 8,
      answers: [0],
    });
  });

  it("is cleared on sign-out, not on sign-in", () => {
    const stop = watchSessionChanges(new QueryClient());
    useCareerStore.getState().saveQuiz([0], 8);
    useAuthStore.setState({ token: "t" });
    expect(useCareerStore.getState().hours).toBe(8);
    useCareerStore.getState().setGoal("backend-developer");
    useAuthStore.setState({ token: null });
    expect(useCareerStore.getState()).toMatchObject({ goal: null, hours: null, answers: [] });
    stop();
  });
});
