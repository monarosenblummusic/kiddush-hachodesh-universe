import { test } from "@playwright/test";
test("dbg", async ({ page }) => {
  await page.goto(`/?jd=2461383.5&focus=Earth&dist=1e8&lang=en`);
  await page.waitForTimeout(2500);
  console.log("RESULT", await page.evaluate(() => JSON.stringify([document.querySelector('.bottom')!.getBoundingClientRect(), document.querySelector('.settings')?.getBoundingClientRect(), document.querySelector('[data-testid=tier]')?.getBoundingClientRect()])));
});
