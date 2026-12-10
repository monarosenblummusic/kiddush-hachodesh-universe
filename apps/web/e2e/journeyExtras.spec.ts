import { expect, test, type Page } from "@playwright/test";

// Phase 4b (U2-AUDIT O1): what Journeys 1–3 lacked against JOURNEYS 6.

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}
const seconds = async (page: Page) => {
  const [m, s] = ((await page.getByTestId("beam-time").textContent()) ?? "0:0").split(":").map(Number);
  return m! * 60 + s!;
};

test("Journey 1: the beam leaves the Sun, its stopwatch runs at the pace chosen, and it crosses Mercury's road, then Venus's", async ({ page }) => {
  await page.goto("/journey/j1-beam?lang=en#ride");
  await waiting(page);
  await expect(page.getByTestId("overlay-beam-stopwatch")).toBeVisible();
  await expect(page.locator("canvas").first()).toHaveAttribute("data-beam", "1");
  // Real time: the stopwatch moves about a second a second.
  const a = await seconds(page);
  await page.waitForTimeout(2000);
  const b = await seconds(page);
  expect(b - a).toBeGreaterThan(1);
  expect(b - a).toBeLessThan(4);
  await expect(page.getByTestId("beam-mark-Mercury")).toHaveAttribute("data-passed", "false");
  // Sixty times faster: Mercury's road at 3.07 minutes comes within a few seconds.
  await page.getByTestId("beam-pace-fast").click();
  await expect(page.getByTestId("beam-mark-Mercury")).toHaveAttribute("data-passed", "true", { timeout: 15_000 });
  await expect(page.getByTestId("beam-mark-Venus")).toHaveAttribute("data-passed", "true", { timeout: 15_000 });
  await expect(page.getByTestId("beam-landed")).toBeVisible({ timeout: 15_000 });
  // Landed means at sunset on the hilltop's day, 4 October 2021.
  await expect(page.getByTestId("clock-date")).toContainText("2021-10-04");
});

test("Journey 1 in Hebrew: the stopwatch reads left to right", async ({ page }) => {
  await page.goto("/journey/j1-beam?lang=he#ride");
  await waiting(page);
  await expect(page.getByTestId("beam-time")).toHaveAttribute("dir", "ltr");
  await expect(page.getByTestId("beam-pace-fast")).toHaveText("פי 60 מהר יותר");
});
