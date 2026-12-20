import type { CareerDemand, CareerTrait, RoadmapLevel, WorkMode } from "@/types/path";

/** Career information on roadmaps and the career quiz (F-014). Every icon here is in `icon_names` in index.html. */

export const CAREER_TRAITS = ["logic", "build", "visual", "data", "people", "research"] as const satisfies readonly CareerTrait[];
export const CAREER_DEMANDS = ["high", "growing", "steady"] as const satisfies readonly CareerDemand[];
export const WORK_MODES = ["office", "remote", "freelance"] as const satisfies readonly WorkMode[];

/** Admin labels for the quiz traits, with a hint of what they mean. */
export const TRAIT_LABELS: Record<CareerTrait, { label: string; hint: string }> = {
  logic: { label: "Logic", hint: "puzzles, step-by-step thinking" },
  build: { label: "Building", hint: "making things that work" },
  visual: { label: "Visual", hint: "look, feel, layout" },
  data: { label: "Data", hint: "numbers and patterns" },
  people: { label: "People", hint: "users, teams, talking" },
  research: { label: "Research", hint: "experimenting, new tech" },
};

export const DEMAND_LABELS: Record<CareerDemand, string> = { high: "High demand", growing: "Growing demand", steady: "Steady demand" };

export const WORK_MODE_LABELS: Record<WorkMode, string> = { office: "Office", remote: "Remote", freelance: "Freelance" };

export const SALARY_LEVELS = [
  ["fresher", "Fresher"],
  ["mid", "Mid level"],
  ["senior", "Senior"],
] as const;

export const CAREER_LIMITS = {
  traits: 3,
  dayToDay: 600,
  salarySource: 160,
  months: 120,
  salary: 10_000_000,
  questions: 15,
  question: 200,
  points: 5,
  point: 160,
  faqs: 8,
  faqQuestion: 160,
  faqAnswer: 600,
  projects: 6,
  projectTitle: 80,
  projectSummary: 300,
  skills: 5,
  skill: 40,
  /** roadmaps on the compare page (F-016) */
  compareMin: 2,
  compareMax: 3,
} as const;

/* ---------------- the quiz ---------------- */

interface QuestionBase {
  id: string;
  title: string;
}

/** Answers that say what the person enjoys; they are matched against the roadmaps' traits. */
export interface TraitQuestion extends QuestionBase {
  kind: "traits";
  options: readonly { label: string; traits: readonly CareerTrait[] }[];
}

/** How much coding the person has done; nudges towards roadmaps of a fitting level. */
export interface ExperienceQuestion extends QuestionBase {
  kind: "experience";
  options: readonly { label: string; fit: Record<RoadmapLevel, number> }[];
}

/** Hours a week; only used for the time estimate. */
export interface HoursQuestion extends QuestionBase {
  kind: "hours";
  options: readonly { label: string; hours: number }[];
}

export type QuizQuestion = TraitQuestion | ExperienceQuestion | HoursQuestion;

export const CAREER_QUIZ: readonly QuizQuestion[] = [
  {
    id: "fun",
    kind: "traits",
    title: "Which of these sounds the most fun?",
    options: [
      { label: "Solving a tricky puzzle until it works", traits: ["logic"] },
      { label: "Building something people can click and use", traits: ["build"] },
      { label: "Making a screen look clean and beautiful", traits: ["visual"] },
      { label: "Finding the story hidden in numbers", traits: ["data"] },
    ],
  },
  {
    id: "subject",
    kind: "traits",
    title: "Which subject did you enjoy most?",
    options: [
      { label: "Maths or physics", traits: ["logic", "data"] },
      { label: "Computer science or ICT", traits: ["build", "logic"] },
      { label: "Art, design or architecture", traits: ["visual"] },
      { label: "Business, economics or psychology", traits: ["people", "data"] },
    ],
  },
  {
    id: "weekend",
    kind: "traits",
    title: "It's a free Saturday. What would you rather do?",
    options: [
      { label: "Build a small app or website", traits: ["build"] },
      { label: "Redesign a poster or an app you use", traits: ["visual"] },
      { label: "Dig into cricket or football stats", traits: ["data"] },
      { label: "Try out the newest AI tools", traits: ["research", "build"] },
    ],
  },
  {
    id: "proud",
    kind: "traits",
    title: "Which result would make you proudest?",
    options: [
      { label: "It runs fast and never breaks", traits: ["logic", "build"] },
      { label: "People say it's a joy to use", traits: ["visual", "people"] },
      { label: "A big decision was made from my analysis", traits: ["data", "people"] },
      { label: "It learns and gets smarter on its own", traits: ["research"] },
    ],
  },
  {
    id: "style",
    kind: "traits",
    title: "How do you like to work?",
    options: [
      { label: "Alone, deep in focus", traits: ["logic"] },
      { label: "Talking with users and the team", traits: ["people"] },
      { label: "Experimenting and testing ideas", traits: ["research"] },
      { label: "A bit of everything", traits: [] },
    ],
  },
  {
    id: "problem",
    kind: "traits",
    title: "When something goes wrong, you…",
    options: [
      { label: "Trace it step by step to the cause", traits: ["logic"] },
      { label: "Look at the data to see what changed", traits: ["data"] },
      { label: "Ask the people affected what they saw", traits: ["people"] },
      { label: "Sketch a better way of doing it", traits: ["visual"] },
    ],
  },
  {
    id: "coding",
    kind: "experience",
    title: "How much coding have you done?",
    options: [
      { label: "None yet", fit: { Beginner: 1, Intermediate: -1, Advanced: -2 } },
      { label: "A little: a course or two", fit: { Beginner: 1, Intermediate: 0, Advanced: -1 } },
      { label: "I'm comfortable writing code", fit: { Beginner: 0, Intermediate: 1, Advanced: 1 } },
    ],
  },
  {
    id: "hours",
    kind: "hours",
    title: "How many hours a week can you give to learning?",
    options: [
      { label: "3–5 hours", hours: 4 },
      { label: "6–10 hours", hours: 8 },
      { label: "11–20 hours", hours: 15 },
      { label: "More than 20 hours", hours: 25 },
    ],
  },
];

/** The quiz's hours-a-week choices, reused for the goal's pace (F-015). */
export const HOURS_OPTIONS = CAREER_QUIZ.flatMap((q) => (q.kind === "hours" ? q.options : []));

/** Hours a topic counts for when no whole course is linked (F-015); shown as an estimate. */
export const ESTIMATED_TOPIC_HOURS = 2;
/** Hours per sub-topic still to do, for a topic without a whole course. */
export const ESTIMATED_SUBTOPIC_HOURS = 1;
