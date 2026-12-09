import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { resetMockAdmin } from "@/api/mock/db/admin";
import { adminService } from "@/services/adminService";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "@/test/render";
import AdminNewCourse from "./AdminNewCourse";

beforeEach(async () => {
  resetMockAdmin();
  useAuthStore.getState().setSession(await authService.login("admin@brainxnext.com", "admin12345"));
});

describe("<AdminNewCourse /> edit mode", () => {
  it("loads the existing course into the form", async () => {
    renderWithProviders(<AdminNewCourse />, { route: "/admin/courses/java-generics/edit", path: "/admin/courses/:courseId/edit" });
    expect(await screen.findByLabelText("Course title")).toHaveValue("Generics in Java — Basics to Advanced");
    expect(screen.getByText("Edit course")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save draft" })).not.toBeInTheDocument();
    expect(screen.getAllByLabelText(/Module \d title/)).toHaveLength(4);
  }, 20_000);

  it("saves changes and opens the course detail page", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminNewCourse />, {
      route: "/admin/courses/java-generics/edit",
      path: "/admin/courses/:courseId/edit",
      stubs: ["/admin/courses/:courseId"],
    });
    const title = await screen.findByLabelText("Course title");
    await user.clear(title);
    await user.type(title, "Revised");
    expect(screen.getByText(/UNSAVED/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByText(/Stub: \/admin\/courses\/:courseId \/admin\/courses\/java-generics/, undefined, { timeout: 10_000 })
    ).toBeInTheDocument();
  }, 20_000);

  it("asks before leaving with unsaved changes", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminNewCourse />, { route: "/admin/courses/java-generics/edit", path: "/admin/courses/:courseId/edit" });
    await user.type(await screen.findByLabelText("Course title"), "!");
    await user.click(screen.getByRole("link", { name: "Back to admin" }));
    expect(await screen.findByRole("dialog", { name: "Discard unsaved changes?" })).toBeInTheDocument();
  }, 20_000);

  it("shows an error for an unknown course", async () => {
    renderWithProviders(<AdminNewCourse />, { route: "/admin/courses/nope/edit", path: "/admin/courses/:courseId/edit" });
    expect(await screen.findByText("Course not found.")).toBeInTheDocument();
  });
});

describe("<AdminNewCourse /> class video link", () => {
  const edit = { route: "/admin/courses/java-generics/edit", path: "/admin/courses/:courseId/edit", stubs: ["/admin/courses/:courseId"] };

  it("loads a saved link, flags a bad one and blocks saving until it is fixed", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminNewCourse />, edit);
    await screen.findByLabelText("Course title");
    const [first, second] = screen.getAllByLabelText("Video link");
    if (!first || !second) throw new Error("expected video link fields");
    expect(first).toHaveValue("https://youtu.be/ircakgWb5qY");
    expect(second).toHaveValue("");

    await user.type(second, "my-video.mp4");
    await user.tab();
    expect(await screen.findByText("Use a YouTube, Vimeo or Mux link")).toBeInTheDocument();
    expect(second).toHaveAccessibleDescription("Use a YouTube, Vimeo or Mux link");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Use a YouTube, Vimeo or Mux link")).toBeInTheDocument();
    expect((await adminService.course("java-generics")).draft.modules[0]?.lessons[1]?.video).toBe("");

    await user.clear(second);
    await user.type(second, "https://vimeo.com/76979871");
    expect(screen.queryByText("Use a YouTube, Vimeo or Mux link")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText(/Stub: \/admin\/courses\/:courseId/, undefined, { timeout: 10_000 });
    expect((await adminService.course("java-generics")).draft.modules[0]?.lessons[1]?.video).toBe("https://vimeo.com/76979871");
  }, 30_000);

  it("does not save a draft with a bad link", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminNewCourse />, { route: "/admin/courses/new", path: "/admin/courses/new" });
    await user.type(screen.getByLabelText("Video link"), "https://example.com/clip");
    await user.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByText("Use a YouTube, Vimeo or Mux link")).toBeInTheDocument();
    expect((await adminService.courses()).rows.some((r) => r.title === "Untitled course")).toBe(false);
  }, 20_000);
});

describe("<AdminNewCourse /> reordering", () => {
  it("moves modules and classes with the arrow keys and saves the new order", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminNewCourse />, {
      route: "/admin/courses/java-generics/edit",
      path: "/admin/courses/:courseId/edit",
      stubs: ["/admin/courses/:courseId"],
    });
    await screen.findByLabelText("Course title");
    const { draft } = await adminService.course("java-generics");
    const [m1, m2] = draft.modules;
    if (!m1 || !m2) throw new Error("seed course needs two modules");
    const values = (label: string | RegExp) => screen.getAllByLabelText<HTMLInputElement>(label).map((el) => el.value);

    // class 1 of module 1 goes down one place (its video link travels with it)
    screen.getByRole("button", { name: "Reorder class 1 of module 1" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(values("Class title").slice(0, 2)).toEqual([m1.lessons[1]?.title, m1.lessons[0]?.title]);
    expect(values("Video link").slice(0, 2)).toEqual(["", "https://youtu.be/ircakgWb5qY"]);
    expect(screen.getByText(`Class moved to position 2 of ${m1.lessons.length}.`)).toBeInTheDocument();

    // module 1 goes down one place; moving the first row up does nothing
    screen.getByRole("button", { name: "Reorder module 1" }).focus();
    await user.keyboard("{ArrowUp}{ArrowDown}");
    expect(values(/Module \d title/).slice(0, 2)).toEqual([m2.title, m1.title]);
    expect(screen.getByText(/UNSAVED/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText(/Stub: \/admin\/courses\/:courseId/, undefined, { timeout: 10_000 });
    const saved = (await adminService.course("java-generics")).draft.modules;
    expect(saved.map((m) => m.title).slice(0, 2)).toEqual([m2.title, m1.title]);
    expect(saved[0]?.lessons).toEqual(m2.lessons);
    expect(saved[1]?.lessons.slice(0, 2)).toEqual([m1.lessons[1], m1.lessons[0]]);
  }, 30_000);
});
