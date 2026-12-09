import { expect, test } from "@playwright/test";

// U2-AUDIT B1: on a phone the bottom bar keeps to the lower third of the screen, whatever the fonts, so a tap on the
// sky lands on the sky. Its rows scroll sideways instead of wrapping.
test("on a phone the bottom bar leaves the upper two thirds to the sky, its rows one line each", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a phone layout");
  await page.goto("/?jd=2461383.5&focus=Earth&dist=1e8&lang=en");
  await expect(page.locator('[data-label="Earth"]')).toBeVisible({ timeout: 10_000 });
  const bar = (await page.locator(".bottom").boundingBox())!;
  const vh = page.viewportSize()!.height;
  expect(bar.y / vh).toBeGreaterThanOrEqual(0.65);
  for (const h of await page.locator(".clock .row").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeLessThanOrEqual(40);
});
