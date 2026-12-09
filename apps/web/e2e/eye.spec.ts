/**
 * The eye (ARCHITECTURE 5.5) in the app: the HUD says what the eye is set for and the faintest star shown, and the
 * three scenes of 5.5 behave as stated.
 */
import { expect, test, type Page } from "@playwright/test";

const NIGHT = "jd=2461384.3333333335"; // 9 December 2026, 20:00 UT, a day after new moon
const limit = (page: Page) => page.getByTestId("hud-eye").getAttribute("data-limit").then((v) => Number(v));

test("Jerusalem on a moonless night: a dark sky, stars to magnitude 6.5", async ({ page }) => {
  await page.goto(`/?${NIGHT}&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=90,30&lang=en`);
  await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-by", "dark");
  await expect.poll(() => limit(page)).toBeGreaterThanOrEqual(6.45);
  await expect(page.getByTestId("hud-eye")).toContainText(/Your eyes are set for a dark sky: stars to magnitude \u2066?6\.5\u2069?\./);
  await expect(page.getByTestId("eye-shade")).toHaveCount(0);
});

test("standing on the Moon by day: sunlit ground hides every star; looking up at the Sun, none; shaded, stars", async ({ page }) => {
  await page.goto(`/?${NIGHT}&v=2&ctl=stand&focus=Moon&site=0,-135&look=0,0&lang=en`);
  await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-by", "ground");
  await expect.poll(() => limit(page)).toBeLessThan(-1.46);
  await expect(page.getByTestId("hud-eye")).toContainText("Your eyes are set for: sunlit ground.");
  // The Sun stands 37.5° up in the west; looking 60° up towards it, the ground is out of view and the Sun in it.
  await page.goto(`/?${NIGHT}&v=2&ctl=stand&focus=Moon&site=0,-135&look=270,60&lang=en`);
  await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-by", "Sun");
  await expect.poll(() => limit(page)).toBeLessThan(-1.46);
  await page.getByTestId("eye-shade").click();
  await expect(page.getByTestId("eye-shade")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => limit(page)).toBeGreaterThan(3);
});

test("100 AU out, looking at the Sun: one point, set by it, with stars beside it", async ({ page }) => {
  await page.goto(`/?${NIGHT}&focus=Sun&dist=1.496e13&lang=en`);
  await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-by", "Sun");
  await expect.poll(() => limit(page)).toBeGreaterThan(3);
  await expect(page.getByTestId("hud-eye")).toContainText("Your eyes are set for: the Sun.");
});

test("close to the Sun, it hides every star; Shade your eyes brings them back", async ({ page }) => {
  await page.goto(`/?${NIGHT}&focus=Sun&dist=1.496e11&lang=en`);
  await expect.poll(() => limit(page)).toBeLessThan(-1.46);
  await page.getByTestId("eye-shade").click();
  await expect.poll(() => limit(page)).toBeGreaterThan(4);
});

test("the eye line is in Hebrew too", async ({ page }) => {
  await page.goto(`/?${NIGHT}&v=2&ctl=stand&focus=Moon&site=0,-135&look=0,0&lang=he`);
  await expect(page.getByTestId("hud-eye")).toContainText("קרקע מוארת בשמש");
});

test("the picture tier: shown in Credits, the choice is kept and used on the next load", async ({ page }) => {
  await page.goto(`/?${NIGHT}&focus=Earth&dist=1e8&lang=en`);
  await expect(page.getByTestId("hud-eye")).toBeVisible();
  await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", /^(low|mid|high)$/);
  await page.getByTestId("credits-open").click();
  await page.getByTestId("tier").selectOption("low");
  await page.reload();
  await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", "low");
  await expect(page.getByTestId("hud-eye")).toBeVisible();
});
