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
    await page.addStyleTag({ content: ".instruments { visibility: visible !important; }" });
    await sw.check();
    await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: ".instruments { visibility: hidden !important; }" });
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
