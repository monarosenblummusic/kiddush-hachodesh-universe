import { expect, test } from "@playwright/test";

// U2 item 5 (ARCHITECTURE 3.3, JOURNEYS 4.4): the light-time switch and the echo.
const J = "jd=2461383.5";

test("the switch draws 'as you would see it', writes lt=1, and never moves the clock", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible();
  const date = await page.getByTestId("clock-date").textContent();
  await page.getByTestId("light-time").check();
  await expect(page).toHaveURL(/lt=1/);
  await expect(page.locator('[data-label="echo.Jupiter"]')).toBeVisible();
  await expect(page.locator('[data-label="echo.Jupiter"]')).toHaveText(/seen .* late/);
  expect(await page.getByTestId("clock-date").textContent()).toBe(date);
  await page.getByTestId("light-time").uncheck();
  await expect(page).not.toHaveURL(/lt=1/);
  await expect(page.locator('[data-label="echo.Jupiter"]')).toBeHidden();
});

test("the Calculator turns the switch off and greys it", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&v=2&lt=1&mode=calculator&lang=en`);
  await expect(page.getByTestId("light-time")).toBeDisabled();
  await expect(page.getByTestId("light-time")).not.toBeChecked();
});

test("a link with lt=1 opens with the echoes on", async ({ page }) => {
  await page.goto(`/?${J}&focus=Mars&v=2&lt=1&lang=en`);
  await expect(page.getByTestId("light-time")).toBeChecked();
});
