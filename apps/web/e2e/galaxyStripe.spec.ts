import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

/**
 * U4 audit B2 and S3: Journey 7 asks "why is the stripe empty?" of a picture, so the picture has to show it. In beats
 * 2 ("out") and 3 ("us") the galaxies are the subject: the lit galaxy pixels (the frame with the galaxy file, less the
 * same frame with it blocked) are counted clear of the lesson panel, by each pixel's galactic latitude, worked out
 * from the view (Sky.tsx data-galaxy-pole: the Galaxy's north pole in the view's axes, and the view's half-height).
 * There must be a field on both sides of the stripe, and the stripe must be plainly emptier. On low, mid and high.
 * Plus the other U4 pictures on mid and high: Journey 6's centre and above, Journey 7's wedges.
 */

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 150_000 });
}
const canvasAttr = (page: Page, key: string) => page.locator("canvas").first().getAttribute(key);

type Picture = { w: number; h: number; d: number[] };
/** The canvas's pixels with the interface hidden. */
async function pixels(page: Page): Promise<Picture> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, [data-testid=learn] { visibility: hidden !important; }" });
  await page.waitForTimeout(800);
  const png = await page.locator("canvas").first().screenshot();
  await test.info().attach("picture", { body: png, contentType: "image/png" });
  if (process.env.KEEP_PICTURES) writeFileSync(test.info().outputPath(`picture-${Date.now()}.png`), png);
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

type Frame = { pic: Picture; pole: number[]; panel: { x0: number; y0: number; x1: number; y1: number } };
/** Opens a beat (optionally with the galaxy file blocked) and takes its picture, the pole and the panel's box (picture px). */
async function frame(page: Page, tier: string, beat: string, block: boolean): Promise<Frame> {
  if (block) await page.route("**/data/galaxies/galaxies.bin", (r) => r.abort());
  await page.goto("about:blank");
  await page.goto(`/journey/j7-galaxies-hide?lang=en#${beat}`);
  await waiting(page);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
  if (!block) await expect.poll(async () => Number((await canvasAttr(page, "data-galaxies")) ?? "0"), { timeout: 30_000 }).toBeGreaterThan(5000);
  await expect.poll(async () => (await canvasAttr(page, "data-galaxy-pole")) ?? "", { timeout: 30_000 }).toMatch(/\d/);
  await page.waitForTimeout(1500);
  const pole = ((await canvasAttr(page, "data-galaxy-pole")) ?? "").split(" ").map(Number);
  const cv = (await page.locator("canvas").first().boundingBox())!;
  const lp = (await page.getByTestId("learn").boundingBox())!;
  const pic = await pixels(page);
  const s = pic.w / cv.width;
  return { pic, pole, panel: { x0: (lp.x - cv.x) * s, y0: (lp.y - cv.y) * s, x1: (lp.x + lp.width - cv.x) * s, y1: (lp.y + lp.height - cv.y) * s } };
}

/** Galactic latitude (degrees) of the pixel's direction. pole = [px, py, pz, tanHalfFov, aspect] in the view's axes. */
function latitude(pole: number[], w: number, h: number, x: number, y: number): number {
  const [px, py, pz, t, aspect] = pole as [number, number, number, number, number];
  const vx = ((2 * (x + 0.5)) / w - 1) * t * aspect;
  const vy = (1 - (2 * (y + 0.5)) / h) * t;
  const n = Math.hypot(vx, vy, 1);
  return (Math.asin(Math.max(-1, Math.min(1, (vx * px + vy * py - pz) / n))) * 180) / Math.PI;
}

/**
 * Lit galaxy pixels per area, in the stripe and beside it (12° to 45°, north and south apart), clear of the panel.
 * The stripe is |b| < 5°, the part the map leaves empty (2MRS stops at 5°, 8° toward the centre); between 5° and 10°,
 * inside the lesson's 10° band, the map thins but is not empty.
 */
function stripeCounts(on: Frame, off: Frame) {
  const { w, h, d } = on.pic;
  const c = { inArea: 0, inLit: 0, northArea: 0, northLit: 0, southArea: 0, southLit: 0, byFive: {} as Record<number, [number, number]> };
  const p = on.panel;
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      if (x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) continue;
      const i = (y * w + x) * 4;
      const lit = d[i]! + d[i + 1]! + d[i + 2]! - (off.pic.d[i]! + off.pic.d[i + 1]! + off.pic.d[i + 2]!) > 60;
      const b = latitude(on.pole, w, h, x, y);
      // For the message: lit share by 5° of latitude.
      const bin = Math.floor(b / 5) * 5;
      const e = (c.byFive[bin] ??= [0, 0]);
      e[0]++;
      if (lit) e[1]++;
      if (Math.abs(b) < 5) {
        c.inArea++;
        if (lit) c.inLit++;
      } else if (b >= 12 && b <= 45) {
        c.northArea++;
        if (lit) c.northLit++;
      } else if (b <= -12 && b >= -45) {
        c.southArea++;
        if (lit) c.southLit++;
      }
    }
  return c;
}

for (const tier of ["low", "mid", "high"] as const) {
  for (const beat of ["out", "us"] as const) {
    test(`Journey 7, beat "${beat}", ${tier} tier: a field of galaxies on both sides of the stripe, the stripe plainly emptier`, async ({ page }) => {
      // On GitHub's runners the high tier draws in software at a frame every few seconds: time only.
      test.setTimeout(600_000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      // (Guarded: the init script also runs on about:blank, between the two frames, where storage is refused.)
      await page.addInitScript((t) => {
        try {
          localStorage.setItem("khu.tier", t);
        } catch {
          /* about:blank */
        }
      }, tier);
      const a = await frame(page, tier, beat, false);
      expect(errors).toEqual([]);
      const b = await frame(page, tier, beat, true);
      const c = stripeCounts(a, b);
      const share = (lit: number, area: number) => lit / Math.max(1, area);
      const msg = JSON.stringify({ tier, beat, ...c, byFive: Object.fromEntries(Object.entries(c.byFive).sort((p, q) => Number(p[0]) - Number(q[0])).map(([k, [n, l]]) => [k, `${((100 * l) / n).toFixed(1)}% of ${n}`])) });
      console.log(msg);
      // Sky on both sides of the stripe, clear of the panel.
      expect(c.northArea, msg).toBeGreaterThan(5000);
      expect(c.southArea, msg).toBeGreaterThan(5000);
      expect(c.inArea, msg).toBeGreaterThan(3000);
      // A field: at least one sampled pixel in 60 lit by galaxies on each side.
      expect(share(c.northLit, c.northArea), msg).toBeGreaterThan(1 / 60);
      expect(share(c.southLit, c.southArea), msg).toBeGreaterThan(1 / 60);
      // The stripe plainly emptier: under a third of the density beside it.
      const beside = share(c.northLit + c.southLit, c.northArea + c.southArea);
      expect(share(c.inLit, c.inArea), msg).toBeLessThan(beside / 3);
    });
  }
}

for (const tier of ["mid", "high"] as const) {
  for (const [journey, beat, attr] of [
    ["j6-milky-way", "centre", "data-milky-way"],
    ["j6-milky-way", "above", "data-milky-way"],
    ["j7-galaxies-hide", "wedges", "data-galaxies"],
  ] as const) {
    test(`the other U4 pictures on the ${tier} tier: ${journey}, beat "${beat}"`, async ({ page, isMobile }) => {
      test.skip(isMobile, "desktop: the phone's high tier draws these at a frame every few seconds here; Journey 7's beats run on the phone above");
      test.setTimeout(300_000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.addInitScript((t) => localStorage.setItem("khu.tier", t), tier);
      await page.goto(`/journey/${journey}?lang=en#${beat}`);
      await waiting(page);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", tier);
      await expect.poll(async () => Number(((await canvasAttr(page, attr)) ?? "0").split(" ")[0]), { timeout: 60_000 }).toBeGreaterThan(5000);
      // Something is drawn: a share of the picture is lit.
      const p = await pixels(page);
      let lit = 0;
      for (let i = 0; i < p.d.length; i += 16) if (p.d[i]! + p.d[i + 1]! + p.d[i + 2]! > 90) lit++;
      expect(lit, `${journey} ${beat}`).toBeGreaterThan(p.d.length / 16 / 500);
      expect(errors).toEqual([]);
    });
  }
}
