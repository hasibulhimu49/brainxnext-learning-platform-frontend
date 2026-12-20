import { z } from "zod";
import { CAREER_DEMANDS, CAREER_LIMITS, CAREER_TRAITS, WORK_MODES } from "@/constants/career";
import { ROADMAP_LIMITS, ROADMAP_THEMES } from "@/constants/roadmap";
import { hasCycle } from "@/lib/roadmap";
import { isVideoLink, VIDEO_LINK_MESSAGE } from "./course";

/*
 * Admin roadmap editor (F-012). Drafts only need a well-formed graph; publishing also needs the content.
 * The mock API (/admin/paths) runs the same schemas, so its errors match the form.
 */

export const ROADMAP_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

/* ---------------- career information (F-014) ---------------- */

const wholeNumber = (max: number) =>
  z.number({ error: "Enter a whole number" }).int("Enter a whole number").min(0, "Can't be negative").max(max, "That number is too large");

const range = (max: number) =>
  z.object({ min: wholeNumber(max), max: wholeNumber(max) }).refine((r) => r.min <= r.max, "The minimum is above the maximum");

const noRepeats = <T>(list: readonly T[]) => new Set(list).size === list.length;

const interviewQuestionSchema = z.object({
  id: z.string().min(1).max(80),
  question: z.string().trim().max(CAREER_LIMITS.question, "Keep the question under 200 characters"),
  points: z
    .array(z.string().trim().max(CAREER_LIMITS.point, "Keep each point under 160 characters"))
    .max(CAREER_LIMITS.points, `Up to ${CAREER_LIMITS.points} key points`),
});

const faqSchema = z.object({
  id: z.string().min(1).max(80),
  question: z.string().trim().max(CAREER_LIMITS.faqQuestion, `Keep the question under ${CAREER_LIMITS.faqQuestion} characters`),
  answer: z.string().trim().max(CAREER_LIMITS.faqAnswer, `Keep the answer under ${CAREER_LIMITS.faqAnswer} characters`),
});

const projectSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().max(CAREER_LIMITS.projectTitle, `Keep the title under ${CAREER_LIMITS.projectTitle} characters`),
  level: z.enum(ROADMAP_LEVELS),
  summary: z.string().trim().max(CAREER_LIMITS.projectSummary, `Keep the description under ${CAREER_LIMITS.projectSummary} characters`),
  skills: z
    .array(z.string().trim().max(CAREER_LIMITS.skill, `Keep each skill under ${CAREER_LIMITS.skill} characters`))
    .max(CAREER_LIMITS.skills, `Up to ${CAREER_LIMITS.skills} skills`),
});

export const careerSchema = z.object({
  dayToDay: z.string().trim().max(CAREER_LIMITS.dayToDay, "Keep this under 600 characters"),
  demand: z.enum(CAREER_DEMANDS).nullable(),
  workModes: z.array(z.enum(WORK_MODES)).refine(noRepeats, "Each way of working once"),
  jobReadyMonths: range(CAREER_LIMITS.months).nullable(),
  salary: z.object({
    fresher: range(CAREER_LIMITS.salary).nullable(),
    mid: range(CAREER_LIMITS.salary).nullable(),
    senior: range(CAREER_LIMITS.salary).nullable(),
  }),
  salarySource: z.string().trim().max(CAREER_LIMITS.salarySource, "Keep the source under 160 characters"),
  traits: z
    .array(z.enum(CAREER_TRAITS))
    .max(CAREER_LIMITS.traits, `Pick up to ${CAREER_LIMITS.traits} traits`)
    .refine(noRepeats, "Each trait once"),
  /** F-015 */
  interview: z
    .array(interviewQuestionSchema)
    .max(CAREER_LIMITS.questions, `Up to ${CAREER_LIMITS.questions} questions`)
    .refine((qs) => noRepeats(qs.map((q) => q.id)), "Two questions share an id"),
  /** F-016 */
  faqs: z
    .array(faqSchema)
    .max(CAREER_LIMITS.faqs, `Up to ${CAREER_LIMITS.faqs} questions`)
    .refine((qs) => noRepeats(qs.map((q) => q.id)), "Two questions share an id"),
  /** F-016 */
  projects: z
    .array(projectSchema)
    .max(CAREER_LIMITS.projects, `Up to ${CAREER_LIMITS.projects} projects`)
    .refine((ps) => noRepeats(ps.map((x) => x.id)), "Two projects share an id"),
});

export type CareerValues = z.infer<typeof careerSchema>;

export const emptyCareer = (): CareerValues => ({
  dayToDay: "",
  demand: null,
  workModes: [],
  jobReadyMonths: null,
  salary: { fresher: null, mid: null, senior: null },
  salarySource: "",
  traits: [],
  interview: [],
  faqs: [],
  projects: [],
});

const hasSalary = (c: CareerValues) => !!(c.salary.fresher ?? c.salary.mid ?? c.salary.senior);

/** Nothing filled in: stored as null, so the roadmap page shows no career card. */
export const isBlankCareer = (c: CareerValues) =>
  !c.dayToDay &&
  !c.demand &&
  !c.workModes.length &&
  !c.jobReadyMonths &&
  !hasSalary(c) &&
  !c.salarySource &&
  !c.traits.length &&
  !c.interview.length &&
  !c.faqs.length &&
  !c.projects.length;

/** The roadmap's own fields (the form in the editor). */
export const roadmapDetailsSchema = z.object({
  title: z.string().trim().max(80, "Keep the title under 80 characters"),
  tagline: z.string().trim().max(140, "Keep the tagline under 140 characters"),
  description: z.string().trim().max(1200, "Keep the description under 1,200 characters"),
  icon: z.string().min(1),
  grad: z.string().min(1),
  level: z.enum(ROADMAP_LEVELS),
  outcomes: z
    .array(z.string().trim().max(120, "Keep each outcome under 120 characters"))
    .max(ROADMAP_LIMITS.outcomes, `Up to ${ROADMAP_LIMITS.outcomes} outcomes`),
  /** F-014; the editor always holds an object (blank when not filled in) */
  career: careerSchema.nullable(),
});

export type RoadmapDetailsValues = z.infer<typeof roadmapDetailsSchema>;

/** An https YouTube, Vimeo or Mux link, or nothing. */
const videoUrl = z
  .string()
  .trim()
  .nullable()
  .transform((v) => v || null)
  .refine((v) => v === null || isVideoLink(v), VIDEO_LINK_MESSAGE);

const subtopicSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().max(80, "Keep the sub-topic title under 80 characters"),
  summary: z.string().trim().max(600, "Keep the description under 600 characters"),
  courseId: z.string().min(1).nullable(),
  lessonId: z.string().min(1).nullable(),
  videoUrl: videoUrl.default(null),
});

const nodeSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().max(80, "Keep the topic title under 80 characters"),
  summary: z.string().trim().max(600, "Keep the summary under 600 characters"),
  courseId: z.string().min(1).nullable(),
  lessonId: z.string().min(1).nullable(),
  /** older payloads have none */
  subtopics: z.array(subtopicSchema).max(ROADMAP_LIMITS.subtopics, `Up to ${ROADMAP_LIMITS.subtopics} sub-topics per topic`).default([]),
  x: z.number(),
  y: z.number(),
});

const edgeSchema = z.object({ id: z.string().min(1), from: z.string().min(1), to: z.string().min(1) });

const graphShape = roadmapDetailsSchema.extend({
  /** older payloads have none; a blank one is saved as null */
  career: careerSchema
    .nullable()
    .default(null)
    .transform((c) => (c && isBlankCareer(c) ? null : c)),
  nodes: z.array(nodeSchema).max(ROADMAP_LIMITS.nodes, `Up to ${ROADMAP_LIMITS.nodes} topics`),
  edges: z.array(edgeSchema).max(ROADMAP_LIMITS.edges, `Up to ${ROADMAP_LIMITS.edges} links`),
});

type GraphValues = z.infer<typeof graphShape>;

/**
 * Ids unique (topics and sub-topics together), links between existing topics, no duplicates, no loops,
 * a lesson only with its course.
 */
const checkGraph = (v: GraphValues, ctx: z.RefinementCtx) => {
  const ids = new Set<string>();
  const topics = new Set(v.nodes.map((n) => n.id));
  const once = (id: string, path: PropertyKey[]) => {
    if (ids.has(id)) ctx.addIssue({ code: "custom", message: "Two items share an id", path: [...path, "id"] });
    ids.add(id);
  };
  v.nodes.forEach((n, i) => {
    once(n.id, ["nodes", i]);
    if (n.lessonId && !n.courseId) ctx.addIssue({ code: "custom", message: "Pick the lesson's course", path: ["nodes", i, "courseId"] });
    n.subtopics.forEach((s, j) => {
      once(s.id, ["nodes", i, "subtopics", j]);
      if (s.lessonId && !s.courseId)
        ctx.addIssue({ code: "custom", message: "Pick the lesson's course", path: ["nodes", i, "subtopics", j, "courseId"] });
    });
  });
  const pairs = new Set<string>();
  v.edges.forEach((e, i) => {
    const at = ["edges", i];
    if (!topics.has(e.from) || !topics.has(e.to))
      return ctx.addIssue({ code: "custom", message: "A link points at a missing topic", path: at });
    if (e.from === e.to) return ctx.addIssue({ code: "custom", message: "A topic can't be its own prerequisite", path: at });
    const pair = `${e.from}>${e.to}`;
    if (pairs.has(pair)) ctx.addIssue({ code: "custom", message: "The same link is there twice", path: at });
    pairs.add(pair);
  });
  if (hasCycle(v.nodes, v.edges)) ctx.addIssue({ code: "custom", message: "The links make a loop", path: ["edges"] });
};

/** Save as draft: any content, but a valid graph. */
export const roadmapDraftSchema = graphShape.superRefine(checkGraph);

export type RoadmapDraftValues = z.infer<typeof roadmapDraftSchema>;

/** Publish: a title, a tagline and at least one topic, every topic and sub-topic titled. */
export const roadmapPublishSchema = graphShape.superRefine((v, ctx) => {
  checkGraph(v, ctx);
  if (!v.title) ctx.addIssue({ code: "custom", message: "Add a title", path: ["title"] });
  if (!v.tagline) ctx.addIssue({ code: "custom", message: "Add a tagline", path: ["tagline"] });
  if (!v.nodes.length) ctx.addIssue({ code: "custom", message: "Add at least one topic", path: ["nodes"] });
  // salary figures are only shown with where they come from
  if (v.career && hasSalary(v.career) && !v.career.salarySource)
    ctx.addIssue({ code: "custom", message: "Add where the salary figures come from", path: ["career", "salarySource"] });
  // every practice question needs its text and at least one key point
  v.career?.interview.forEach((q, i) => {
    const at = ["career", "interview", i];
    if (!q.question) ctx.addIssue({ code: "custom", message: "Write the question", path: [...at, "question"] });
    if (!q.points.some(Boolean)) ctx.addIssue({ code: "custom", message: "Add at least one key point", path: [...at, "points"] });
  });
  // a common question needs both halves; a project needs a title and what to build
  v.career?.faqs.forEach((q, i) => {
    const at = ["career", "faqs", i];
    if (!q.question) ctx.addIssue({ code: "custom", message: "Write the question", path: [...at, "question"] });
    if (!q.answer) ctx.addIssue({ code: "custom", message: "Write the answer", path: [...at, "answer"] });
  });
  v.career?.projects.forEach((x, i) => {
    const at = ["career", "projects", i];
    if (!x.title) ctx.addIssue({ code: "custom", message: "Give the project a title", path: [...at, "title"] });
    if (!x.summary) ctx.addIssue({ code: "custom", message: "Describe what to build", path: [...at, "summary"] });
  });
  v.nodes.forEach((n, i) => {
    if (!n.title) ctx.addIssue({ code: "custom", message: "Give this topic a title", path: ["nodes", i, "title"] });
    n.subtopics.forEach((s, j) => {
      if (!s.title) ctx.addIssue({ code: "custom", message: "Give this sub-topic a title", path: ["nodes", i, "subtopics", j, "title"] });
    });
  });
});

export const defaultRoadmapDetails = (): RoadmapDetailsValues => ({
  title: "",
  tagline: "",
  description: "",
  icon: "dns",
  grad: ROADMAP_THEMES[0].grad,
  level: "Beginner",
  outcomes: [],
  career: emptyCareer(),
});
