import { expect, test, type Page } from "@playwright/test";

// U2-REAUDIT R1: the mid and high picture tiers are drawn by a test, not only the low tier that a computer without a
// GPU picks. And U2 step 12: on those tiers the Earth's air is `scattering` (ARCHITECTURE 5.6).
const SITE = "v=2&ctl=stand&focus=Earth&site=31.778,35.2354";
const NOON = "jd=2461383.9167"; // 9 December 2026, 10:00 UT: midday in Jerusalem
const AFTER_SUNSET = "jd=2461384.1042"; // 14:30 UT, the Sun about to set
const NIGHT = "jd=2461384.3333333335"; // 20:00 UT

/** Mean red, green and blue (0..255) of a box given as fractions of the canvas, with the interface hidden. */
async function meanRgb(page: Page, box: [number, number, number, number]): Promise<[number, number, number]> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset { visibility: hidden !important; }" });
  await page.waitForTimeout(500);
  const png = await page.locator("canvas").first().screenshot();
  return page.evaluate(
    async ({ b64, box }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const [x0, y0, x1, y1] = box;
      const w = Math.max(1, Math.floor((x1 - x0) * img.width));
      const h = Math.max(1, Math.floor((y1 - y0) * img.height));
      const d = g.getImageData(Math.floor(x0 * img.width), Math.floor(y0 * img.height), w, h).data;
      const s = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k]! += d[i + k]!;
      return s.map((v) => v / (w * h)) as [number, number, number];
    },
    { b64: png.toString("base64"), box },
  );
}

for (const tier of ["mid", "high"] as const) {
  test.describe(`the ${tier} tier`, () => {
    const errors: string[] = [];
    test.beforeEach(async ({ page }) => {
      errors.length = 0;
      page.on("console", (m) => {
        if (m.type() === "error" && /shader|webgl|program/i.test(m.text())) errors.push(m.text().slice(0, 300));
      });
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
      await page.addInitScript((t) => localStorage.setItem("khu.tier", t), tier);
    });
    test.afterEach(() => {
      expect(errors, "no shader or WebGL errors").toEqual([]);
    });

    test("is the tier in use, and a midday sky is drawn by scattering: blue, bright, a Model", async ({ page }) => {
      await page.goto(`/?${NOON}&${SITE}&look=0,60&lang=en`);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
      await page.getByTestId("honesty-tag").click();
      await expect(page.getByTestId("honesty-list")).toContainText("air, haze and ozone");
      await expect(page.getByTestId("honesty-list")).not.toContainText("painted by the Sun's height");
      await page.getByTestId("honesty-tag").click();
      const [r, g, b] = await meanRgb(page, [0.3, 0.1, 0.7, 0.3]);
      expect(b, "blue sky").toBeGreaterThan(r + 25);
      expect((r + g + b) / 3, "a bright sky").toBeGreaterThan(70);
    });

    test("at sunset the sky low over the Sun is red, not blue", async ({ page }) => {
      await page.goto(`/?${AFTER_SUNSET}&${SITE}&look=243,8&lang=en`);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
      const [r, , b] = await meanRgb(page, [0.3, 0.3, 0.7, 0.45]);
      expect(r, "reddened near the setting Sun").toBeGreaterThan(b);
    });

    for (const [when, jd, look] of [
      ["at midday", NOON, "180,34"],
      ["low in the west", "jd=2461384.0972", "243,5"],
    ] as const) {
      test(`U2-SCATTERING-AUDIT B1: the Sun's disc is not darker than the sky round it, ${when}`, async ({ page }) => {
        await page.goto(`/?${jd}&${SITE}&look=${look}&lang=en`);
        await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
        const label = page.locator('[data-label="Sun"]');
        await expect(label).toBeVisible();
        const b = (await label.boundingBox())!;
        const c = (await page.locator("canvas").first().boundingBox())!;
        const fx = (b.x - c.x) / c.width;
        const fy = (b.y + b.height / 2 - c.y) / c.height;
        const disc = await meanRgb(page, [fx - 0.004, fy - 0.006, fx + 0.004, fy + 0.006]);
        const halo = await meanRgb(page, [fx + 0.03, fy - 0.03, fx + 0.06, fy + 0.03]);
        const l = (v: number[]) => (v[0]! + v[1]! + v[2]!) / 3;
        expect(l(disc), `disc ${disc.map(Math.round)} against ${halo.map(Math.round)}`).toBeGreaterThanOrEqual(l(halo));
      });
    }

    test("at night the sky is all but black", async ({ page }) => {
      await page.goto(`/?${NIGHT}&${SITE}&look=0,60&lang=en`);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
      const [r, g, b] = await meanRgb(page, [0.3, 0.1, 0.7, 0.3]);
      expect((r + g + b) / 3).toBeLessThan(25);
    });

    test("from space the Earth's air is drawn, and the honesty list says so", async ({ page }) => {
      await page.goto(`/?${NIGHT}&focus=Earth&dist=3e7&v=2&ctl=orbit&az=90&el=0&lang=en`);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
      await expect(page.getByTestId("honesty-tag")).toContainText("Model");
      await page.getByTestId("honesty-tag").click();
      await expect(page.getByTestId("honesty-list")).toContainText("air, haze and ozone");
    });
  });
}

test("on the low tier the sky stays the gradient (ARCHITECTURE 5.6)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("khu.tier", "low"));
  await page.goto(`/?${NOON}&${SITE}&look=0,60&lang=en`);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", "low");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("painted by the Sun's height");
  await expect(page.getByTestId("honesty-list")).not.toContainText("air, haze and ozone");
});
