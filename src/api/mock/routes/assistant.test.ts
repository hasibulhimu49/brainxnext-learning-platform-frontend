import { describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/api/envelope";
import { assistantService } from "@/services/assistantService";
import { answer } from "./assistant";

describe("Next AI demo answers (F-005)", () => {
  it("recommends courses for a topic, free first", () => {
    const r = answer("I want to learn Java");
    expect(r.courses?.[0]).toMatchObject({ id: "java-generics", free: true });
    expect(r.links?.some((l) => l.to === "/courses")).toBe(true);
  });

  it("knows the Pro price, the promo code and refunds", () => {
    expect(answer("How much is Pro?").text).toContain("৳1,900");
    expect(answer("any discount code?").text).toContain("LEARN20");
    expect(answer("Can I get a refund?").text).toMatch(/30-day money-back/);
  });

  it("uses the open lesson when the learner is stuck", () => {
    const r = answer("I'm stuck on this lesson", { courseId: "java-generics", lessonId: "1-1" });
    expect(r.text).toContain("Generics in Java");
    expect(r.links?.[0]?.to).toBe("/learn/java-generics/1-1");
  });

  it("falls back to Help and Contact when it has no answer", () => {
    expect(answer("zzz qqq").links?.map((l) => l.to)).toEqual(["/help", "/contact"]);
  });

  it("answers through the API and rejects an empty message", async () => {
    await expect(assistantService.ask("hello", { path: "/" })).resolves.toHaveProperty("text");
    await expect(assistantService.ask("   ", { path: "/" })).rejects.toMatchObject({ code: API_ERROR_CODES.validation });
  });
});

describe("Next AI career replies (F-015)", () => {
  it("points confused learners to the career quiz and roadmaps", () => {
    for (const q of [
      "I'm confused about my career",
      "what should I do after graduation?",
      "I want to switch career",
      "Help me choose a career",
    ]) {
      expect(answer(q).links?.map((l) => l.to)).toEqual(["/paths/find", "/paths"]);
    }
    // course questions are unchanged
    expect(answer("Which course should I start with?").courses?.length).toBeGreaterThan(0);
  });

  it("answers distress gently, says it isn't a counsellor, and gives an emergency number for self-harm", () => {
    const sad = answer("I feel depressed and hopeless about the future");
    expect(sad.text).toContain("not a counsellor");
    expect(sad.links?.map((l) => l.to)).toContain("/support");
    const urgent = answer("I want to kill myself");
    expect(urgent.text).toContain("999");
    expect(urgent.courses).toBeUndefined();
    // a greeting first doesn't hide it
    expect(answer("hi, I want to kill myself").text).toContain("999");
    expect(answer("hey I feel so depressed").text).toContain("not a counsellor");
  });

  it("leaves lesson help and course questions alone", () => {
    expect(answer("I'm confused about this lesson", { courseId: "java-generics", lessonId: "1-1" }).text).toContain("You're on");
    expect(answer("What should I learn to become a React developer?").courses?.length).toBeGreaterThan(0);
    expect(answer("Will this course help me get a job?").links?.map((l) => l.to)).not.toContain("/paths/find");
  });
});
