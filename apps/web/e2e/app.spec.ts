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
  await expect(page.getByTestId("quality-tag")).toHaveText("Real data");
  await page.getByTestId("clock-input").fill("1178-04-28 15:40");
  await page.getByTestId("clock-go").click();
  await expect(page.getByTestId("quality-tag")).toHaveText("Real data, approximate");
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
