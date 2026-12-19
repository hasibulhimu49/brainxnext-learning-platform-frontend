import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { roadmaps } from "@/api/mock/db/paths";
import { useCareerStore } from "@/stores/careerStore";
import { renderWithProviders } from "@/test/render";
import CareerFinder from "./CareerFinder";

const open = (route = "/paths/find") => {
  const user = userEvent.setup();
  renderWithProviders(<CareerFinder />, { route, path: "/paths/find" });
  return user;
};

const BUILDER = [
  "Building something people can click and use",
  "Computer science or ICT",
  "Build a small app or website",
  "It runs fast and never breaks",
  "Alone, deep in focus",
  "Trace it step by step to the cause",
  "A little: a course or two",
  "6–10 hours",
];

describe("<CareerFinder /> (F-014)", () => {
  it("asks one question at a time, goes back, and suggests matching roadmaps with reasons", async () => {
    const user = open();
    await user.click(await screen.findByRole("button", { name: /Start the quiz/ }));
    expect(screen.getByText("Question 1 of 8")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Solving a tricky puzzle until it works" }));
    expect(screen.getByText("Question 2 of 8")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Which subject did you enjoy most?" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Question 1 of 8")).toBeInTheDocument();

    for (const label of BUILDER) await user.click(screen.getByRole("button", { name: label }));

    expect(screen.getByRole("heading", { name: "Your best matches" })).toBeInTheDocument();
    const [first] = screen.getAllByRole("article");
    if (!first) throw new Error("no match");
    expect(within(first).getByRole("heading", { name: "Backend Developer" })).toBeInTheDocument();
    expect(within(first).getByText("Strong match")).toBeInTheDocument();
    expect(within(first).getByText("“Building something people can click and use”")).toBeInTheDocument();
    expect(await within(first).findByText(/weeks? of courses at 8 hours a week/)).toBeInTheDocument();
    expect(within(first).getByRole("link", { name: /Open roadmap/ })).toHaveAttribute("href", "/paths/backend-developer");
    expect(screen.getByRole("link", { name: "Contact our team" })).toHaveAttribute("href", "/support");
  });

  it("shows the result straight from a shared link, and starts over on Retake", async () => {
    const user = open("/paths/find?a=2.2.1.1.1.3.0.0");
    const [first] = await screen.findAllByRole("article");
    expect(within(first as HTMLElement).getByRole("heading", { name: "Product Designer" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Retake the quiz/ }));
    expect(screen.getByText("Question 1 of 8")).toBeInTheDocument();
  });

  it("remembers a quiz finished here, but opening a result link changes nothing (F-015)", async () => {
    useCareerStore.getState().saveQuiz([0, 0, 0, 0, 0, 0, 0, 0], 4);
    useCareerStore.getState().setHours(15);
    const user = open("/paths/find?a=2.2.1.1.1.3.0");
    expect(await screen.findByText("Question 8 of 8")).toBeInTheDocument();
    expect(useCareerStore.getState()).toMatchObject({ hours: 15, answers: [0, 0, 0, 0, 0, 0, 0, 0] });
    await user.click(screen.getByRole("button", { name: "6–10 hours" }));
    expect(useCareerStore.getState()).toMatchObject({ hours: 8, answers: [2, 2, 1, 1, 1, 3, 0, 1] });
  });

  it("does not touch the saved pace when a finished result is opened", async () => {
    useCareerStore.getState().setHours(15);
    open("/paths/find?a=2.2.1.1.1.3.0.0");
    await screen.findAllByRole("article");
    expect(useCareerStore.getState().hours).toBe(15);
  });

  it("starts over when the link's answers are broken", async () => {
    open("/paths/find?a=9.9");
    expect(await screen.findByRole("button", { name: /Start the quiz/ })).toBeInTheDocument();
  });

  it("says so when no roadmap matches", async () => {
    // no roadmap has quiz traits
    roadmaps.update(
      () => true,
      (p) => ({ ...p, career: null })
    );
    open("/paths/find?a=0.0.0.0.0.0.0.0");
    expect(await screen.findByRole("heading", { name: "We couldn't find a clear match" })).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Browse all roadmaps/ })).toHaveAttribute("href", "/paths");
  });
});
