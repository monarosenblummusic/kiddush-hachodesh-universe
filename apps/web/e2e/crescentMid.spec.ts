import { expect, test, type Page } from "@playwright/test";

// U2-SCATTERING-AUDIT R3 (folded into U3): on the mid tier, the tier a phone gets, Lesson 3's young crescent is
// drawn as a crescent, not as the finding aid's dot and a few loose pixels. The test measures what the dot cannot
// give: lit pixels along the Moon's edge, unbroken over a wide arc.

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}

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

/**
 * Round the Moon's centre (x, y), out to `r` pixels: the pixels clearly above the sky beside it (by 20 of 255: the
 * autumn evening's Moon, 2.8° up in bright twilight, is faint, as the lesson says it is), and the widest arc of
 * directions (degrees) they cover with no gap of more than 12°.
 */
function limb(p: { w: number; h: number; d: number[] }, x: number, y: number, r: number) {
  let skySum = 0;
  let skyN = 0;
  for (let yy = Math.floor(y - r); yy < y + r; yy++)
    for (const xx of [Math.floor(x - 3 * r), Math.floor(x + 3 * r)])
      if (yy >= 0 && yy < p.h && xx >= 0 && xx < p.w) {
        skySum += lum(p.d, (yy * p.w + xx) * 4);
        skyN++;
      }
  const sky = skySum / Math.max(1, skyN);
  const angles: number[] = [];
  for (let yy = Math.max(0, Math.floor(y - r)); yy < Math.min(p.h, y + r); yy++)
    for (let xx = Math.max(0, Math.floor(x - r)); xx < Math.min(p.w, x + r); xx++) {
      const dx = xx - x;
      const dy = yy - y;
      if (Math.hypot(dx, dy) > r) continue;
      if (lum(p.d, (yy * p.w + xx) * 4) > sky + 20) angles.push((Math.atan2(dy, dx) * 180) / Math.PI);
    }
  angles.sort((a, b) => a - b);
  // The longest run of directions whose neighbours are within 12°, going round the circle.
  let best = 0;
  if (angles.length > 0) {
    const a = [...angles, ...angles.map((v) => v + 360)];
    let start = 0;
    for (let i = 1; i < a.length; i++) {
      if (a[i]! - a[i - 1]! > 12) start = i;
      best = Math.max(best, Math.min(360, a[i]! - a[start]!));
    }
  }
  return { count: angles.length, arcDeg: best, sky };
}

test.describe("Lesson 3's crescent on the mid tier", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, "on a phone the lesson panel covers the low western sky");
    await page.addInitScript(() => localStorage.setItem("khu.tier", "mid"));
  });
  for (const step of ["spring", "autumn", "stations", "compare"]) {
    test(`${step}: lit along the edge over an arc of 90° or more, not one dot`, async ({ page }) => {
      await page.goto(`/learn/03-seeing?lang=en#${step}`);
      await waiting(page);
      await expect(page.locator("canvas").first()).toHaveAttribute("data-tier", "mid");
      const label = page.locator('[data-label="Moon"]');
      await expect(label).toBeVisible();
      const box = (await label.boundingBox())!;
      const canvas = (await page.locator("canvas").first().boundingBox())!;
      const p = await pixels(page);
      const scale = p.w / canvas.width;
      // The Moon is drawn three times its size from the ground; 40 CSS pixels holds it at the lesson's field of view.
      const l = limb(p, (box.x - canvas.x) * scale, (box.y - canvas.y + box.height / 2) * scale, 40 * scale);
      expect(l.arcDeg, `lit pixels ${l.count}, unbroken over ${l.arcDeg.toFixed(0)}°`).toBeGreaterThanOrEqual(90);
    });
  }
});
