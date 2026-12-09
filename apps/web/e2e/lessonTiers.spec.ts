import { expect, test, type Page } from "@playwright/test";

// U2-SCATTERING-AUDIT B1 and S1: the lessons on the tiers people get. The young crescent must show against the sky
// on every tier, in Lesson 3's evenings and in the Prologue's "find the Moon".

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}

/** Pixels of the canvas (interface hidden) as an array of [r, g, b], with its size. */
async function pixels(page: Page): Promise<{ w: number; h: number; d: number[] }> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, [data-testid=learn] { visibility: hidden !important; }" });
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
    return { w: img.width, h: img.height, d: Array.from(g.getImageData(0, 0, img.width, img.height).data) };
  }, png.toString("base64"));
}
const lum = (d: number[], i: number) => (d[i]! + d[i + 1]! + d[i + 2]!) / 3;

/** The brightest pixels in a box round (x, y) against the sky in two boxes beside it, at the same height. */
function crescentContrast(p: { w: number; h: number; d: number[] }, x: number, y: number, r: number): { peak: number; sky: number } {
  const inBox = (x0: number, y0: number, x1: number, y1: number) => {
    const v: number[] = [];
    for (let yy = Math.max(0, Math.floor(y0)); yy < Math.min(p.h, Math.ceil(y1)); yy++)
      for (let xx = Math.max(0, Math.floor(x0)); xx < Math.min(p.w, Math.ceil(x1)); xx++) v.push(lum(p.d, (yy * p.w + xx) * 4));
    return v.sort((a, b) => b - a);
  };
  const moon = inBox(x - r, y - r, x + r, y + r);
  const peak = moon.slice(0, 12).reduce((a, b) => a + b, 0) / 12;
  const beside = [...inBox(x - 4 * r, y - r, x - 2 * r, y + r), ...inBox(x + 2 * r, y - r, x + 4 * r, y + r)];
  const sky = beside.reduce((a, b) => a + b, 0) / Math.max(1, beside.length);
  return { peak, sky };
}

for (const tier of ["mid", "high"] as const) {
  test.describe(`lessons on the ${tier} tier`, () => {
    test.beforeEach(async ({ page, isMobile }) => {
      test.skip(isMobile, "on a phone the lesson panel covers the low western sky");
      await page.addInitScript((t) => localStorage.setItem("khu.tier", t), tier);
    });

    for (const step of ["spring", "autumn", "stations", "compare"]) {
      test(`Lesson 3, ${step}: the crescent is brighter than the sky beside it`, async ({ page }) => {
        await page.goto(`/learn/03-seeing?lang=en#${step}`);
        await waiting(page);
        await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
        const label = page.locator('[data-label="Moon"]');
        await expect(label).toBeVisible();
        const box = (await label.boundingBox())!;
        const canvas = (await page.locator("canvas").first().boundingBox())!;
        // The label's left edge is the Moon, at its height (render/labels.ts).
        const p = await pixels(page);
        const scale = p.w / canvas.width;
        const c = crescentContrast(p, (box.x - canvas.x) * scale, (box.y - canvas.y + box.height / 2) * scale, 14 * scale);
        expect(c.peak, `crescent ${c.peak.toFixed(0)} against sky ${c.sky.toFixed(0)}`).toBeGreaterThan(c.sky + 40);
      });
    }

    test("the Prologue's find the Moon: the crescent is among the brightest things in the sky", async ({ page }) => {
      await page.goto(`/learn/00-prologue?lang=en#find`);
      await waiting(page);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
      const p = await pixels(page);
      // Above the horizon (the upper part of the view), count near-white pixels: the crescent's, since the Sun is down.
      let bright = 0;
      let skySum = 0;
      let n = 0;
      for (let y = 0; y < Math.floor(p.h * 0.6); y++)
        for (let x = 0; x < p.w; x++) {
          const v = lum(p.d, (y * p.w + x) * 4);
          skySum += v;
          n++;
          if (v > skySum / n + 80) bright++;
        }
      expect(bright, "pixels well above the sky's mean").toBeGreaterThan(6);
    });
  });
}
