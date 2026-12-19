import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { HOURS_OPTIONS } from "@/constants/career";

/**
 * Career goal and pace (F-015), owned by this store and persisted in the browser as `bx-career`.
 * Client-side only because the backend has no endpoint for it yet (the same exception as shopStore);
 * move it to the account once one exists. Holds ids and numbers only: roadmaps and progress come from queries.
 * Cleared on sign-out (see watchSessionChanges); a guest's quiz answers carry over when they sign in.
 */
export interface CareerGoal {
  pathId: string;
  /** ISO timestamp */
  setAt: string;
}

interface CareerData {
  goal: CareerGoal | null;
  /** hours a week, one of HOURS_OPTIONS; null until chosen */
  hours: number | null;
  /** the last finished career quiz, one option index per question */
  answers: number[];
}

interface CareerState extends CareerData {
  setGoal: (pathId: string) => void;
  clearGoal: () => void;
  setHours: (hours: number) => void;
  /** a finished quiz: keeps the answers, and the hours when it asked for them */
  saveQuiz: (answers: number[], hours: number | null) => void;
  reset: () => void;
}

export const CAREER_STORAGE_KEY = "bx-career";

const EMPTY: CareerData = { goal: null, hours: null, answers: [] };

const isHours = (v: unknown): v is number => HOURS_OPTIONS.some((o) => o.hours === v);

/** Stored data from an older version or edited by hand: keep only what is valid. */
export const sanitizeCareer = (raw: unknown): CareerData => {
  const v = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const g = (v.goal && typeof v.goal === "object" ? v.goal : null) as Record<string, unknown> | null;
  const goal =
    g && typeof g.pathId === "string" && g.pathId && typeof g.setAt === "string" && !Number.isNaN(Date.parse(g.setAt))
      ? { pathId: g.pathId, setAt: g.setAt }
      : null;
  const answers = Array.isArray(v.answers) && v.answers.every((a) => Number.isInteger(a) && a >= 0) ? (v.answers as number[]) : [];
  return { goal, hours: isHours(v.hours) ? v.hours : null, answers };
};

export const useCareerStore = create<CareerState>()(
  persist(
    (set) => ({
      ...EMPTY,
      setGoal: (pathId) => set({ goal: { pathId, setAt: new Date().toISOString() } }),
      clearGoal: () => set({ goal: null }),
      setHours: (hours) => set(isHours(hours) ? { hours } : {}),
      saveQuiz: (answers, hours) => set(isHours(hours) ? { answers, hours } : { answers }),
      reset: () => set(EMPTY),
    }),
    {
      name: CAREER_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ goal, hours, answers }) => ({ goal, hours, answers }),
      merge: (persisted, current) => ({ ...current, ...sanitizeCareer(persisted) }),
    }
  )
);

export const useCareerGoal = () => useCareerStore((s) => s.goal);
export const useIsGoal = (pathId: string) => useCareerStore((s) => s.goal?.pathId === pathId);
