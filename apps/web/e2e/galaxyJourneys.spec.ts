import { expect, test, type Page } from "@playwright/test";

// U4 step 8 (JOURNEYS 6, Journeys 6 and 7): out of the Galaxy and back, by taps alone; the marks each beat draws;
// the beats built from measurements made inside the disc say Model; the stripe is left empty and named.

const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const step = (page: Page) => page.getByTestId("learn").getAttribute("data-step");
const canvas = (page: Page, key: string) => page.locator("canvas").first().getAttribute(key);
const milkyWay = async (page: Page) => Number(((await canvas(page, "data-milky-way")) ?? "0").split(" ")[0]);
const galaxies = async (page: Page) => Number((await canvas(page, "data-galaxies")) ?? "0");
async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 30_000 });
}
async function doStep(page: Page) {
  const choices = page.locator("[data-testid^=lesson-choice-]");
  if (await choices.count()) {
    await choices.first().click();
    await expect(page.getByTestId("lesson-reveal")).toBeVisible();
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

test("Journeys 6 and 7 are listed with the others", async ({ page }) => {
  await page.goto("/learn?lang=en");
  const list = page.getByRole("region", { name: "Journeys" });
  await expect(list.getByTestId("lesson-open-j6-milky-way")).toContainText("Journey 6");
  await expect(list.getByTestId("lesson-open-j7-galaxies-hide")).toContainText("Journey 7");
});

for (const [id, beats] of [
  ["j6-milky-way", 8],
  ["j7-galaxies-hide", 8],
] as const) {
  test(`${id} can be finished by taps alone, every beat in order, ending on the hilltop`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("/learn?lang=en");
    await page.getByTestId(`lesson-open-${id}`).click();
    const seen: string[] = [];
    for (let i = 0; i < beats + 3 && !(await page.getByTestId("lesson-done").count()); i++) {
      await waiting(page);
      const s = (await step(page))!;
      if (!seen.includes(s)) seen.push(s);
      await expect(page).toHaveURL(new RegExp(`/journey/${id}(\\?lang=en)?#${s}$`));
      await doStep(page);
      await page.waitForFunction(
        (prev) => {
          const el = document.querySelector("[data-testid=learn]");
          return !el || el.getAttribute("data-step") !== prev || document.querySelector("[data-testid=lesson-done]") !== null;
        },
        s,
        { timeout: 30_000 },
      );
    }
    await expect(page.getByTestId("lesson-done")).toBeVisible();
    expect(seen).toHaveLength(beats);
    await expect.poll(() => plain(page, "hud-where")).toMatch(/^On Earth/);
    expect(errors).toEqual([]);
  });
}

test("Journey 6: the bubble round home, then the centre and the bubble together, each mark drawn", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j6-milky-way?lang=en#bubble");
  await waiting(page);
  await expect.poll(() => canvas(page, "data-galaxy-marks"), { timeout: 20_000 }).toBe("bubble");
  await expect(page.locator("[data-label='zone.eyeBubble']")).toBeVisible();
  await expect.poll(() => plain(page, "hud-where"), { timeout: 20_000 }).toMatch(/light-years from the Sun/);
  await page.getByTestId("lesson-next").click();
  await waiting(page);
  await expect.poll(() => canvas(page, "data-galaxy-marks"), { timeout: 20_000 }).toBe("centre bubble");
  await expect(page.locator("[data-label='zone.galacticCentre']")).toBeVisible();
  await expect.poll(() => milkyWay(page), { timeout: 20_000 }).toBeGreaterThan(1000);
});

test("Journey 6: the Sun passes the centre on 19 December 2026; stopping there meets the goal", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j6-milky-way?lang=en#sun");
  await waiting(page);
  await expect.poll(() => canvas(page, "data-galaxy-marks"), { timeout: 20_000 }).toContain("centre");
  await page.getByTestId("lesson-alt").click();
  await expect(page.getByTestId("learn")).toHaveAttribute("data-step", "date", { timeout: 20_000 });
  await expect(page.getByTestId("lesson-say")).toContainText("19 December at 03:15 UT, 9 Tevet 5787");
});

test("Journey 6: from above the disc the tag says Model; with the dial at its end, deep time makes it Illustration (U4-A7)", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j6-milky-way?lang=en#above");
  await waiting(page);
  await expect.poll(() => milkyWay(page), { timeout: 20_000 }).toBeGreaterThan(1000);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-milky-way", /home$/);
  await expect(page.getByTestId("honesty-tag")).toContainText("Model");
  // The engine, not the script, says what the tag is: stars carried 200,000 years along straight lines are an
  // Illustration (SPEC-SKY, STAR_MOTION_MODEL_YEARS), the weakest item on screen.
  await page.goto("/journey/j6-milky-way?lang=en#lap");
  await waiting(page);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-milky-way", /home$/);
  await expect(page.getByTestId("honesty-tag")).toContainText("Illustration");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText(/Illustration:[^\n]*deep time/);
  await expect(page.getByTestId("honesty-list")).toContainText(/Model:[^\n]*Milky Way/);
});

test("Journey 7: out past the Galaxy with its glow off, only galaxies; home with it on, the band lies on the stripe", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j7-galaxies-hide?lang=en#out");
  await waiting(page);
  await expect.poll(() => galaxies(page), { timeout: 30_000 }).toBeGreaterThan(5000);
  expect(await milkyWay(page)).toBe(0);
  await page.locator("[data-testid^=lesson-choice-]").first().click();
  await expect(page.getByTestId("lesson-reveal")).toContainText("2,927");
  await page.getByTestId("lesson-next").click();
  await expect(page.getByTestId("learn")).toHaveAttribute("data-step", "us", { timeout: 20_000 });
  await waiting(page);
  await expect.poll(() => milkyWay(page), { timeout: 20_000 }).toBeGreaterThan(1000);
  await expect.poll(() => galaxies(page), { timeout: 20_000 }).toBeGreaterThan(1000);
});

test("Journey 7: the stripe close up is left empty and named Not mapped here", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j7-galaxies-hide?lang=en#stripe");
  await waiting(page);
  await expect.poll(() => galaxies(page), { timeout: 30_000 }).toBeGreaterThan(1000);
  await expect(page.locator("[data-label^='zone.notMapped']").filter({ visible: true }).first()).toContainText("Not mapped here");
});

test("Journey 7's last beat: the horizon, the Sun's road, the Moon's road and the Milky Way's middle, at evening on the hilltop", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j7-galaxies-hide?lang=en#home");
  await waiting(page);
  await expect.poll(() => canvas(page, "data-galaxy-marks"), { timeout: 20_000 }).toBe("equator");
  await expect.poll(() => plain(page, "hud-where")).toMatch(/^On Earth/);
});
