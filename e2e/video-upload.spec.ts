import { expect, test } from "@playwright/test";
import { ADMIN, login } from "./helpers";

/** F-013 — "Upload video" beside the admin video fields. In the demo the host is a mock: nothing leaves the browser. */

const clip = (name = "intro.mp4", mimeType = "video/mp4") => ({ name, mimeType, buffer: Buffer.alloc(64 * 1024) });
const MUX_LINK = /^https:\/\/player\.mux\.com\/[A-Za-z0-9]{24}$/;

test.describe("admin video upload", () => {
  test.skip(({ isMobile }) => isMobile, "admin editing is checked on desktop");

  test("course editor: upload fills the class's video link, a wrong file is refused", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/admin/courses/new");
    const upload = page.getByRole("button", { name: "Upload video for class 1 of module 1" });
    await expect(upload).toBeVisible();

    // the file picker sits behind the button
    const chooser = page.waitForEvent("filechooser");
    await upload.click();
    await (await chooser).setFiles(clip("notes.pdf", "application/pdf"));
    await expect(page.getByText("Pick an MP4, MOV, WebM or MKV video.")).toBeVisible();

    const again = page.waitForEvent("filechooser");
    await upload.click();
    await (await again).setFiles(clip());
    await expect(page.getByRole("progressbar", { name: "Uploading intro.mp4" })).toBeVisible();
    await expect(page.getByText(/Uploaded intro\.mp4\. Mux is processing it/)).toBeVisible();
    await expect(page.getByLabel("Video link").first()).toHaveValue(MUX_LINK);
  });

  test("roadmap editor: upload fills a sub-topic's video URL and it saves", async ({ page }) => {
    await login(page, ADMIN);
    await page.goto("/admin/roadmaps/new");
    await page.getByLabel("Roadmap title").fill("Video Roadmap");
    await page.getByLabel("Tagline").fill("Uploads end to end.");
    const panel = page.getByRole("complementary", { name: "Topic details" });
    await page.getByRole("button", { name: "Add topic" }).click();
    await panel.getByLabel("Topic title").fill("Basics");
    await panel.getByRole("button", { name: "Add sub-topic" }).click();
    await expect(panel.getByLabel("Sub-topic title")).toBeFocused();
    await page.keyboard.type("First steps");

    const chooser = page.waitForEvent("filechooser");
    await panel.getByRole("button", { name: "Upload video for First steps" }).click();
    await (await chooser).setFiles(clip("lesson.webm", "video/webm"));
    await expect(panel.getByLabel("Video URL")).toHaveValue(MUX_LINK);
    const link = await panel.getByLabel("Video URL").inputValue();

    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Roadmap published")).toBeVisible();
    await page.goto("/paths/video-roadmap");
    await page.getByRole("button", { name: "List" }).click();
    await page.getByRole("button", { name: /^Basics/ }).click();
    const drawer = page.getByRole("dialog", { name: "Basics" });
    await drawer.getByRole("button", { name: "First steps" }).click();
    await expect(drawer.locator('iframe[title="First steps — video"]')).toHaveAttribute("src", link);
  });
});
