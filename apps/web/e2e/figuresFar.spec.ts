import { expect, test } from "@playwright/test";

/**
 * U4 audit B3: Explore draws the stick figures by default. Seen from home they are drawn; from above the Galaxy,
 * where they have shrunk to nothing and the stars of unknown distance have no known place, no figure line is on
 * screen (counted from the drawn segments, Sky.tsx data-figures).
 */
const ABOVE = "mode=explore&jd=2461383.5&focus=@GALAXY:-34708,-14,19888&v=2&ctl=orbit&az=3.1412&el=0.5205";
const NIGHT = "mode=explore&jd=2461237.333&focus=Earth&v=2&ctl=stand&site=31.778,35.235&look=180,25";
const all = async (page: import("@playwright/test").Page) => Number(/all:(\d+)/.exec((await page.locator("canvas").first().getAttribute("data-figures")) ?? "")?.[1] ?? "-1");
const milkyWay = async (page: import("@playwright/test").Page) => Number(((await page.locator("canvas").first().getAttribute("data-milky-way")) ?? "0").split(" ")[0]);

test("from the hilltop the figures are drawn; from above the Galaxy no figure line is on screen", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`/?${NIGHT}&lang=en`);
  await expect.poll(() => all(page), { timeout: 20_000 }).toBeGreaterThan(10);
  await page.goto(`/?${ABOVE}&lang=en`);
  await expect.poll(() => milkyWay(page), { timeout: 20_000 }).toBeGreaterThan(5000);
  await page.waitForTimeout(1500);
  expect(await all(page)).toBe(0);
  expect(errors).toEqual([]);
});
