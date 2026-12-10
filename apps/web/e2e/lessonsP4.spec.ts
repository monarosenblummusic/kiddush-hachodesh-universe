import { expect, test, type Page } from "@playwright/test";

// Phase 4: every lesson of Phase 4 can be completed by taps alone (ARCHITECTURE 7.6, 12.1), its panels drawn.

const step = (page: Page) => page.getByTestId("learn").getAttribute("data-step");

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}

/** As learn.spec.ts: a choice, a button pressed as often as it asks, a tap alternative, or Next. */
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

/** Play a lesson from its start by taps; returns the step ids seen and the panels seen on each. */
async function playByTaps(page: Page, id: string, lang = "en") {
  await page.goto(`/learn?lang=${lang}`);
  await page.getByTestId(`lesson-open-${id}`).click();
  const seen: { step: string; panels: string[] }[] = [];
  for (let i = 0; i < 16 && !(await page.getByTestId("lesson-done").count()); i++) {
    await waiting(page);
    const s = (await step(page))!;
    const panels = await page.locator("[data-testid^=overlay-]").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")!.slice(8)));
    if (!seen.some((x) => x.step === s)) seen.push({ step: s, panels });
    await doStep(page);
    await page.waitForFunction(
      (prev) => {
        const el = document.querySelector("[data-testid=learn]");
        return !el || el.getAttribute("data-step") !== prev || document.querySelector("[data-testid=lesson-done]") !== null;
      },
      s,
      { timeout: 20_000 },
    );
  }
  await expect(page.getByTestId("lesson-done")).toBeVisible();
  return seen;
}

test("Lesson 4 can be completed by taps alone, with its map, court, beacons and messengers", async ({ page }) => {
  const seen = await playByTaps(page, "04-witnesses");
  expect(seen.map((s) => s.step)).toEqual(["road", "court", "judge", "mekudash", "beacons", "riders", "counting"]);
  expect(seen.find((s) => s.step === "road")!.panels).toContain("witness-map");
  expect(seen.find((s) => s.step === "court")!.panels).toContain("court");
  expect(seen.find((s) => s.step === "beacons")!.panels).toContain("beacons");
  expect(seen.find((s) => s.step === "riders")!.panels).toContain("messengers");
});

test("Lesson 4's court: three sketches, Pair B's horns toward the Sun, Pair C's evening not seen by the calculation", async ({ page }) => {
  await page.goto("/learn/04-witnesses?lang=en#court");
  await waiting(page);
  for (let i = 0; i < 3; i++) await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("court-pair-a")).toBeVisible();
  await expect(page.getByTestId("court-pair-b")).toContainText("toward the Sun");
  await expect(page.getByTestId("court-pair-c")).toContainText("not seen");
  await expect(page.getByTestId("honesty-tag")).toContainText("Illustration");
});

test("Lesson 4 in Hebrew runs right to left, with its panels in Hebrew", async ({ page }) => {
  await page.goto("/learn/04-witnesses?lang=he#beacons");
  await waiting(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByTestId("overlay-beacons")).toContainText("הר המשחה");
});

test("Lesson 5 can be completed by taps alone; each press moves the clock to the next month's noon", async ({ page }) => {
  const seen = await playByTaps(page, "05-sun-year");
  expect(seen.map((s) => s.step)).toEqual(["noon", "orbit", "nearest", "tilt", "mars", "rulers", "tekufot", "spring"]);
  expect(seen.find((s) => s.step === "noon")!.panels).toContain("noon-shadow");
  expect(seen.find((s) => s.step === "tilt")!.panels).toContain("tilt-model");
});

test("Lesson 5: the noon Sun from midwinter to midsummer, and the tilt Model named in the honesty list", async ({ page }) => {
  await page.goto("/learn/05-sun-year?lang=en#noon");
  await waiting(page);
  await expect(page.getByTestId("noon-altitude")).toHaveText("34.8°");
  for (let i = 0; i < 6; i++) await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("noon-altitude")).toHaveText(/^8[01]\.\d°$/);
  await page.goto("/learn/05-sun-year?lang=en#tilt");
  await waiting(page);
  // The weakest item sets the tag (the Moon drawn ×3 is an Illustration); the Model is named in the list.
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("another tilt for the Earth: a model");
  await page.getByTestId("honesty-tag").click();
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("tilt-day-winter")).toHaveText("12.0 h");
});

test("Lesson 6 can be completed by taps alone; the twelve new Moons leave the Earth short of its start", async ({ page }) => {
  const seen = await playByTaps(page, "06-moon-year");
  expect(seen.map((s) => s.step)).toEqual(["twelve", "ribbon", "lap", "verse", "thirteenth", "seven"]);
  expect(seen.find((s) => s.step === "twelve")!.panels).toContain("twelve-moons");
  expect(seen.find((s) => s.step === "thirteenth")!.panels).toContain("leap-game");
});

test("Lesson 6's leap game: the calendar's own seven leap years keep Pesach in spring", async ({ page }) => {
  await page.goto("/learn/06-moon-year?lang=en#thirteenth");
  await waiting(page);
  await page.getByTestId("leap-game-real").click();
  await expect(page.getByTestId("leap-game-count")).toHaveText("7");
  await expect(page.getByTestId("leap-game-result")).toContainText("spring");
});

test("Lesson 7 can be completed by taps alone; the jar fills in the calendar's leap years", async ({ page }) => {
  const seen = await playByTaps(page, "07-leap-year");
  expect(seen.map((s) => s.step)).toEqual(["jar", "cycle", "tally", "leftovers", "designer", "worlds", "moonworld", "signs", "ribbons", "day"]);
  expect(seen.find((s) => s.step === "jar")!.panels).toContain("leap-jar");
  expect(seen.find((s) => s.step === "designer")!.panels).toContain("calendar-designer");
});

test("Lesson 7: after nineteen years the jar names גו״ח אדז״ט's years", async ({ page }) => {
  await page.goto("/learn/07-leap-year?lang=en#cycle");
  await waiting(page);
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("jar-leaps")).toHaveText("3, 6, 8, 11, 14, 17, 19", { timeout: 15_000 });
});

test("Lesson 8 can be completed by taps alone; the machine gives Shabbat 12 September 2026 for 5787", async ({ page }) => {
  const seen = await playByTaps(page, "08-fixed-calendar");
  expect(seen.map((s) => s.step)).toEqual(["machine", "gates", "removed", "lengths", "wall", "yours"]);
  expect(seen.find((s) => s.step === "machine")!.panels).toContain("rh-machine");
});

test("Lesson 8: the machine runs 5787, and a year of one's own lights one of fourteen", async ({ page }) => {
  await page.goto("/learn/08-fixed-calendar?lang=en#machine");
  await waiting(page);
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("rh-out")).toContainText("12 September 2026");
  await page.goto("/learn/08-fixed-calendar?lang=en#wall");
  await waiting(page);
  await page.getByTestId("keviyah-year").fill("5788");
  await expect(page.locator("[data-testid=keviyah][data-lit=true]")).toHaveCount(1);
  await expect(page.locator("[data-testid=keviyah]")).toHaveCount(14);
});

/** Clear a field the way a person does: put the cursor at the end and delete until it is empty. */
async function clearByKeys(page: Page, testId: string) {
  const field = page.getByTestId(testId);
  await field.click();
  await page.keyboard.press("End");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Backspace");
  await expect(field).toHaveValue("");
}

// PHASE4-AUDIT B1: a year typed key by key, after deleting, on the desktop and on the phone.
test("Lesson 8: a Hebrew year typed key by key lights its keviyah, and an empty field waits", async ({ page }) => {
  await page.goto("/learn/08-fixed-calendar?lang=en#wall");
  await waiting(page);
  await clearByKeys(page, "keviyah-year");
  await expect(page.getByTestId("keviyah-year-hint")).toContainText("Type a whole Hebrew year");
  await page.keyboard.type("5750");
  await expect(page.getByTestId("keviyah-year")).toHaveValue("5750");
  await expect(page.getByTestId("keviyah-says")).toContainText("5750:");
  await expect(page.locator("[data-testid=keviyah][data-lit=true]")).toHaveText("זשג");
  await expect(page.getByTestId("keviyah-year-hint")).toContainText("A Hebrew year");
  // Select all and type over it, as on a desktop.
  await page.getByTestId("keviyah-year").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("5787");
  await expect(page.getByTestId("keviyah-year")).toHaveValue("5787");
  await expect(page.getByTestId("keviyah-says")).toContainText("5787:");
});

test("Lesson 8: the machine runs a Hebrew year typed key by key", async ({ page }) => {
  await page.goto("/learn/08-fixed-calendar?lang=en#yours");
  await waiting(page);
  await clearByKeys(page, "rh-year");
  await page.keyboard.type("5750");
  await expect(page.getByTestId("rh-year")).toHaveValue("5750");
  await expect(page.getByTestId("rh-out")).toContainText("30 September 1989");
  await clearByKeys(page, "rh-year");
  await expect(page.getByTestId("rh-year-hint")).toContainText("Still showing 5750");
  await expect(page.getByTestId("rh-out")).toContainText("30 September 1989");
  await page.keyboard.type("1");
  await expect(page.getByTestId("rh-year-hint")).toContainText("Still showing 5750");
  // A short year counts on Enter.
  await page.keyboard.type("78");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("rh-year-hint")).toContainText("A Hebrew year");
  await expect(page.getByTestId("rh-out")).toContainText("(Julian calendar)");
});

test("Lesson 9 can be completed by taps alone", async ({ page }) => {
  const seen = await playByTaps(page, "09-birkat-hachamah");
  expect(seen.map((s) => s.step)).toEqual(["fourth", "wheel", "gemara", "mornings", "gap", "days", "rain", "slow"]);
  expect(seen.find((s) => s.step === "wheel")!.panels).toContain("week-wheel");
});

test("Lesson 9: 28 years bring the tekufah home after 35 days, and the mornings are 8 April", async ({ page }) => {
  await page.goto("/learn/09-birkat-hachamah?lang=en#wheel");
  await waiting(page);
  await page.getByTestId("lesson-press").click();
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("wheel-days")).toHaveText("35", { timeout: 15_000 });
  await page.goto("/learn/09-birkat-hachamah?lang=en#mornings");
  await waiting(page);
  for (let i = 0; i < 3; i++) await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("clock-date")).toContainText("2037-04-08");
});

test("Lesson 10 can be completed by taps alone", async ({ page }) => {
  const seen = await playByTaps(page, "10-long-view");
  expect(seen.map((s) => s.step)).toEqual(["rulers", "pesach", "pole", "molad", "proof", "statement", "pullback"]);
  expect(seen.find((s) => s.step === "pole")!.panels).toContain("pole-circle");
});

test("Lesson 10: Pesach drifts later over 3,000 years; the pole's circle names Vega; the ladder is there to climb", async ({ page }) => {
  await page.goto("/learn/10-long-view?lang=en#pesach");
  await waiting(page);
  await page.getByTestId("lesson-press").click();
  await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("pesach-range")).toHaveAttribute("data-range", "04-09/05-08");
  await page.goto("/learn/10-long-view?lang=en#pole");
  await waiting(page);
  for (let i = 0; i < 3; i++) await page.getByTestId("lesson-press").click();
  await expect(page.getByTestId("pole-year")).toHaveText("13594", { timeout: 15_000 });
  await page.goto("/learn/10-long-view?lang=en#pullback");
  await waiting(page);
  await expect(page.getByTestId("ladder")).toBeVisible();
});

test("STORYBOARDS 7.5: Lesson 10's end offers its three Journeys, Lesson 7's the calendar anywhere, Lesson 8's none", async ({ page }) => {
  await page.goto("/learn/10-long-view?lang=en#pullback");
  await waiting(page);
  await page.getByTestId("lesson-next").click();
  await expect(page.getByTestId("lesson-done")).toBeVisible();
  for (const j of ["j5-orion", "j6-milky-way", "j7-galaxies-hide"]) await expect(page.getByTestId(`lesson-offer-${j}`)).toBeVisible();
  await page.goto("/learn/08-fixed-calendar?lang=en#yours");
  await waiting(page);
  await page.getByTestId("lesson-next").click();
  await expect(page.getByTestId("lesson-done")).toBeVisible();
  await expect(page.locator("[data-testid^=lesson-offer-]")).toHaveCount(0);
  await page.goto("/learn/07-leap-year?lang=en#day");
  await waiting(page);
  await page.getByTestId("lesson-next").click();
  await page.getByTestId("lesson-offer-calendar-anywhere").click();
  await expect(page.getByTestId("calendar")).toBeVisible();
});

// PHASE4-AUDIT S7: each lesson of Phase 4 runs through in Hebrew, right to left, by taps alone.
for (const id of ["04-witnesses", "05-sun-year", "06-moon-year", "07-leap-year", "08-fixed-calendar", "09-birkat-hachamah", "10-long-view"]) {
  test(`${id} can be completed by taps alone in Hebrew`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const seen = await playByTaps(page, id, "he");
    expect(seen.length).toBeGreaterThan(3);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    expect(errors).toEqual([]);
  });
}

// PHASE4-AUDIT R4: with two tags showing, the units, Credits and language buttons stay on one row.
test("the top bar keeps its buttons on one row when two tags show", async ({ page }) => {
  for (const at of ["06-moon-year?lang=en#ribbon", "06-moon-year?lang=he#ribbon", "07-leap-year?lang=en#designer"]) {
    await page.goto(`/learn/${at}`);
    await waiting(page);
    const y = async (id: string) => (await page.getByTestId(id).boundingBox())!.y;
    const lang = await y("lang-switch");
    expect(Math.abs((await y("units-switch")) - lang)).toBeLessThan(4);
    expect(Math.abs((await y("credits-open")) - lang)).toBeLessThan(4);
  }
});

test("Phase 4b: Lesson 10's pull-back winds the calendar ribbon round the Earth's orbit, a Model with its key", async ({ page }) => {
  await page.goto("/learn/10-long-view?lang=en#pullback");
  await waiting(page);
  const text = (id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[\u2066-\u2069]/g, ""));
  await expect(page.getByTestId("overlay-orbit-ribbon-key")).toBeVisible();
  expect(await text("overlay-orbit-ribbon-key")).toContain("19 years and 235 months");
  expect(await text("ribbon-nisan")).toContain("between 7 days before and 20 days after the spring equinox");
  expect(await text("ribbon-added")).toContain("the 7 leap years");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("a calendar ribbon round the orbit");
});

test("Phase 4b: the ribbon's key in Hebrew", async ({ page }) => {
  await page.goto("/learn/10-long-view?lang=he#pullback");
  await waiting(page);
  await expect(page.getByTestId("overlay-orbit-ribbon-key").locator("h3")).toHaveText("הלוח סביב המסלול");
});

test("PHASE4B-AUDIT R3: from 1.5 AU up the ribbon is drawn round the orbit, Nisan's gold among it", async ({ page, isMobile }) => {
  test.skip(isMobile, "the same picture; desktop is enough");
  await page.goto("/learn/10-long-view?lang=en#pullback");
  await waiting(page);
  await page.getByTestId("ladder").evaluate((el) => el.classList.add("ladder-open"));
  await page.getByTestId("rung-au").click();
  await expect.poll(async () => Number(await page.getByTestId("ladder-view").getAttribute("data-power")), { timeout: 20_000 }).toBeGreaterThan(11);
  await page.addStyleTag({ content: ".topbar, .bottom, .labels, [data-label], .hud, .ladder, .learn { visibility: hidden !important; }" });
  await page.waitForTimeout(1500);
  const png = await page.locator("canvas").first().screenshot();
  const count = (b64: string) =>
    page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      let gold = 0;
      let blue = 0;
      for (let i = 0; i < d.length; i += 4) {
        const [r, gr, b] = [d[i]!, d[i + 1]!, d[i + 2]!];
        // Nisan's colour, #ffd36e, drawn over black at most at full strength.
        if (r > 120 && gr / r > 0.62 && gr / r < 0.82 && b / r > 0.38 && b / r < 0.62) gold++;
        if (b > 120 && b > r + 30 && gr > r) blue++;
      }
      return { gold, blue };
    }, b64);
  const shown = await count(png.toString("base64"));
  expect(shown.gold, "Nisan's bands").toBeGreaterThan(100);
  expect(shown.blue, "the other months").toBeGreaterThan(1000);
});
