/**
 * Career roadmaps (F-008, graph since F-012). PROVISIONAL shapes for the mock endpoints
 * GET /paths, GET /paths/:id, GET|PUT /me/paths/:id/progress and /admin/paths.
 */

export type RoadmapStatus = "draft" | "published";
export type RoadmapLevel = "Beginner" | "Intermediate" | "Advanced";

/** One topic on the roadmap, optionally linked to a course, or to one lesson of a course. */
export interface RoadmapNode {
  id: string;
  title: string;
  /** a few lines about the topic, shown in the drawer */
  summary: string;
  courseId: string | null;
  /** "<module>-<lesson>" of `courseId` (see src/lib/lessons.ts); null for the whole course */
  lessonId: string | null;
  /** smaller items inside this topic, in order; shown as a checklist in the drawer */
  subtopics: RoadmapSubtopic[];
  /** position on the canvas, in px */
  x: number;
  y: number;
}

/** One item of a topic's checklist. Ids are unique within the roadmap (they share the progress list with topics). */
export interface RoadmapSubtopic {
  id: string;
  title: string;
  summary: string;
  courseId: string | null;
  /** "<module>-<lesson>" of `courseId`; null for the whole course */
  lessonId: string | null;
  /** an https YouTube, Vimeo or Mux (uploaded) link, played in the drawer */
  videoUrl: string | null;
}

/** A prerequisite link between topics: `from` must be done before `to`. */
export interface RoadmapEdge {
  id: string;
  from: string;
  to: string;
}

export interface LearningPath {
  id: string;
  title: string;
  tagline: string;
  description: string;
  icon: string;
  grad: string;
  level: RoadmapLevel;
  outcomes: string[];
  status: RoadmapStatus;
  nodes: RoadmapNode[];
  edges: RoadmapEdge[];
  /** what the job is like and which quiz answers it matches (F-014); null when the admin hasn't filled it in */
  career: CareerProfile | null;
  /** ISO timestamp */
  updatedAt: string;
}

/* ---------------- career information (F-014, provisional) ---------------- */

/** What the career quiz matches answers and roadmaps on. */
export type CareerTrait = "logic" | "build" | "visual" | "data" | "people" | "research";
export type CareerDemand = "high" | "growing" | "steady";
export type WorkMode = "office" | "remote" | "freelance";

/** A whole-number range; salaries are in ৳ per month, job-ready time in months. */
export interface NumberRange {
  min: number;
  max: number;
}

export interface CareerProfile {
  /** what the work is like day to day */
  dayToDay: string;
  demand: CareerDemand | null;
  workModes: WorkMode[];
  jobReadyMonths: NumberRange | null;
  /** ৳ per month; each level is optional, and shown only together with `salarySource` */
  salary: { fresher: NumberRange | null; mid: NumberRange | null; senior: NumberRange | null };
  /** where the salary figures come from */
  salarySource: string;
  /** up to 3; a roadmap without traits is never suggested by the quiz */
  traits: CareerTrait[];
  /** practice questions for this job (F-015), in order */
  interview: InterviewQuestion[];
  /** the worries people have about this career, answered (F-016), in order */
  faqs: CareerFaq[];
  /** things to build for a portfolio (F-016) */
  projects: CareerProject[];
}

/** One common question about a career and its answer (F-016). */
export interface CareerFaq {
  id: string;
  question: string;
  answer: string;
}

/** A project idea for the portfolio (F-016). Nothing is submitted or graded. */
export interface CareerProject {
  id: string;
  title: string;
  level: RoadmapLevel;
  /** what to build, in a few lines */
  summary: string;
  /** up to 5 skills it practises */
  skills: string[];
}

/** One interview practice question and what a good answer covers (F-015). */
export interface InterviewQuestion {
  id: string;
  question: string;
  /** 1–5 key points a good answer mentions */
  points: string[];
}

/** GET|PUT /me/paths/:id/progress — nodes the learner marked complete */
export interface RoadmapProgress {
  pathId: string;
  completed: string[];
}

/** PUT /me/paths/:id/progress body */
export interface RoadmapProgressUpdate {
  nodeId: string;
  completed: boolean;
}
