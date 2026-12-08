import { API_ERROR_CODES as CODES } from "../../envelope";
import { findItem, learnerFacts, lessonCourseIds, missingPrerequisites } from "@/lib/roadmap";
import { listEnrollments, progressOf } from "../db/learning";
import { findPath, markedNodes, publishedPaths, setNodeMarked } from "../db/paths";
import { bodyOf, fail, ok, str, type MockRoute } from "../http";
import type { LearningPath } from "@/types/path";
import { invalid, requireUser, unauthorized } from "./shared";

/** Career roadmaps (F-008, graph + progress since F-012; progress ids are topics or sub-topics). PROVISIONAL. */

const notFound = () => fail(404, CODES.notFound, "That roadmap doesn't exist.");

/** Published roadmaps only: a draft is invisible to learners. */
const publicPath = (id: string | undefined) => {
  const path = findPath(id ?? "");
  return path?.status === "published" ? path : undefined;
};

const factsFor = (email: string, path: LearningPath) =>
  learnerFacts(
    markedNodes(email, path),
    listEnrollments(email),
    lessonCourseIds(path.nodes).map((courseId) => ({ ...progressOf(email, courseId), courseId }))
  );

export const pathRoutes: MockRoute[] = [
  { method: "GET", path: "/paths", handler: () => ok(publishedPaths()) },
  {
    method: "GET",
    path: "/paths/:id",
    handler: (req) => {
      const path = publicPath(req.params.id);
      return path ? ok(path) : notFound();
    },
  },
  {
    method: "GET",
    path: "/me/paths/:id/progress",
    handler: (req) => {
      const user = requireUser(req);
      if (!user) return unauthorized();
      const path = publicPath(req.params.id);
      return path ? ok({ pathId: path.id, completed: markedNodes(user.email, path) }) : notFound();
    },
  },
  {
    method: "PUT",
    path: "/me/paths/:id/progress",
    handler: (req) => {
      const user = requireUser(req);
      if (!user) return unauthorized();
      const path = publicPath(req.params.id);
      if (!path) return notFound();
      const body = bodyOf(req);
      const item = findItem(path.nodes, str(body.nodeId));
      if (!item || typeof body.completed !== "boolean") return invalid([{ path: ["nodeId"], message: "Unknown topic" }]);
      const id = item.sub?.id ?? item.node.id;
      if (body.completed) {
        // a topic with a checklist completes through it
        if (!item.sub && item.node.subtopics.length) return invalid([{ path: ["nodeId"], message: "Tick its sub-topics instead." }]);
        const missing = missingPrerequisites(id, path.nodes, path.edges, factsFor(user.email, path));
        if (missing.length) {
          return invalid([{ path: ["nodeId"], message: `Finish ${missing.map((m) => m.title).join(", ")} first.` }]);
        }
      }
      setNodeMarked(user.email, path.id, id, body.completed);
      return ok({ pathId: path.id, completed: markedNodes(user.email, path) });
    },
  },
];
