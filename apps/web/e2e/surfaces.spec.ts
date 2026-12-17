import { expect, test, type Page } from "@playwright/test";

// V1a (docs/VISUAL-PLAN.md; V1A-AUDIT and its re-audit R1): what the surface maps put on screen, on the low tier that
// CI's software renderer picks. A small Earth stays blue; Neptune is one hue from pole to equator; a map that cannot be
// fetched is not asked for again every frame.
const JD = "jd=2461390.5";

async function ready(page: Page) {
  await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, .instruments { visibility: hidden !important; }" });
  await page.waitForTimeout(1500);
}

/** Mean colour of the lit pixels (sum of channels above `min`) in each of `bands` horizontal bands of a box. */
async function litBands(page: Page, box: [number, number, number, number], bands: number, min: number): Promise<{ rgb: [number, number, number]; n: number; blue: number; warm: number }[]> {
  const png = await page.locator("canvas").first().screenshot();
  return page.evaluate(
    async ({ b64, box, bands, min }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const [x0, y0, x1, y1] = box.map((v, i) => Math.floor(v * (i % 2 ? img.height : img.width)));
      const out = Array.from({ length: bands }, () => ({ s: [0, 0, 0], n: 0, blue: 0, warm: 0 }));
      const d = g.getImageData(x0!, y0!, x1! - x0!, y1! - y0!).data;
      const w = x1! - x0!;
      const h = y1! - y0!;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (d[i]! + d[i + 1]! + d[i + 2]! < min) continue;
          const b = out[Math.min(bands - 1, Math.floor((y / h) * bands))]!;
          for (let k = 0; k < 3; k++) b.s[k]! += d[i + k]!;
          b.n++;
          if (d[i + 2]! > 1.5 * d[i]! + 10) b.blue++;
          if (d[i]! >= d[i + 2]!) b.warm++;
        }
      return out.map((b) => ({ rgb: b.s.map((v) => v / Math.max(1, b.n)) as [number, number, number], n: b.n, blue: b.blue, warm: b.warm }));
    },
    { b64: png.toString("base64"), box, bands, min },
  );
}

test.describe("surface maps on the low tier (V1a)", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one viewport is enough for the pictures");
    await page.addInitScript(() => localStorage.setItem("khu.tier", "low"));
  });

  test("V1A-AUDIT B3: the Earth too small for its map is drawn blue, not in the map's khaki mean", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Earth&dist=8.5e8&lang=en`);
    await ready(page);
    // The disc is about 7 px in radius, inside the gold ring of the home marker. The ring's pixels are warm, as a
    // khaki disc's would be, so the test counts plainly blue pixels: a khaki Earth has none.
    const [b] = await litBands(page, [0.49, 0.48, 0.51, 0.52], 1, 30);
    expect(b!.blue).toBeGreaterThanOrEqual(12);
  });

  test("V1A-AUDIT B2: Neptune is one pale hue at every latitude", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Neptune&dist=1.2e8&lang=en`);
    await ready(page);
    const bands = (await litBands(page, [0, 0, 1, 1], 3, 60)).filter((b) => b.n > 200);
    expect(bands.length).toBeGreaterThanOrEqual(2);
    const gb = bands.map((b) => b.rgb[1] / b.rgb[2]);
    // Before the fix the poles came out mauve (about 0.5) and the equator green (about 1.08).
    for (const r of gb) expect(Math.abs(r - gb[0]!), `green/blue ${gb.join(", ")}`).toBeLessThan(0.2);
    // Pale green-blue: blue leads, green close behind, red well below both.
    for (const b of bands) expect(b.rgb[0]).toBeLessThan(b.rgb[1]);
  });

  test("V1A-AUDIT B4: a map that cannot be fetched is asked for once, not every frame", async ({ page }) => {
    const asked = new Map<string, number>();
    await page.route("**/data/textures/**", (r) => {
      const f = r.request().url().split("/").pop()!;
      asked.set(f, (asked.get(f) ?? 0) + 1);
      return r.abort();
    });
    await page.goto(`/?${JD}&v=2&focus=Jupiter&dist=2.6e8&lang=en`);
    await page.waitForTimeout(6000);
    expect(asked.size).toBeGreaterThan(0);
    for (const [f, n] of asked) expect(n, f).toBeLessThanOrEqual(2);
  });
});
