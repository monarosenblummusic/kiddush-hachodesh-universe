import { expect, test } from "@playwright/test";

// PLAN's time machine: "jump to any Hebrew or civil date". A Hebrew date opens on its evening in Jerusalem.
test("the clock jumps to a Hebrew date's evening", async ({ page }) => {
  await page.goto("/?jd=2461383.5&lang=en");
  await page.getByTestId("hjump-day").fill("30");
  await page.getByTestId("hjump-month").selectOption("1");
  await page.getByTestId("hjump-year").fill("5788");
  await page.getByTestId("hjump-go").click();
  await expect(page.getByTestId("clock-date")).toHaveText("2028-04-25");
});

test("a Hebrew date that does not exist is refused", async ({ page }) => {
  await page.goto("/?jd=2461383.5&lang=en");
  await page.getByTestId("hjump-day").fill("31");
  await page.getByTestId("hjump-go").click();
  await expect(page.getByTestId("hjump-error")).toBeVisible();
  await expect(page.getByTestId("clock-date")).toHaveText(/^2026-12-/); // the clock runs on; it did not jump
});

test("in the Calculator the Hebrew jump is locked with the rest of the clock", async ({ page }) => {
  await page.goto("/?mode=calculator&hd=4938-2-2&lang=en");
  await expect(page.getByTestId("hjump-go")).toBeDisabled();
});
