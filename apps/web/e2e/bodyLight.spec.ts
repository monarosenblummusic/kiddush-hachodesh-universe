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

/** The q-quantile of the grey values in a box given as fractions of the canvas. */
const patchQuantile = (g: { w: number; h: number; v: number[] }, x0: number, x1: number, y0: number, y1: number, q: number) => {
  const v: number[] = [];
  for (let y = Math.round(g.h * y0); y < g.h * y1; y++) for (let x = Math.round(g.w * x0); x < g.w * x1; x++) v.push(at(g, x, y));
  v.sort((p, r) => p - r);
  return v[Math.floor(q * (v.length - 1))]!;
};
const patchMedian = (g: { w: number; h: number; v: number[] }, x0: number, x1: number, y0: number, y1: number) => patchQuantile(g, x0, x1, y0, y1, 0.5);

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

  // ---- Fable's audit of V1b (docs/audits/V1B-AUDIT.md), added in its fix pass ----

  test("B2: Jupiter's bright zones keep their detail; under 2 % of its disc has its smallest channel over 225", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Jupiter&dist=2.6e8&lang=en`);
    await ready(page);
    const png = await page.locator("canvas").first().screenshot();
    const share = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      // The disc: the centre and size of everything brighter than 20 (the view is framed a little above the middle).
      let sx = 0;
      let sy = 0;
      let m = 0;
      for (let y = 0; y < img.height; y++)
        for (let x = 0; x < img.width; x++) {
          const i = (y * img.width + x) * 4;
          if ((d[i]! + d[i + 1]! + d[i + 2]!) / 3 > 20) [sx, sy, m] = [sx + x, sy + y, m + 1];
        }
      const cx = sx / Math.max(m, 1);
      const cy = sy / Math.max(m, 1);
      const r = Math.sqrt(m / Math.PI);
      let n = 0;
      let hot = 0;
      for (let y = Math.ceil(cy - 0.9 * r); y < cy + 0.9 * r; y++)
        for (let x = Math.ceil(cx - 0.9 * r); x < cx + 0.9 * r; x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 > (0.9 * r) ** 2) continue;
          const i = (y * img.width + x) * 4;
          n++;
          if (Math.min(d[i]!, d[i + 1]!, d[i + 2]!) > 225) hot++;
        }
      return { r, share: hot / Math.max(n, 1) };
    }, png.toString("base64"));
    expect(share.r).toBeGreaterThan(100);
    expect(share.share).toBeLessThan(0.02);
  });

  test("S4: a Lambert giant darkens to its limb and the full Moon does not: their outer rings (0.85 to 0.95 of the radius) against their centres", async ({ page }) => {
    const rings = async (centred: boolean) => {
      const g = await grey(page);
      // The Moon's view is centred on it; Jupiter's is framed a little above the middle, so its disc is found as the
      // centre and size of everything brighter than 20.
      let sx = 0;
      let sy = 0;
      let m = 0;
      for (let i = 0; i < g.v.length; i++) if (g.v[i]! > 20) [sx, sy, m] = [sx + (i % g.w), sy + Math.floor(i / g.w), m + 1];
      const cx = centred ? g.w / 2 : sx / Math.max(m, 1);
      const cy = centred ? g.h / 2 : sy / Math.max(m, 1);
      let r = 0;
      while (r < g.w / 2 - 1 && at(g, cx + r, cy) > 20) r++;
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
      return { r, outer: ring(0.85, 0.95) / ring(0, 0.3) };
    };
    await page.goto(`/?jd=${2460748.7908 - 0.3}&v=2&focus=Moon&dist=2e7&az=-0.1113&el=-0.0055&lang=en`);
    await ready(page);
    const moon = await rings(true);
    expect(moon.r).toBeGreaterThan(40);
    expect(moon.outer).toBeGreaterThan(0.8);
    await page.goto(`/?${JD}&v=2&focus=Jupiter&dist=2.6e8&lang=en`);
    await ready(page);
    const jupiter = await rings(false);
    expect(jupiter.r).toBeGreaterThan(100);
    // Through the tone curve and sRGB a Lambert limb at 0.9 R (μ ≈ 0.44) draws at about three quarters of the centre's
    // grey; the Moon's at its full. 0.6 (the audit's guess) is below what the tone curve allows.
    expect(jupiter.outer).toBeLessThan(0.85);
    expect(jupiter.outer).toBeLessThan(moon.outer - 0.15);
  });

  test("B1: after Fly to from the Earth to Saturn, the worlds' exposure is the one a fresh load of Saturn gives", async ({ page }) => {
    test.setTimeout(180_000);
    const bodyCd = async () => Number(await page.locator("canvas").first().getAttribute("data-body-cd"));
    await page.goto(`/?${JD}&v=2&focus=Saturn&dist=6e8&az=0&el=0.35&lang=en`);
    await ready(page);
    const fresh = await bodyCd();
    expect(fresh).toBeGreaterThan(0);
    await page.goto(`/?${JD}&v=2&focus=Earth&dist=2.5e7&az=0&lang=en`);
    await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "Saturn", exact: true }).first().click();
    await expect.poll(() => page.url(), { timeout: 90_000 }).toContain("focus=Saturn");
    await expect.poll(async () => Math.abs((await bodyCd()) / fresh - 1), { timeout: 60_000 }).toBeLessThan(0.05);
  });

  test("S1: ticking True scale in the Solar System view moves the worlds' exposure without any other input", async ({ page }) => {
    const bodyCd = async () => Number(await page.locator("canvas").first().getAttribute("data-body-cd"));
    await page.goto(`/?${JD}&focus=Sun&lang=en`);
    await page.waitForTimeout(4000);
    const before = await bodyCd();
    expect(before).toBeGreaterThan(0);
    await page.getByLabel("True scale").check();
    await expect.poll(bodyCd, { timeout: 5_000 }).toBeLessThan(before / 10);
  });

  test("S5: Saturn's rings seen from their unlit side are dim but drawn", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Saturn&dist=4e8&az=2.2&el=0.3&lang=en`);
    await ready(page);
    const g = await grey(page);
    const v: number[] = [];
    for (let y = Math.round(g.h * 0.34); y < g.h * 0.4; y++) for (let x = Math.round(g.w * 0.655); x < g.w * 0.69; x++) v.push(at(g, x, y));
    v.sort((a, b) => a - b);
    // V3-1 (owner, 17 Dec 2026, "Yes, follow the measurements"): at τ ≈ 2.5 almost no sunlight gets through the B ring,
    // as Cassini's pictures from the unlit side show, so "drawn" means above the empty sky beside it, not above 10.
    const sky = patchMedian(g, 0.85, 0.9, 0.55, 0.6);
    expect(v[Math.floor(v.length / 2)]! - sky).toBeGreaterThan(3);
  });

  test("V3-1: from their unlit side the A ring outshines the B ring, and the B ring darkens the globe behind it", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Saturn&dist=4e8&az=2.2&el=0.3&lang=en`);
    await ready(page);
    const g = await grey(page);
    // The same view as S5: the B ring at S5's patch, the A ring just outside it, the globe right of centre, and the
    // rings crossing in front of it just below.
    const b = patchMedian(g, 0.655, 0.69, 0.34, 0.4);
    const a = patchMedian(g, 0.705, 0.72, 0.315, 0.335);
    expect(a).toBeGreaterThan(2 * b);
    const globe = patchMedian(g, 0.53, 0.56, 0.48, 0.53);
    expect(globe).toBeGreaterThan(100);
    expect(patchQuantile(g, 0.53, 0.56, 0.54, 0.58, 0.1)).toBeLessThan(0.3 * globe);
  });

  test("S2: from far off the Earth, the worlds' exposure does not swing with the Moon's enlarged orbit", async ({ page }) => {
    const bodyCd = async () => Number(await page.locator("canvas").first().getAttribute("data-body-cd"));
    const at8e10 = async (jd: number) => {
      await page.goto(`/?jd=${jd}&v=2&focus=Earth&dist=8e10&lang=en`);
      await page.waitForTimeout(4000);
      return bodyCd();
    };
    const a = await at8e10(2461390.5);
    const b = await at8e10(2461397.5);
    expect(a).toBeGreaterThan(0);
    expect(Math.abs(b / a - 1)).toBeLessThan(0.02);
  });

  // V2-DESIGN step 2 (D8, RS4; closes V1b-11): with no sunlit ground in view the worlds' exposure follows the floor.
  const canvasData = async (page: Page) => page.locator("canvas").first().evaluate((c) => ({ cd: Number((c as HTMLCanvasElement).dataset.bodyCd), by: (c as HTMLCanvasElement).dataset.floorBy ?? "" }));

  test("V2 D8: the Earth's night side shows its city lights", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Earth&dist=3e4&az=1.57&lang=en`);
    await ready(page);
    const d = await canvasData(page);
    expect(d.by).toBe("Earth:0.000");
    expect(d.cd).toBeGreaterThan(0.3);
    expect(d.cd).toBeLessThan(1);
    // Warm lit pixels: the lights' sodium colour, red over blue, well above black.
    const png = await page.locator("canvas").first().screenshot();
    const warm = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, img.width, img.height).data;
      let n = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i]! > 60 && px[i]! > px[i + 2]! + 8) n++;
      return n;
    }, png.toString("base64"));
    expect(warm).toBeGreaterThan(200);
  });

  test("V2 D8: by day the Earth keeps the daylight exposure", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Earth&dist=2.5e7&az=4.71&lang=en`);
    await ready(page);
    const d = await canvasData(page);
    expect(d.by.startsWith("Earth:")).toBe(true);
    expect(Number(d.by.split(":")[1])).toBeGreaterThan(0.5);
    expect(d.cd).toBeGreaterThan(1000);
  });

  test("V2 D8: the new Moon's dark face shows the earthshine", async ({ page }) => {
    await page.goto(`/?jd=2461088&v=2&focus=Moon&dist=2.6e6&az=3.14&lang=en`);
    await ready(page);
    const d = await canvasData(page);
    expect(d.by).toBe("Moon:0.000");
    expect(d.cd).toBeGreaterThan(0.3);
    expect(d.cd).toBeLessThan(2);
    const g = await grey(page);
    const v: number[] = [];
    for (let y = Math.round(g.h * 0.2); y < g.h * 0.5; y += 2) for (let x = Math.round(g.w * 0.3); x < g.w * 0.7; x += 2) v.push(at(g, x, y));
    v.sort((a, b) => a - b);
    expect(v[Math.floor(v.length / 2)]!).toBeGreaterThan(30);
  });

  test("V2 D7: the Sun behind the Earth does not set the eye, and the stars come out", async ({ page }) => {
    // The eye on the line away from the Sun, 25,000 km out: the Sun is behind the Earth's disc.
    await page.goto(`/?${JD}&v=2&focus=Earth&dist=2.5e7&az=1.466&el=0&lang=en`);
    await ready(page);
    const eye = page.getByTestId("hud-eye");
    expect(await eye.getAttribute("data-by")).not.toBe("Sun");
    expect(Number(await eye.getAttribute("data-limit"))).toBeGreaterThan(5);
    expect((await canvasData(page)).by).toBe("Earth:0.000");
  });

  test("V2 D8: with the Moon's lit limb in view the exposure is the daylight one", async ({ page }) => {
    await page.goto(`/?jd=2461088&v=2&focus=Moon&dist=2.6e6&az=0&lang=en`);
    await ready(page);
    const d = await canvasData(page);
    expect(Number(d.by.split(":")[1])).toBeGreaterThan(0.02);
    expect(d.cd).toBeGreaterThan(1000);
  });

  test("V2 D8: the exposure does not step as the Moon's lit edge leaves the view", async ({ page }) => {
    // Before the geometric blend the last lit grid cell stepped it 300-fold (214 to 0.72 cd/m² in 0.01 rad).
    test.setTimeout(180_000);
    const values: number[] = [];
    for (let i = 0; i <= 16; i++) {
      await page.goto(`/?jd=2461088&v=2&focus=Moon&dist=2.6e6&az=${(1.3 + i * 0.01).toFixed(2)}&lang=en`);
      await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
      await page.waitForTimeout(2500);
      values.push((await canvasData(page)).cd);
    }
    expect(values[0]!).toBeGreaterThan(100);
    expect(values[values.length - 1]!).toBeLessThan(2);
    for (let i = 1; i < values.length; i++) expect(Math.max(values[i]! / values[i - 1]!, values[i - 1]! / values[i]!)).toBeLessThan(10);
  });

  // V2-DESIGN step 4 (D2, D3): the Sun's disc and the low tier's glare.
  test("V2 D2: close to the Sun its disc is darker at the limb than at the centre", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Sun&dist=3e9&lang=en`);
    await ready(page);
    const g = await grey(page);
    // The disc's centre is the view's; its edge is found on the row through it.
    const cy = g.h / 2;
    let x = g.w / 2;
    while (x < g.w - 1 && at(g, x, cy) > 60) x++;
    const r = x - g.w / 2;
    expect(r).toBeGreaterThan(60);
    const centre = at(g, g.w / 2 + 0.1 * r, cy);
    const limb = at(g, g.w / 2 + 0.97 * r, cy);
    expect(centre).toBeGreaterThan(220);
    expect(centre - limb).toBeGreaterThan(15);
    expect(await page.locator("canvas").first().getAttribute("data-glare")).toBe("0");
  });

  test("V2 D3: at 1 AU with the Sun in view the low tier draws its glare, and from the ground it does not", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Sun&dist=1.5e11&lang=en`);
    await ready(page);
    expect(Number(await page.locator("canvas").first().getAttribute("data-glare"))).toBeGreaterThan(20);
    await page.goto(`/?jd=2461887.191&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=285,2&lang=en`);
    await ready(page);
    expect(await page.locator("canvas").first().getAttribute("data-glare")).toBe("0");
  });

  // V2 audit S4: the points the owner will notice, measured in the picture.
  /** Where a label's point is on the canvas (CSS px), or null. */
  const anchor = async (page: Page, id: string) => {
    const l = page.locator(`[data-label="${id}"]`).first();
    if (!(await l.count())) return null;
    const box = (await page.locator(".labels").boundingBox())!;
    const cv = (await page.locator("canvas").first().boundingBox())!;
    const t = await l.evaluate((el) => (el as HTMLElement).style.transform);
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t);
    return m ? { x: box.x + Number(m[1]) - cv.x, y: box.y + Number(m[2]) - cv.y } : null;
  };
  const brightest = (g: { w: number; h: number; v: number[] }, cssW: number, x: number, y: number, r: number) => {
    const k = g.w / cssW;
    let best = 0;
    for (let j = Math.round((y - r) * k); j <= Math.round((y + r) * k); j++)
      for (let i = Math.round((x - r) * k); i <= Math.round((x + r) * k); i++) if (i >= 0 && j >= 0 && i < g.w && j < g.h) best = Math.max(best, g.v[j * g.w + i]!);
    return best;
  };

  test("V2 D4: from Jerusalem at dusk Mercury is a point of light inside its pointer", async ({ page }) => {
    await page.goto(`/?jd=2461887.191&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=285,2&lang=en`);
    await page.waitForFunction(() => document.querySelector("canvas")?.dataset.textures === "ready", null, { timeout: 60_000 });
    await page.waitForTimeout(2500);
    expect((await page.locator("canvas").first().getAttribute("data-points"))?.split(",")).toContain("Mercury");
    const p = await anchor(page, "Mercury");
    expect(p).not.toBeNull();
    const cssW = (await page.locator("canvas").first().boundingBox())!.width;
    await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, .instruments { visibility: hidden !important; }" });
    await page.waitForTimeout(300);
    const g = await grey(page);
    // The centre (inside the reticle's 3.5 px gap) is brighter than the sky 12 px away.
    expect(brightest(g, cssW, p!.x, p!.y, 2) - brightest(g, cssW, p!.x + 12, p!.y + 12, 2)).toBeGreaterThan(20);
  });

  test("V2 D4, D3: from 100 AU the Sun is one bright point with its glare", async ({ page }) => {
    await page.goto(`/?${JD}&v=2&focus=Sun&dist=1.5e13&lang=en`);
    await ready(page);
    const c = page.locator("canvas").first();
    expect((await c.getAttribute("data-points"))?.split(",")).toContain("Sun");
    expect(Number(await c.getAttribute("data-glare"))).toBeGreaterThan(20);
    const g = await grey(page);
    // The Sun, at the view's centre, is written near white (its warm colour keeps the mean of the channels near 240).
    expect(brightest(g, 1280, 640, 400, 6)).toBeGreaterThan(225);
  });
});
