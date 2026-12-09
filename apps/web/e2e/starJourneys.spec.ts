import { expect, test, type Page } from "@playwright/test";

// U3 item 8 (JOURNEYS 6, Journeys 4 and 5): out among the stars and back, by taps alone; a place among the stars
// reads as one in the HUD; a tap on the star a beat asks for is its goal; deep time comes and goes with its beat.

const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const step = (page: Page) => page.getByTestId("learn").getAttribute("data-step");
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

test("Journeys 4 and 5 are listed with the others", async ({ page }) => {
  await page.goto("/learn?lang=en");
  const list = page.getByRole("region", { name: "Journeys" });
  await expect(list.getByTestId("lesson-open-j4-sun-as-star")).toContainText("Journey 4");
  await expect(list.getByTestId("lesson-open-j5-orion")).toContainText("Journey 5");
});

for (const [id, beats] of [
  ["j4-sun-as-star", 9],
  ["j5-orion", 7],
] as const) {
  test(`${id} can be finished by taps alone, every beat in order, ending on the hilltop`, async ({ page }) => {
    test.setTimeout(240_000);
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
  });
}

test("Journey 4 at Alpha Centauri: the HUD says how far from the star; a tap on the Sun in the middle of the view meets the goal", async ({ page, isMobile }) => {
  test.skip(isMobile, "on a phone the panel takes the lower part of the screen");
  test.setTimeout(90_000);
  await page.goto("/journey/j4-sun-as-star?lang=en#acen");
  await waiting(page);
  await expect.poll(() => plain(page, "hud-where"), { timeout: 20_000 }).toMatch(/^\d{3}(\.\d)? AU from Rigil Kentaurus$/);
  const box = (await page.getByTestId("sky").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId("tapmenu")).toHaveCount(0);
  // Found: the step's goal is met and it moves on to Sirius.
  await expect(page.getByTestId("learn")).toHaveAttribute("data-step", "turn", { timeout: 20_000 });
});

test("Journey 5: 500 light-years to the side, the HUD names the distance from the Sun; the deep-time beat is a Model, and leaving puts today back", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/journey/j5-orion?lang=en#gone");
  await waiting(page);
  await expect.poll(() => plain(page, "hud-where"), { timeout: 20_000 }).toMatch(/^500 light-years from the Sun, toward /);
  await page.goto("/journey/j5-orion?lang=en#deep");
  await waiting(page);
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText(/Model:[^\n]*deep time/);
  await page.getByTestId("honesty-tag").click();
  await page.getByTestId("lesson-exit").click();
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).not.toContainText(/deep time/);
});

// Fable's U3 re-audit, R5: from "acen" to "turn" (two beats at one place) the view swung out about five light-years
// and back. The tap alternative of "find the Sun" flew home to face it; out among the stars it now turns in place.
test("Journey 4 at Alpha Centauri: Show me turns in place to the Sun, and on to Sirius, never leaving the star", async ({ page, isMobile }) => {
  test.skip(isMobile, "one view is enough: the move is the same");
  test.setTimeout(90_000);
  await page.goto("/journey/j4-sun-as-star?lang=en#acen");
  await waiting(page);
  await expect.poll(() => plain(page, "hud-where"), { timeout: 20_000 }).toMatch(/^\d{3}(\.\d)? AU from Rigil Kentaurus$/);
  await page.getByTestId("lesson-alt").click();
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    seen.add(await plain(page, "hud-where"));
    await page.waitForTimeout(250);
  }
  await expect(page.getByTestId("learn")).toHaveAttribute("data-step", "turn");
  expect([...seen].filter((s) => !/AU from Rigil Kentaurus$/.test(s))).toEqual([]);
});
