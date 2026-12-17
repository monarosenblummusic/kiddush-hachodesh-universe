import { expect, test, type Page } from "@playwright/test";

// Rambam section, phase R2 (RAMBAM-SECTION-PLAN 8): the mode, the section home, Diagram 1 and Unit D.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const n = async (page: Page) => Number(await page.getByTestId("sun-diagram").getAttribute("data-n"));

/** Press the centre of the Sun's dot and drag it a quarter of the way round its circle, counter-clockwise on screen. */
async function dragSunQuarter(page: Page): Promise<number> {
  const sun = (await page.getByTestId("part-sun").locator("circle").first().boundingBox())!;
  const svg = (await page.getByTestId("sun-diagram").boundingBox())!;
  const cx = svg.x + svg.width / 2;
  const cy = svg.y + svg.height / 2;
  const sx = sun.x + sun.width / 2;
  const sy = sun.y + sun.height / 2;
  const r = Math.hypot(sx - cx, sy - cy);
  const a0 = Math.atan2(sy - cy, sx - cx);
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let k = 1; k <= 10; k++) {
    const a = a0 - (k / 10) * (Math.PI / 2); // counter-clockwise on screen: later evenings
    await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  await page.mouse.up();
  return n(page);
}

/** The labels whose box holds the centre of the Sun's dot. */
const labelsOverSun = (page: Page) =>
  page.getByTestId("part-sun").locator("circle").first().evaluate((c) => {
    const b = c.getBoundingClientRect();
    const x = b.x + b.width / 2;
    const y = b.y + b.height / 2;
    return [...document.querySelectorAll("[data-testid^=label-]")]
      .filter((l) => {
        const r = l.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      })
      .map((l) => l.getAttribute("data-testid"));
  });

/** What a press at the centre of the Sun's dot lands on. */
const atSunCentre = (page: Page) =>
  page.getByTestId("part-sun").locator("circle").first().evaluate((c) => {
    const b = c.getBoundingClientRect();
    const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return el?.closest("[data-testid]")?.getAttribute("data-testid") ?? null;
  });

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Unit D from the top bar, by taps alone: every beat, the guess, to the end. Returns the beats' titles. */
async function unitDByTaps(page: Page, lang: "en" | "he"): Promise<string[]> {
  await page.goto(`/?lang=${lang}`);
  await page.getByTestId("mode-rambam").click();
  await expect(page.getByTestId("rambam")).toBeVisible();
  await page.getByTestId("rambam-unit-d").click();
  const titles: string[] = [];
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId("rambam-done").isVisible()) break;
    const title = (await plain(page, "beat-title")).trim();
    expect(title.length).toBeGreaterThan(3);
    titles.push(title);
    // Every beat shows the Rambam's Hebrew, marked as not yet proofread.
    await expect(page.locator("[data-testid^=halacha-kh] blockquote").first()).toBeVisible();
    await expect(page.getByTestId("not-proofread").first()).toBeVisible();
    if (await page.getByTestId("rambam-predict").isVisible()) {
      await expect(page.getByTestId("rambam-next-beat")).toBeDisabled();
      await expect(page.getByTestId("predict-reveal")).toHaveCount(0);
      await page.getByTestId("predict-opposite").click();
      await expect(page.getByTestId("predict-reveal")).toBeVisible();
    }
    await page.getByTestId("rambam-next-beat").click();
  }
  await expect(page.getByTestId("rambam-done")).toBeVisible();
  return titles;
}

test("R2: Unit D can be completed by taps alone in English", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitDByTaps(page, "en");
  expect(titles).toHaveLength(8);
  expect(titles[7]).toContain("His example: 14 Tammuz 4938");
  await page.getByTestId("rambam-again").click();
  await expect(page.locator("[data-testid^=rendering-kh]").first()).toBeVisible();
  expect(await plain(page, "rendering-kh.11.1")).toContain("the court used to calculate precisely");
  await page.getByTestId("rambam-home").click();
  await expect(page.getByTestId("rambam-unit-d")).toBeVisible();
  expect(errors).toEqual([]);
});

test("R2: Unit D can be completed by taps alone in Hebrew, right to left", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitDByTaps(page, "he");
  expect(titles).toHaveLength(8);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByTestId("rambam-again").click();
  await expect(page.getByTestId("beat-title")).toContainText("למה הוא מלמד את החשבון");
  // The English rendering is for the English interface only.
  await expect(page.locator("[data-testid^=rendering-kh]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("R2: 14 Tammuz 4938 shows the calendar's true Sun, 104°59′25″", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&lang=en");
  // Entered by Hebrew date on the section's own day count.
  await page.getByTestId("rambam-day").fill("14");
  await page.getByTestId("rambam-month").selectOption("4");
  await page.getByTestId("rambam-year").fill("4938");
  await page.getByTestId("rambam-go").click();
  expect(await plain(page, "rambam-n")).toBe("Day 100 from the epoch");
  expect(await plain(page, "rambam-evening")).toBe("The evening that begins Shabbat, 14 Tammuz 4938");
  await page.getByTestId("rambam-unit-d").click();
  expect(await n(page)).toBe(100);
  expect(await plain(page, "label-trueSun")).toContain("104°59′25″");
  expect(await plain(page, "label-meanSun")).toContain("105°37′25″");
  // The last beat, by a link: the arithmetic lines with the Rambam's figures.
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=7&lang=en");
  expect(await plain(page, "line-course")).toBe("Course: 105°37′25″ − 86°45′23″ = 18°52′02″ → 19° → equation 0°38′");
  expect(await plain(page, "line-course-true")).toBe("True Sun: 105°37′25″ − 0°38′ = 104°59′25″");
  expect(await plain(page, "beat-say")).toContain("the true Sun is 104°59′25″");
  expect(errors).toEqual([]);
});

test("R2: a date before the epoch, or one that does not exist, is refused", async ({ page }) => {
  await page.goto("/?mode=rambam&lang=en");
  await page.getByTestId("rambam-day").fill("2");
  await page.getByTestId("rambam-month").selectOption("1");
  await page.getByTestId("rambam-year").fill("4938");
  await page.getByTestId("rambam-go").click();
  await expect(page.getByTestId("rambam-date-error")).toContainText("starts on 3 Nisan 4938");
  await page.getByTestId("rambam-day").fill("31");
  await page.getByTestId("rambam-go").click();
  await expect(page.getByTestId("rambam-date-error")).toContainText("no such Hebrew date");
  expect(await plain(page, "rambam-n")).toBe("Day 100 from the epoch");
});

test("R2: the tag reads the Rambam's calculation beside Model, and Illustration when enlarged; pressing it lists why", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=100&lang=en");
  await expect(page.getByTestId("rambam-calc-tag")).toHaveText(/The Rambam's calculation/);
  await expect(page.getByTestId("rambam-tag")).toHaveText(/Model/);
  await page.getByTestId("rambam-scale-enlarged").click();
  await expect(page.getByTestId("sun-diagram")).toHaveAttribute("data-enlarged", "1");
  await expect(page.getByTestId("rambam-tag")).toHaveText(/Illustration/);
  await expect(page.getByTestId("rambam-calc-tag")).toHaveText(/The Rambam's calculation/);
  // The labels still give his figures.
  expect(await plain(page, "label-trueSun")).toContain("104°59′25″");
  await page.getByTestId("rambam-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).toContainText("drawn for clarity, not to scale");
  await expect(page.getByTestId("rambam-tag-list").locator("li").first()).toContainText("Illustration");
  // Tapping the list closes it.
  await page.getByTestId("rambam-tag-list").click();
  await expect(page.getByTestId("rambam-tag-list")).toHaveCount(0);
  await page.getByTestId("rambam-scale-true").click();
  await expect(page.getByTestId("rambam-tag")).toHaveText(/Model/);
  // With only his figures on screen, only his tag shows.
  await page.getByTestId("rambam-layer-circles").click();
  await page.getByTestId("rambam-layer-mazalot").click();
  await expect(page.getByTestId("rambam-tag")).toHaveCount(0);
  await expect(page.getByTestId("rambam-calc-tag")).toBeVisible();
  await expect(page.getByTestId("part-eccentric")).toHaveCount(0);
});

test("R2: the tag in Hebrew", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=100&lang=he");
  await expect(page.getByTestId("rambam-calc-tag")).toHaveText(/חשבון הרמב״ם/);
  await page.getByTestId("rambam-scale-enlarged").click();
  await expect(page.getByTestId("rambam-tag")).toHaveText(/המחשה/);
});

test("R2: scrub and play the evenings; drag the mean Sun to choose another evening", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=4&lang=en");
  expect(await n(page)).toBe(100);
  await page.getByTestId("rambam-slider").fill("150");
  await expect.poll(() => n(page)).toBe(150);
  expect(await plain(page, "rambam-n")).toBe("Day 150 from the epoch");
  await page.getByTestId("rambam-next").click();
  await expect.poll(() => n(page)).toBe(151);
  // Play a month a second: the evenings run.
  await page.getByTestId("rambam-rate").selectOption("month");
  await page.getByTestId("rambam-play").click();
  await expect.poll(() => n(page), { timeout: 10_000 }).toBeGreaterThan(160);
  await page.getByTestId("rambam-play").click();
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=7&lang=en");
  const after = await dragSunQuarter(page);
  expect(after).toBeGreaterThan(160);
  expect(after).toBeLessThan(230);
  await expect(page).toHaveURL(new RegExp(`rn=${after}`));
  // The figures are the calendar's for the new evening: the line adds up.
  const line = await plain(page, "line-course-true");
  expect(line).toMatch(/^True Sun: \d+°\d\d′\d\d″ [−+] \d°\d\d′ = \d+°\d\d′\d\d″$/);
  expect(await plain(page, "label-trueSun")).not.toContain("104°59′25″");
  expect(errors).toEqual([]);
});

test("R2: tap any circle, point, angle or number for its card, with the halacha and the source chip", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=2&lang=en");
  await page.getByTestId("part-centre").click({ force: true });
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "centre");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("label-equation").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "equation");
  await expect(page.getByTestId("rambam-card")).toContainText("מנת המסלול");
  await expect(page.getByTestId("card-value")).toContainText("−0°38′");
  await expect(page.getByTestId("source-chip")).toContainText("The Rambam's calculation");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("label-govah").click();
  await expect(page.getByTestId("rambam-card")).toContainText("הגובה");
  await expect(page.getByTestId("source-chip")).toContainText("The Rambam, 12:2");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("label-meanSun").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "meanSun");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("line-meanTrue").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "equation");
  await page.getByTestId("rambam-card-close").click();
  // The Sun's sphere: the Rambam states it; its size is taken from his table of 13:4 (owner, 16 December 2026).
  await page.getByTestId("label-centre").click();
  await expect(page.getByTestId("source-chip")).toContainText("table of 13:4");
  await expect(page.getByTestId("source-chip")).not.toContainText("Battani");
  await expect(page.getByTestId("source-chip")).toContainText("Model");
  await page.getByTestId("card-read").click();
  await expect(page.getByTestId("rambam-reader")).toContainText("וגלגל של כל אחד מהם");
  await page.getByTestId("rambam-reader-close").click();
  await page.getByTestId("rambam-card-close").click();
  await expect(page.getByTestId("rambam-card")).toHaveCount(0);
});

test("R2: step or see all; layers on and off", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=100&lang=en");
  await page.getByTestId("rambam-see-all").click();
  await expect(page.locator("[data-testid^=rambam-all-d]")).toHaveCount(8);
  await page.getByTestId("rambam-all-d7").click();
  await expect(page.getByTestId("beat-d7")).toBeVisible();
  await expect(page.getByTestId("part-course")).not.toHaveClass(/dim/);
  await expect(page.getByTestId("part-mazalot")).toHaveClass(/dim/);
  await page.getByTestId("rambam-see-all").click();
  await expect(page.getByTestId("beat-title")).toBeVisible();
  await page.getByTestId("rambam-layer-labels").click();
  await expect(page.getByTestId("label-trueSun")).toHaveCount(0);
  await page.getByTestId("rambam-layer-labels").click();
  await expect(page.getByTestId("label-trueSun")).toBeVisible();
});

test("R2: while the section is open the universe is not drawn and no modern data shows", async ({ page }) => {
  await page.goto("/?lang=en&jd=2461383.5");
  await expect(page.getByTestId("clock-date")).toHaveText(/^20\d\d-/);
  const date = await page.getByTestId("clock-date").textContent();
  await page.getByTestId("mode-rambam").click();
  await expect(page.getByTestId("rambam")).toBeVisible();
  for (const id of ["clock-date", "honesty-tag"]) await expect(page.getByTestId(id)).toHaveCount(0);
  await expect(page.locator(".hud, .labels, .ladder")).toHaveCount(0);
  await expect(page.locator(".bottom")).toHaveCount(0);
  await expect(page.getByTestId("sky")).toBeHidden();
  await expect(page).toHaveURL(/mode=rambam/);
  // The app's clock is untouched: back in Explore it reads what it read.
  await page.getByTestId("mode-explore").click();
  await expect(page.getByTestId("clock-date")).toHaveText(date!);
});

test("R2: the Calculator and the section link to the same evening, both ways", async ({ page }) => {
  await page.goto("/?jd=2461383.5&lang=en&mode=calculator&hd=4938-2-2");
  await page.getByTestId("calc-rambam-frame").click();
  await expect(page.getByTestId("rambam-unit")).toBeVisible();
  expect(await n(page)).toBe(29);
  await expect(page).toHaveURL(/mode=rambam.*ru=d&rn=29&rs=0/);
  await page.getByTestId("rambam-compare").click();
  await expect(page.getByTestId("calculator")).toBeVisible();
  await expect(page.getByTestId("calc-hebrew-date")).toContainText("2 Iyar 4938");
  await expect(page.getByTestId("step-arc")).toContainText("11°11′");
});

test("R2: a link opens the section at its unit, evening and beat", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=29&rs=3&lang=he");
  await expect(page.getByTestId("beat-d4")).toBeVisible();
  expect(await n(page)).toBe(29);
  await expect(page.getByTestId("mode-rambam")).toHaveAttribute("aria-pressed", "true");
  // Units not yet built show as coming.
  await page.getByTestId("rambam-home").click();
  await expect(page.getByTestId("rambam-unit-g")).toBeDisabled();
  await expect(page.getByTestId("rambam-header")).toContainText("ולא התכונה של ימינו");
});

// R2 audit B1 and S1: every control in Hebrew as well, on desktop and phone.
test("R2: in Hebrew, drag the Sun from where it is drawn; a tap on it opens the Sun's card", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=7&lang=he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(await atSunCentre(page)).toBe("sun-grip");
  const after = await dragSunQuarter(page);
  expect(after).toBeGreaterThan(160);
  expect(after).toBeLessThan(230);
  await expect(page).toHaveURL(new RegExp(`rn=${after}`));
  expect(await plain(page, "label-trueSun")).not.toContain("104°59′25″");
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=7&lang=he");
  const sun = (await page.getByTestId("part-sun").locator("circle").first().boundingBox())!;
  await page.mouse.click(sun.x + sun.width / 2, sun.y + sun.height / 2);
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "sunBody");
  expect(errors).toEqual([]);
});

test("R2: no label covers the Sun's centre over a year of evenings, in either language", async ({ page }) => {
  test.setTimeout(120_000);
  for (const lang of ["en", "he"]) {
    await page.goto(`/?mode=rambam&ru=d&rn=100&rs=7&lang=${lang}`);
    for (let day = 100; day < 466; day += 6) {
      // The slider holds one year; past its end, open the evening by its link.
      await page.getByTestId("rambam-slider").fill(String(day));
      if ((await n(page)) !== day) await page.goto(`/?mode=rambam&ru=d&rn=${day}&rs=7&lang=${lang}`);
      await expect.poll(() => n(page)).toBe(day);
      expect(await atSunCentre(page), `${lang}, day ${day}`).toBe("sun-grip");
      expect(await labelsOverSun(page), `${lang}, day ${day}`).toEqual([]);
    }
  }
});

test("R2: in Hebrew, tap a point, an angle or a number for its card, with the halacha and the source chip", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=2&lang=he");
  await page.getByTestId("label-equation").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "equation");
  await expect(page.getByTestId("rambam-card")).toContainText("מנת המסלול");
  await expect(page.getByTestId("card-value")).toContainText("0°38′");
  await expect(page.getByTestId("source-chip")).toContainText("חשבון הרמב״ם");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("label-centre").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "centre");
  await expect(page.getByTestId("source-chip")).toContainText("מודל");
  await page.getByTestId("card-read").click();
  await expect(page.getByTestId("rambam-reader")).toContainText("וגלגל של כל אחד מהם");
  await page.getByTestId("rambam-reader-close").click();
  await page.getByTestId("rambam-card-close").click();
  await expect(page.getByTestId("rambam-card")).toHaveCount(0);
});

test("R2: in Hebrew, scrub the evenings, step or see all, and turn layers on and off", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=d&rn=100&rs=4&lang=he");
  await page.getByTestId("rambam-slider").fill("150");
  await expect.poll(() => n(page)).toBe(150);
  await page.getByTestId("rambam-next").click();
  await expect.poll(() => n(page)).toBe(151);
  await page.getByTestId("rambam-see-all").click();
  await expect(page.locator("[data-testid^=rambam-all-d]")).toHaveCount(8);
  await page.getByTestId("rambam-all-d7").click();
  await expect(page.getByTestId("beat-d7")).toBeVisible();
  await page.getByTestId("rambam-see-all").click();
  await page.getByTestId("rambam-layer-labels").click();
  await expect(page.getByTestId("label-trueSun")).toHaveCount(0);
  await page.getByTestId("rambam-layer-labels").click();
  await expect(page.getByTestId("label-trueSun")).toBeVisible();
});
