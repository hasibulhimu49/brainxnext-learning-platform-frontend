import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { adminService } from "@/services/adminService";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "@/test/render";
import AdminRoadmapEditor from "./AdminRoadmapEditor";

/* The canvas itself (dragging, linking by handles) needs a real browser: e2e/roadmap.spec.ts. Here: the panel and saving. */

beforeEach(async () => {
  useAuthStore.getState().setSession(await authService.login("admin@brainxnext.com", "admin12345"));
});

const panel = () => screen.getByRole("complementary", { name: "Topic details" });

describe("<AdminRoadmapEditor /> (F-012)", () => {
  it("builds a topic with a sub-topic checklist, checks it, then publishes it", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminRoadmapEditor />, { route: "/admin/roadmaps/new", path: "/admin/roadmaps/new" });
    expect(screen.getByRole("heading", { name: "New roadmap" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add topic" }));
    await user.type(within(panel()).getByLabelText("Topic title"), "Cloud basics");
    // no Type / Parent fields any more: sub-topics live inside the topic
    expect(within(panel()).queryByRole("radio", { name: "Sub-topic" })).not.toBeInTheDocument();

    // the new sub-topic opens with its title field focused
    await user.click(within(panel()).getByRole("button", { name: "Add sub-topic" }));
    await user.click(within(panel()).getByRole("button", { name: "Add sub-topic" }));
    await waitFor(() => expect(within(panel()).getAllByLabelText("Sub-topic title")[1]).toHaveFocus());
    await user.keyboard("Images");
    const videoFields = () => within(panel()).getAllByLabelText("Video URL");
    await user.type(videoFields().at(-1) as HTMLElement, "https://example.com/v.mp4");
    expect(screen.getByText("ADMIN · DRAFT · UNSAVED")).toBeInTheDocument();

    // untitled roadmap, untitled sub-topic and a bad link: publishing points at all of them
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Add a title")).toBeInTheDocument();
    expect(screen.getByText("1 topic needs attention (red border).")).toBeInTheDocument();
    expect(within(panel()).getByText("Give this sub-topic a title")).toBeInTheDocument();
    expect(within(panel()).getByText("Use a YouTube, Vimeo or Mux link")).toBeInTheDocument();

    await user.type(within(panel()).getAllByLabelText("Sub-topic title")[0] as HTMLElement, "Containers");
    const video = videoFields().at(-1) as HTMLElement;
    await user.clear(video);
    await user.type(video, "https://youtu.be/ircakgWb5qY");
    // put Images first with the keyboard, then delete a third, unwanted one
    within(panel()).getByRole("button", { name: "Move Images" }).focus();
    await user.keyboard("{ArrowUp}");
    await user.click(within(panel()).getByRole("button", { name: "Add sub-topic" }));
    await user.click(within(panel()).getByRole("button", { name: "Delete Untitled sub-topic" }));
    expect(within(panel()).getByText("2/12")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Roadmap title"), "Cloud Engineer");
    await user.type(screen.getByLabelText("Tagline"), "Run services in the cloud.");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    await expect.poll(async () => (await adminService.paths()).rows.find((r) => r.id === "cloud-engineer")?.status).toBe("published");
    const saved = await adminService.path("cloud-engineer");
    expect(saved).toMatchObject({ topics: 1, subtopics: 2 });
    expect(saved.draft.nodes[0]?.title).toBe("Cloud basics");
    expect(saved.draft.nodes[0]?.subtopics.map((sub) => [sub.title, sub.videoUrl])).toEqual([
      ["Images", "https://youtu.be/ircakgWb5qY"],
      ["Containers", null],
    ]);
  }, 20_000);

  it("edits an existing roadmap: prerequisites and the topic's sub-topics", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminRoadmapEditor />, { route: "/admin/roadmaps/backend-developer/edit", path: "/admin/roadmaps/:pathId/edit" });
    expect(await screen.findByLabelText("Roadmap title")).toHaveValue("Backend Developer");
    expect(screen.getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
    expect(screen.getByText("8 topics · 9 links")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();

    // a plain click: the canvas's drag handler can't run on jsdom's mousedown
    fireEvent.click(screen.getByLabelText("Designing REST APIs"));
    const prereqs = within(panel()).getByRole("group", { name: "Prerequisites" });
    expect(within(prereqs).getByRole("checkbox", { name: /Clean, readable code/ })).toBeChecked();
    const subs = () => within(panel()).getByRole("region", { name: "Sub-topics" });
    expect(
      within(subs())
        .getAllByRole("button", { expanded: false })
        .map((b) => b.textContent)
    ).toEqual([expect.stringContaining("HTTP status codes"), expect.stringContaining("API versioning")]);

    await user.click(within(subs()).getByRole("button", { name: "Delete API versioning" }));
    expect(within(subs()).queryByText("API versioning")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(within(subs()).getByText("API versioning")).toBeInTheDocument();

    await user.click(within(panel()).getByRole("button", { name: "Delete topic" }));
    expect(await screen.findByText("7 topics · 6 links")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByText("8 topics · 9 links")).toBeInTheDocument();
  }, 20_000);
});
