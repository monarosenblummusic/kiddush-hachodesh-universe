import { expect, test } from "@playwright/test";

/**
 * U4 audit S1 (U4-A4, Fable's view): in Explore the Milky Way's glow is drawn wherever the stars are, in Orbit as
 * well as standing, so it does not go out during the climb. A July night over Jerusalem, the band in view.
 */
const drawn = async (page: import("@playwright/test").Page) => Number(((await page.locator("canvas").first().getAttribute("data-milky-way")) ?? "0").split(" ")[0]);

for (const [where, pd] of [
  ["100,000 km above the Earth", "1e8"],
  ["668 AU from the Sun", "1e14"],
] as const) {
  test(`Explore, in Orbit ${where}: the Milky Way is drawn`, async ({ page }) => {
    await page.goto(`/?mode=explore&jd=2461237.333&focus=Earth&v=2&ctl=orbit&pd=${pd}&az=1.2&el=-0.4&lang=en`);
    await expect.poll(() => drawn(page), { timeout: 20_000 }).toBeGreaterThan(1000);
  });
}
