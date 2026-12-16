import { expect, test, type Page } from "@playwright/test";

// U5 (docs/U5-PLAN.md section 2): the comets, off by default; one switch draws them with their tails and opens a panel.
const ABOVE = "/?jd=2461390.5&focus=Sun&dist=9e11&lang=en&v=2&el=1.45&az=-1.2";
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

async function tapLabel(page: Page, id: string) {
  const label = page.locator(`[data-label="${id}"]`);
  await expect(label).toBeVisible({ timeout: 10_000 });
  const t = await label.evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t)!;
  const box = (await page.locator(".labels").boundingBox())!;
  await page.mouse.click(box.x + Number(m[1]), box.y + Number(m[2]));
}

test("off by default: no comets, no panel", async ({ page }) => {
  await page.goto(ABOVE);
  await expect(page.getByTestId("comets-toggle")).not.toBeChecked();
  await expect(page.getByTestId("comet-panel")).toHaveCount(0);
  await expect(page.locator('[data-label="comet.Encke"]')).toBeHidden();
});

test("the switch draws the comets, tags heads and tails, and opens the panel", async ({ page }) => {
  await page.goto(ABOVE);
  await page.getByTestId("comets-toggle").check();
  await expect(page.getByTestId("comet-panel")).toBeVisible();
  await expect(page.getByTestId("comet-panel")).toContainText("lump of ice, dust and rock");
  // On 16 December 2026 Encke is 1.2 AU from the Sun, two months before it is closest.
  expect(await plain(page, "comets-nearest")).toContain("Comet Encke 1.2 AU");
  await page.getByTestId("comets-more").click();
  await expect(page.getByTestId("comets-tails")).toContainText("points straight away from the Sun");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("Comets: orbits from JPL's elements");
  await expect(page.getByTestId("honesty-list")).toContainText("Comet tails: drawn to show their direction");
  if (process.env.COMET_SHOT) {
    await page.getByTestId("honesty-tag").click();
    await page.locator(".comet-panel .close").click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `/tmp/comets-${test.info().project.name}.png` });
  }
});

test("Encke is labelled; a tap opens its menu and its card", async ({ page }) => {
  await page.goto(ABOVE);
  await page.getByTestId("comets-toggle").check();
  await page.locator(".comet-panel .close").click();
  await tapLabel(page, "comet.Encke");
  await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText("Comet Encke");
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("comet-card-designation")).toContainText("2P/Encke");
  await expect(page.getByTestId("comet-card-kind")).toContainText("Short-period comet");
  expect(await plain(page, "comet-card-period")).toContain("3.3 years");
  await expect(page.getByTestId("comet-card-shower")).toContainText("the Taurids");
  // The next return, 10 February 2027, from JPL Horizons' dates (U5 audit B2).
  await expect(page.getByTestId("comet-card-nextPerihelion")).toContainText("February 2027 (Real data)");
  await expect(page.getByTestId("comet-card-fromSun")).toContainText("(Real data, approximate)");
});

test("Halley's card in 1986 names the month it was closest and the spacecraft; its tails are tagged", async ({ page }) => {
  await page.goto("/?jd=2446470.5&focus=Halley&dist=2e10&lang=en&v=2");
  await page.getByTestId("comets-toggle").check();
  await page.locator(".comet-panel .close").click();
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("Comet tails");
  await page.getByTestId("honesty-tag").click();
  const c = page.locator("canvas");
  const box = (await c.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText("Halley's Comet");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("comet-card-lastPerihelion")).toContainText("February 1986");
  await expect(page.getByTestId("comet-card-visited")).toContainText("Giotto (ESA), 1986");
  await expect(page.getByTestId("comet-card-shower")).toContainText("the Orionids");
  // On 9 February 1986 at 0h it is hours before Horizons' perihelion time, so the next is still this one.
  await expect(page.getByTestId("comet-card-nextPerihelion")).toContainText("February 1986");
  // U5 audit S7: the body's own card has its place; the comet card does not repeat it or contradict it.
  await expect(page.getByTestId("comet-card-fromSun")).toHaveCount(0);
  await expect(page.getByTestId("comet-card-fromYou")).toHaveCount(0);
  await expect(page.getByTestId("comet-card-now")).toHaveCount(0);
});

test("in Hebrew, the panel and the switch", async ({ page }) => {
  await page.goto(ABOVE.replace("lang=en", "lang=he"));
  await page.getByTestId("comets-toggle").check();
  await expect(page.getByTestId("comet-panel")).toContainText("שביטים");
  await expect(page.getByTestId("comets-nearest")).toContainText("שביט אנקה");
});
