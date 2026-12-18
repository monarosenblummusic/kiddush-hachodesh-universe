import { expect, test, type Page } from "@playwright/test";

// V3a (docs/V3-DESIGN.md D1, D2): Saturn's rings from their measured transparency, with their shadow on the globe,
// and the Earth's clouds behind a switch that is off by default. On the low tier CI's software renderer picks.
const JD = "jd=2461390.5";

async function ready(page: Page) {
  await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
  await page.waitForTimeout(2500);
}

const hideOverlays = (page: Page) => page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, .instruments { visibility: hidden !important; }" });

/** Grey values (mean of r, g, b) of the canvas. */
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

test.describe("V3a: rings and clouds on the low tier", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one viewport is enough for the pictures");
    await page.addInitScript(() => localStorage.setItem("khu.tier", "low"));
  });

  // Saturn from 20° on the rings' lit side, constellation lines off. The view is 1280 × 800 with Saturn at its centre.
  const SATURN_LIT = `/?${JD}&v=2&focus=Saturn&dist=6e8&az=3.14&el=-0.35&lang=en`;

  test("D1: across the rings' lit side, the Cassini Division is dark between the bright B ring and the A ring", async ({ page }) => {
    await page.goto(SATURN_LIT);
    await page.getByLabel("Constellation lines").uncheck();
    await ready(page);
    // V3A-AUDIT S2: the measured profile, not the stand-in (which also leaves the Cassini Division clear), is drawn.
    await expect(page.locator("canvas").first()).toHaveAttribute("data-ring-profile", "1");
    await hideOverlays(page);
    await page.waitForTimeout(500);
    const g = await grey(page);
    const cx = g.w / 2;
    const cy = g.h / 2;
    const s = g.h / 800;
    // Radial profiles towards the left ansa, 2 px apart. A division is a sample under 0.35 of the B ring's brightest,
    // with B ring light (over 0.7 of it) within 30 px inside and A ring light (over 0.35 of it) within 20 px outside.
    const found: number[] = [];
    for (let deg = 190; deg <= 212; deg += 2) {
      const a = (deg * Math.PI) / 180;
      const prof: number[] = [];
      for (let r = 160 * s; r < 300 * s; r += 2) prof.push(at(g, cx + r * Math.cos(a), cy - r * Math.sin(a)));
      const bMax = Math.max(...prof);
      if (bMax < 40) continue;
      for (let i = 15; i < prof.length - 10; i++) {
        if (prof[i]! >= 0.35 * bMax) continue;
        const inside = prof.slice(i - 15, i).some((v) => v > 0.7 * bMax);
        const outside = prof.slice(i + 1, i + 11).some((v) => v > 0.35 * bMax);
        if (inside && outside) {
          found.push(deg);
          break;
        }
      }
    }
    expect(found.length, "angles where the division shows").toBeGreaterThanOrEqual(3);
  });

  test("D1: the rings' shadow lies across the globe as a dark band between lit cloud tops", async ({ page }) => {
    await page.goto(SATURN_LIT);
    await page.getByLabel("Constellation lines").uncheck();
    await ready(page);
    await expect(page.locator("canvas").first()).toHaveAttribute("data-ring-profile", "1");
    await hideOverlays(page);
    await page.waitForTimeout(500);
    const g = await grey(page);
    const cx = g.w / 2;
    const cy = g.h / 2;
    const s = g.h / 800;
    // Down the column through the globe's centre, from 110 px above it: a run of samples under 30 with lit globe
    // (over 150) above it and below it.
    let bands = 0;
    for (const dx of [-25, 0, 25]) {
      const col: number[] = [];
      for (let y = cy - 110 * s; y < cy; y += 1) col.push(at(g, cx + dx * s, y));
      const dark = col.findIndex((v, i) => v < 30 && col.slice(0, i).some((u) => u > 150));
      if (dark > 0 && col.slice(dark).some((v) => v > 150)) bands++;
    }
    expect(bands).toBeGreaterThanOrEqual(2);
  });

  // The Earth by day, as in bodyLight's "V2 D8".
  const EARTH_DAY = `/?${JD}&v=2&focus=Earth&dist=2.5e7&az=4.71&lang=en`;

  test("D2: the clouds are off by default; switched on they whiten the Earth and make it an Illustration", async ({ page }) => {
    await page.goto(EARTH_DAY);
    await ready(page);
    const sw = page.getByTestId("clouds-toggle");
    await expect(sw).not.toBeChecked();
    const tag = page.getByTestId("honesty-tag");
    await tag.click();
    await expect(page.getByTestId("honesty-list")).not.toContainText("frozen");
    await tag.click();
    const mean = async () => {
      const g = await grey(page);
      let sum = 0;
      let n = 0;
      for (let y = g.h * 0.3; y < g.h * 0.7; y += 2) for (let x = g.w * 0.35; x < g.w * 0.65; x += 2) {
        const v = at(g, x, y);
        if (v > 20) {
          sum += v;
          n++;
        }
      }
      return sum / Math.max(1, n);
    };
    await hideOverlays(page);
    const before = await mean();
    await page.addStyleTag({ content: ".bottom { visibility: visible !important; }" });
    await sw.check();
    await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: ".bottom { visibility: hidden !important; }" });
    const after = await mean();
    expect(after).toBeGreaterThan(before * 1.05);
    await page.addStyleTag({ content: ".topbar { visibility: visible !important; }" });
    await expect(tag).toContainText("Illustration");
    await tag.click();
    // V3A-AUDIT S1: the low tier's Earth is already an Illustration by its air haze, so the clouds' item itself must be
    // listed under Illustration.
    await expect(page.getByTestId("honesty-list").locator("li", { hasText: "the clouds are one moment's, frozen" })).toContainText("Illustration");
  });
});

// V3b (docs/V3-DESIGN.md D3): relief at true scale. The half Moon from 6,000 km, 1280 × 800, the Sun to the left: the
// terminator runs down the middle. With relief, crater rims and slopes break it into a ragged edge; without (the test
// switch khu.relief = off), it is the smooth curve of a sphere. Measured on the low tier (slopes only; no shadow march):
// 16 px of scatter about a smooth curve with relief, 4 px without.
test.describe("V3b: relief at true scale on the low tier", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one viewport is enough for the pictures");
    await page.addInitScript(() => localStorage.setItem("khu.tier", "low"));
  });
  const HALF_MOON = `/?jd=2461395.5&v=2&focus=Moon&dist=6e6&az=0&el=0&lang=en`;

  /** Where, row by row, the lit Moon gives way to night: the first column from 150 px left of centre under a quarter of the lit ground's median. Returns the scatter about a fitted quadratic, px. */
  async function terminatorScatter(page: Page): Promise<number> {
    await page.goto(HALF_MOON);
    await page.getByLabel("Constellation lines").uncheck();
    await ready(page);
    await hideOverlays(page);
    await page.waitForTimeout(500);
    const g = await grey(page);
    const cx = g.w / 2;
    const cy = g.h / 2;
    const lit: number[] = [];
    for (let y = cy - 150; y < cy - 100; y += 2) for (let x = cx - 200; x < cx - 100; x += 2) lit.push(at(g, x, y));
    lit.sort((a, b) => a - b);
    const med = lit[lit.length >> 1]!;
    expect(med, "the lit ground is drawn").toBeGreaterThan(20);
    const ys: number[] = [];
    const xs: number[] = [];
    for (let y = cy - 200; y <= cy + 200; y += 2) {
      let x = cx - 150;
      while (x < g.w - 1 && at(g, x, y) >= 0.25 * med) x++;
      ys.push(y - cy);
      xs.push(x);
    }
    // Least squares x = c0 + c1·y + c2·y².
    const S = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    ys.forEach((y, i) => {
      const p = [1, y, y * y];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) S[r]![c]! += p[r]! * p[c]!;
        S[r]![3]! += p[r]! * xs[i]!;
      }
    });
    for (let i = 0; i < 3; i++)
      for (let k = i + 1; k < 3; k++) {
        const f = S[k]![i]! / S[i]![i]!;
        for (let j = i; j < 4; j++) S[k]![j]! -= f * S[i]![j]!;
      }
    const c = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let s = S[i]![3]!;
      for (let j = i + 1; j < 3; j++) s -= S[i]![j]! * c[j]!;
      c[i] = s / S[i]![i]!;
    }
    const e2 = ys.reduce((a, y, i) => a + (xs[i]! - (c[0]! + c[1]! * y + c[2]! * y * y)) ** 2, 0);
    return Math.sqrt(e2 / ys.length);
  }

  test("D3: the half Moon's terminator is ragged with relief and smooth without", async ({ page, context }) => {
    const rough = await terminatorScatter(page);
    const smoothPage = await context.newPage();
    // Re-check R5: the same tier on both pages (beforeEach sets it on the first page only).
    await smoothPage.addInitScript(() => {
      localStorage.setItem("khu.tier", "low");
      localStorage.setItem("khu.relief", "off");
    });
    const smooth = await terminatorScatter(smoothPage);
    expect(smooth, "a sphere's terminator").toBeLessThan(7);
    expect(rough, "with relief").toBeGreaterThan(Math.max(10, 2.5 * smooth));
  });
});

// V3B-AUDIT S2, re-check R1: the shadow march (mid and high only), seen against the same tier's slopes alone
// (khu.relief = slopes). Across the band from 60 px inside the half Moon's terminator to 30 px past it, where the march
// changes pixels: measured with the march, 65.6 % of the band under 0.15 of the lit median and a mean of 0.158 of it;
// slopes alone, 60.4 % and 0.179.
test.describe("V3b: the shadow march on the mid tier", () => {
  async function band(page: Page, relief: "on" | "slopes"): Promise<{ dark: number; mean: number }> {
    await page.addInitScript((r) => {
      localStorage.setItem("khu.tier", "mid");
      if (r === "slopes") localStorage.setItem("khu.relief", "slopes");
    }, relief);
    await page.goto(`/?jd=2461395.5&v=2&focus=Moon&dist=6e6&az=0&el=0&lang=en`);
    await page.getByLabel("Constellation lines").uncheck();
    await ready(page);
    await hideOverlays(page);
    await page.waitForTimeout(500);
    const g = await grey(page);
    const cx = g.w / 2;
    const cy = g.h / 2;
    const lit: number[] = [];
    for (let y = cy - 150; y < cy - 100; y += 2) for (let x = cx - 200; x < cx - 100; x += 2) lit.push(at(g, x, y));
    lit.sort((a, b) => a - b);
    const med = lit[lit.length >> 1]!;
    expect(med, "the lit ground is drawn").toBeGreaterThan(20);
    let dark = 0;
    let sum = 0;
    let n = 0;
    for (let y = cy - 200; y <= cy + 200; y += 2)
      for (let x = cx - 60; x < cx + 30; x++) {
        n++;
        sum += at(g, x, y);
        if (at(g, x, y) < 0.15 * med) dark++;
      }
    return { dark: dark / n, mean: sum / n / med };
  }
  test("D3: near the terminator the march casts shadows the slopes alone do not", async ({ page, context }, info) => {
    test.skip(info.project.name !== "desktop", "one viewport is enough for the pictures");
    const march = await band(page, "on");
    const slopes = await band(await context.newPage(), "slopes");
    expect(march.dark, "share in shadow").toBeGreaterThan(slopes.dark + 0.025);
    expect(march.mean, "light in the band").toBeLessThan(0.95 * slopes.mean);
  });
});
