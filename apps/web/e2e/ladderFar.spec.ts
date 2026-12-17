import { expect, test } from "@playwright/test";

/**
 * U4 step 7 (ARCHITECTURE 12.5 U4 items 3 and 4): the ladder complete, from a person to the observable universe, and
 * one unbroken climb from the hilltop out among the galaxies and back down to it, at the tier's frame rate.
 */
const HILL = "mode=explore&jd=2461383.5&focus=Earth&v=2&ctl=stand&site=31.778,35.2354&look=270,10";
const power = async (page: import("@playwright/test").Page) => Number(await page.getByTestId("ladder-view").getAttribute("data-power"));

test("every rung is lit; the top one flies out past the edge of the observable universe, drawn as a Model", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`/?mode=explore&focus=Earth&dist=2e7&lang=en`);
  for (const id of ["centre", "andromeda", "web", "universe"]) await expect(page.getByTestId(`rung-${id}`)).toBeEnabled();
  await page.getByTestId("ladder").evaluate((el) => el.classList.add("ladder-open"));
  await page.getByTestId("rung-universe").click();
  await expect.poll(() => power(page), { timeout: 20_000 }).toBeCloseTo(26.6, 1);
  // The rung is the edge's own size, so the eye sits on it; out past it the whole outline comes into view.
  const box = (await page.getByTestId("sky").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 100);
  await expect.poll(() => power(page), { timeout: 10_000 }).toBeGreaterThan(27);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-universe-edge", "1", { timeout: 20_000 });
  await expect(page.locator('[data-label="zone.edge"]')).toBeVisible();
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("observable universe");
  expect(errors).toEqual([]);
});

/** ARCHITECTURE 11: the low tier's target, 30 frames a second. */
const TARGET_MS = 1000 / 30;
const median = (a: number[]) => {
  const f = [...a].sort((x, y) => x - y);
  return f.length ? f[Math.floor(f.length / 2)]! : NaN;
};

// Fable's U4 audit, B1 and R6: the baseline is the Solar System part of the same climb (10⁶ to 10¹² m), not the
// ground's sky, which is slow on some machines and fast on others. The far part (past 10¹⁵ m, among the stars, the
// Galaxy and the galaxies) is held to the tier's target where the Solar System part meets it, else to twice it.
test("held at the top from the hilltop the climb reaches the galaxies, held at the bottom it lands home, and the frames keep coming", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`/?${HILL}&lang=en`);
  await expect(page.getByTestId("hud-where")).toContainText("Jerusalem", { timeout: 20_000 });
  const hold = async (id: string, ms: number) => {
    const box = (await page.getByTestId(id).boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // Each frame's interval, by requestAnimationFrame's own clock, with the ladder's power of ten at that frame.
    await page.evaluate(() => {
      const w = window as unknown as { __frames: [number, number][] };
      w.__frames = [];
      const view = document.querySelector("[data-testid=ladder-view]");
      let last = performance.now();
      const tick = (t: number) => {
        w.__frames.push([t - last, Number(view?.getAttribute("data-power") ?? "0")]);
        last = t;
        if (w.__frames.length < 100_000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.mouse.down();
    await page.waitForTimeout(ms);
    await page.mouse.up();
    const frames = await page.evaluate(() => (window as unknown as { __frames: [number, number][] }).__frames.slice(2));
    const band = (lo: number, hi: number) => frames.filter(([, p]) => p >= lo && p < hi).map(([dt]) => dt);
    return { solar: band(6, 12), far: band(15, 99) };
  };
  const up = await hold("ladder-up", 24_000);
  await expect.poll(() => power(page), { timeout: 5_000 }).toBeGreaterThan(22);
  await expect.poll(async () => Number(await page.locator("canvas").first().getAttribute("data-galaxies")), { timeout: 20_000 }).toBeGreaterThan(5000);
  const down = await hold("ladder-down", 30_000);
  await expect(page.getByTestId("hud-where")).toContainText("Jerusalem", { timeout: 10_000 });
  const solar = median([...up.solar, ...down.solar]);
  // requestAnimationFrame's intervals come in steps of the display's 16.7 ms, with a little jitter: 33.4 ms is 30 fps.
  // The owner's choice of 17 Dec 2026 (docs/STATUS.md, flag V1b-9): twice the Solar System part allows one display
  // step more, as the target's bound allows 1 ms of jitter. Medians come in whole steps, so "far 166.7 ms against a
  // bound of 166.6 ms" was the same number of steps on both sides, and GitHub's phone run failed on it by chance.
  const bound = solar <= TARGET_MS + 1 ? TARGET_MS + 1 : 2 * solar + 1000 / 60;
  const upFar = median(up.far);
  const downFar = median(down.far);
  const note = `Solar System ${solar.toFixed(1)} ms over ${up.solar.length + down.solar.length}; far up ${upFar.toFixed(1)} ms over ${up.far.length}; far down ${downFar.toFixed(1)} ms over ${down.far.length}; bound ${bound.toFixed(1)} ms`;
  console.log(note);
  test.info().annotations.push({ type: "frames", description: note });
  expect(up.solar.length + down.solar.length).toBeGreaterThan(10);
  expect(up.far.length).toBeGreaterThan(30);
  expect(upFar).toBeLessThan(bound);
  expect(downFar).toBeLessThan(bound);
  expect(errors).toEqual([]);
});
