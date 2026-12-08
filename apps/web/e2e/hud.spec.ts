import { expect, test, type Page } from "@playwright/test";

// ARCHITECTURE 6.6 and JOURNEYS 3: where you are, the thread home and the computed honesty tag.
const J = "jd=2461383.5";
/** The text as read, without the invisible marks that keep numbers left to right inside Hebrew. */
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[\u2066-\u2069]/g, ""));

test("the HUD says where you are and how far home is", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&dist=1.2e9&lang=en`);
  await expect.poll(() => plain(page, "hud-where")).toBe("1.2 million km from Jupiter");
  await expect.poll(() => plain(page, "hud-home")).toMatch(/^Home: [\d.]+ AU · light [\d.]+ min$/);
});

test("close to the Earth the HUD gives the height above it", async ({ page }) => {
  await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
  await expect.poll(() => plain(page, "hud-where")).toBe("18,630 km above Earth");
});

test("the honesty tag is computed: enlarged planets make an Illustration, and pressing it says why", async ({ page }) => {
  await page.goto(`/?${J}&focus=Sun&lang=en`);
  await expect(page.getByTestId("enlarged-tag")).toBeVisible();
  const tag = page.getByTestId("honesty-tag");
  await expect(tag).toContainText("Illustration");
  await tag.click();
  await expect(page.getByTestId("honesty-list").locator("li").first()).toContainText("drawn larger than life");
});

test("the thread home is hidden in the Calculator", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  await expect(page.getByTestId("hud-home")).toBeVisible();
  await page.getByTestId("mode-calculator").click();
  await expect(page.getByTestId("hud-home")).toHaveCount(0);
});

test("in Hebrew the HUD reads right to left with its numbers left to right", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&dist=1.2e9&lang=he`);
  await expect(page.getByTestId("hud-where")).toContainText("מצדק");
  expect(await page.getByTestId("hud").evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
});

test("distances can be read in miles, and the choice is kept", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&dist=1.2e9&lang=en`);
  await expect.poll(() => plain(page, "hud-where")).toBe("1.2 million km from Jupiter");
  await page.getByTestId("units-switch").click();
  await expect.poll(() => plain(page, "hud-where")).toBe("745,600 mi from Jupiter");
  await page.reload();
  await expect.poll(() => plain(page, "hud-where")).toBe("745,600 mi from Jupiter");
  await page.getByTestId("units-switch").click();
  await expect.poll(() => plain(page, "hud-where")).toBe("1.2 million km from Jupiter");
});

test("PHASE3-AUDIT S5: the credits page names the star catalogue and its licence", async ({ page }) => {
  await page.goto("/?lang=en");
  await page.getByTestId("credits-open").click();
  const dialog = page.getByTestId("credits");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("HYG database");
  await expect(dialog).toContainText("CC BY-SA 4.0");
  await expect(dialog).toContainText("astronomy-engine");
  await page.getByTestId("credits-close").click();
  await expect(dialog).toBeHidden();
});
