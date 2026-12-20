import { beforeEach, describe, expect, it } from "vitest";
import { API_ERROR_CODES } from "@/api/envelope";
import { roadmaps, setNodeMarked } from "@/api/mock/db/paths";
import { defaultRoadmapDetails, emptyCareer, type RoadmapDraftValues } from "@/schemas/roadmap";
import { adminService } from "@/services/adminService";
import { authService } from "@/services/authService";
import { pathService } from "@/services/pathService";
import { useAuthStore } from "@/stores/authStore";
import type { LearningPath, RoadmapNode } from "@/types/path";

const loginAs = async (email: string, password: string) => useAuthStore.getState().setSession(await authService.login(email, password));
const asAdmin = () => loginAs("admin@brainxnext.com", "admin12345");

const topic = (id: string, extra: Partial<RoadmapNode> = {}): RoadmapNode => ({
  id,
  title: id.toUpperCase(),
  summary: "",
  courseId: null,
  lessonId: null,
  subtopics: [],
  x: 0,
  y: 0,
  ...extra,
});

const sub = (id: string, extra = {}) => ({
  id,
  title: id.toUpperCase(),
  summary: "",
  courseId: null,
  lessonId: null,
  videoUrl: null,
  ...extra,
});

const draft = (extra: Partial<RoadmapDraftValues> = {}): RoadmapDraftValues => ({
  ...defaultRoadmapDetails(),
  title: "Cloud Engineer",
  tagline: "Ship and run services in the cloud.",
  nodes: [topic("a", { subtopics: [sub("a1"), sub("a2", { videoUrl: "https://vimeo.com/76979871" })] }), topic("b")],
  edges: [{ id: "a>b", from: "a", to: "b" }],
  ...extra,
});

describe("admin roadmaps API (F-012)", () => {
  it("is admin only", async () => {
    await expect(adminService.paths()).rejects.toMatchObject({ status: 401 });
    await loginAs("hasibulx26@gmail.com", "12345678");
    await expect(adminService.paths()).rejects.toMatchObject({ status: 403 });
  });

  describe("as an admin", () => {
    beforeEach(asAdmin);

    it("lists every roadmap with its counts", async () => {
      const list = await adminService.paths();
      const backend = list.rows.find((r) => r.id === "backend-developer");
      expect(backend).toMatchObject({ status: "published", topics: 8, subtopics: 6, links: 9, courses: 5 });
      expect(list.stats[0]).toMatchObject({ label: "Roadmaps", value: "4" });
    });

    it("creates a draft that learners can't see, then publishes it", async () => {
      const { id, status } = await adminService.createPath(draft(), "draft");
      expect([id, status]).toEqual(["cloud-engineer", "draft"]);
      expect((await pathService.list()).map((p) => p.id)).not.toContain(id);
      const detail = await adminService.updatePath(id, { status: "published" });
      expect(detail).toMatchObject({ status: "published", topics: 2, subtopics: 2 });
      await expect(pathService.detail(id)).resolves.toMatchObject({ title: "Cloud Engineer" });
      // the same title again gets its own id
      await expect(adminService.createPath(draft(), "draft")).resolves.toMatchObject({ id: "cloud-engineer-2" });
    });

    it("stores career information, and never gives a roadmap the id of /paths/find (F-014)", async () => {
      const career = { ...emptyCareer(), dayToDay: "Run servers.", traits: ["build" as const] };
      const { id } = await adminService.createPath(draft({ title: "Find", career }), "published");
      expect(id).toBe("find-2");
      await expect(pathService.detail(id)).resolves.toMatchObject({ career: { dayToDay: "Run servers.", traits: ["build"] } });
      const blank = await adminService.createPath(draft({ title: "Blank", career: emptyCareer() }), "draft");
      expect((await adminService.path(blank.id)).draft.career).toBeNull();
    });

    it("fills in seeded career info for roadmaps stored before F-014 / F-015; a cleared one stays empty", async () => {
      roadmaps.update(
        (p) => p.id === "data-analyst",
        // an old stored roadmap has no `career` key at all
        ({ career: _career, ...rest }) => rest as LearningPath
      );
      roadmaps.update(
        (p) => p.id === "ai-engineer",
        // stored before F-015: career without interview questions
        (p) => ({ ...p, career: p.career && ({ ...p.career, interview: undefined } as unknown as typeof p.career) })
      );
      roadmaps.update(
        (p) => p.id === "product-designer",
        (p) => ({ ...p, career: null })
      );
      await expect(pathService.detail("data-analyst")).resolves.toMatchObject({ career: { demand: "growing" } });
      expect((await pathService.detail("ai-engineer")).career?.interview.length).toBeGreaterThan(0);
      await expect(pathService.detail("product-designer")).resolves.toMatchObject({ career: null });
    });

    it("fills in seeded questions and projects for roadmaps stored before F-016; emptied lists stay empty", async () => {
      roadmaps.update(
        (p) => p.id === "data-analyst",
        (p) => ({ ...p, career: p.career && ({ ...p.career, faqs: undefined, projects: undefined } as unknown as typeof p.career) })
      );
      roadmaps.update(
        (p) => p.id === "ai-engineer",
        (p) => ({ ...p, career: p.career && { ...p.career, faqs: [], projects: [] } })
      );
      const analyst = (await pathService.detail("data-analyst")).career;
      expect(analyst?.faqs.length).toBeGreaterThanOrEqual(4);
      expect(analyst?.projects.map((x) => x.level)).toEqual(["Beginner", "Intermediate", "Advanced"]);
      await expect(pathService.detail("ai-engineer")).resolves.toMatchObject({ career: { faqs: [], projects: [] } });
    });

    it("never gives a roadmap the id of /paths/compare, and stores questions and projects (F-016)", async () => {
      const career = {
        ...emptyCareer(),
        faqs: [{ id: "f1", question: "Is it hard?", answer: "It takes practice." }],
        projects: [{ id: "p1", title: "Deploy a site", level: "Beginner" as const, summary: "Put a page online.", skills: ["DNS"] }],
      };
      const { id } = await adminService.createPath(draft({ title: "Compare", career }), "published");
      expect(id).toBe("compare-2");
      await expect(pathService.detail(id)).resolves.toMatchObject({ career: { faqs: career.faqs, projects: career.projects } });
    });

    it("saves an untitled draft but won't publish it", async () => {
      const { id } = await adminService.createPath(draft({ title: "", nodes: [topic("a", { title: "" })], edges: [] }), "draft");
      await expect(adminService.updatePath(id, { status: "published" })).rejects.toMatchObject({ code: API_ERROR_CODES.validation });
    });

    it.each([
      [
        "a loop",
        draft({
          edges: [
            { id: "a>b", from: "a", to: "b" },
            { id: "b>a", from: "b", to: "a" },
          ],
        }),
        ["edges"],
      ],
      ["an unknown course", draft({ nodes: [topic("a", { courseId: "nope" })], edges: [] }), ["nodes", 0, "courseId"]],
      [
        "a lesson not in the course",
        draft({ nodes: [topic("a", { courseId: "java-generics", lessonId: "99-9" })], edges: [] }),
        ["nodes", 0, "lessonId"],
      ],
      [
        "a sub-topic video that isn't YouTube or Vimeo",
        draft({ nodes: [topic("a", { subtopics: [sub("a1", { videoUrl: "https://example.com/v.mp4" })] })], edges: [] }),
        ["nodes", 0, "subtopics", 0, "videoUrl"],
      ],
      [
        "a sub-topic lesson not in its course",
        draft({ nodes: [topic("a", { subtopics: [sub("a1", { courseId: "java-generics", lessonId: "99-9" })] })], edges: [] }),
        ["nodes", 0, "subtopics", 0, "lessonId"],
      ],
      ["a link to a sub-topic", draft({ edges: [{ id: "b>a1", from: "b", to: "a1" }] }), ["edges", 0]],
    ])("refuses %s", async (_, body, path) => {
      const error: unknown = await adminService.createPath(body, "draft").catch((e: unknown) => e);
      expect(error).toMatchObject({ code: API_ERROR_CODES.validation });
      expect((error as { details: { path: unknown[] }[] }).details.map((d) => d.path)).toContainEqual(path);
    });

    it("loads the editor values, saves changes and deletes with progress", async () => {
      const detail = await adminService.path("backend-developer");
      expect(detail.draft.nodes.flatMap((n) => n.subtopics)).toHaveLength(6);
      const nodes = detail.draft.nodes.map((n) => (n.id === "backend-developer.fund" ? { ...n, title: "Basics" } : n));
      await adminService.updatePath("backend-developer", { path: { ...detail.draft, nodes } });
      expect((await pathService.detail("backend-developer")).nodes[0]?.title).toBe("Basics");

      setNodeMarked("hasibulx26@gmail.com", "backend-developer", "backend-developer.fund", true);
      expect((await adminService.path("backend-developer")).learners).toBe(1);
      await expect(adminService.deletePath("backend-developer")).resolves.toEqual({ id: "backend-developer", deleted: true });
      await expect(adminService.path("backend-developer")).rejects.toMatchObject({ status: 404 });
    });
  });
});
