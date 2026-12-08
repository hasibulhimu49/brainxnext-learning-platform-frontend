import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { login, payByCard } from "./helpers";

/** F-011 — Student ID card: buy a course, open the card, flip it, download it, verify it signed out. */
test("a student buys a course, downloads their ID card and the QR link verifies it", async ({ page }) => {
  await login(page);
  await page.goto("/student-id");
  await expect(page.getByRole("heading", { name: "Get your Student ID" })).toBeVisible();

  await page.goto("/checkout/modern-javascript");
  await payByCard(page, "৳4,900");
  await expect(page.getByRole("heading", { name: "Payment successful!" })).toBeVisible();

  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Student ID/ }).click();
  await expect(page).toHaveURL(/\/student-id$/);
  const card = page.getByRole("group", { name: /Student ID card/ });
  await expect(card.getByText("Modern JavaScript, Properly")).toBeVisible();
  const studentId =
    (await page
      .getByText(/^STU-\d{4}-\d{4}$/)
      .first()
      .textContent()) ?? "";

  await page.getByRole("button", { name: "Show back" }).click();
  await expect(card.getByText("Scan to verify")).toBeVisible();

  // the PNG of the front is one CR80 face at 300 dpi
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download front (PNG)" }).click()]);
  expect(download.suggestedFilename()).toBe(`brainxnext-student-id-${studentId.toLowerCase()}.png`);
  const png = await readFile(await download.path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1013, 638]);

  // the QR code's link, opened signed out (the mock API keeps its data in this browser, so the same browser is used)
  const verifyHref = await page.getByRole("link", { name: "Open the public verification page" }).getAttribute("href");
  expect(verifyHref).toMatch(/^\/verify\/student\/[A-Z2-9]{16}$/);
  await page.evaluate("localStorage.removeItem('bxn-auth')");
  await page.goto(verifyHref ?? "");
  // signed out: no session token stored
  expect(await page.evaluate("JSON.parse(localStorage.getItem('bxn-auth') ?? '{}').state?.token ?? null")).toBeNull();
  await expect(page.getByText("Student pass:")).toBeVisible();
  await expect(page.getByText("Active", { exact: true })).toBeVisible();
  await expect(page.getByText(studentId)).toBeVisible();
  await expect(page.getByText("Modern JavaScript, Properly")).toBeVisible();
});
