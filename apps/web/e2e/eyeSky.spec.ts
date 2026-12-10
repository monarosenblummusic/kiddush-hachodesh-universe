import { expect, test, type Page } from "@playwright/test";

// Phase 4b, U2-A22 (flag P4b-A4): where the air is drawn by scattering, the eye adapts to that computed sky; which
// stars show stays on SPEC-SKY's rule, the same on every tier.
const SITE = "v=2&ctl=stand&focus=Earth&site=31.778,35.2354";
const NOON = "jd=2461383.9167"; // 9 December 2026, 10:00 UT: midday in Jerusalem
const NIGHT = "jd=2461384.3333333335"; // 20:00 UT, moonless

const cd = async (page: Page, k: "eyeCd" | "starCd") => Number(await page.locator("canvas").first().evaluate((c, key) => (c as HTMLCanvasElement).dataset[key], k));

async function settle(page: Page, tier: string, url: string) {
  await page.addInitScript((t) => localStorage.setItem("khu.tier", t), tier);
  await page.goto(url);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
  await page.waitForTimeout(2500);
}

test("by day on the mid tier the eye adapts to the computed sky, and the star limit is the low tier's", async ({ browser, isMobile }) => {
  test.skip(isMobile, "the same scene; desktop is enough");
  const url = `/?${NOON}&${SITE}&look=180,30&lang=en`;
  const mid = await browser.newPage();
  await settle(mid, "mid", url);
  await expect(mid.getByTestId("hud-eye")).toHaveAttribute("data-by", "sky");
  const low = await browser.newPage();
  await settle(low, "low", url);
  // Low draws the gradient: its eye is Phase 3's. Mid draws scattering: its eye follows that sky, far brighter by day.
  expect(await cd(mid, "eyeCd")).toBeGreaterThan(10 * (await cd(low, "eyeCd")));
  expect(await cd(mid, "starCd")).toBeCloseTo(await cd(low, "starCd"), 2);
  expect(await mid.getByTestId("hud-eye").getAttribute("data-limit")).toBe(await low.getByTestId("hud-eye").getAttribute("data-limit"));
  await mid.close();
  await low.close();
});

test("on a moonless night the computed sky leaves the eye dark-adapted: stars to 6.5 on the mid tier", async ({ page, isMobile }) => {
  test.skip(isMobile, "the same scene; desktop is enough");
  await settle(page, "mid", `/?${NIGHT}&${SITE}&look=90,30&lang=en`);
  await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-by", "dark");
  await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-limit", "6.50");
});
