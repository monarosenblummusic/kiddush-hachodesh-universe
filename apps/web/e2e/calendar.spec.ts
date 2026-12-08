import { expect, test, type Page } from "@playwright/test";

// U2 item 10, JOURNEYS 5: "a calendar anywhere", the panel "Months and years here".
const J = "jd=2461383.5";
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

test("standing on the Earth, the HUD opens the Earth's panel; nineteen years glow gold [CA-Earth-Moon-cycles]", async ({ page }) => {
  await page.goto(`/?${J}&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&lang=en`);
  await page.getByTestId("hud-calendar").click();
  await expect(page.getByTestId("calendar").getByRole("heading", { level: 2 })).toHaveText("Months and years on Earth");
  expect(await plain(page, "cal-sentence")).toBe("In one year here there are 365.24 days and 12.368 months.");
  expect(await plain(page, "cal-left")).toBe("235 months in 19 years: -0.0867 days left over · the months run over · One of the best cycles");
  await expect(page.getByTestId("cal-left")).toHaveClass(/cal-best/);
  await page.getByTestId("cal-years").fill("12");
  await expect(page.getByTestId("cal-left")).not.toHaveClass(/cal-best/);
  await expect(page.getByTestId("calendar")).toContainText("This is arithmetic. It is not halacha.");
});

test("Mars: pick a moon; Deimos fits six years to 0.0373 of a day [CA-Mars-Deimos-cycles]; compare with home", async ({ page }) => {
  await page.goto(`/?${J}&v=2&ctl=stand&focus=Mars&site=18.4,77.5&lang=en`);
  await page.getByTestId("hud-calendar").click();
  expect(await plain(page, "cal-sentence")).toContain("668.59 days and 2,153.124 months");
  await page.getByTestId("cal-moon").selectOption("Deimos");
  await page.getByTestId("cal-years").fill("6");
  expect(await plain(page, "cal-left")).toContain("3,259 months in 6 years: -0.0373 days left over");
  await page.getByTestId("cal-compare").check();
  expect(await plain(page, "cal-home")).toBe("At home: 365.24 days and 12.368 months in a year");
});

test("Venus has no moon and no month [CA-Venus]; the panel opens from the tap menu too", async ({ page }) => {
  await page.goto(`/?${J}&focus=Venus&dist=3e7&lang=en`);
  const label = page.locator('[data-label="Venus"]');
  await expect(label).toBeVisible({ timeout: 10_000 });
  const t = await label.evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t)!;
  const box = (await page.locator(".labels").boundingBox())!;
  // Tap until the first frames are drawn and the menu opens.
  await expect(async () => {
    await page.mouse.click(box.x + Number(m[1]), box.y + Number(m[2]));
    await expect(page.getByTestId("action-more")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-months").click();
  expect(await plain(page, "cal-sentence")).toBe("In one year here there are 1.925 days. No moon. No month.");
  await expect(page.getByTestId("cal-lesson")).toHaveText("Fewer than two days in a year.");
  await page.getByTestId("calendar-close").click();
  await expect(page.getByTestId("calendar")).toBeHidden();
});

test("in Hebrew the panel reads right to left", async ({ page }) => {
  await page.goto(`/?${J}&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&lang=he`);
  await page.getByTestId("hud-calendar").click();
  await expect(page.getByTestId("calendar")).toContainText("זהו חשבון. אין זו הלכה.");
  expect(await page.evaluate(() => document.documentElement.dir)).toBe("rtl");
});
