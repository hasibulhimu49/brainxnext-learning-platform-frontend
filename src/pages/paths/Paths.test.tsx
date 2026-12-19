import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { roadmaps } from "@/api/mock/db/paths";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import { renderWithProviders } from "@/test/render";
import PathDetail from "./PathDetail";
import Paths from "./Paths";

const asStudent = async () => useAuthStore.getState().setSession(await authService.login("hasibulx26@gmail.com", "12345678"));

/** The roadmap page in list view (the canvas needs a real browser; it is covered by e2e/roadmap.spec.ts). */
const openRoadmap = async (route = "/paths/backend-developer") => {
  const user = userEvent.setup();
  renderWithProviders(<PathDetail />, { route, path: "/paths/:pathId" });
  // hidden: a ?node= link opens the (modal) drawer straight away
  await screen.findByRole("heading", { name: "Backend Developer", hidden: true });
  if (!route.includes("?node=")) await user.click(screen.getByRole("button", { name: "List" }));
  return user;
};
/** a list row; its name starts with the topic title (it also lists the prerequisites). Also found behind the open drawer. */
const topic = (title: string) => screen.getByRole("button", { name: new RegExp(`^${title}`), hidden: true });

describe("<Paths /> and <PathDetail /> (F-008)", () => {
  it("lists career roadmaps with topic and course counts", async () => {
    await asStudent();
    renderWithProviders(<Paths />, { route: "/paths" });
    expect(await screen.findByText("Backend Developer")).toBeInTheDocument();
    expect(screen.getByText("Data Analyst")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Career roadmaps");
    expect(screen.getByText("8 topics")).toBeInTheDocument();
  });

  it("a roadmap page offers to add its paid courses to the cart", async () => {
    renderWithProviders(<PathDetail />, { route: "/paths/product-designer", path: "/paths/:pathId" });
    expect(await screen.findByRole("heading", { name: "Product Designer" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Add 3 paid courses to cart/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All roadmaps" })).toHaveAttribute("href", "/paths");
  });
});

describe("<PathDetail /> skill tree (F-012)", () => {
  it("shows stages and node states, and the topic count in the progress card", async () => {
    await asStudent();
    await openRoadmap();
    expect(screen.getByRole("heading", { name: "STAGE 1" })).toBeInTheDocument();
    expect(await screen.findByText("2/8 topics")).toBeInTheDocument();
    // finished courses count; started ones are in progress; the rest is locked behind "Programming fundamentals"
    expect(within(topic("Data modelling and SQL")).getByText("Completed")).toBeInTheDocument();
    expect(within(topic("Type-safe Java")).getByText("In progress")).toBeInTheDocument();
    expect(within(topic("Programming fundamentals")).getByText("Available")).toBeInTheDocument();
    expect(within(topic("Designing REST APIs")).getByText("Locked")).toBeInTheDocument();
  });

  it("ticking a topic's sub-topics completes it, and its child unlocks", async () => {
    await asStudent();
    const user = await openRoadmap();
    await screen.findByText("2/8 topics");
    expect(within(topic("Programming fundamentals")).getByLabelText("0 of 2 sub-topics done")).toBeInTheDocument();
    await user.click(topic("Programming fundamentals"));
    const drawer = await screen.findByRole("dialog", { name: "Programming fundamentals" });
    expect(within(drawer).getByRole("heading", { name: "Unlocks" })).toBeInTheDocument();
    // a topic with a checklist has no Mark complete of its own
    expect(within(drawer).queryByRole("button", { name: "Mark complete" })).not.toBeInTheDocument();
    expect(within(drawer).getByText("Completes when all 2 sub-topics are done (2 to go).")).toBeInTheDocument();

    await user.click(within(drawer).getByRole("checkbox", { name: "Variables and types complete" }));
    expect(await within(drawer).findByRole("checkbox", { name: "Variables and types complete", checked: true })).toBeInTheDocument();
    expect(within(topic("Programming fundamentals")).getByLabelText("1 of 2 sub-topics done")).toBeInTheDocument();
    expect(screen.getByText("2/8 topics")).toBeInTheDocument();
    await user.click(within(drawer).getByRole("checkbox", { name: "Control flow complete" }));
    expect(await screen.findByText("3/8 topics")).toBeInTheDocument();
    expect(within(drawer).getByText("Done: all 2 sub-topics finished.")).toBeInTheDocument();
    expect(within(topic("Programming fundamentals")).getByText("Completed")).toBeInTheDocument();

    // jump to a child from the drawer
    await user.click(within(drawer).getByRole("button", { name: /Type-safe Java/ }));
    const java = await screen.findByRole("dialog", { name: "Type-safe Java" });
    expect(within(java).getByText("Generics in Java — Basics to Advanced")).toBeInTheDocument();
    expect(within(java).getByRole("link", { name: "Continue course" })).toHaveAttribute("href", "/learn/java-generics");
  });

  it("disables Mark complete while prerequisites are missing", async () => {
    await asStudent();
    await openRoadmap("/paths/backend-developer?node=backend-developer.smells");
    const drawer = await screen.findByRole("dialog", { name: "Clean, readable code" });
    expect(await within(drawer).findByRole("button", { name: "Mark complete" })).toBeDisabled();
    expect(within(drawer).getByText("Finish Type-safe Java first.")).toBeInTheDocument();
  });

  it("links a lesson node to the lesson in the player", async () => {
    await asStudent();
    await openRoadmap("/paths/backend-developer?node=backend-developer.pecs");
    const drawer = await screen.findByRole("dialog", { name: "Wildcards and the PECS rule" });
    expect(within(drawer).getByRole("link", { name: "Open lesson" })).toHaveAttribute("href", "/learn/java-generics/3-4");
    expect(await within(drawer).findByText("Class 12 — The PECS rule")).toBeInTheDocument();
  });

  it("sub-topics: a lesson counts on its own, a locked topic's can't be ticked, a video plays in the drawer", async () => {
    await asStudent();
    const user = await openRoadmap();
    await screen.findByText("2/8 topics");
    // the demo student has done Generic classes (class 2) but not ? super (class 11)
    expect(within(topic("Type-safe Java")).getByLabelText("1 of 2 sub-topics done")).toBeInTheDocument();

    await user.click(topic("Designing REST APIs"));
    const rest = await screen.findByRole("dialog", { name: "Designing REST APIs" });
    const status = within(rest).getByRole("checkbox", { name: "HTTP status codes complete" });
    expect(status).toBeDisabled();
    await user.click(within(rest).getByRole("button", { name: "HTTP status codes" }));
    expect(within(rest).getByText("Finish Clean, readable code first.")).toBeInTheDocument();
    await user.keyboard("{Escape}");

    await user.click(topic("Programming fundamentals"));
    const fund = await screen.findByRole("dialog", { name: "Programming fundamentals" });
    const types = within(fund).getByRole("button", { name: "Variables and types" });
    expect(types).toHaveAttribute("aria-expanded", "false");
    await user.click(types);
    expect(types).toHaveAttribute("aria-expanded", "true");
    expect(within(fund).getByTitle("Variables and types — video")).toHaveAttribute(
      "src",
      expect.stringContaining("youtube-nocookie.com/embed/ircakgWb5qY")
    );
  });

  it("asks a guest to log in to track progress", async () => {
    await openRoadmap("/paths/backend-developer?node=backend-developer.fund");
    const drawer = await screen.findByRole("dialog", { name: "Programming fundamentals" });
    expect(within(drawer).getByRole("link", { name: "Log in to track your progress" })).toHaveAttribute(
      "href",
      `/login?next=${encodeURIComponent("/paths/backend-developer?node=backend-developer.fund")}`
    );
    expect(within(drawer).queryByRole("button", { name: "Mark complete" })).not.toBeInTheDocument();
    // guests see the checklist, without ticks
    expect(within(drawer).getByRole("button", { name: "Control flow" })).toBeInTheDocument();
    expect(within(drawer).queryByRole("checkbox")).not.toBeInTheDocument();
  });
});

describe("career information (F-014)", () => {
  it("/paths points to the career quiz", async () => {
    renderWithProviders(<Paths />, { route: "/paths" });
    expect(await screen.findByRole("link", { name: /Take the 2-minute quiz/ })).toHaveAttribute("href", "/paths/find");
  });

  it("a roadmap page shows what the job is like; salary only with its source", async () => {
    renderWithProviders(<PathDetail />, { route: "/paths/backend-developer", path: "/paths/:pathId" });
    const card = await screen.findByRole("region", { name: "What the job is like" });
    expect(within(card).getByText("High demand")).toBeInTheDocument();
    expect(within(card).getByText("Office · Remote · Freelance")).toBeInTheDocument();
    expect(within(card).getByText("8 – 12 months")).toBeInTheDocument();
    // the seeds carry sample salaries, labelled as such
    expect(within(card).getByText("৳25,000 – ৳40,000")).toBeInTheDocument();
    expect(within(card).getByText("Source: Sample figures for the demo, not real market data")).toBeInTheDocument();
  });

  it("shows salary ranges with their source, and hides the card when there is nothing to show", async () => {
    roadmaps.update(
      (p) => p.id === "backend-developer",
      (p) => ({
        ...p,
        career: p.career && {
          ...p.career,
          salary: { fresher: { min: 30000, max: 45000 }, mid: null, senior: { min: 150000, max: 150000 } },
          salarySource: "Team survey 2026",
        },
      })
    );
    roadmaps.update(
      (p) => p.id === "product-designer",
      (p) => ({ ...p, career: null })
    );
    const { unmount } = renderWithProviders(<PathDetail />, { route: "/paths/backend-developer", path: "/paths/:pathId" });
    const card = await screen.findByRole("region", { name: "What the job is like" });
    expect(within(card).getByText("৳30,000 – ৳45,000")).toBeInTheDocument();
    expect(within(card).getByText("৳1,50,000")).toBeInTheDocument();
    expect(within(card).queryByText("Mid level")).not.toBeInTheDocument();
    expect(within(card).getByText("Source: Team survey 2026")).toBeInTheDocument();
    unmount();

    renderWithProviders(<PathDetail />, { route: "/paths/product-designer", path: "/paths/:pathId" });
    expect(await screen.findByRole("heading", { name: "Product Designer" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "What the job is like" })).not.toBeInTheDocument();
  });
});
