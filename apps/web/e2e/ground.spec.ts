import { expect, test, type Page } from "@playwright/test";

// Phase 3, layer 1 (ARCHITECTURE 4.3, 4.5, 5.6, 9.2): the ground view built as "Stand in Jerusalem".
const PROLOGUE = "jd=2461887.191"; // 25 April 2028, 20 minutes after sunset in Jerusalem (STORYBOARDS 2)
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

/** Mean brightness (0..255) of the sky in a box given as fractions of the canvas, with the interface hidden; with `over`, how many pixels are brighter than it. */
async function brightness(page: Page, box: [number, number, number, number], over?: number): Promise<number> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud { visibility: hidden !important; }" });
  await page.waitForTimeout(300);
  const png = await page.locator("canvas").screenshot();
  return page.evaluate(
    async ({ b64, box, over }) => {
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
      let s = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const v = (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
        s += v;
        if (over !== undefined && v > over) n++;
      }
      return over === undefined ? s / (w * h) : n;
    },
    { b64: png.toString("base64"), box, over },
  );
}

test("Stand in Jerusalem stands you on the hilltop, with the Moon ×3 tag and an Illustration sky", async ({ page }) => {
  await page.goto(`/?${PROLOGUE}&lang=en`);
  await page.getByTestId("stand-jerusalem").click();
  await expect.poll(() => plain(page, "hud-where"), { timeout: 15_000 }).toBe("On Earth, Jerusalem");
  await expect(page.getByTestId("moon-ground-tag")).toHaveText("Moon ×3");
  await expect(page.getByTestId("honesty-tag")).toContainText("Illustration");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("the sky is painted by the Sun's height");
});

test("at dusk the sky over the west glows, the ground is dark, and at night the stars are out", async ({ page }) => {
  await page.goto(`/?${PROLOGUE}&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=285,2&lang=en`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const sky = await brightness(page, [0.3, 0.2, 0.7, 0.35]);
  const ground = await brightness(page, [0.3, 0.62, 0.7, 0.68]);
  expect(sky).toBeGreaterThan(60);
  expect(ground).toBeLessThan(sky / 2);
  // Four hours later, looking up: a black sky with stars in it.
  await page.goto(`/?jd=2461887.35&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=180,50&lang=en`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  expect(await brightness(page, [0, 0.1, 1, 0.6])).toBeLessThan(10);
  expect(await brightness(page, [0, 0.1, 1, 0.6], 60)).toBeGreaterThan(10);
  await expect(page.getByTestId("honesty-tag")).toContainText("Illustration");
});

test("through the telescope the Moon is true size: no ×3 tag", async ({ page }) => {
  await page.goto(`/?${PROLOGUE}&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=289,6&fov=6&lang=en`);
  await expect.poll(() => plain(page, "hud-where")).toBe("On Earth, Jerusalem");
  await expect(page.getByTestId("moon-ground-tag")).toHaveCount(0);
});

test("PHASE3-AUDIT S4: the young Moon's dark side is no lighter than the sky around it", async ({ page }) => {
  // Through the telescope (true size), centred on the Moon of the Prologue's evening.
  await page.goto(`/?${PROLOGUE}&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=291.124,5.436&fov=2&lang=en`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const darkSide = await brightness(page, [0.47, 0.4, 0.53, 0.46]);
  const skyBeside = await brightness(page, [0.2, 0.4, 0.26, 0.46]);
  expect(darkSide).toBeLessThanOrEqual(skyBeside + 1);
});
