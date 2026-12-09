import { z } from "zod";
import { ROADMAP_LIMITS, ROADMAP_THEMES } from "@/constants/roadmap";
import { hasCycle } from "@/lib/roadmap";
import { isVideoLink, VIDEO_LINK_MESSAGE } from "./course";

/*
 * Admin roadmap editor (F-012). Drafts only need a well-formed graph; publishing also needs the content.
 * The mock API (/admin/paths) runs the same schemas, so its errors match the form.
 */

export const ROADMAP_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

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
});
