import { roadmapDraftSchema, roadmapPublishSchema, type RoadmapDraftValues } from "@/schemas/roadmap";
import type { RoadmapStatus } from "@/types/path";
import { API_ERROR_CODES as CODES } from "../../envelope";
import { findCourse } from "../db/courses";
import { allPaths, createPath, deletePath, draftOf, findPath, isLessonOf, pathDetail, pathRow, updatePath } from "../db/paths";
import { bodyOf, fail, ok, type MockHandler, type MockRoute } from "../http";
import { invalid, requireAdmin } from "./shared";

/**
 * Admin roadmap editor (F-012): list, create, read, update (content and / or Draft ↔ Published), delete.
 * Admin only. PROVISIONAL placeholders until the backend docs arrive.
 */

const notFound = () => fail(404, CODES.notFound, "Roadmap not found.");

const route = (method: MockRoute["method"], path: string, handler: MockHandler): MockRoute => ({
  method,
  path,
  handler: (req) => requireAdmin(req) ?? handler(req),
});

const statusOf = (v: unknown, fallback: RoadmapStatus): RoadmapStatus => (v === "published" || v === "draft" ? v : fallback);

/** Schema for the status, then the links the schema can't check: courses and lessons must exist. */
const validate = (body: unknown, status: RoadmapStatus): { data: RoadmapDraftValues } | { issues: unknown } => {
  const parsed = (status === "published" ? roadmapPublishSchema : roadmapDraftSchema).safeParse(body);
  if (!parsed.success) return { issues: parsed.error.issues };
  const linkIssues = (item: { courseId: string | null; lessonId: string | null }, path: PropertyKey[]) => {
    if (item.courseId && !findCourse(item.courseId))
      return [{ code: "custom", message: "That course doesn't exist", path: [...path, "courseId"] }];
    if (item.courseId && item.lessonId && !isLessonOf(item.courseId, item.lessonId))
      return [{ code: "custom", message: "That lesson isn't in the course", path: [...path, "lessonId"] }];
    return [];
  };
  const issues = parsed.data.nodes.flatMap((n, i) => [
    ...linkIssues(n, ["nodes", i]),
    ...n.subtopics.flatMap((sub, j) => linkIssues(sub, ["nodes", i, "subtopics", j])),
  ]);
  return issues.length ? { issues } : { data: parsed.data };
};

export const adminPathRoutes: MockRoute[] = [
  route("GET", "/admin/paths", () => {
    const rows = allPaths().map(pathRow);
    const published = rows.filter((r) => r.status === "published").length;
    return ok({
      stats: [
        { label: "Roadmaps", value: String(rows.length), trend: `${rows.length - published} drafts` },
        { label: "Published", value: String(published), trend: "Visible on /paths" },
        { label: "Topics", value: String(rows.reduce((s, r) => s + r.topics, 0)), trend: "Across all roadmaps" },
        { label: "Learners tracking", value: String(rows.reduce((s, r) => s + r.learners, 0)), trend: "Marked a topic" },
      ],
      rows,
    });
  }),
  route("POST", "/admin/paths", (req) => {
    const b = bodyOf(req);
    const status = statusOf(b.status, "draft");
    const result = validate(b.path, status);
    if ("issues" in result) return invalid(result.issues);
    const created = createPath(result.data, status);
    return ok({ id: created.id, status }, 201);
  }),
  route("GET", "/admin/paths/:id", (req) => {
    const p = findPath(req.params.id ?? "");
    return p ? ok(pathDetail(p)) : notFound();
  }),
  route("PATCH", "/admin/paths/:id", (req) => {
    const p = findPath(req.params.id ?? "");
    if (!p) return notFound();
    const b = bodyOf(req);
    const status = statusOf(b.status, p.status);
    const result = validate(b.path === undefined ? draftOf(p) : b.path, status);
    if ("issues" in result) return invalid(result.issues);
    updatePath(p.id, result.data, status);
    const updated = findPath(p.id);
    return updated ? ok(pathDetail(updated)) : notFound();
  }),
  route("DELETE", "/admin/paths/:id", (req) => {
    const id = req.params.id ?? "";
    if (!findPath(id)) return notFound();
    deletePath(id);
    return ok({ id, deleted: true });
  }),
];
