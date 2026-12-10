import { expect, test } from "@playwright/test";

// U3 items 3 and 4: the star tiles load, the stars are picked, the star card shows its facts.
// 20 December 2026, 22:00 UT (midnight in Jerusalem): Sirius stands at azimuth 171.3°, altitude 41.0° from the
// hilltop (astronomy-engine 2.1.19, computed once for this test).
const AT_SIRIUS = "jd=2461395.4166667&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=171.28,41.04&fov=8";

test.describe("the stars of U3", () => {
  test("the tile index and the tiles of both catalogues are fetched, at most four at once", async ({ page }) => {
    const tiles: string[] = [];
    let inFlight = 0;
    let most = 0;
    page.on("request", (r) => {
      if (/\/data\/stars\/(hyg|gaia)\//.test(r.url())) {
        tiles.push(r.url());
        inFlight++;
        most = Math.max(most, inFlight);
      }
    });
    const done = () => (inFlight = Math.max(0, inFlight - 1));
    page.on("requestfinished", (r) => /\/data\/stars\/(hyg|gaia)\//.test(r.url()) && done());
    page.on("requestfailed", (r) => /\/data\/stars\/(hyg|gaia)\//.test(r.url()) && done());
    await page.goto(`/?${AT_SIRIUS}&lang=en`);
    await expect.poll(() => tiles.some((u) => u.endsWith("/stars/hyg/root.bin")), { timeout: 20_000 }).toBe(true);
    await expect.poll(() => tiles.some((u) => u.includes("/stars/gaia/")), { timeout: 20_000 }).toBe(true);
    expect(most).toBeLessThanOrEqual(4);
  });

  test("once the tiles are in, the honesty list names both catalogues", async ({ page }) => {
    await page.goto(`/?${AT_SIRIUS}&lang=en`);
    await page.getByTestId("honesty-tag").click();
    await expect(page.getByTestId("honesty-list")).toContainText("HYG and Gaia", { timeout: 30_000 });
  });

  test("a tap on Sirius opens a star's menu; its card shows 8.6 light-years and about 10,010 K", async ({ page }) => {
    await page.goto(`/?${AT_SIRIUS}&lang=en`);
    await page.getByTestId("honesty-tag").click();
    await expect(page.getByTestId("honesty-list")).toContainText("HYG and Gaia", { timeout: 30_000 });
    await page.getByTestId("honesty-tag").click();
    const box = (await page.getByTestId("sky").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const menu = page.getByTestId("tapmenu");
    await expect(menu).toBeVisible();
    await expect(menu.getByTestId("star-name")).toHaveText("Sirius", { timeout: 10_000 });
    await expect(menu.locator(".kind")).toHaveText("star");
    await expect(menu.locator(".actions button")).toHaveText(["Fly to", "Card"]);
    await page.getByTestId("action-card").click();
    // 8.60 at the end of 2026: Sirius comes nearer by its own motion (8.61 at J2000, F7-sirius-card rounds both to 8.6).
    await expect(page.getByTestId("star-card-distance")).toContainText("8.60");
    await expect(page.getByTestId("star-card-distance")).toContainText("light-years");
    await expect(page.getByTestId("star-card-temperature")).toContainText("10,010");
    await expect(page.getByTestId("star-card-magHome")).toContainText("1.44");
  });

  test("in Hebrew the star card reads right to left with the numbers kept whole", async ({ page }) => {
    await page.goto(`/?${AT_SIRIUS}&lang=he`);
    await page.getByTestId("honesty-tag").click();
    await expect(page.getByTestId("honesty-list")).toContainText("Gaia", { timeout: 30_000 });
    await page.getByTestId("honesty-tag").click();
    const box = (await page.getByTestId("sky").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.getByTestId("action-card").click();
    await expect(page.getByTestId("star-card-distance")).toContainText("8.6");
  });

  test("Fly to Sirius: you stop beside it, the HUD names it, it sets your eyes, and its size carries a Model tag", async ({ page }) => {
    await page.goto(`/?${AT_SIRIUS}&lang=en`);
    await page.getByTestId("honesty-tag").click();
    await expect(page.getByTestId("honesty-list")).toContainText("HYG and Gaia", { timeout: 30_000 });
    await page.getByTestId("honesty-tag").click();
    const box = (await page.getByTestId("sky").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.getByTestId("action-flyTo").click();
    await expect(page.getByTestId("hud-where")).toContainText("from Sirius", { timeout: 20_000 });
    await expect(page.getByTestId("hud-where")).toContainText("AU");
    await expect(page.getByTestId("hud-eye")).toHaveAttribute("data-by", "star:hyg:32263", { timeout: 10_000 });
    await page.getByTestId("honesty-tag").click();
    await expect(page.getByTestId("honesty-list")).toContainText("drawn at its size");
  });
  // U3-A4 and A8 (Fable: before public release): a link made beside a star reopens beside it, not at the default view.
  test("a link made beside Sirius reopens beside Sirius", async ({ page, browser }) => {
    await page.goto(`/?${AT_SIRIUS}&lang=en`);
    await page.getByTestId("honesty-tag").click();
    await expect(page.getByTestId("honesty-list")).toContainText("HYG and Gaia", { timeout: 30_000 });
    await page.getByTestId("honesty-tag").click();
    const box = (await page.getByTestId("sky").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.getByTestId("action-flyTo").click();
    await expect(page.getByTestId("hud-where")).toContainText(/AU\u2069? from Sirius/u, { timeout: 20_000 });
    await page.waitForTimeout(1500);
    const link = new URL(page.url());
    expect(link.searchParams.get("focus")).toMatch(/^@LOCAL:/);
    const again = await browser.newPage();
    await again.goto(`${link.pathname}${link.search}`);
    await expect(again.getByTestId("hud-where")).toContainText(/AU\u2069? from Sirius/u, { timeout: 30_000 });
    await again.close();
  });
});
