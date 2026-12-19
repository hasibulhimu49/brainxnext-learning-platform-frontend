import { CAREER_QUIZ, type QuizQuestion } from "@/constants/career";
import type { CareerTrait, LearningPath } from "@/types/path";

/*
 * Career quiz scoring (F-014). Pure functions: answers in, ranked roadmaps out. Nothing is stored.
 * Answers are one option index per question, in order, kept in the URL as "0.2.1".
 */

/** The answers in a `?a=` value; anything malformed or out of range gives no answers (the quiz starts over). */
export const parseAnswers = (raw: string | null, quiz: readonly QuizQuestion[] = CAREER_QUIZ): number[] => {
  if (!raw) return [];
  const parts = raw.split(".");
  if (parts.length > quiz.length) return [];
  const answers = parts.map((p) => (/^\d$/.test(p) ? Number(p) : -1));
  return answers.every((a, i) => a >= 0 && a < (quiz[i]?.options.length ?? 0)) ? answers : [];
};

export const formatAnswers = (answers: readonly number[]) => answers.join(".");

export type MatchStrength = "strong" | "good" | "weak";

export const MATCH_LABELS: Record<MatchStrength, string> = { strong: "Strong match", good: "Good match", weak: "Worth a look" };

export interface CareerMatch {
  path: LearningPath;
  strength: MatchStrength;
  /** the person's own answers that point to this roadmap, up to two */
  reasons: string[];
}

const overlap = (a: readonly CareerTrait[], b: readonly CareerTrait[]) => a.filter((t) => b.includes(t)).length;

/** Hours a week from the answers, or null when that question isn't answered yet. */
export const hoursPerWeek = (answers: readonly number[], quiz: readonly QuizQuestion[] = CAREER_QUIZ): number | null => {
  for (const [i, q] of quiz.entries()) {
    const answer = answers[i];
    if (q.kind === "hours" && answer !== undefined) return q.options[answer]?.hours ?? null;
  }
  return null;
};

/** Whole weeks to get through `totalHours` of course time at `perWeek` hours a week (at least 1). */
export const weeksAt = (totalHours: number, perWeek: number) => Math.max(1, Math.ceil(totalHours / Math.max(1, perWeek)));

/**
 * Score every published roadmap that has quiz traits, best first, and keep the top `limit`.
 * Score = traits shared between each answer and the roadmap, plus the level fit. A roadmap that
 * shares no trait with any answer is left out. Ties keep the roadmaps' own order.
 */
export const matchCareers = (
  paths: readonly LearningPath[],
  answers: readonly number[],
  { quiz = CAREER_QUIZ, limit = 3 }: { quiz?: readonly QuizQuestion[]; limit?: number } = {}
): CareerMatch[] => {
  const scored = paths.flatMap((path, order) => {
    const traits = path.career?.traits ?? [];
    if (path.status !== "published" || !traits.length) return [];
    let traitScore = 0;
    let best = 0;
    let fit = 0;
    const reasons: string[] = [];
    quiz.forEach((q, i) => {
      const answer = answers[i];
      if (q.kind === "traits") {
        best += Math.max(...q.options.map((o) => overlap(o.traits, traits)));
        const option = answer === undefined ? undefined : q.options[answer];
        const shared = option ? overlap(option.traits, traits) : 0;
        traitScore += shared;
        if (option && shared > 0 && reasons.length < 2) reasons.push(option.label);
      } else if (q.kind === "experience" && answer !== undefined) {
        fit = q.options[answer]?.fit[path.level] ?? 0;
      }
    });
    if (traitScore === 0) return [];
    const score = traitScore + fit;
    // +1: the best possible level fit
    const ratio = score / (best + 1);
    const strength: MatchStrength = ratio >= 0.6 ? "strong" : ratio >= 0.35 ? "good" : "weak";
    return [{ path, strength, reasons, score, order }];
  });
  return scored
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map(({ path, strength, reasons }) => ({ path, strength, reasons }));
};
