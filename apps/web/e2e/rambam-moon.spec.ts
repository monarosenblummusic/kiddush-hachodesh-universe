import { expect, test, type Page } from "@playwright/test";

// Rambam section, phase R3 (RAMBAM-SECTION-PLAN 8): Unit E, the Moon (chapters 14–16), on Diagram 2 (the Moon's
// spheres), Diagram 3 (the inclined circle) and the rotatable 3D view. Every control by taps alone, in both
// languages; the Playwright projects run each test on desktop and on a phone.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const n = async (page: Page) => Number(await page.getByTestId("moon-diagram").getAttribute("data-n"));
const head = async (page: Page) => Number(await page.getByTestId("inclined-diagram").getAttribute("data-head"));

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Press the centre of the Moon and drag it a quarter of the way round the Earth, counter-clockwise on screen. */
async function dragMoonQuarter(page: Page): Promise<number> {
  const moon = (await page.getByTestId("part-moon").locator("circle").first().boundingBox())!;
  const svg = (await page.getByTestId("moon-diagram").boundingBox())!;
  const cx = svg.x + svg.width / 2;
  const cy = svg.y + svg.height / 2;
  const sx = moon.x + moon.width / 2;
  const sy = moon.y + moon.height / 2;
  const r = Math.hypot(sx - cx, sy - cy);
  const a0 = Math.atan2(sy - cy, sx - cx);
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let k = 1; k <= 10; k++) {
    const a = a0 - (k / 10) * (Math.PI / 2);
    await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  await page.mouse.up();
  return n(page);
}

/** What a press at the centre of the Moon lands on. */
const atMoonCentre = (page: Page) =>
  page.getByTestId("part-moon").locator("circle").first().evaluate((c) => {
    const b = c.getBoundingClientRect();
    const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return el?.closest("[data-testid]")?.getAttribute("data-testid") ?? null;
  });

/** Unit E from the top bar, by taps alone: every beat, the guess, to the end. Returns the beats' titles. */
async function unitEByTaps(page: Page, lang: "en" | "he"): Promise<string[]> {
  await page.goto(`/?lang=${lang}`);
  await page.getByTestId("mode-rambam").click();
  await expect(page.getByTestId("rambam")).toBeVisible();
  await page.getByTestId("rambam-unit-e").click();
  // The unit opens on the Rambam's own example for the Moon, 2 Iyar 4938.
  expect(await n(page)).toBe(29);
  const titles: string[] = [];
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId("rambam-done").isVisible()) break;
    titles.push((await plain(page, "beat-title")).trim());
    await expect(page.locator("[data-testid^=halacha-kh] blockquote").first()).toBeVisible();
    await expect(page.getByTestId("not-proofread").first()).toBeVisible();
    if (await page.getByTestId("rambam-predict").isVisible()) {
      await expect(page.getByTestId("rambam-next-beat")).toBeDisabled();
      await page.getByTestId("predict-c100").click();
      await expect(page.getByTestId("predict-reveal")).toBeVisible();
    }
    await page.getByTestId("rambam-next-beat").click();
  }
  await expect(page.getByTestId("rambam-done")).toBeVisible();
  return titles;
}

test("R3: Unit E can be completed by taps alone in English", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitEByTaps(page, "en");
  expect(titles).toHaveLength(8);
  expect(titles[5]).toContain("His example: 2 Iyar 4938");
  await page.getByTestId("rambam-again").click();
  expect(await plain(page, "rendering-kh.14.1")).toContain("13 degrees, 10 minutes and 35 seconds");
  await page.getByTestId("rambam-home").click();
  await expect(page.getByTestId("rambam-unit-e")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("R3: Unit E can be completed by taps alone in Hebrew, right to left", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitEByTaps(page, "he");
  expect(titles).toHaveLength(8);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(titles[5]).toContain("ב׳ באייר ד׳תתקל״ח");
  await expect(page.locator("[data-testid^=rendering-kh]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("R3: 2 Iyar 4938 shows the Rambam's Moon, 48°35′39″, its head and its latitude", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=e&rs=5&lang=en");
  expect(await n(page)).toBe(29);
  await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-ok", "1");
  expect(await plain(page, "line-moonMean")).toBe("Mean Moon at sighting: 53°21′39″ + 15′ = 53°36′39″");
  expect(await plain(page, "line-elong")).toBe("Elongation: 53°36′39″ − 35°38′33″ = 17°58′06″; doubled 35°56′12″ → 36°");
  expect(await plain(page, "line-moonCourse")).toBe("Correct course: 103°21′46″ + 5° = 108°21′46″ → 108° → equation 5°01′");
  expect(await plain(page, "line-moonTrue")).toBe("True Moon: 53°36′39″ − 5°01′ = 48°35′39″ = Shor, 18°36′ into it");
  expect(await plain(page, "beat-say")).toContain("48°35′39″");
  expect(await plain(page, "label-trueMoon")).toContain("48°35′39″");
  await page.goto("/?mode=rambam&ru=e&rs=7&lang=en");
  expect(await plain(page, "line-head")).toBe("Head: 360° − 182°29′37″ = 177°30′23″ = Betulah, 27°30′ into it; tail Dagim, 27°30′");
  expect(await plain(page, "line-latitude")).toBe("Latitude course: 48°36′ − 177°30′ = 231°06′ → 231° → latitude 3°53′ south");
  expect(await plain(page, "label-latitude")).toContain("3°53′");
  expect(errors).toEqual([]);
});

test("R3: every part of the Moon's diagram opens its card, with its tag and source", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=e&rs=0&lang=en");
  const open = async (part: string, card: string, tag: string) => {
    await page.getByTestId(part).first().click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", card);
    await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(new RegExp(`tag-${tag}`));
    await page.getByTestId("rambam-card-close").click();
  };
  await open("label-trueMoon", "trueMoon", "rambam");
  await open("label-meanMoon", "meanMoon", "rambam");
  await open("label-epicycle", "epicycle", "model");
  await open("label-carrier", "carrier", "model");
  await open("label-correctCourse", "correctCourse", "rambam");
  await open("label-moonEquation", "moonEquation", "rambam");
  await open("label-dblElong", "dblElong", "rambam");
  await open("label-meanSunDir", "meanSunDir", "rambam");
  await open("label-head", "head", "rambam");
  await open("label-tail", "tail", "rambam");
  await open("label-latitude", "latitude", "rambam");
  await open("label-inclined", "inclined", "model");
  // A tap on the Moon without moving opens its card.
  await page.getByTestId("moon-grip").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "moonBody");
  await page.getByTestId("card-read").click();
  await expect(page.getByTestId("rambam-reader")).toBeVisible();
  await page.getByTestId("rambam-reader-close").click();
  await page.getByTestId("rambam-card-close").click();
  // The full construction is a layer, off by default; its chip names the Almagest only.
  await expect(page.getByTestId("part-fullDeferent")).toHaveCount(0);
  await page.getByTestId("rambam-layer-full").click();
  await page.getByTestId("label-fullDeferent").click();
  await expect(page.getByTestId("source-chip")).toContainText("Almagest");
  await expect(page.getByTestId("source-chip")).toContainText("Not in the Rambam's text");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("rambam-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).toContainText("full construction");
});

test("R3: dragging the Moon round the Earth chooses another evening; outside his window it is a Model", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=e&rn=29&rs=5&lang=en");
  expect(await atMoonCentre(page)).toBe("moon-grip");
  const after = await dragMoonQuarter(page);
  expect(after).toBeGreaterThan(29 + 4);
  expect(after).toBeLessThan(29 + 10);
  await expect(page).toHaveURL(new RegExp(`rn=${after}`));
  await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-ok", "0");
  await expect(page.getByTestId("line-moonCourse")).toContainText("does not compute");
  await page.getByTestId("rambam-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).toContainText("full construction");
  // The Rambam's example comes back with one tap.
  await page.getByTestId("rambam-example").click();
  expect(await n(page)).toBe(29);
  await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-ok", "1");
  expect(errors).toEqual([]);
});

test("R3: in Hebrew, the Moon is dragged from where it is drawn and the labels stand clear of it", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=e&rn=29&rs=5&lang=he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(await atMoonCentre(page)).toBe("moon-grip");
  const after = await dragMoonQuarter(page);
  expect(after).toBeGreaterThan(29 + 4);
  await page.getByTestId("rambam-example").click();
  await page.getByTestId("moon-grip").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "moonBody");
  await expect(page.getByTestId("rambam-card")).toContainText("הירח");
  await page.getByTestId("rambam-card-close").click();
  expect(await plain(page, "line-moonTrue")).toContain("48°35′39″");
  expect(errors).toEqual([]);
});

test("R3: enlarged, the small circle and the tilt are drawn larger and the tag says Illustration", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=e&rs=0&lang=en");
  await expect(page.getByTestId("rambam-tag")).toHaveAttribute("data-tag", "model");
  await page.getByTestId("rambam-scale-enlarged").click();
  await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-enlarged", "1");
  await expect(page.getByTestId("inclined-diagram")).toHaveAttribute("data-enlarged", "1");
  await expect(page.getByTestId("rambam-tag")).toHaveAttribute("data-tag", "illustration");
  await expect(page.locator(".note")).toContainText("twice");
  // His figures do not change.
  expect(await plain(page, "label-trueMoon")).toContain("48°35′39″");
  expect(await plain(page, "label-latitude")).toContain("3°53′");
  await page.getByTestId("rambam-scale-true").click();
  await expect(page.getByTestId("rambam-tag")).toHaveAttribute("data-tag", "model");
});

test("R3: the head moves backward through the mazalot, evening by evening", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=e&rn=29&rs=6&lang=en");
  const h0 = await head(page);
  expect(h0).toBeCloseTo(177.506, 2);
  for (let i = 0; i < 3; i++) await page.getByTestId("rambam-next").click();
  const h3 = await head(page);
  expect(h3).toBeLessThan(h0);
  expect(h0 - h3).toBeCloseTo((3 * (3 * 60 + 11)) / 3600, 2);
  // Played, it keeps moving backward.
  await page.getByTestId("rambam-play").click();
  await page.waitForTimeout(1500);
  await page.getByTestId("rambam-play").click();
  expect(await head(page)).toBeLessThan(h3);
});

test("R3: the 3D view of the spheres turns and zooms by taps alone and follows the evening", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=e&rn=29&rs=0&lang=en");
  await page.getByTestId("rambam-3d").click();
  const view = page.getByTestId("spheres3d");
  await expect(view).toBeVisible();
  await expect(view.locator("canvas")).toBeVisible();
  await expect(view).toHaveAttribute("data-n", "29");
  const az0 = Number(await view.getAttribute("data-azimuth"));
  await page.getByTestId("spheres3d-left").click();
  await expect.poll(async () => Number(await view.getAttribute("data-azimuth"))).not.toBeCloseTo(az0, 3);
  const d0 = Number(await view.getAttribute("data-distance"));
  await page.getByTestId("spheres3d-in").click();
  await expect.poll(async () => Number(await view.getAttribute("data-distance"))).toBeLessThan(d0);
  await page.getByTestId("spheres3d-out").click();
  await page.getByTestId("spheres3d-right").click();
  // A drag on the picture turns it too.
  const box = (await view.locator("canvas").boundingBox())!;
  const az1 = Number(await view.getAttribute("data-azimuth"));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Number(await view.getAttribute("data-azimuth"))).not.toBeCloseTo(az1, 3);
  // It follows the section's evening.
  await page.getByTestId("rambam-next").click();
  await expect(view).toHaveAttribute("data-n", "30");
  await page.getByTestId("rambam-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).toContainText("shells");
  await page.getByTestId("rambam-3d").click();
  await expect(view).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("R3: the 3D view in Hebrew", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=e&rn=29&rs=0&lang=he");
  await page.getByTestId("rambam-3d").click();
  await expect(page.getByTestId("spheres3d").locator("canvas")).toBeVisible();
  await page.getByTestId("spheres3d-right").click();
  await page.getByTestId("spheres3d-in").click();
  await expect(page.getByTestId("spheres3d")).toContainText("המחשה");
  expect(errors).toEqual([]);
});
