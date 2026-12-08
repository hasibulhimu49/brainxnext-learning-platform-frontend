import { beforeEach, describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/api/envelope";
import { lessonIdsOf } from "@/api/mock/db/curricula";
import { updateProgress } from "@/api/mock/db/learning";
import { roadmaps } from "@/api/mock/db/paths";
import { hasCycle } from "@/lib/roadmap";
import { authService } from "@/services/authService";
import { courseService } from "@/services/courseService";
import { pathService } from "@/services/pathService";
import { useAuthStore } from "@/stores/authStore";

const STUDENT = "hasibulx26@gmail.com";
const signIn = async () => useAuthStore.getState().setSession(await authService.login(STUDENT, "12345678"));
const id = (key: string) => `backend-developer.${key}`;
const tick = (...keys: string[]) =>
  keys.reduce<Promise<unknown>>(
    (prev, key) => prev.then(() => pathService.setProgress("backend-developer", { nodeId: id(key), completed: true })),
    Promise.resolve()
  );
/** Programming fundamentals completes once both of its sub-topics are ticked. */
const finishFundamentals = () => tick("fund-types", "fund-flow");

describe("career roadmaps (F-008, graphs since F-012)", () => {
  it("lists published roadmaps whose nodes link real courses and lessons, without loops", async () => {
    const [paths, courses] = await Promise.all([pathService.list(), courseService.list()]);
    expect(paths.map((p) => p.id)).toEqual(["backend-developer", "data-analyst", "ai-engineer", "product-designer"]);
    const ids = new Set(courses.map((c) => c.id));
    for (const p of paths) {
      expect(p.status).toBe("published");
      expect(hasCycle(p.nodes, p.edges)).toBe(false);
      const nodeIds = new Set(p.nodes.map((n) => n.id));
      expect(p.edges.every((e) => nodeIds.has(e.from) && nodeIds.has(e.to))).toBe(true);
      for (const n of p.nodes.flatMap((t) => [t, ...t.subtopics])) {
        if (n.courseId) expect(ids.has(n.courseId)).toBe(true);
        if (n.lessonId) expect(lessonIdsOf(n.courseId ?? "")).toContain(n.lessonId);
      }
    }
  });

  it("serves one roadmap and 404s an unknown one or a draft", async () => {
    await expect(pathService.detail("data-analyst")).resolves.toMatchObject({ title: "Data Analyst" });
    await expect(pathService.detail("nope")).rejects.toMatchObject({ code: API_ERROR_CODES.notFound });
    roadmaps.update(
      (p) => p.id === "data-analyst",
      (p) => ({ ...p, status: "draft" })
    );
    await expect(pathService.detail("data-analyst")).rejects.toMatchObject({ code: API_ERROR_CODES.notFound });
    expect((await pathService.list()).map((p) => p.id)).not.toContain("data-analyst");
  });
});

describe("roadmap progress (F-012)", () => {
  beforeEach(signIn);

  it("needs a session", async () => {
    useAuthStore.setState({ token: null, user: null });
    await expect(pathService.progress("backend-developer")).rejects.toMatchObject({ status: 401 });
  });

  it("marks and unmarks a topic", async () => {
    await expect(pathService.progress("backend-developer")).resolves.toEqual({ pathId: "backend-developer", completed: [] });
    await finishFundamentals();
    // SQL needs Programming fundamentals, done through its sub-topics
    await expect(pathService.setProgress("backend-developer", { nodeId: id("sql"), completed: true })).resolves.toEqual({
      pathId: "backend-developer",
      completed: [id("fund-types"), id("fund-flow"), id("sql")],
    });
    await expect(pathService.setProgress("backend-developer", { nodeId: id("sql"), completed: false })).resolves.toEqual({
      pathId: "backend-developer",
      completed: [id("fund-types"), id("fund-flow")],
    });
  });

  it("won't mark a topic that has sub-topics: they complete it", async () => {
    const refused: unknown = await pathService
      .setProgress("backend-developer", { nodeId: id("fund"), completed: true })
      .catch((e: unknown) => e);
    expect(refused).toMatchObject({ code: API_ERROR_CODES.validation, details: [{ message: "Tick its sub-topics instead." }] });
    await expect(pathService.setProgress("backend-developer", { nodeId: id("fund-types"), completed: true })).resolves.toMatchObject({
      completed: [id("fund-types")],
    });
    await expect(pathService.setProgress("backend-developer", { nodeId: id("fund-types"), completed: false })).resolves.toMatchObject({
      completed: [],
    });
  });

  it("refuses to mark a topic whose prerequisites aren't done", async () => {
    // Clean, readable code needs Type-safe Java, which needs Programming fundamentals
    await expect(pathService.setProgress("backend-developer", { nodeId: id("smells"), completed: true })).rejects.toMatchObject({
      code: API_ERROR_CODES.validation,
    });
    await finishFundamentals();
    await tick("java-classes", "java-super");
    await expect(pathService.setProgress("backend-developer", { nodeId: id("smells"), completed: true })).resolves.toMatchObject({
      completed: [id("fund-types"), id("fund-flow"), id("java-classes"), id("java-super"), id("smells")],
    });
  });

  it("counts a finished course or lesson as done for its children", async () => {
    await finishFundamentals();
    // the demo student hasn't finished java-generics; finishing the PECS lesson alone doesn't unlock "smells"
    updateProgress(STUDENT, "java-generics", "3-4", true);
    await expect(pathService.setProgress("backend-developer", { nodeId: id("smells"), completed: true })).rejects.toMatchObject({
      code: API_ERROR_CODES.validation,
    });
    for (const lesson of lessonIdsOf("java-generics")) updateProgress(STUDENT, "java-generics", lesson, true);
    await expect(pathService.setProgress("backend-developer", { nodeId: id("smells"), completed: true })).resolves.toMatchObject({
      completed: [id("fund-types"), id("fund-flow"), id("smells")],
    });
  });

  it("marks a sub-topic once its topic's prerequisites are done", async () => {
    // HTTP status codes sits under REST APIs, which needs Clean code and SQL
    await expect(pathService.setProgress("backend-developer", { nodeId: id("rest-status"), completed: true })).rejects.toMatchObject({
      code: API_ERROR_CODES.validation,
    });
    // Variables and types sits under Programming fundamentals, which has no prerequisites
    await expect(pathService.setProgress("backend-developer", { nodeId: id("fund-types"), completed: true })).resolves.toMatchObject({
      completed: [id("fund-types")],
    });
  });

  it("rejects unknown topics", async () => {
    await expect(pathService.setProgress("backend-developer", { nodeId: "nope", completed: true })).rejects.toMatchObject({
      code: API_ERROR_CODES.validation,
    });
    await expect(pathService.setProgress("nope", { nodeId: id("fund"), completed: true })).rejects.toMatchObject({ status: 404 });
  });
});
