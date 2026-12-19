import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import CareerPathCard from "@/components/learner/CareerPathCard";
import Home from "@/pages/Home";
import { authService } from "@/services/authService";
import { pathService } from "@/services/pathService";
import { useAuthStore } from "@/stores/authStore";
import { useCareerStore } from "@/stores/careerStore";
import { renderWithProviders } from "@/test/render";
import InterviewPractice from "./InterviewPractice";
import PathDetail from "./PathDetail";
import PathPlan from "./PathPlan";

/* F-015 — goal, skill check, weekly plan, interview practice, dashboard card and Home section. */

const asStudent = async () => useAuthStore.getState().setSession(await authService.login("hasibulx26@gmail.com", "12345678"));

const openRoadmap = async () => {
  const user = userEvent.setup();
  renderWithProviders(<PathDetail />, { route: "/paths/backend-developer", path: "/paths/:pathId" });
  await screen.findByRole("heading", { name: "Backend Developer", level: 1 });
  return user;
};
const goalCard = () => screen.getByRole("region", { name: /Make this your goal|You're working towards/ });

describe("goal and skill check (F-015)", () => {
  it("guests are asked to log in, and can still practise interviews", async () => {
    await openRoadmap();
    expect(within(goalCard()).getByRole("link", { name: /Log in to plan your weeks/ })).toHaveAttribute(
      "href",
      "/login?next=%2Fpaths%2Fbackend-developer"
    );
    expect(within(goalCard()).getByRole("link", { name: /Interview practice/ })).toHaveAttribute(
      "href",
      "/paths/backend-developer/interview"
    );
  });

  it("makes the roadmap the goal at a chosen pace and shows the skill gap", async () => {
    await asStudent();
    const user = await openRoadmap();
    await user.click(within(goalCard()).getByRole("button", { name: /Make this my goal/ }));
    expect(useCareerStore.getState().goal?.pathId).toBe("backend-developer");
    expect(within(goalCard()).getByRole("heading", { name: "You're working towards Backend Developer" })).toBeInTheDocument();
    await user.click(within(goalCard()).getByRole("radio", { name: "6–10 hours" }));
    expect(await within(goalCard()).findByText(/6 topics left · ~\d+ hours · about \d+ weeks? at 8 hours a week/)).toBeInTheDocument();
    expect(within(goalCard()).getByRole("link", { name: /Weekly plan/ })).toHaveAttribute("href", "/paths/backend-developer/plan");
  });

  it("ticks a topic with its prerequisites and saves them as done", async () => {
    await asStudent();
    const user = await openRoadmap();
    await user.click(within(goalCard()).getByRole("button", { name: /Already know some of this/ }));
    const dialog = await screen.findByRole("dialog", { name: "Already know some of this?" });
    // finished by learning: fixed
    expect(within(dialog).getByRole("checkbox", { name: /Data modelling and SQL/ })).toBeDisabled();
    await user.click(within(dialog).getByRole("checkbox", { name: /Wildcards and the PECS rule/ }));
    expect(within(dialog).getByRole("checkbox", { name: /Type-safe Java/ })).toBeChecked();
    expect(within(dialog).getByRole("checkbox", { name: /Programming fundamentals/ })).toBeChecked();
    // unticking a prerequisite clears what builds on it
    await user.click(within(dialog).getByRole("checkbox", { name: /Type-safe Java/ }));
    expect(within(dialog).getByRole("checkbox", { name: /Wildcards and the PECS rule/ })).not.toBeChecked();
    await user.click(within(dialog).getByRole("checkbox", { name: /Wildcards and the PECS rule/ }));
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const progress = await pathService.progress("backend-developer");
    expect(progress.completed).toEqual(expect.arrayContaining(["backend-developer.pecs", "backend-developer.java-super"]));
    expect(await screen.findByText("5/8 topics")).toBeInTheDocument();
  }, 15_000);
});

describe("weekly plan page (F-015)", () => {
  const openPlan = () => renderWithProviders(<PathPlan />, { route: "/paths/backend-developer/plan", path: "/paths/:pathId/plan" });

  it("asks guests to log in, and others to make it their goal", async () => {
    openPlan();
    expect(await screen.findByRole("link", { name: /Log in/ })).toBeInTheDocument();
  });

  it("offers to set the goal when it is another roadmap", async () => {
    await asStudent();
    useCareerStore.getState().setGoal("data-analyst");
    const user = userEvent.setup();
    openPlan();
    await user.click(await screen.findByRole("button", { name: /Make this my goal/ }));
    expect(useCareerStore.getState().goal?.pathId).toBe("backend-developer");
  });

  it("lists the weeks from this week, with estimates marked", async () => {
    await asStudent();
    useCareerStore.getState().setGoal("backend-developer");
    useCareerStore.getState().setHours(8);
    openPlan();
    const thisWeek = (await screen.findByRole("heading", { name: /This week/ })).closest("li");
    if (!thisWeek) throw new Error("no week");
    expect(within(thisWeek).getAllByRole("link").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: /Week 2/ })).toBeInTheDocument();
    expect(screen.getByText(/≈ marks an estimate/)).toBeInTheDocument();
  });
});

describe("interview practice (F-015)", () => {
  it("reveals the key points, rates each answer and sums up", async () => {
    const user = userEvent.setup();
    renderWithProviders(<InterviewPractice />, { route: "/paths/data-analyst/interview", path: "/paths/:pathId/interview" });
    expect(await screen.findByText("Question 1 of 6")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What is the difference between WHERE and HAVING?" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Show key points/ }));
    expect(within(screen.getByRole("region", { name: "Key points" })).getByText("WHERE filters rows before grouping")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Needs more practice/ }));
    for (let i = 2; i <= 6; i++) {
      await user.click(screen.getByRole("button", { name: /Show key points/ }));
      await user.click(screen.getByRole("button", { name: /I covered most of it/ }));
    }
    expect(screen.getByRole("heading", { name: "Practice done" })).toBeInTheDocument();
    expect(screen.getByText(/You felt good about 5 of 6 questions/)).toBeInTheDocument();
    expect(screen.getByText("What is the difference between WHERE and HAVING?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Practise again/ }));
    expect(screen.getByText("Question 1 of 6")).toBeInTheDocument();
  });
});

describe("dashboard card and Home section (F-015)", () => {
  it("leads to the quiz without a goal, and shows this week's topics with one", async () => {
    await asStudent();
    const { unmount } = renderWithProviders(<CareerPathCard />);
    expect(screen.getByRole("link", { name: /Take the quiz/ })).toHaveAttribute("href", "/paths/find");
    unmount();

    useCareerStore.getState().saveQuiz([1, 1, 0, 0, 0, 0, 1, 1], 8);
    useCareerStore.getState().setGoal("backend-developer");
    renderWithProviders(<CareerPathCard />);
    expect(await screen.findByRole("heading", { name: "Backend Developer" })).toBeInTheDocument();
    expect(await screen.findByText("THIS WEEK · 8 HOURS")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Weekly plan/ })).toHaveAttribute("href", "/paths/backend-developer/plan");
  });

  it("offers another choice when the goal roadmap is gone", async () => {
    await asStudent();
    useCareerStore.getState().setGoal("deleted-roadmap");
    const user = userEvent.setup();
    renderWithProviders(<CareerPathCard />);
    await user.click(await screen.findByRole("button", { name: "Choose another" }));
    expect(useCareerStore.getState().goal).toBeNull();
  });

  it("Home points to the career quiz", async () => {
    renderWithProviders(<Home />);
    expect(await screen.findByRole("heading", { name: /Final year, not sure/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Take the quiz/ })).toHaveAttribute("href", "/paths/find");
  });
});
