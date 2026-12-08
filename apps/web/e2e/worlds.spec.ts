import { expect, test, type Page } from "@playwright/test";

// U2 item 3 (ARCHITECTURE 4.6, JOURNEYS 2.3 and 4.1): standing on other worlds, the globe inset, the sunrise line.
const JD = "jd=2461287.75"; // 4 September 2026, 06:00 UT
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

test("a link stands you on Mars, with the globe inset and the place in the HUD", async ({ page }) => {
  await page.goto(`/?${JD}&focus=Mars&v=2&ctl=stand&site=18.4,77.5&look=100,5&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible();
  expect(await plain(page, "hud-where")).toBe("On Mars, 18.40° N 77.50° E");
  await expect(page.getByTestId("globe-inset")).toBeVisible();
  await expect(page.getByTestId("honesty-tag")).toHaveText(/Illustration/);
});

test("standing on Titan, the link keeps Titan", async ({ page }) => {
  await page.goto(`/?${JD}&focus=Titan&v=2&ctl=stand&site=0,0&look=0,75&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible();
  expect(await plain(page, "hud-where")).toBe("On Titan, 0.00° N 0.00° E");
  await expect(page).toHaveURL(/focus=Titan/);
  await expect(page).toHaveURL(/ctl=stand/);
});

test("Follow the sunrise line can be turned on and off", async ({ page }) => {
  await page.goto(`/?${JD}&focus=Moon&v=2&ctl=stand&site=0,0&look=90,10&lang=en`);
  const b = page.getByTestId("sunrise-line");
  await expect(b).toHaveText("Follow the sunrise line");
  await b.click();
  await expect(b).toHaveText("Stand still");
  await expect(b).toHaveAttribute("aria-pressed", "true");
  await b.click();
  await expect(b).toHaveText("Follow the sunrise line");
});

test("tapping the globe stands you somewhere else on the same world", async ({ page }) => {
  await page.goto(`/?${JD}&focus=Mars&v=2&ctl=stand&site=0,0&look=90,10&lang=en`);
  await expect(page.getByTestId("globe-inset")).toBeVisible();
  const svg = page.getByTestId("globe-inset").locator("svg");
  const box = (await svg.boundingBox())!;
  // Up and to the right of the centre: north-east of where you stand.
  await page.mouse.click(box.x + box.width / 2 + 20, box.y + box.height / 2 - 20);
  await expect.poll(() => plain(page, "hud-where")).toMatch(/^On Mars, \d+\.\d\d° N \d+\.\d\d° E$/);
  expect(await plain(page, "hud-where")).not.toBe("On Mars, 0.00° N 0.00° E");
});
