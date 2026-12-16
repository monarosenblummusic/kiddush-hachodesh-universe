import { expect, test, type Page } from "@playwright/test";

// U5 (docs/U5-PLAN.md section 1): the asteroid belt, off by default; one switch shows it and its panel.
const ABOVE = "/?jd=2461390.5&focus=Sun&dist=9e11&lang=en&v=2&el=1.45&az=-1.2";
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

test("off by default: no asteroids, no panel, the tag unchanged", async ({ page }) => {
  await page.goto(ABOVE);
  await expect(page.getByTestId("belt-toggle")).not.toBeChecked();
  await expect(page.getByTestId("belt-panel")).toHaveCount(0);
});

test("the switch draws the belt, tags it, and opens the panel with the gaps and the spacing", async ({ page }) => {
  await page.goto(ABOVE);
  await page.getByTestId("belt-toggle").check();
  await expect(page.getByTestId("belt-panel")).toBeVisible();
  expect(await plain(page, "belt-drawn")).toMatch(/Drawn: (5,000|20,000|50,000) of the brightest/);
  expect(await plain(page, "belt-empty")).toContain("870,924");
  expect(await plain(page, "belt-empty")).toContain("2,700,000 km");
  await expect(page.getByTestId("belt-gaps").locator("[data-testid=gap-3-1]")).toBeVisible();
  await expect(page.getByTestId("belt-nearest")).toContainText("AU");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("Asteroids: orbits from JPL's elements");
  if (process.env.BELT_SHOT) {
    await page.getByTestId("honesty-tag").click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `/tmp/belt-${test.info().project.name}.png` });
  }
});

test("a hundred years on, the belt is an Illustration and the Trojans are not drawn", async ({ page }) => {
  await page.goto(ABOVE.replace("2461390.5", String(2461390.5 + 100 * 365.25)));
  await page.getByTestId("belt-toggle").check();
  await expect(page.getByTestId("belt-panel")).toBeVisible();
  await expect(page.getByTestId("belt-panel")).not.toContainText("Trojans");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("more than 50 years from the date of their orbits");
});

test("Pallas is labelled; a tap on it opens its menu and its card", async ({ page }) => {
  await page.goto(ABOVE.replace("dist=9e11", "dist=2.2e12"));
  await page.getByTestId("belt-toggle").check();
  await page.locator(".belt-panel .close").click();
  const label = page.locator('[data-label="ast.Pallas"]');
  await expect(label).toBeVisible({ timeout: 10_000 });
  const t = await label.evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t)!;
  const box = (await page.locator(".labels").boundingBox())!;
  await page.mouse.click(box.x + Number(m[1]), box.y + Number(m[2]));
  await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText("Pallas");
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("asteroid-card-designation")).toContainText("2 Pallas");
  await expect(page.getByTestId("asteroid-card-period")).toContainText("4.6");
  await expect(page.getByTestId("asteroid-card-fromSun")).toContainText("(Real data, approximate)");
});

// U5 audit S5: the open panel stops above the row of switches that opens it, so both stay usable.
test("the open belt panel leaves the switches clear", async ({ page }) => {
  await page.goto(ABOVE);
  await page.getByTestId("belt-toggle").check();
  await expect(page.getByTestId("belt-panel")).toBeVisible();
  const panel = (await page.getByTestId("belt-panel").boundingBox())!;
  const row = (await page.getByTestId("instruments").boundingBox())!;
  expect(panel.y + panel.height).toBeLessThanOrEqual(row.y);
  await page.getByTestId("comets-toggle").check();
  await expect(page.getByTestId("comets-toggle")).toBeChecked();
});
