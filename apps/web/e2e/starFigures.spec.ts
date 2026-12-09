import { expect, test, type Page } from "@playwright/test";

// Fable's U3 audit, B2: Journey 5 must show what its words speak of. In each beat, the figure's lines (and the home
// figure's ghost, and the rings on its stars) lie on screen, counted from the drawn segments (Sky.tsx data-figures:
// a segment counts when both its ends are in front of the eye and inside the view), and the figure's colour is
// in the picture.

type Want = { lines: number; ghosts: number; marks: number; all: number };
const BEATS: [string, Want][] = [
  ["hill", { lines: 8, ghosts: 0, marks: 0, all: 0 }], // "seven bright stars that we join into one figure"
  ["side", { lines: 8, ghosts: 8, marks: 7, all: 0 }], // the figure, its ghost, the seven marked
  ["gone", { lines: 8, ghosts: 8, marks: 7, all: 0 }], // 40.8° out: "Orion is gone"
  ["depth", { lines: 8, ghosts: 8, marks: 7, all: 0 }], // the depth across the view; Alnilam ringed for the tap
  ["dipper", { lines: 7, ghosts: 7, marks: 7, all: 0 }], // the Dipper breaks
  ["deep", { lines: 7, ghosts: 7, marks: 0, all: 0 }], // the Dipper in 100,000 years, over today's
  ["mazalot", { lines: 0, ghosts: 0, marks: 0, all: 30 }], // the figures with the Sun's road
];

const counts = (page: Page) =>
  page.locator("canvas").first().evaluate((c) => Object.fromEntries((c.getAttribute("data-figures") ?? "").split(" ").map((kv) => [kv.split(":")[0], Number(kv.split(":")[1])])));

for (const [beat, want] of BEATS) {
  test(`Journey 5, beat "${beat}": the figures it speaks of are on screen`, async ({ page, isMobile }) => {
    test.setTimeout(90_000);
    // A phone held upright sees a narrow slice of the sky: at least half of each figure must show there (STATUS,
    // U3 fix pass: framing the figures for an upright phone is a known limit).
    const need = (n: number) => (isMobile ? Math.ceil(n / 2) : n);
    await page.goto(`/journey/j5-orion?lang=en#${beat}`);
    await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 30_000 });
    await expect
      .poll(async () => {
        const c = await counts(page);
        return (["lines", "ghosts", "marks"] as const).every((k) => (c[k] ?? 0) >= need(want[k])) && (c.all ?? 0) >= (isMobile ? Math.min(want.all, 10) : want.all);
      }, { timeout: 20_000 })
      .toBe(true);
    const c = await counts(page);
    // Nothing drawn that the beat does not ask for.
    for (const k of ["lines", "ghosts", "marks", "all"] as const) if (want[k] === 0) expect(c[k], k).toBe(0);
  });
}

test("Journey 5: the figure's blue is in the picture, and leaving the Journey takes the figures away", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  test.skip(isMobile, "the desktop view holds the whole figure");
  await page.goto("/journey/j5-orion?lang=en#side");
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 30_000 });
  await expect.poll(async () => (await counts(page)).lines ?? 0, { timeout: 20_000 }).toBeGreaterThanOrEqual(8);
  const shot = await page.screenshot();
  const blue = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const cv = document.createElement("canvas");
    cv.width = img.width;
    cv.height = img.height;
    const g = cv.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2]! > 100 && d[i + 2]! > d[i]! + 30) n++;
    return n;
  }, shot.toString("base64"));
  expect(blue).toBeGreaterThan(200);
  await page.getByTestId("lesson-exit").click();
  await expect.poll(async () => counts(page), { timeout: 20_000 }).toEqual({ lines: 0, ghosts: 0, marks: 0, all: 0 });
});

// Fable's U3 re-audit, R2: on an upright phone the lesson panel lies over the top of the view. Counted only where it
// is clear of the panel (Sky.tsx data-figures-clear), every line, ghost and ring of each beat must show.
const clearCounts = (page: Page) =>
  page.locator("canvas").first().evaluate((c) => Object.fromEntries((c.getAttribute("data-figures-clear") ?? "").split(" ").map((kv) => [kv.split(":")[0], Number(kv.split(":")[1])])));
for (const [beat, want] of BEATS) {
  test(`Journey 5, beat "${beat}", upright phone: the whole figure shows clear of the lesson panel`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "the phone held upright");
    test.setTimeout(90_000);
    await page.goto(`/journey/j5-orion?lang=en#${beat}`);
    await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 30_000 });
    await expect
      .poll(async () => {
        const c = await clearCounts(page);
        return (["lines", "ghosts", "marks"] as const).every((k) => (c[k] ?? 0) >= want[k]) && (c.all ?? 0) >= Math.min(want.all, 10);
      }, { timeout: 20_000 })
      .toBe(true);
  });
}
