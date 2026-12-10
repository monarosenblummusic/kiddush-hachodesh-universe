import { expect, test, type Page } from "@playwright/test";

// U2 item 9 (JOURNEYS 2.3, 3.3, 3.4): the gold Thread in the sky, its menu, and the scale ladder.
const MARS = "jd=2461295.5"; // 12 September 2026
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const seconds = (s: string) => {
  const m = /(\d+):(\d+):(\d+)/.exec(s)!;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
};

test("away from home the Thread's end shows, a ring on home or an arrow on the edge; on the hilltop it has none", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Mars&lang=en`);
  await expect(page.getByTestId("hud-home")).toContainText("light");
  await expect(page.getByTestId("thread-end")).toBeVisible();
  expect(["ring", "arrow"]).toContain(await page.getByTestId("thread-end").getAttribute("data-kind"));
  await page.goto("/?jd=2461295.5&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&lang=en");
  await expect(page.getByTestId("hud-home")).toHaveText("Home");
  await expect(page.getByTestId("thread-end")).toBeHidden();
});

test("the Home line opens the Thread's menu: What time is it at home? from Mars is 14.9 minutes apart [J3-mars-lighttime]", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Mars&lang=en`);
  await page.getByTestId("hud-home").getByRole("button").click();
  const menu = page.getByTestId("tapmenu");
  await expect(menu.locator("h2")).toHaveText("The Thread home");
  await expect(menu.locator("[data-testid^=action-]")).toHaveCount(2);
  await page.getByTestId("action-homeTime").click();
  const now = seconds(await plain(page, "home-now"));
  const seen = seconds(await plain(page, "home-seen"));
  const gap = (now - seen + 86400) % 86400;
  expect(Math.abs(gap / 60 - 14.9)).toBeLessThan(0.15);
});

test("Take me home flies back along the Thread and stands you in Jerusalem", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Mars&lang=en`);
  await expect(page.getByTestId("thread-end")).toBeVisible();
  // A tap on the canvas near the Thread's end (the marker itself lets the pointer through to the sky).
  const b = (await page.getByTestId("thread-end").boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.getByTestId("action-takeHome").click();
  await expect(page.getByTestId("hud-where")).toHaveText("On Earth, Jerusalem", { timeout: 20_000 });
  await expect(page.getByTestId("hud-home")).toHaveText("Home");
});

test("with light-time on, the Home line says 'as seen'", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Mars&lang=en`);
  await page.getByTestId("light-time").check();
  await expect(page.getByTestId("hud-home")).toContainText("as seen");
});

test("the scale ladder: U2's rungs lit, the stars' and the Galaxy's dark; a rung flies to its scale", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Earth&dist=2e7&lang=en`);
  const ladder = page.getByTestId("ladder");
  await expect(ladder).toBeVisible();
  for (const id of ["person", "earth", "moon-orbit", "au", "neptune", "lightday", "acen", "eye"]) await expect(page.getByTestId(`rung-${id}`)).toBeEnabled();
  for (const id of ["centre", "andromeda", "web", "universe"]) await expect(page.getByTestId(`rung-${id}`)).toBeEnabled();
  await page.getByTestId("ladder").evaluate((el) => el.classList.add("ladder-open")); // unfolded, as after a tap on a phone
  await page.getByTestId("rung-moon-orbit").click();
  await expect.poll(async () => Number(await page.getByTestId("ladder-view").getAttribute("data-power")), { timeout: 20_000 }).toBeCloseTo(8.59, 1);
  await expect.poll(async () => Number(await page.getByTestId("ladder-home").getAttribute("data-power"))).toBeCloseTo(8.59, 1);
});

test("holding the top of the ladder climbs", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Earth&dist=2e7&lang=en`);
  const power = async () => Number(await page.getByTestId("ladder-view").getAttribute("data-power"));
  await expect.poll(power).toBeCloseTo(7.3, 1);
  const before = await power();
  const up = page.getByTestId("ladder-up");
  const box = (await up.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await expect.poll(async () => Number(await page.getByTestId("ladder-view").getAttribute("data-power"))).toBeGreaterThan(before + 0.3);
});

test("the Calculator hides the Thread and the ladder (JOURNEYS 2.7)", async ({ page }) => {
  await page.goto(`/?${MARS}&focus=Mars&mode=calculator&lang=en`);
  await expect(page.getByTestId("thread-end")).toBeHidden();
  await expect(page.getByTestId("ladder")).toHaveCount(0);
});
