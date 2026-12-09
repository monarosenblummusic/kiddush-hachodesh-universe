/**
 * The two picture tests of ARCHITECTURE 5.7: the Moon inside the Earth's umbra on 14 March 2025, and the Moon's
 * shadow on the Earth on 8 April 2024 (SPEC-SKY vectors ECL-01 and ECL-06). Each is compared with the same view
 * when there is no eclipse.
 */
import { expect, test, type Page } from "@playwright/test";

/** Mean brightness (0–255, all channels) of a box given as fractions of the canvas, and its share of dark pixels. */
async function measure(page: Page, box: [number, number, number, number]): Promise<{ mean: number; dark: number }> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .globe, .thread-end { visibility: hidden !important; }" });
  await page.waitForTimeout(600);
  const png = await page.locator("canvas").first().screenshot();
  return page.evaluate(
    async ({ b64, box }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const [x0, y0, x1, y1] = box;
      const d = g.getImageData(Math.floor(x0 * img.width), Math.floor(y0 * img.height), Math.max(1, Math.floor((x1 - x0) * img.width)), Math.max(1, Math.floor((y1 - y0) * img.height))).data;
      let sum = 0;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) {
        const v = (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
        sum += v;
        if (v < 12) dark++;
      }
      return { mean: sum / (d.length / 4), dark: dark / (d.length / 4) };
    },
    { b64: png.toString("base64"), box },
  );
}

const CENTRE: [number, number, number, number] = [0.45, 0.45, 0.55, 0.55];

test("the Moon inside the Earth's umbra, 14 March 2025 (ECL-01): dark where a day-earlier full Moon is bright", async ({ page }) => {
  // Seen from the Earth's side, 20,000 km from the Moon.
  const view = (jd: number) => `/?jd=${jd}&v=2&focus=Moon&dist=2e7&az=-0.1113&el=-0.0055&lang=en`;
  await page.goto(view(2460748.7908));
  await expect(page.getByTestId("hud")).toBeVisible();
  const eclipsed = (await measure(page, CENTRE)).mean;
  await page.goto(view(2460748.7908 - 0.3));
  await expect(page.getByTestId("hud")).toBeVisible();
  const full = (await measure(page, CENTRE)).mean;
  expect(full).toBeGreaterThan(40);
  expect(eclipsed).toBeLessThan(0.25 * full);
});

test("the Moon's shadow on the Earth, 8 April 2024 (ECL-06): a dark patch on the sunlit disc", async ({ page }) => {
  // From the Moon's side, 30,000 km from the Earth: the shadow falls near the middle of the disc (gamma 0.34).
  const view = (jd: number) => `/?jd=${jd}&v=2&focus=Earth&dist=3e7&az=0.3321&el=0.006&lang=en`;
  // The middle of the Earth's disc (its radius is about a quarter of the view's height): the umbra and the deep
  // penumbra round it are near black; the same view a day earlier is sunlit throughout.
  const box: [number, number, number, number] = [0.4, 0.28, 0.6, 0.62];
  await page.goto(view(2460409.2620));
  await expect(page.getByTestId("hud")).toBeVisible();
  const eclipsed = await measure(page, box);
  await page.goto(view(2460409.2620 - 1));
  await expect(page.getByTestId("hud")).toBeVisible();
  const clear = await measure(page, box);
  expect(clear.mean).toBeGreaterThan(40);
  expect(clear.dark).toBeLessThan(0.002);
  expect(eclipsed.dark).toBeGreaterThan(0.01);
  expect(eclipsed.mean).toBeLessThan(clear.mean);
});
