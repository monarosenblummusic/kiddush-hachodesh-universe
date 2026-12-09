import { expect, test } from "@playwright/test";

// U3 item 5 (ARCHITECTURE 3.2): the deep-time dial moves only the stars; planets and moons hide; the tag is Model
// to ±100,000 years and Illustration beyond; the link keeps it; the Calculator holds it at zero.
const AT_ORION = "jd=2461395.4166667&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=120,40&fov=60";

test("the dial: 100,000 years ahead is a Model, kept in the link; 150,000 is an Illustration; back to today", async ({ page }) => {
  await page.goto(`/?${AT_ORION}&lang=en`);
  const dial = page.getByTestId("deep-time");
  await dial.scrollIntoViewIfNeeded();
  await expect(page.getByTestId("deep-time-value")).toHaveText("today");
  await dial.fill("100000");
  await expect(page.getByTestId("deep-time-value")).toContainText("100,000");
  await expect(page.getByTestId("deep-time-value")).toContainText("years ahead");
  await expect(page).toHaveURL(/dy=100000/);
  // The Moon is hidden with the planets, so its "×3" chip goes too.
  await expect(page.getByTestId("moon-ground-tag")).toHaveCount(0);
  await page.getByTestId("honesty-tag").click();
  // Deep time sits on the Model line (the low tier's gradient sky may make the whole tag an Illustration).
  await expect(page.getByTestId("honesty-list")).toContainText(/Model:[^\n]*deep time/);
  await page.getByTestId("honesty-tag").click();
  await dial.fill("-150000");
  await expect(page.getByTestId("deep-time-value")).toContainText("years ago");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText(/Illustration:[^\n]*deep time/);
  await expect(page.getByTestId("honesty-list")).not.toContainText(/Model:[^\n]*deep time/);
  await page.getByTestId("honesty-tag").click();
  await page.getByTestId("deep-time-reset").click();
  await expect(page.getByTestId("deep-time-value")).toHaveText("today");
  await expect(page).not.toHaveURL(/dy=/);
});

test("a link with dy opens in deep time", async ({ page }) => {
  await page.goto(`/?${AT_ORION}&dy=-20000&lang=en`);
  await expect(page.getByTestId("deep-time-value")).toContainText("20,000");
  await expect(page.getByTestId("deep-time-value")).toContainText("years ago");
});

test("the Calculator holds deep time at zero and the dial is off", async ({ page }) => {
  await page.goto(`/?mode=calculator&dy=50000&lang=en`);
  await expect(page.getByTestId("deep-time")).toBeDisabled();
  await expect(page.getByTestId("deep-time-value")).toHaveText("today");
});

test("in Hebrew the dial reads right to left", async ({ page }) => {
  await page.goto(`/?${AT_ORION}&dy=12000&lang=he`);
  await expect(page.getByTestId("deep-time-value")).toContainText("בעוד");
  await expect(page.getByTestId("deep-time-value")).toContainText("12,000");
});
