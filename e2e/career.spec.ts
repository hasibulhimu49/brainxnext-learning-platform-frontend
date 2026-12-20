import { expect, test } from "@playwright/test";
import { login } from "./helpers";

/** F-014 — career quiz: from the roadmaps page to a suggested roadmap and its career information. */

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

test("take the quiz from /paths, open the best match and read about the career", async ({ page }) => {
  await page.goto("/paths");
  await page.getByRole("link", { name: /Take the 2-minute quiz/ }).click();
  await expect(page).toHaveURL(/\/paths\/find$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Find your roadmap/);

  await page.getByRole("button", { name: /Start the quiz/ }).click();
  for (const [i, label] of BUILDER.entries()) {
    await expect(page.getByText(`Question ${i + 1} of ${BUILDER.length}`)).toBeVisible();
    await page.getByRole("button", { name: label }).click();
  }

  await expect(page.getByRole("heading", { name: "Your best matches" })).toBeVisible();
  // the answers are in the URL: a reload keeps the result
  await expect(page).toHaveURL(/\?a=1\.1\.0\.0\.0\.0\.1\.1$/);
  await page.reload();
  const best = page.getByRole("article").first();
  await expect(best.getByRole("heading", { name: "Backend Developer" })).toBeVisible();
  await expect(best.getByText("Strong match")).toBeVisible();

  await best.getByRole("link", { name: /Open roadmap/ }).click();
  await expect(page).toHaveURL(/\/paths\/backend-developer$/);
  const career = page.getByRole("region", { name: "What the job is like" });
  await expect(career.getByText("High demand")).toBeVisible();
  await expect(career.getByText("8 – 12 months")).toBeVisible();
});

/** F-015 — a student follows their quiz result: goal, skill check, weekly plan, dashboard, interview practice. */
test("make a roadmap the goal, skip what you know, and follow the weekly plan", async ({ page }) => {
  await login(page);
  // finishing the quiz here (not just opening a result link) saves its pace
  await page.goto("/paths/find");
  await page.getByRole("button", { name: /Start the quiz/ }).click();
  for (const label of BUILDER) await page.getByRole("button", { name: label }).click();
  await page
    .getByRole("article")
    .first()
    .getByRole("link", { name: /Open roadmap/ })
    .click();
  await expect(page).toHaveURL(/\/paths\/backend-developer$/);

  const goal = page.getByRole("region", { name: "Make this your goal" });
  // the quiz's "6–10 hours" is already the pace
  await expect(goal.getByRole("radio", { name: "6–10 hours" })).toHaveAttribute("aria-checked", "true");
  await goal.getByRole("button", { name: /Make this my goal/ }).click();
  const mine = page.getByRole("region", { name: "You're working towards Backend Developer" });
  await expect(mine.getByText(/6 topics left/)).toBeVisible();

  await mine.getByRole("button", { name: /Already know some of this/ }).click();
  const dialog = page.getByRole("dialog", { name: "Already know some of this?" });
  await dialog.getByRole("checkbox", { name: /Type-safe Java/ }).check();
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(mine.getByText(/4 topics left/)).toBeVisible();

  await mine.getByRole("link", { name: /Weekly plan/ }).click();
  await expect(page.getByRole("heading", { name: /This week/ })).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Backend Developer" })).toBeVisible();
  await expect(page.getByText("THIS WEEK · 8 HOURS")).toBeVisible();

  await page.goto("/paths/backend-developer/interview");
  await page.getByRole("button", { name: /Show key points/ }).click();
  await expect(page.getByRole("region", { name: "Key points" })).toBeVisible();
});

/** F-016 — stuck between careers: compare the quiz matches, then read the common questions and projects. */
test("compare the quiz matches, then read a roadmap's common questions and projects", async ({ page }) => {
  await page.goto("/paths/find?a=1.1.0.0.0.0.1.1");
  await page.getByRole("link", { name: /Compare these/ }).click();
  await expect(page).toHaveURL(/\/paths\/compare\?ids=backend-developer\./);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Compare careers/);

  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader").first()).toContainText("Backend Developer");
  await expect(table.getByRole("row", { name: /^Demand/ })).toContainText("High demand");
  // the page never scrolls sideways; on a phone the table scrolls inside its own box
  expect(await page.locator("html").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  // the comparison is in the URL: a reload keeps it, and removing a career updates it
  await page.reload();
  await expect(table.getByRole("columnheader").first()).toContainText("Backend Developer");
  const columns = await table.getByRole("columnheader").count();
  await page
    .getByRole("button", { name: /^Remove / })
    .last()
    .click();
  await expect(table.getByRole("columnheader")).toHaveCount(columns - 1);

  await table
    .getByRole("link", { name: /Open roadmap/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/paths\/backend-developer$/);
  const faqs = page.getByRole("region", { name: "Common questions" });
  await faqs.getByText("Do I need a CSE degree to become a backend developer?").click();
  await expect(faqs.getByText(/Projects you can show and talk through/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Projects to build" }).getByRole("heading", { name: "To-do list API" })).toBeVisible();
});
