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

  it("edits the career information; salary figures need their source (F-014)", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminRoadmapEditor />, { route: "/admin/roadmaps/backend-developer/edit", path: "/admin/roadmaps/:pathId/edit" });
    expect(await screen.findByLabelText("What the work is like day to day")).toHaveDisplayValue(/APIs/);
    expect(screen.getByRole("radio", { name: "High" })).toBeChecked();
    expect(screen.getByRole("button", { name: /^Logic/ })).toHaveAttribute("aria-pressed", "true");

    // a third trait fills the limit; the rest can't be picked
    await user.click(screen.getByRole("button", { name: /^Data/ }));
    expect(screen.getByRole("button", { name: /^Visual/ })).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "Growing" }));
    await user.click(screen.getByRole("button", { name: "Freelance" }));

    // the seeded sample figures are replaced; without a source they can't be saved
    expect(screen.getByLabelText("Fresher salary: from")).toHaveValue("25000");
    await user.clear(screen.getByLabelText("Fresher salary: from"));
    await user.type(screen.getByLabelText("Fresher salary: from"), "30,000");
    await user.clear(screen.getByLabelText("Fresher salary: to"));
    await user.type(screen.getByLabelText("Fresher salary: to"), "45000");
    for (const level of ["Mid level", "Senior"]) {
      await user.clear(screen.getByLabelText(`${level} salary: from`));
      await user.clear(screen.getByLabelText(`${level} salary: to`));
    }
    await user.clear(screen.getByLabelText("Where the salary figures come from"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Add where the salary figures come from")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Where the salary figures come from"), "Team survey 2026");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await expect
      .poll(async () => (await adminService.path("backend-developer")).draft.career)
      .toMatchObject({
        demand: "growing",
        workModes: ["office", "remote"],
        traits: ["logic", "build", "data"],
        salary: { fresher: { min: 30000, max: 45000 }, mid: null, senior: null },
        salarySource: "Team survey 2026",
      });
  }, 20_000);

  it("manages interview questions: add, check, reorder, delete (F-015)", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminRoadmapEditor />, { route: "/admin/roadmaps/data-analyst/edit", path: "/admin/roadmaps/:pathId/edit" });
    expect(await screen.findByLabelText("Question 1")).toHaveValue("What is the difference between WHERE and HAVING?");
    expect(screen.getByText("(6/15)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add question" }));
    await waitFor(() => expect(screen.getByLabelText("Question 7")).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Write the question")).toBeInTheDocument();
    expect(screen.getByText("Add at least one key point")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Question 7"), "Why do analysts use SQL?");
    // a key point that is too long is named, not silently refused
    const points7 = screen.getByLabelText(/Key points of a good answer/, { selector: "#interview-p-6" });
    fireEvent.change(points7, { target: { value: "x".repeat(170) } });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Keep each point under 160 characters")).toBeInTheDocument();
    fireEvent.change(points7, { target: { value: "" } });
    await user.type(
      screen.getByLabelText(/Key points of a good answer/, { selector: "#interview-p-6" }),
      "Data lives in databases{Enter}{Enter}It scales"
    );
    await user.click(screen.getByRole("button", { name: "Move question 7 up" }));
    await user.click(screen.getByRole("button", { name: "Delete question 1" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await expect
      .poll(async () => (await adminService.path("data-analyst")).draft.career?.interview.map((q) => q.question))
      .toEqual([
        "How do you handle missing values in a dataset?",
        "Sales dropped 20% last week. How would you investigate?",
        "When would you use a bar chart instead of a line chart?",
        "Explain an A/B test to someone who isn't technical.",
        "Why do analysts use SQL?",
        "What is the difference between a LEFT JOIN and an INNER JOIN?",
      ]);
    // blank lines between key points are dropped
    expect((await adminService.path("data-analyst")).draft.career?.interview[4]?.points).toEqual(["Data lives in databases", "It scales"]);
  }, 20_000);

  it("manages common questions and projects: add, check, reorder, delete (F-016)", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminRoadmapEditor />, { route: "/admin/roadmaps/data-analyst/edit", path: "/admin/roadmaps/:pathId/edit" });
    expect(await screen.findByLabelText("Common question 1")).toHaveValue("Do I need a statistics or CSE degree to become a data analyst?");
    expect(screen.getByLabelText("Project 1")).toHaveValue("Explore a public dataset");

    await user.click(screen.getByRole("button", { name: "Add common question" }));
    await waitFor(() => expect(screen.getByLabelText("Common question 6")).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Add project" }));
    await waitFor(() => expect(screen.getByLabelText("Project 4")).toHaveFocus());
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Write the answer")).toBeInTheDocument();
    expect(screen.getByText("Give the project a title")).toBeInTheDocument();
    expect(screen.getByText("Describe what to build")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Common question 6"), { target: { value: "Is Excel enough?" } });
    fireEvent.change(screen.getByLabelText("Answer 6"), { target: { value: "To start, yes. Add SQL next." } });
    fireEvent.change(screen.getByLabelText("Project 4"), { target: { value: "Survey analysis" } });
    fireEvent.change(screen.getByLabelText("What to build (project 4)"), { target: { value: "Run a survey and report on it." } });
    await user.selectOptions(screen.getByLabelText("Level (project 4)"), "Intermediate");
    // a skill that is too long is named, not silently refused
    const skills = screen.getByLabelText(/Skills it practises .* project 4\)/);
    fireEvent.change(skills, { target: { value: "x".repeat(45) } });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Keep each skill under 40 characters")).toBeInTheDocument();
    fireEvent.change(skills, { target: { value: "Surveys\n\nCharts" } });

    await user.click(screen.getByRole("button", { name: "Move common question 6 up" }));
    await user.click(screen.getByRole("button", { name: "Delete common question 1" }));
    await user.click(screen.getByRole("button", { name: "Delete project 1" }));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await expect
      .poll(async () => (await adminService.path("data-analyst")).draft.career?.faqs.map((f) => f.question).slice(-2))
      .toEqual(["Is Excel enough?", "Will AI tools replace data analysts?"]);
    const saved = (await adminService.path("data-analyst")).draft.career;
    expect(saved?.faqs).toHaveLength(5);
    expect(saved?.projects.map((x) => x.title)).toEqual(["Sales dashboard", "A/B test report", "Survey analysis"]);
    // blank lines between skills are dropped
    expect(saved?.projects[2]).toMatchObject({ level: "Intermediate", skills: ["Surveys", "Charts"] });
  }, 20_000);
});
