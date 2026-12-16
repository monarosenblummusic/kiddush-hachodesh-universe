import { expect, test, type Page } from "@playwright/test";

/**
 * U5 audit S9: picture tests for the small bodies. B1: a dot under each Kuiper belt label from far out in the plane
 * (the depth bands cut them before), and a dot after Fly to an asteroid. S4: Halley's tails read as streaks near
 * the Sun in Journey 8. Each looks at the drawn pixels with the interface hidden.
 */
type Picture = { w: number; h: number; d: number[] };
async function pixels(page: Page): Promise<Picture> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe-inset, .instruments, .belt-panel, [data-testid=learn] { visibility: hidden !important; }" });
  await page.waitForTimeout(800);
  const png = await page.locator("canvas").first().screenshot();
  await test.info().attach("picture", { body: png, contentType: "image/png" });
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
/** The brightest channel within `r` pixels of (x, y), in canvas CSS pixels. */
function peak(p: Picture, cssW: number, x: number, y: number, r: number): number {
  const s = p.w / cssW;
  let best = 0;
  for (let j = Math.round((y - r) * s); j <= Math.round((y + r) * s); j++)
    for (let i = Math.round((x - r) * s); i <= Math.round((x + r) * s); i++) {
      if (i < 0 || j < 0 || i >= p.w || j >= p.h) continue;
      const k = 4 * (j * p.w + i);
      best = Math.max(best, p.d[k]!, p.d[k + 1]!, p.d[k + 2]!);
    }
  return best;
}
/** Where each label's point is, relative to the canvas (CSS pixels); null when the label is not drawn. */
async function anchors(page: Page, ids: string[]): Promise<Record<string, { x: number; y: number } | null>> {
  const out: Record<string, { x: number; y: number } | null> = {};
  const box = (await page.locator(".labels").boundingBox())!;
  const cv = (await page.locator("canvas").first().boundingBox())!;
  for (const id of ids) {
    const l = page.locator(`[data-label="${id}"]`);
    const t = (await l.count()) ? await l.evaluate((el) => (getComputedStyle(el).display === "none" ? "" : (el as HTMLElement).style.transform)) : "";
    const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t);
    out[id] = m ? { x: box.x + Number(m[1]) - cv.x, y: box.y + Number(m[2]) - cv.y } : null;
  }
  return out;
}

const KUIPER = ["ast.Eris", "ast.Makemake", "ast.Haumea", "ast.Sedna", "ast.Quaoar", "ast.Gonggong", "ast.Orcus"];

for (const az of ["0", "3.14", "4.2"]) {
  test(`B1: from 200 AU in the plane (bearing ${az}), every Kuiper belt label has its dot`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto(`/?jd=2461390.5&focus=Sun&dist=3e13&el=0.08&az=${az}&lang=en&v=2`);
    await page.getByTestId("belt-toggle").check();
    await page.locator(".belt-panel .close").click();
    await expect(page.locator('[data-label="ast.Eris"]')).toBeAttached({ timeout: 20_000 });
    await page.waitForTimeout(2000);
    const at = await anchors(page, KUIPER);
    const cssW = (await page.locator("canvas").first().boundingBox())!.width;
    const pic = await pixels(page);
    // Labels whose point lies off the canvas (a name can hang in from the edge) have no dot to look for.
    const cv = (await page.locator("canvas").first().boundingBox())!;
    const drawn = Object.entries(at).filter(([, p]) => p !== null && p.x >= 2 && p.y >= 2 && p.x <= cv.width - 2 && p.y <= cv.height - 2);
    expect(drawn.length).toBeGreaterThan(1);
    const dark = drawn.filter(([, p]) => peak(pic, cssW, p!.x, p!.y, 5) < 20).map(([id]) => id);
    if (process.env.DEBUG_DOTS) for (const [id, p] of drawn) console.log(id, JSON.stringify(p), [5, 10, 20, 40].map((r) => peak(pic, cssW, p!.x, p!.y, r)).join(","), await page.locator(`[data-label="${id}"]`).evaluate((el) => (el as HTMLElement).style.transform));
    expect(dark).toEqual([]);
  });
}

test("B1: after Fly to Pallas, its dot is in the middle of the view", async ({ page }) => {
  test.setTimeout(240_000);
  // On a phone the belt's names thin out where they crowd and Pallas's is not offered to tap from this view.
  test.skip(test.info().project.name === "phone", "desktop only: Pallas's name is not drawn on a phone here");
  await page.goto("/?jd=2461390.5&focus=Sun&dist=5e11&lang=en&v=2&el=1.45&az=-1.2");
  await page.getByTestId("belt-toggle").check();
  await page.locator(".belt-panel .close").click();
  const label = page.locator('[data-label="ast.Pallas"]');
  await expect(label).toBeVisible({ timeout: 20_000 });
  const p = (await anchors(page, ["ast.Pallas"]))["ast.Pallas"]!;
  const cv = (await page.locator("canvas").first().boundingBox())!;
  await page.mouse.click(cv.x + p.x, cv.y + p.y);
  await expect(page.getByTestId("tapmenu").getByRole("heading")).toContainText("Pallas");
  await page.getByTestId("action-flyTo").click();
  // The flight ends with Pallas in the middle of the view, 3 million km off.
  await expect
    .poll(async () => {
      const a = (await anchors(page, ["ast.Pallas"]))["ast.Pallas"];
      return a ? Math.hypot(a.x - cv.width / 2, a.y - cv.height / 2) : 1e9;
    }, { timeout: 60_000 })
    .toBeLessThan(30);
  await page.waitForTimeout(1500);
  const a = (await anchors(page, ["ast.Pallas"]))["ast.Pallas"]!;
  const pic = await pixels(page);
  expect(peak(pic, cv.width, a.x, a.y, 5)).toBeGreaterThan(20);
});

test("S4: near the Sun in 1986, Halley's tails are drawn as continuous streaks", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/journey/j8-rocks-ice?lang=en#near");
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 30_000 });
  await page.waitForTimeout(3000);
  const pic = await pixels(page);
  // The gas tail is blue. A streak is one joined run of blue pixels; a row of separate dots is many small ones.
  const isBlue = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= pic.w || j >= pic.h) return false;
    const k = 4 * (j * pic.w + i);
    return pic.d[k + 2]! > 40 && pic.d[k + 2]! > pic.d[k]! + 15;
  };
  const seen = new Uint8Array(pic.w * pic.h);
  let largest = 0;
  for (let j = 0; j < pic.h; j++)
    for (let i = 0; i < pic.w; i++) {
      if (seen[j * pic.w + i] || !isBlue(i, j)) continue;
      let size = 0;
      const stack = [[i, j]];
      seen[j * pic.w + i] = 1;
      while (stack.length) {
        const [x, y] = stack.pop()!;
        size++;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const u = x! + dx, v = y! + dy;
            if (u < 0 || v < 0 || u >= pic.w || v >= pic.h || seen[v * pic.w + u] || !isBlue(u, v)) continue;
            seen[v * pic.w + u] = 1;
            stack.push([u, v]);
          }
      }
      largest = Math.max(largest, size);
    }
  // The gas tail crosses much of the view: one joined streak of more than 200 pixels.
  expect(largest).toBeGreaterThan(200);
});
