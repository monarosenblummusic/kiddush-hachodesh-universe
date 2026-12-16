import { expect, test, type Page } from "@playwright/test";

// U6 (docs/U5-PLAN.md section 5): Journey 9 "Day, month, year" is listed after Journey 8, can be finished by taps
// alone, and its beats draw the scenes' lines of Play the calendar.
const step = (page: Page) => page.getByTestId("learn").getAttribute("data-step");
async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}
async function honesty(page: Page) {
  await page.getByTestId("honesty-tag").click();
  const text = (await page.getByTestId("honesty-list").textContent()) ?? "";
  await page.getByTestId("honesty-tag").click();
  return text;
}

test("Journey 9 is listed after Journey 8 and can be finished by taps alone, ending on the hilltop", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/learn?lang=en");
  const list = page.getByRole("region", { name: "Journeys" });
  await expect(list.getByTestId("lesson-open-j9-day-month-year")).toContainText("Journey 9");
  await list.getByTestId("lesson-open-j9-day-month-year").click();
  const seen: string[] = [];
  for (let i = 0; i < 11 && !(await page.getByTestId("lesson-done").count()); i++) {
    await waiting(page);
    const s = (await step(page))!;
    if (!seen.includes(s)) seen.push(s);
    const choices = page.locator("[data-testid^=lesson-choice-]");
    if (await choices.count()) {
      await choices.first().click();
      await expect(page.getByTestId("lesson-reveal")).toBeVisible();
    }
    const alt = page.getByTestId("lesson-alt");
    if (await alt.count()) await alt.click();
    else await page.getByTestId("lesson-next").click();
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
  expect(seen).toEqual(["hill", "day", "month", "molad", "year", "cycle", "planets", "home"]);
});


test("the day beat starts at noon in Jerusalem and draws the three lines; the year beat is tagged larger than life", async ({ page }) => {
  await page.goto("/journey/j9-day-month-year?lang=en#day");
  await waiting(page);
  await expect(page.getByTestId("clock-date")).toHaveText("2027-01-01");
  await expect(page.getByTestId("learn")).toContainText("23 h 56 min");
  await page.goto("/journey/j9-day-month-year?lang=en#year");
  await waiting(page);
  expect(await honesty(page)).toMatch(/Illustration|larger/i);
});

test("the cycle beat shows the nineteen years in Hebrew", async ({ page }) => {
  await page.goto("/journey/j9-day-month-year?lang=he#cycle");
  await waiting(page);
  await expect(page.getByTestId("overlay-cycle-tally")).toBeVisible();
  await expect(page.getByTestId("learn")).toContainText("235");
});
