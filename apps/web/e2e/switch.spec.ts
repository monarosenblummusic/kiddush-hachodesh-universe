import { expect, test } from "@playwright/test";

// ARCHITECTURE 12.3 rule 4: the whole end-to-end suite runs twice, once with each value of settings.observer.
// This proves which one the app under test is using. Since the U1 gate the default is "observer".
test("runs with the camera the build asked for (ARCHITECTURE 12.3 rule 4)", async ({ page }) => {
  await page.goto("/?jd=2461383.5&lang=en");
  await expect(page.locator("html")).toHaveAttribute("data-observer", process.env.VITE_KHU_OBSERVER === "rig" ? "rig" : "observer");
});
