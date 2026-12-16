import { expect, test, type Page } from "@playwright/test";

// U5 step 1 (docs/U5-PLAN.md section 3): a tap on a planet shows four facts at once; its card shows the rest.
const J = "jd=2461390.5"; // 16 December 2026
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

async function tapBody(page: Page, id: string, heading = id) {
  const label = page.locator(`[data-label="${id}"]`);
  await expect(label).toBeVisible({ timeout: 10_000 });
  const t = await label.evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t)!;
  const box = (await page.locator(".labels").boundingBox())!;
  await page.mouse.click(box.x + Number(m[1]), box.y + Number(m[2]));
  await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText(heading);
}

test("a tap on Jupiter shows its diameter, mass, day and year, each against the Earth", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&dist=1e9&lang=en`);
  await tapBody(page, "Jupiter");
  expect(await plain(page, "head-diameter")).toContain("142,984 km (11.2 × Earth)");
  expect(await plain(page, "head-mass")).toContain("1.90 × 10²⁷ kg (318 × Earth)");
  expect(await plain(page, "head-day")).toContain("9.93 hours");
  expect(await plain(page, "head-year")).toContain("4,330 days (11.9 × Earth)");
});

test("Jupiter's card: what it is, size, motion and energy, each with its tag; More adds its orbit's energy", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&dist=1e9&lang=en`);
  await tapBody(page, "Jupiter");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("pcard-what")).toContainText("gas giant");
  await expect(page.getByTestId("pcard-scale")).toBeVisible();
  expect(await plain(page, "pcard-moons")).toContain("115");
  expect(await plain(page, "pcard-temperature")).toMatch(/165 K \(Real data\)/);
  await expect(page.getByTestId("pcard-temperature")).toContainText("one bar");
  expect(await plain(page, "pcard-givesOff")).toContain("1.67");
  await expect(page.getByTestId("pcard-sunlight")).toContainText("W/m²");
  await expect(page.getByTestId("pcard-orbitEnergy")).toHaveCount(0);
  await page.getByTestId("pcard-show-more").click();
  await expect(page.getByTestId("pcard-orbitEnergy")).toContainText("J");
  await page.getByTestId("pcard-times").check();
  expect(await plain(page, "pcard-gravity")).toContain("2.4 × Earth");
  // The body card's own lines are unchanged above it.
  await expect(page.getByTestId("card-radius")).toBeVisible();
  if (process.env.PCARD_SHOT) await page.screenshot({ path: `/tmp/pcard-${test.info().project.name}.png` });
});

test("the card in Hebrew", async ({ page }) => {
  await page.goto(`/?${J}&focus=Mars&dist=3e7&lang=he`);
  await tapBody(page, "Mars", "מאדים");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("pcard-what")).toContainText("תחמוצת ברזל");
  await expect(page.getByTestId("head-diameter")).toContainText("קוטר");
});
