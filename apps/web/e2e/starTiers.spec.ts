import { expect, test, type Page } from "@playwright/test";

// Fable's U3 audit, S3: the star Journeys on the tiers people get. Journey 4's find steps must show the Sun as a
// star in the middle of the view with a field of stars round it; Journey 5's figures must be drawn and on screen.

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 30_000 });
}

/** The canvas's pixels (interface hidden), as luminance and blue excess. */
async function picture(page: Page): Promise<{ w: number; h: number; lum: number[]; blue: number }> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, [data-testid=learn], [data-testid=thread-end] { visibility: hidden !important; }" });
  await page.waitForTimeout(500);
  const png = await page.locator("canvas").first().screenshot();
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    const lum: number[] = [];
    let blue = 0;
    for (let i = 0; i < d.length; i += 4) {
      lum.push((d[i]! + d[i + 1]! + d[i + 2]!) / 3);
      if (d[i + 2]! > 100 && d[i + 2]! > d[i]! + 30) blue++;
    }
    return { w: img.width, h: img.height, lum, blue };
  }, png.toString("base64"));
}

const counts = (page: Page) =>
  page.locator("canvas").first().evaluate((c) => Object.fromEntries((c.getAttribute("data-figures") ?? "").split(" ").map((kv) => [kv.split(":")[0], Number(kv.split(":")[1])])));

for (const tier of ["mid", "high"] as const) {
  test.describe(`the star Journeys on the ${tier} tier`, () => {
    test.beforeEach(async ({ page, isMobile }) => {
      test.skip(isMobile, "the tiers are checked on the desktop view");
      await page.addInitScript((t) => localStorage.setItem("khu.tier", t), tier);
    });

    for (const step of ["sirius", "acen"]) {
      test(`Journey 4, ${step}: the Sun is a bright star in the middle, among other stars`, async ({ page }) => {
        test.setTimeout(180_000);
        await page.goto(`/journey/j4-sun-as-star?lang=en#${step}`);
        await waiting(page);
        await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
        await page.waitForTimeout(4000);
        // The Thread would point at the answer: it waits for the hint (U3 re-audit R3), and so do the names.
        await expect(page.getByTestId("thread-end")).toBeHidden();
        await expect(page.locator('[data-label="Sun"]')).toBeHidden();
        const p = await picture(page);
        const at = (x: number, y: number) => p.lum[y * p.w + x]!;
        let peak = 0;
        for (let y = Math.floor(p.h / 2) - 12; y <= Math.floor(p.h / 2) + 12; y++) for (let x = Math.floor(p.w / 2) - 12; x <= Math.floor(p.w / 2) + 12; x++) peak = Math.max(peak, at(x, y));
        expect(peak).toBeGreaterThan(150);
        // A field of stars: many separate bright points, not a bare or washed-out sky.
        const lit = p.lum.filter((v) => v > 60).length;
        expect(lit).toBeGreaterThan(150);
        expect(lit).toBeLessThan(p.lum.length / 10);
      });
    }

    // U3 re-audit B3: resting beside a star threw on every frame on mid and high (a bigint in the HUD's view), and the
    // HUD froze on its last line from the flight.
    for (const [step, star] of [["acen", "Rigil Kentaurus"], ["sirius2", "Sirius"]] as const) {
      test(`Journey 4, ${step}: resting beside ${star}, the HUD names it and nothing throws`, async ({ page }) => {
        test.setTimeout(180_000);
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto(`/journey/j4-sun-as-star?lang=en#${step}`);
        await waiting(page);
        await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
        const where = () => page.getByTestId("hud-where").evaluate((el) => (el.textContent ?? "").replace(/[\u2066-\u2069]/g, ""));
        await expect.poll(where, { timeout: 90_000 }).toMatch(new RegExp(`AU from ${star}$`));
        // Rest a while: the view is still, and the mid and high tiers keep drawing.
        await page.waitForTimeout(3000);
        expect(errors).toEqual([]);
      });
    }

    for (const [step, lines] of [["side", 8], ["dipper", 7]] as const) {
      test(`Journey 5, ${step}: the figure is drawn, its ghost and rings too, in its own blue`, async ({ page }) => {
        test.setTimeout(180_000);
        await page.goto(`/journey/j5-orion?lang=en#${step}`);
        await waiting(page);
        await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
        // Poll lines, ghosts and rings together: a landing flight can change them frame by frame.
        await expect
          .poll(
            async () => {
              const c = await counts(page);
              return (c.lines ?? 0) >= lines && (c.ghosts ?? 0) >= lines && c.marks === 7;
            },
            { timeout: 90_000 },
          )
          .toBe(true);
        const p = await picture(page);
        expect(p.blue).toBeGreaterThan(200);
      });
    }

    test("Journey 5, mazalot: every figure with the Sun's road", async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto("/journey/j5-orion?lang=en#mazalot");
      await waiting(page);
      await expect.poll(async () => (await counts(page)).all ?? 0, { timeout: 90_000 }).toBeGreaterThan(30);
    });
  });
}
