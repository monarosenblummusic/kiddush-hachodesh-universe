import { expect, test, type Page } from "@playwright/test";

// U2-SCATTERING-AUDIT re-audit B2: the Moon in a dark sky and in late twilight, on every tier. Its disc is drawn, it
// does not flood the view, and stars beside it still show.
const SITE = "v=2&ctl=stand&focus=Earth&site=31.778,35.2354";

/** Pixels of the canvas (interface hidden) as luminances 0..255, with its size. */
async function lums(page: Page): Promise<{ w: number; h: number; l: number[] }> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset { visibility: hidden !important; }" });
  await page.waitForTimeout(800);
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
    const l: number[] = [];
    for (let i = 0; i < d.length; i += 4) l.push((d[i]! + d[i + 1]! + d[i + 2]!) / 3);
    return { w: img.width, h: img.height, l };
  }, png.toString("base64"));
}

const SCENES = [
  { name: "a nearly full Moon high in a dark sky, 24 December 2026, 20:00 UT", jd: 2461399.3333, look: "91,50" },
  { name: "a half Moon in late twilight, 16 December 2026, 15:50 UT", jd: 2461391.1597, look: "197,47" },
  { name: "a half Moon in a dark sky, 16 December 2026, 16:48 UT", jd: 2461391.2, look: "218,42" },
  { name: "a half Moon in a dark sky, 16 December 2026, 18:00 UT", jd: 2461391.25, look: "237,31" },
] as const;

for (const tier of ["low", "mid", "high"] as const) {
  test.describe(`the Moon at night on the ${tier} tier`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("khu.tier", t), tier);
    });
    for (const s of SCENES) {
      test(`U2-SCATTERING-AUDIT B2: ${s.name}: the disc is drawn, does not flood the view, and stars still show`, async ({ page }) => {
        await page.goto(`/?jd=${s.jd}&${SITE}&look=${s.look}&lang=en`);
        await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
        const label = page.locator('[data-label="Moon"]');
        await expect(label).toBeVisible();
        const b = (await label.boundingBox())!;
        const c = (await page.locator("canvas").first().boundingBox())!;
        const p = await lums(page);
        const sx = p.w / c.width;
        const mx = (b.x - c.x) * sx;
        const my = (b.y + b.height / 2 - c.y) * sx;
        const r = 14 * sx;
        let peak = 0;
        let bright = 0;
        let stars = 0;
        for (let y = 0; y < p.h; y++)
          for (let x = 0; x < p.w; x++) {
            const v = p.l[y * p.w + x]!;
            const near = Math.abs(x - mx) <= r && Math.abs(y - my) <= r;
            if (near) peak = Math.max(peak, v);
            if (v > 200) bright++;
            // Stars: small bright points away from the Moon and above the ground.
            if (!near && y < p.h * 0.6 && v > 40 && Math.hypot(x - mx, y - my) > 3 * r) stars++;
          }
        expect(peak, "the Moon's disc is drawn").toBeGreaterThan(150);
        // A Moon half a degree wide covers well under 1% of the view; a flood covers far more.
        expect(bright / (p.w * p.h), "no white flood").toBeLessThan(0.01);
        expect(stars, "stars beside the Moon still show").toBeGreaterThan(3);
      });
    }
  });
}
