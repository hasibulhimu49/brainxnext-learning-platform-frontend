import { expect, test, type Page } from "@playwright/test";
import { ADMIN, login } from "./helpers";

/** F-012 — roadmap skill tree (learner) and the admin roadmap editor. */

const zoomOf = async (page: Page) => {
  const transform = (await page.locator(".react-flow__viewport").getAttribute("style")) ?? "";
  return Number(/scale\(([\d.]+)\)/.exec(transform)?.[1] ?? "0");
};

test.describe("roadmap skill tree", () => {
  test("zoom, open a topic, tick its sub-topics, and the next topic unlocks (kept after reload)", async ({ page, isMobile }) => {
    await login(page);
    await page.goto("/paths/backend-developer");
    // phones start on the list; switch to the tree
    if (isMobile) await page.getByRole("button", { name: "Tree" }).click();
    const canvas = page.locator(".react-flow");
    await canvas.scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: "Programming fundamentals, available, 0 of 2 sub-topics done" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Designing REST APIs, locked" })).toBeVisible();

    const start = await zoomOf(page);
    await page.getByRole("button", { name: "Zoom In" }).click();
    await expect.poll(() => zoomOf(page)).toBeGreaterThan(start);
    await page.getByRole("button", { name: "Fit View" }).click();
    await expect.poll(() => zoomOf(page)).toBeCloseTo(start, 2);

    await page.getByRole("button", { name: /^Programming fundamentals, available/ }).click();
    await expect(page).toHaveURL(/\?node=backend-developer\.fund$/);
    const drawer = page.getByRole("dialog", { name: "Programming fundamentals" });
    await drawer.getByRole("checkbox", { name: "Variables and types complete" }).click();
    await expect(drawer.getByRole("checkbox", { name: "Variables and types complete" })).toBeChecked();
    await drawer.getByRole("checkbox", { name: "Control flow complete" }).click();
    await expect(drawer.getByText("Done: all 2 sub-topics finished.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/paths\/backend-developer$/);
    // closing the drawer leaves no extra history entry: one Back leaves the page
    await page.goBack();
    await expect(page).not.toHaveURL(/\/paths\/backend-developer/);
    await page.goForward();
    await expect(page.getByText("3/8 topics")).toBeVisible();

    await page.reload();
    if (isMobile) await page.getByRole("button", { name: "Tree" }).click();
    await expect(page.getByRole("button", { name: "Programming fundamentals, completed, 2 of 2 sub-topics done" })).toBeVisible();
    // its other child was locked only by it; Type-safe Java is already in progress
    await expect(page.getByRole("button", { name: "Data modelling and SQL, completed" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Type-safe Java, in progress, 1 of 2 sub-topics done" })).toBeVisible();
    await expect(page.getByText("3/8 topics")).toBeVisible();
  });

  test("keyboard: Tab to a topic and Enter opens it; the list view works too", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard flow is checked on desktop");
    await page.goto("/paths/data-analyst");
    await page.getByRole("button", { name: /^Spreadsheets and data basics/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Spreadsheets and data basics" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Log in to track your progress" })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "List" }).click();
    await expect(page.getByRole("heading", { name: "STAGE 3" })).toBeVisible();
    await page.getByRole("button", { name: /^Charts that get read/ }).click();
    await expect(page.getByRole("dialog", { name: "Charts that get read" })).toBeVisible();
  });
});

test.describe("roadmap sub-topics", () => {
  test("the tree shows topics only with a checklist badge; the drawer plays a sub-topic's video", async ({ page, isMobile }) => {
    await login(page);
    await page.goto("/paths/backend-developer");
    if (isMobile) await page.getByRole("button", { name: "Tree" }).click();
    await page.locator(".react-flow").scrollIntoViewIfNeeded();
    // 8 topic cards, no sub-topic cards
    await expect(page.locator(".react-flow__node")).toHaveCount(8);
    await expect(page.getByRole("button", { name: /^Variables and types/ })).toHaveCount(0);
    const java = page.getByRole("button", { name: "Type-safe Java, in progress, 1 of 2 sub-topics done" });
    await expect(java.getByText("1/2")).toBeVisible();

    await page.getByRole("button", { name: /^Programming fundamentals/ }).click();
    const drawer = page.getByRole("dialog", { name: "Programming fundamentals" });
    await drawer.getByRole("button", { name: "Variables and types" }).click();
    await expect(drawer.locator('iframe[title="Variables and types — video"]')).toHaveAttribute(
      "src",
      /youtube-nocookie\.com\/embed\/ircakgWb5qY/
    );
    // a locked topic's steps can't be ticked yet
    await page.keyboard.press("Escape");
    await page.goto("/paths/backend-developer?node=backend-developer.rest");
    await expect(
      page.getByRole("dialog", { name: "Designing REST APIs" }).getByRole("checkbox", { name: "HTTP status codes complete" })
    ).toBeDisabled();
  });
});

test.describe("admin roadmap editor", () => {
  test.skip(({ isMobile }) => isMobile, "the editor's drag and drop is checked on desktop");
  // tall enough that the whole canvas is on screen: mouse drags need real coordinates
  test.use({ viewport: { width: 1440, height: 1400 } });

  const node = (page: Page, title: string) => page.locator(".react-flow__node", { hasText: title });

  /** Drag from one handle to another with the mouse, like a person would. */
  const dragHandle = async (page: Page, from: string, to: string) => {
    const a = await page.locator(from).boundingBox();
    const b = await page.locator(to).boundingBox();
    if (!a || !b) throw new Error("handle not found");
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
    await page.mouse.up();
  };

  test("build, link, refuse a loop, add sub-topics, publish, then unpublish", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/admin/roadmaps");
    await page.getByRole("link", { name: "+ New roadmap" }).first().click();
    await page.getByLabel("Roadmap title").fill("Cloud Engineer");
    await page.getByLabel("Tagline").fill("Run services in the cloud.");

    const panel = page.getByRole("complementary", { name: "Topic details" });
    await page.getByRole("button", { name: "Add topic" }).click();
    await panel.getByLabel("Topic title").fill("Linux basics");
    await page.getByRole("button", { name: "Add topic" }).click();
    await panel.getByLabel("Topic title").fill("Containers");

    // move "Containers" below "Linux basics", then link them bottom dot → top dot
    const box = await node(page, "Containers").boundingBox();
    if (!box) throw new Error("no node");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 220, { steps: 10 });
    await page.mouse.up();
    const linux = '.react-flow__node:has-text("Linux basics")';
    const containers = '.react-flow__node:has-text("Containers")';
    const links = page.locator(".react-flow__edge");
    await dragHandle(page, `${linux} [data-handleid="bottom"]`, `${containers} [data-handleid="top"]`);
    await expect(links).toHaveCount(1);

    // the reverse link would close a loop: refused with a message
    await dragHandle(page, `${containers} [data-handleid="bottom"]`, `${linux} [data-handleid="top"]`);
    await expect(page.getByText("That link would make a loop")).toBeVisible();
    await expect(links).toHaveCount(1);

    await node(page, "Containers").click();
    await panel.getByRole("button", { name: "Add sub-topic" }).click();
    await expect(panel.getByLabel("Sub-topic title")).toBeFocused();
    await page.keyboard.type("Images and registries");
    await panel.getByLabel("Video URL").fill("https://vimeo.com/76979871");
    await panel.getByRole("button", { name: "Add sub-topic" }).click();
    await expect(panel.getByLabel("Sub-topic title").last()).toBeFocused();
    await page.keyboard.type("Running containers");
    // drag the second step above the first by its handle
    await dragHandle(page, '[aria-label="Move Running containers"]', '[aria-label="Move Images and registries"]');
    await expect(panel.getByRole("button", { name: /^1\.\s*Running containers/ })).toBeVisible();
    // the drag library swallows clicks for 50 ms after a drop; a person never clicks that fast
    await page.waitForTimeout(100);
    // the canvas shows a count, not extra cards
    await expect(page.locator(".react-flow__node")).toHaveCount(2);
    await expect(node(page, "Containers").getByText("2 sub-topics")).toBeVisible();

    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Roadmap published")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/roadmaps\/cloud-engineer\/edit$/);

    await page.goto("/paths");
    await expect(page.getByText("Cloud Engineer")).toBeVisible();
    await page.goto("/paths/cloud-engineer");
    await page.getByRole("button", { name: "List" }).click();
    await page.getByRole("button", { name: /^Containers/ }).click();
    const drawer = page.getByRole("dialog", { name: "Containers" });
    await expect(drawer.getByRole("button", { name: /Running containers|Images and registries/ })).toHaveText([
      /Running containers/,
      /Images and registries/,
    ]);
    await page.keyboard.press("Escape");

    await page.goto("/admin/roadmaps/cloud-engineer/edit");
    await page.getByRole("button", { name: "Unpublish" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Unpublish" }).click();
    await expect(page.getByText("ADMIN · DRAFT")).toBeVisible();
    await page.goto("/paths");
    await expect(page.getByRole("heading", { name: "Backend Developer" }).or(page.getByText("Backend Developer")).first()).toBeVisible();
    await expect(page.getByText("Cloud Engineer")).toHaveCount(0);
  });
});
