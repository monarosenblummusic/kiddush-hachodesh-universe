import { expect, test, type Page } from "@playwright/test";

// V1b (docs/V1B-DESIGN.md section 3): the worlds on the one exposure, on the low tier CI's software renderer picks.
// Jupiter is exposed, not written white; the full Moon is flat to its limb; a night side is black; Neptune shows.
const JD = "jd=2461390.5";

async function ready(page: Page) {
  await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, .instruments { visibility: hidden !important; }" });
  // The eye settles in real seconds (ARCHITECTURE 5.5).
  await page.waitForTimeout(2500);
}

/** Grey values (mean of r, g, b) of the canvas, as rows of a width × height array. */
async function grey(page: Page): Promise<{ w: number; h: number; v: number[] }> {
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
    const v: number[] = [];
    for (let i = 0; i < d.length; i += 4) v.push((d[i]! + d[i + 1]! + d[i + 2]!) / 3);
    return { w: img.width, h: img.height, v };
  }, png.toString("base64"));
}

const at = (g: { w: number; v: number[] }, x: number, y: number) => g.v[Math.round(y) * g.w + Math.round(x)]!;

test.describe("the worlds' light on the low tier (V1b)", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one viewport is enough for the pictures");
    await page.addInitScript(() => localStorage.setItem("khu.tier", "low"));
  });

  test("Jupiter close up is exposed, not written white, and the worlds' exposure is published", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Jupiter&dist=2.6e8&lang=en`);
    await ready(page);
    const g = await grey(page);
    let sum = 0;
    let n = 0;
    let white = 0;
    for (let y = g.h * 0.42; y < g.h * 0.58; y++)
      for (let x = g.w * 0.45; x < g.w * 0.55; x++) {
        const v = at(g, x, y);
        sum += v;
        n++;
        if (v >= 254) white++;
      }
    expect(sum / n).toBeGreaterThan(110);
    expect(sum / n).toBeLessThan(242);
    expect(white / n).toBeLessThan(0.01);
    const cd = Number(await page.locator("canvas").first().getAttribute("data-body-cd"));
    expect(cd).toBeGreaterThan(0);
  });

  test("the full Moon is flat to its limb (lunar-Lambert), not darkened as a ball", async ({ page }) => {
    // ECL-01's day-before view: from the Earth's side, 20,000 km from the nearly full Moon.
    await page.goto(`/?jd=${2460748.7908 - 0.3}&v=2&focus=Moon&dist=2e7&az=-0.1113&el=-0.0055&lang=en`);
    await ready(page);
    const g = await grey(page);
    const cx = g.w / 2;
    const cy = g.h / 2;
    // The disc's radius along the horizontal, from the centre out to where it ends.
    let r = 0;
    while (r < g.w / 2 - 1 && at(g, cx + r, cy) > 20) r++;
    expect(r).toBeGreaterThan(40);
    const ring = (f0: number, f1: number) => {
      let s = 0;
      let n = 0;
      for (let k = 0; k < 360; k += 3)
        for (let f = f0; f <= f1; f += 0.02) {
          s += at(g, cx + Math.cos((k * Math.PI) / 180) * f * r, cy + Math.sin((k * Math.PI) / 180) * f * r);
          n++;
        }
      return s / n;
    };
    const centre = ring(0, 0.3);
    expect(centre).toBeGreaterThan(40);
    expect(ring(0.75, 0.85) / centre).toBeGreaterThan(0.8);
  });

  test("a night side is black: Mercury as a thick crescent, its disc spanning the middle of the view", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Mercury&dist=1e7&lang=en`);
    await ready(page);
    const g = await grey(page);
    let dark = 0;
    let lit = 0;
    let n = 0;
    // The disc (about 230 px in radius) covers x from 0.35 to 0.68 of the width; its lit edge is on the right.
    for (let x = g.w * 0.36; x < g.w * 0.69; x++) {
      const v = at(g, x, g.h * 0.5);
      n++;
      if (v < 4) dark++;
      if (v > 40) lit++;
    }
    expect(dark / n).toBeGreaterThan(0.5);
    expect(lit / n).toBeGreaterThan(0.03);
  });

  test("Neptune close up is exposed", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Neptune&dist=1.2e8&lang=en`);
    await ready(page);
    const g = await grey(page);
    let s = 0;
    let n = 0;
    for (let i = 0; i < g.v.length; i++)
      if (g.v[i]! > 30) {
        s += g.v[i]!;
        n++;
      }
    expect(n).toBeGreaterThan(2000);
    expect(s / n).toBeGreaterThan(90);
    expect(s / n).toBeLessThan(242);
  });
});
