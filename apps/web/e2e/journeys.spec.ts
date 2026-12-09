import { expect, test, type Page } from "@playwright/test";

// U2 item 10 (JOURNEYS 6, ARCHITECTURE 12.5): Journeys 1–3 are listed apart from the lessons, live at /journey/<id>,
// stand the learner on other worlds, and can be finished by taps alone.

const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[\u2066-\u2069]/g, ""));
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


test("the Journeys are listed under their own heading", async ({ page }) => {
  await page.goto("/learn?lang=en");
  const list = page.getByRole("region", { name: "Journeys" });
  await expect(list.getByRole("heading", { name: "Journeys" })).toBeVisible();
  await expect(list.getByTestId("lesson-open-j1-beam")).toContainText("Journey 1");
  await expect(list.getByTestId("lesson-open-j3-grand-tour")).toContainText("Journey 3");
  await expect(list.getByTestId("lesson-open-01-month")).toHaveCount(0);
});

test("Journey 2 stands you on the Moon at the molad", async ({ page }) => {
  await page.goto("/journey/j2-molad-moon?lang=en#turn");
  await waiting(page);
  expect(await step(page)).toBe("turn");
  await expect.poll(() => plain(page, "hud-where")).toBe("On Moon, 0.00° N 0.00° E");
});

for (const [id, beats] of [
  ["j1-beam", 8],
  ["j2-molad-moon", 8],
  ["j3-grand-tour", 9],
] as const) {
  test(`${id} can be finished by taps alone, every beat in order, ending on the hilltop`, async ({ page }) => {
    test.setTimeout(180_000);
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
        { timeout: 20_000 },
      );
    }
    await expect(page.getByTestId("lesson-done")).toBeVisible();
    expect(seen).toHaveLength(beats);
    await expect.poll(() => plain(page, "hud-where")).not.toMatch(/^On (?!Earth)/);
  });
}

for (const lang of ["en", "he"] as const) {
  for (const [beat, body] of [
    ["mercury", "Sun"],
    ["mars", "Earth"],
    ["phobos", "Phobos"],
  ] as const) {
    test(`U2-AUDIT B3: Journey 3's ${beat} beat shows ${body}, clear of the panel (${lang})`, async ({ page, isMobile }) => {
      test.skip(isMobile, "on a phone the panel takes the lower part of the screen");
      await page.goto(`/journey/j3-grand-tour?lang=${lang}#${beat}`);
      await waiting(page);
      const label = page.locator(`[data-label="${body}"]`);
      await expect(label).toBeVisible({ timeout: 10_000 });
      const m = (await label.boundingBox())!;
      const p = (await page.getByTestId("learn").boundingBox())!;
      const apart = m.x + m.width < p.x || m.x > p.x + p.width || m.y > p.y + p.height || m.y + m.height < p.y;
      expect(apart).toBe(true);
    });
  }
}

test("U2-REAUDIT R2: Phobos is in view the moment the flight lands, and stays", async ({ page, isMobile }) => {
  test.skip(isMobile, "on a phone the panel takes the lower part of the screen");
  await page.goto("/journey/j3-grand-tour?lang=en#phobos");
  await waiting(page);
  const label = page.locator('[data-label="Phobos"]');
  await expect(label).toBeVisible({ timeout: 1_500 });
  await page.waitForTimeout(3_000);
  await expect(label).toBeVisible({ timeout: 500 });
});

test("U2-AUDIT S1: a Journey draws the gold Thread home; a lesson does not", async ({ page }) => {
  await page.goto("/journey/j2-molad-moon?lang=en#turn");
  await waiting(page);
  await expect(page.getByTestId("thread-end")).toBeVisible();
  await page.goto("/learn/01-month?lang=en#evenings");
  await waiting(page);
  await expect(page.getByTestId("thread-end")).toBeHidden();
});

test("U2-AUDIT S6: Journey 1's ride, beats 2 to 4, is tagged Illustration by the engine (JOURNEYS 6)", async ({ page }) => {
  for (const beat of ["ride", "inner", "arrive"]) {
    await page.goto(`/journey/j1-beam?lang=en#${beat}`);
    await waiting(page);
    await expect(page.getByTestId("honesty-tag"), beat).toContainText("Illustration");
  }
});
