import { expect, test, type Page } from "@playwright/test";

// Phase 3 (ARCHITECTURE 7.6, 12.3): the lesson player. "Lesson 1 can be completed by taps alone."

const step = (page: Page) => page.getByTestId("learn").getAttribute("data-step");

/** Wait until the step has landed and waits for the learner. */
async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}

/** Do whatever this step asks, with taps only: a choice, a button pressed as often as it asks, or its tap alternative. */
async function doStep(page: Page) {
  const choices = page.locator("[data-testid^=lesson-choice-]");
  if (await choices.count()) {
    await choices.first().click();
    await expect(page.getByTestId("lesson-reveal")).toBeVisible();
  }
  const press = page.getByTestId("lesson-press");
  if (await press.count()) {
    const id = await step(page);
    while ((await step(page)) === id && (await press.count()) && (await press.isEnabled())) await press.click();
    // After the last press the step waits for Next, so its last picture can be seen (PHASE3-AUDIT B1).
    if ((await step(page)) === id && (await page.getByTestId("lesson-next").isEnabled())) await page.getByTestId("lesson-next").click();
    return;
  }
  const alt = page.getByTestId("lesson-alt");
  if (await alt.count()) {
    const id = await step(page);
    await alt.click();
    await expect(page.getByTestId("learn")).not.toHaveAttribute("data-step", id!, { timeout: 20_000 });
    return;
  }
  await page.getByTestId("lesson-next").click();
}

test("Lesson 1 can be completed by taps alone", async ({ page }) => {
  await page.goto("/learn?lang=en");
  await page.getByTestId("lesson-open-01-month").click();
  const seen: string[] = [];
  for (let i = 0; i < 12 && !(await page.getByTestId("lesson-done").count()); i++) {
    await waiting(page);
    const id = (await step(page))!;
    if (!seen.includes(id)) seen.push(id);
    await expect(page).toHaveURL(new RegExp(`/learn/01-month(\\?lang=en)?#${id}$`));
    await doStep(page);
    await page.waitForFunction(
      (prev) => {
        const el = document.querySelector("[data-testid=learn]");
        return !el || el.getAttribute("data-step") !== prev || document.querySelector("[data-testid=lesson-done]") !== null;
      },
      id,
      { timeout: 20_000 },
    );
  }
  await expect(page.getByTestId("lesson-done")).toBeVisible();
  expect(seen).toEqual(["evenings", "half", "flags", "sidereal", "synodic", "daily", "chalakim"]);
  await expect(page.getByTestId("lesson-following")).toContainText("The molad");
});

test("a link opens a lesson at its step, with that step's overlays and the scene of the steps before it", async ({ page }) => {
  await page.goto("/learn/02-molad?lang=en#gaps");
  await waiting(page);
  expect(await step(page)).toBe("gaps");
  await expect(page.getByTestId("overlay-gap-chart")).toBeVisible();
  await expect(page.getByTestId("gap-extremes")).toHaveText("Up to 15.5 hours before, and up to 12.1 hours after");
  // The oval of the step before is hidden again, so its Illustration tag is gone.
  await expect(page.getByTestId("overlay-orbit-oval")).toHaveCount(0);
  await expect(page.getByTestId("honesty-tag")).not.toContainText("Illustration");
  // Back enters the step before, with its own overlay and its own tag.
  await page.getByTestId("lesson-back").click();
  await waiting(page);
  await expect(page.getByTestId("overlay-orbit-oval")).toBeVisible();
  await expect(page.getByTestId("honesty-tag")).toContainText("Illustration");
  await expect(page).toHaveURL(/#oval$/);
});

test("a step's time cue sets the clock: the molad of Tishrei 5787 reads 7-2-1063 on the chalakim clock", async ({ page }) => {
  await page.goto("/learn/02-molad?lang=en#hour");
  await waiting(page);
  await expect(page.getByTestId("clock-sign")).toHaveText("7-2-1063");
  await page.getByTestId("lesson-next").click();
  await waiting(page);
  await page.getByTestId("lesson-choice-a").click();
  await expect(page.getByTestId("lesson-reveal")).toContainText("1-15-776");
});

test("the Rambam's nine stations light up one at a time, ending in his verdict", async ({ page }) => {
  await page.goto("/learn/03-seeing?lang=en#stations");
  await waiting(page);
  await expect(page.locator("[data-testid^=station-]")).toHaveCount(0);
  for (let i = 1; i <= 9; i++) {
    await page.getByTestId("lesson-press").click();
    if (i < 9) await expect(page.getByTestId(`station-${i}`)).toBeVisible();
  }
  // PHASE3-AUDIT B1: the ninth station and the Rambam's verdict stay on screen until Next.
  await expect(page.getByTestId("station-9")).toBeVisible();
  await expect(page.getByTestId("stations-verdict")).toHaveText("It will be seen");
  await expect(page.getByTestId("lesson-press")).toBeDisabled();
  await page.waitForTimeout(500);
  expect(await step(page)).toBe("stations");
  await page.getByTestId("lesson-next").click();
  await waiting(page);
  expect(await step(page)).toBe("rules");
  await page.getByTestId("lesson-back").click();
  await waiting(page);
  await expect(page.getByTestId("station-1")).toHaveCount(0);
});

test("in Hebrew the lesson reads right to left, in Hebrew", async ({ page }) => {
  await page.goto("/learn/03-seeing?lang=he#guess");
  await waiting(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("lesson-title")).toHaveText("ראיית הלבנה");
  await expect(page.getByTestId("lesson-say")).toContainText("איזו לבנה תיראה?");
});

test("the Prologue's last step opens the menu of modes, and leaving Learn mode leaves /learn", async ({ page }) => {
  await page.goto("/learn/00-prologue?lang=en#home");
  await waiting(page);
  await page.getByTestId("lesson-next").click();
  await expect(page.getByTestId("lesson-done")).toBeVisible();
  await page.getByTestId("mode-explore").click();
  await expect(page.getByTestId("learn")).toHaveCount(0);
  await expect(page).toHaveURL(/^http:\/\/localhost:4173\/\?mode=explore/);
});

test("the last step of Lesson 3 opens the Calculator on that evening", async ({ page }) => {
  await page.goto("/learn/03-seeing?lang=en#compare");
  await waiting(page);
  await page.getByTestId("lesson-next").click();
  await waiting(page);
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("calculator")).toBeVisible();
  await expect(page).toHaveURL(/mode=calculator/);
  await expect(page).toHaveURL(/hd=5788-1-30/);
});

test("PHASE3-AUDIT B1: the last press of a step leaves its picture on screen until Next", async ({ page }) => {
  await page.goto("/learn/01-month?lang=en#half");
  await waiting(page);
  const press = page.getByTestId("lesson-press");
  await press.click();
  await press.click();
  await page.waitForTimeout(500);
  expect(await step(page)).toBe("half");
  await expect(press).toBeDisabled();
  await expect(page.getByTestId("lesson-next")).toBeEnabled();
  await page.getByTestId("lesson-next").click();
  await waiting(page);
  expect(await step(page)).toBe("flags");
});

test("PHASE3-AUDIT S6: where a molad meets the real sky, the app says how it reads calendar time", async ({ page }) => {
  for (const id of ["drift", "gaps"]) {
    await page.goto(`/learn/02-molad?lang=en#${id}`);
    await waiting(page);
    await expect(page.getByTestId("molad-convention")).toHaveText("Calendar time is read as Jerusalem mean solar time.");
  }
  await page.goto("/learn/02-molad?lang=en#oval");
  await waiting(page);
  await expect(page.getByTestId("molad-convention")).toHaveCount(0);
});

test("PHASE3-AUDIT S3: a first visit opens the Prologue, once; the Moon is not named while the learner looks for it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("learn")).toHaveAttribute("data-step", "hilltop", { timeout: 20_000 });
  await expect(page).toHaveURL(/\/learn\/00-prologue#hilltop$/);
  // Skippable: leaving it is one tap, and it does not come back.
  await page.getByTestId("lesson-exit").click();
  await page.goto("/");
  await page.waitForTimeout(1000);
  await expect(page.getByTestId("learn")).toHaveCount(0);
  // The "find" step: no label on the Moon until the hint.
  await page.goto("/learn/00-prologue?lang=en#find");
  await waiting(page);
  await expect(page.locator('[data-label="Moon"]')).toBeHidden();
});

test("PHASE3-AUDIT S2: the stations light up on the sky, tagged as the Rambam's calculation beside the honesty tag", async ({ page }) => {
  await page.goto("/learn/03-seeing?lang=en#stations");
  await waiting(page);
  await expect(page.getByTestId("rambam-tag")).toHaveCount(0);
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("rambam-tag")).toHaveText("The Rambam's calculation");
  await expect(page.getByTestId("honesty-tag")).not.toContainText("Rambam");
  await expect(page.getByTestId("stations-legend")).toBeVisible();
});

test("PHASE3-AUDIT R1: in a lesson the top bar stays reachable: language, units, credits and the honesty tag", async ({ page }) => {
  await page.goto("/learn/00-prologue?lang=en#hilltop");
  await waiting(page);
  for (const id of ["lang-switch", "units-switch", "credits-open", "honesty-tag"]) {
    const el = page.getByTestId(id);
    await expect(el).toBeVisible();
    const box = (await el.boundingBox())!;
    // Whatever is at the middle of the control is the control itself, not the lesson panel over it.
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest("[data-testid]")?.getAttribute("data-testid"), [box.x + box.width / 2, box.y + box.height / 2]);
    expect(hit, id).toBe(id);
  }
});

test("PHASE3-AUDIT R2: the Prologue's first step, which asks the question, names nothing on the sky either", async ({ page }) => {
  await page.goto("/learn/00-prologue?lang=en#hilltop");
  await waiting(page);
  await expect(page.locator('[data-label="Moon"]')).toBeHidden();
});

test("PHASE3-AUDIT O4: on a desktop the panel does not cover the Moon in Lesson 3's first step", async ({ page, isMobile }) => {
  test.skip(isMobile, "on a phone the panel takes the lower part of the screen");
  await page.goto("/learn/03-seeing?lang=en#guess");
  await waiting(page);
  const moon = page.locator('[data-label="Moon"]');
  await expect(moon).toBeVisible();
  const m = (await moon.boundingBox())!;
  const panel = (await page.getByTestId("learn").boundingBox())!;
  expect(m.x + m.width).toBeLessThan(panel.x);
});

test("the Rambam's verdict under the stations is scrolled into view when it appears", async ({ page }) => {
  await page.goto("/learn/03-seeing?lang=en#stations");
  await waiting(page);
  for (let i = 0; i < 9; i++) await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("stations-verdict")).toBeInViewport({ ratio: 1 });
});

for (const lang of ["en", "he"]) {
  test(`PHASE3-AUDIT N1: on a desktop the panel does not cover the Moon in Lesson 3's first step (${lang})`, async ({ page, isMobile }) => {
    test.skip(isMobile, "on a phone the panel takes the lower part of the screen");
    await page.goto(`/learn/03-seeing?lang=${lang}#guess`);
    await waiting(page);
    const moon = page.locator('[data-label="Moon"]');
    await expect(moon).toBeVisible();
    const m = (await moon.boundingBox())!;
    const p = (await page.getByTestId("learn").boundingBox())!;
    const apart = m.x + m.width < p.x || m.x > p.x + p.width || m.y > p.y + p.height || m.y + m.height < p.y;
    expect(apart).toBe(true);
  });
}

test.describe("on a phone held sideways (640 × 360)", () => {
  test.use({ viewport: { width: 640, height: 360 } });

  test("PHASE3-AUDIT N2: the lesson panel has room to be read, between the top bar and the bottom bar", async ({ page }) => {
    await page.goto("/learn/03-seeing?lang=en#guess");
    await waiting(page);
    const p = (await page.getByTestId("learn").boundingBox())!;
    expect(p.height).toBeGreaterThanOrEqual(110);
    const bottom = (await page.locator(".bottom").boundingBox())!;
    const clock = (await page.locator(".bottom .clock").boundingBox())!;
    expect(p.y + p.height).toBeLessThanOrEqual(Math.max(bottom.y, clock.y) + 1);
  });
});

test("PHASE3-AUDIT N3: names on the sky do not draw across the top bar", async ({ page }) => {
  await page.goto("/learn/03-seeing?lang=en#stations");
  await waiting(page);
  const bar = (await page.locator(".topbar").boundingBox())!;
  // The names layer is clipped at the bar's foot: a point inside the bar is never inside the visible names.
  const clip = await page.locator(".labels").evaluate((el) => getComputedStyle(el).clipPath);
  expect(clip).toMatch(/inset\(/);
  const top = parseFloat(clip.match(/inset\(([\d.]+)px/)![1]!);
  expect(top).toBeGreaterThanOrEqual(bar.height - 1);
});
