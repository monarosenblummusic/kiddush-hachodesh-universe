import { expect, test, type Page } from "@playwright/test";

/** Sun-coloured pixels (bright, yellow-white) in a square around (x, y) of the sky, with the interface hidden. */
async function sunPixelsNear(page: Page, x: number, y: number, half: number): Promise<number> {
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label] { visibility: hidden !important; }" });
  await page.waitForTimeout(300);
  const png = await page.locator("canvas").screenshot();
  return page.evaluate(
    async ({ b64, x, y, half }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(Math.max(0, x - half), Math.max(0, y - half), 2 * half, 2 * half).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! > 180 && d[i + 1]! > 140) n++;
      return n;
    },
    { b64: png.toString("base64"), x, y, half },
  );
}

test("M2: the Sun is on screen in a close view of Mars (ARCHITECTURE 12.4)", async ({ page, isMobile }) => {
  test.skip(isMobile, "the geometry is worked out for a 2400 × 1000 view");
  // 1.8 million km above Mars, near aphelion, the Sun 42° off the line of sight just past Mars's limb at the
  // right edge. Version 1's one pass had its far plane at 1.08 AU of depth; the Sun's nearest point is at
  // 1.23 AU, so it was cut off. Its disc is over 3 px in radius here, so it is drawn as a disc, not a marker.
  await page.setViewportSize({ width: 2400, height: 1000 });
  await page.goto("/?jd=2461469.5&focus=Mars&dist=5189500&lang=en&v=2&az=-2.82&el=0.04");
  await expect(page.locator('[data-label="Mars"]')).toBeAttached();
  expect(await sunPixelsNear(page, 2294, 502, 14)).toBeGreaterThan(10);
});

test("the address bar: version 1 with the old rig, version 2 with the Observer (ARCHITECTURE 6.5)", async ({ page }) => {
  await page.goto("/?jd=2461383.5&focus=Jupiter&lang=en");
  const observer = (await page.locator("html").getAttribute("data-observer")) === "observer";
  if (observer) {
    await expect(page).toHaveURL(/focus=Jupiter&dist=[^&]+&lang=en&v=2&ctl=orbit&az=-1\.2&el=0\.35$/, { timeout: 5_000 });
  } else {
    await expect(page).toHaveURL(/focus=Jupiter&dist=[^&]+&lang=en$/, { timeout: 5_000 });
  }
});

test("a version 2 link stands in Jerusalem with the Observer (ARCHITECTURE 6.5)", async ({ page }) => {
  await page.goto("/?jd=2461383.5&focus=Earth&lang=en&v=2&ctl=stand&site=31.7781,35.2354&look=250,4");
  const observer = (await page.locator("html").getAttribute("data-observer")) === "observer";
  if (observer) {
    await expect(page).toHaveURL(/&v=2&ctl=stand&site=31\.7781%2C35\.2354&look=250%2C4/, { timeout: 5_000 });
    // Standing on the Earth, the globe is not drawn around the eye.
    await expect(page.locator('[data-label="Earth"]')).toBeHidden();
  } else {
    // The old rig has no Stand: the link opens the Earth in orbit, written as version 1.
    await expect(page).toHaveURL(/focus=Earth&dist=[^&]+&lang=en$/, { timeout: 5_000 });
  }
});
