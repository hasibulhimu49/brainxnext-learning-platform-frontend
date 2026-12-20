import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { roadmaps } from "@/api/mock/db/paths";
import { useCareerStore } from "@/stores/careerStore";
import { renderWithProviders } from "@/test/render";
import CareerCompare from "./CareerCompare";
import CareerFinder from "./CareerFinder";
import PathDetail from "./PathDetail";
import Paths from "./Paths";

const open = (route = "/paths/compare") => {
  const user = userEvent.setup();
  renderWithProviders(<CareerCompare />, { route, path: "/paths/compare" });
  return user;
};
const table = () => screen.findByRole("table", { name: /compared with|Backend Developer|Data Analyst/ });
const row = (t: HTMLElement, name: string) => within(t).getByRole("row", { name: new RegExp(`^${name}`) });

describe("<CareerCompare /> (F-016)", () => {
  it("shows the roadmaps in the link side by side", async () => {
    open("/paths/compare?ids=backend-developer.data-analyst");
    const t = await table();
    expect(
      within(t)
        .getAllByRole("columnheader")
        .map((h) => within(h).getByText(/Developer|Analyst/).textContent)
    ).toEqual(["Backend Developer", "Data Analyst"]);
    expect(
      within(row(t, "Demand"))
        .getAllByRole("cell")
        .map((c) => c.textContent)
    ).toEqual(["High demand", "Growing demand"]);
    expect(within(row(t, "Time to job-ready")).getByText("6 – 9 months")).toBeInTheDocument();
    expect(within(row(t, "Fresher salary")).getByText("৳25,000 – ৳40,000")).toBeInTheDocument();
    expect(within(t).getAllByRole("link", { name: /Open roadmap/ })[1]).toHaveAttribute("href", "/paths/data-analyst");
    // no pace chosen yet: the quiz is offered instead of a weeks row
    expect(within(t).queryByRole("row", { name: /hours a week/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Take the career quiz" })).toHaveAttribute("href", "/paths/find");
  });

  it("adds and removes careers, up to three, and asks for a second one", async () => {
    const user = open();
    expect(await screen.findByText("Choose two careers above to compare them.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Add a career"), "Product Designer");
    expect(screen.getByText("Add one more career to compare it with.")).toBeInTheDocument();
    // a chosen roadmap is no longer offered
    expect(within(screen.getByLabelText("Add a career")).queryByRole("option", { name: "Product Designer" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Add a career"), "AI Engineer");
    expect(screen.queryByText(/Add one more career/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Add a career"), "Data Analyst");
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    expect(screen.queryByLabelText("Add a career")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove AI Engineer" }));
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    expect(screen.getByLabelText("Add a career")).toBeInTheDocument();
  });

  it("ignores unknown and draft roadmaps in the link, and shows a dash for missing facts", async () => {
    roadmaps.update(
      (p) => p.id === "ai-engineer",
      (p) => ({ ...p, status: "draft" })
    );
    roadmaps.update(
      (p) => p.id === "product-designer",
      (p) => ({ ...p, career: null })
    );
    open("/paths/compare?ids=nope.ai-engineer.backend-developer.product-designer");
    const t = await table();
    expect(within(t).getAllByRole("columnheader")).toHaveLength(2);
    expect(
      within(row(t, "Demand"))
        .getAllByRole("cell")
        .map((c) => c.textContent)
    ).toEqual(["High demand", "—"]);
  });

  it("shows weeks at the learner's pace once they have chosen hours", async () => {
    useCareerStore.getState().setHours(8);
    open("/paths/compare?ids=backend-developer.data-analyst");
    const t = await table();
    expect(within(row(t, "At 8 hours a week")).getAllByText(/^About \d+ weeks?$/)).toHaveLength(2);
    expect(screen.queryByRole("link", { name: "Take the career quiz" })).not.toBeInTheDocument();
  });
});

describe("ways into the comparison (F-016)", () => {
  it("the quiz result compares its matches", async () => {
    renderWithProviders(<CareerFinder />, { route: "/paths/find?a=1.1.0.0.0.0.1.1", path: "/paths/find" });
    const ids = (await screen.findAllByRole("article")).map((a) =>
      within(a)
        .getByRole("link", { name: /Open roadmap/ })
        .getAttribute("href")
        ?.replace("/paths/", "")
    );
    expect(ids.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: /Compare these/ })).toHaveAttribute("href", `/paths/compare?ids=${ids.join(".")}`);
  });

  it("/paths and a roadmap's career card link to it", async () => {
    const { unmount } = renderWithProviders(<Paths />, { route: "/paths" });
    expect(await screen.findByRole("link", { name: /Compare careers/ })).toHaveAttribute("href", "/paths/compare");
    unmount();
    renderWithProviders(<PathDetail />, { route: "/paths/data-analyst", path: "/paths/:pathId" });
    expect(await screen.findByRole("link", { name: /Compare with another career/ })).toHaveAttribute(
      "href",
      "/paths/compare?ids=data-analyst"
    );
  });
});

describe("common questions and projects on a roadmap (F-016)", () => {
  it("answers the common questions and lists projects, easiest first", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PathDetail />, { route: "/paths/backend-developer", path: "/paths/:pathId" });
    const faqs = await screen.findByRole("region", { name: "Common questions" });
    const question = within(faqs).getByText("Do I need a CSE degree to become a backend developer?");
    expect(question.closest("details")).not.toHaveAttribute("open");
    await user.click(question);
    expect(question.closest("details")).toHaveAttribute("open");
    expect(within(faqs).getByText(/Projects you can show and talk through matter more/)).toBeInTheDocument();

    const projects = screen.getByRole("region", { name: "Projects to build" });
    expect(
      within(projects)
        .getAllByRole("heading", { level: 3 })
        .map((h) => h.textContent)
    ).toEqual(["To-do list API", "Blog API with login", "Online shop backend"]);
    expect(
      within(within(projects).getByRole("list", { name: "Skills practised in To-do list API" })).getByText("CRUD")
    ).toBeInTheDocument();
  });

  it("orders projects by level whatever order they are stored in, and hides empty sections", async () => {
    roadmaps.update(
      (p) => p.id === "backend-developer",
      (p) => ({ ...p, career: p.career && { ...p.career, faqs: [], projects: [...p.career.projects].reverse() } })
    );
    renderWithProviders(<PathDetail />, { route: "/paths/backend-developer", path: "/paths/:pathId" });
    const projects = await screen.findByRole("region", { name: "Projects to build" });
    expect(within(projects).getAllByRole("heading", { level: 3 })[0]).toHaveTextContent("To-do list API");
    expect(screen.queryByRole("region", { name: "Common questions" })).not.toBeInTheDocument();
  });
});
