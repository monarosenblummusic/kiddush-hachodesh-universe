import { expect, test, type Page } from "@playwright/test";

const J = "jd=2461383.5"; // 2026-12-09 00:00 UT

async function skyHasPixels(page: Page): Promise<number> {
  const png = await page.locator("canvas").screenshot();
  // Count bytes that are clearly not black in the PNG's raw data is unreliable; decode in the page instead.
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let lit = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i]! + d[i + 1]! + d[i + 2]! > 60) lit++;
    return lit;
  }, png.toString("base64"));
}

test("draws the Earth–Moon layer with labels", async ({ page }) => {
  await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
  await expect(page.locator('[data-label="Earth"]')).toBeVisible();
  expect(await skyHasPixels(page)).toBeGreaterThan(5000);
});

test("draws the Solar System layer", async ({ page }) => {
  await page.goto(`/?${J}&focus=Sun&lang=en`);
  await expect(page.locator('[data-label="Jupiter"]')).toBeVisible();
  await expect(page.getByTestId("enlarged-tag")).toBeVisible();
  expect(await skyHasPixels(page)).toBeGreaterThan(200);
});

test("the language switch flips the direction", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.locator("h1")).toHaveText("Kiddush HaChodesh Universe");
  await page.getByTestId("lang-switch").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await expect(page.locator("h1")).toHaveText("יקום קידוש החודש");
  await expect(page).toHaveURL(/lang=he/);
  await page.getByTestId("lang-switch").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("a shared link opens the same view", async ({ page }) => {
  await page.goto(`/?${J}&focus=Jupiter&lang=he`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("focus-Jupiter")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-label="Jupiter"]')).toHaveText("צדק");
  await expect(page.getByTestId("clock-date")).toHaveText("2026-12-09");
});

test("the clock jumps to a typed date, plays and pauses", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  const input = page.getByTestId("clock-input");
  await input.fill("2027-03-20 20:25");
  await page.getByTestId("clock-go").click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-03-20");
  await expect(page).toHaveURL(/jd=2461485\.35/);

  await page.getByTestId("clock-speed").selectOption("year");
  await page.getByTestId("clock-play").click();
  await expect(page.getByTestId("clock-play")).toHaveText("Pause");
  await expect(page.getByTestId("clock-date")).not.toHaveText("2027-03-20", { timeout: 10_000 });
  await page.getByTestId("clock-play").click();
  await expect(page.getByTestId("clock-play")).toHaveText("Play");
  const stopped = await page.getByTestId("clock-date").textContent();
  await page.waitForTimeout(600);
  await expect(page.getByTestId("clock-date")).toHaveText(stopped!);
});

test("the clock runs backwards", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  await page.getByTestId("clock-direction").click();
  await page.getByTestId("clock-speed").selectOption("year");
  await page.getByTestId("clock-play").click();
  await expect(page.getByTestId("clock-readout")).toContainText("running backwards");
  await expect(page.getByTestId("clock-date")).toHaveText(/^202[0-5]-/, { timeout: 15_000 });
});

test("rejects a date that does not exist", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  await page.getByTestId("clock-input").fill("1582-10-10");
  await page.getByTestId("clock-go").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByTestId("clock-date")).toHaveText("2026-12-09");
});

test("labels data far from today as approximate", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  // U4-A9 (owner, 9 Dec 2026): the opening view shows the Milky Way, a Model, so the tag says Model at any date; the
  // bodies' own label is read from the honesty list.
  await expect(page.getByTestId("honesty-tag")).toHaveText(/^\W*Model$/);
  await page.getByTestId("clock-input").fill("1178-04-28 15:40");
  await page.getByTestId("clock-go").click();
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText(/Real data, approximate: Earth,[^●]* Moon/);
});

test("flies to the Moon", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  await page.getByTestId("focus-Moon").click();
  await expect(page.getByTestId("focus-Moon")).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/focus=Moon/, { timeout: 10_000 });
  await expect(page.locator('[data-label="Moon"]')).toBeVisible({ timeout: 10_000 });
});

test("zooms with the wheel", async ({ page, isMobile }) => {
  test.skip(isMobile, "no wheel on a phone");
  await page.goto(`/?${J}&focus=Earth&dist=1e9&lang=en`);
  await page.locator("canvas").hover();
  await page.mouse.wheel(0, -600);
  await expect(page).toHaveURL(/dist=(?!1e\+?9|1000000000)/, { timeout: 5_000 });
});

test("the Calculator shows 11°11′ for 2 Iyar 4938 (ARCHITECTURE 12)", async ({ page }) => {
  await page.goto(`/?${J}&lang=en`);
  await page.getByTestId("mode-calculator").click();
  await expect(page.getByTestId("calculator")).toBeVisible();
  await page.getByTestId("calc-year").fill("4938");
  await page.getByTestId("calc-month").selectOption("2");
  await page.getByTestId("calc-day").fill("2");
  await page.getByTestId("calc-go").click();
  await expect(page.getByTestId("step-arc")).toContainText("11°11′");
  await expect(page.getByTestId("step-long1")).toContainText("11°27′");
  await expect(page.getByTestId("calc-verdict")).toContainText("will be seen");
  await expect(page).toHaveURL(/mode=calculator/);
  await expect(page).toHaveURL(/hd=4938-2-2/);
  // The sky is pinned to that evening, about 20 minutes after sunset in Jerusalem (ARCHITECTURE 6.4, 8).
  // 20 April 1178 in the Julian calendar the clock uses before 1582 (27 April proleptic Gregorian, SPEC 8.6).
  await expect(page.getByTestId("clock-date")).toHaveText("1178-04-20");
});

test("the Calculator opens from a link, in Hebrew, with the year's structure", async ({ page }) => {
  await page.goto(`/?${J}&lang=he&mode=calculator&hd=5787-8-1`);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("calc-molad")).toContainText("1-15-776");
  await expect(page.getByTestId("calc-year-length")).toContainText("385");
  await expect(page.getByTestId("calc-months").locator("tr")).toHaveCount(14); // header + 13 months
});

test("the Calculator takes a civil date", async ({ page }) => {
  await page.goto(`/?${J}&lang=en&mode=calculator`);
  await page.getByTestId("calc-civil").fill("2026-09-12");
  await page.getByTestId("calc-civil-go").click();
  await expect(page).toHaveURL(/hd=5787-7-1/);
  await expect(page.getByTestId("calc-hebrew-date")).toContainText("1 Tishrei 5787");
});

test("F1: Hebrew year 1 opens instead of blanking the app", async ({ page }) => {
  await page.goto(`/?${J}&lang=en&mode=calculator&hd=1-7-1`);
  await expect(page.getByTestId("calculator")).toBeVisible();
  await expect(page.getByTestId("calc-hebrew-date")).toContainText("1 Tishrei 1");
  await expect(page.getByTestId("calc-before-epoch")).toBeVisible();
  await expect(page.getByTestId("calc-pin")).toContainText("cannot be shown");
});

test("F3: in the Calculator the sky stays pinned to the calculated evening", async ({ page }) => {
  await page.goto(`/?${J}&lang=en&mode=calculator&hd=4938-2-2`);
  await expect(page.getByTestId("clock-date")).toHaveText("1178-04-20");
  await expect(page.getByTestId("calc-pin")).toContainText("20 minutes after sunset");
  for (const id of ["clock-play", "clock-direction", "clock-now", "clock-speed", "clock-input", "clock-go"]) {
    await expect(page.getByTestId(id)).toBeDisabled();
  }
  await expect(page.getByTestId("clock-pinned")).toBeVisible();
  // Back in Explore the clock is live again.
  await page.getByTestId("mode-explore").click();
  await expect(page.getByTestId("clock-play")).toBeEnabled();
});

test("F3: a date beyond the real sky says so instead of showing another sky", async ({ page }) => {
  await page.goto(`/?${J}&lang=en&mode=calculator&hd=9999-1-1`);
  await expect(page.getByTestId("calc-pin")).toContainText("cannot be shown");
  await expect(page.getByTestId("clock-play")).toBeDisabled();
});
