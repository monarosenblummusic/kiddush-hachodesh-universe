import { expect, test } from "@playwright/test";

// U6: Play the calendar. The panel opens from the switches row and from the Earth's "Months and years here".
const START = "/?jd=2461406.5&lang=en"; // 1 January 2027

async function open(page: import("@playwright/test").Page) {
  await page.goto(START);
  await page.getByTestId("play-open").click();
  await expect(page.getByTestId("play-panel")).toBeVisible();
  if ((await page.getByTestId("play-more").getAttribute("aria-expanded")) === "false") await page.getByTestId("play-more").click();
}

test("scene 1: starts at noon in Jerusalem; the guess is answered at one turn against the stars", async ({ page }) => {
  await open(page);
  await page.getByTestId("play-scene-1").click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-01-01");
  await expect(page.getByTestId("play-speed")).toHaveValue("hour");
  await page.getByTestId("play-guess-same").click();
  await expect(page.getByTestId("play-guessed")).toContainText("Over Jerusalem again");
  await page.getByTestId("play-speed").selectOption("day");
  await page.getByTestId("play-toggle").click();
  // Stop at each event: the first is the sunset, then the turn.
  await expect(page.getByTestId("play-now")).toContainText("Sunset in Jerusalem", { timeout: 15_000 });
  await expect(page.getByTestId("play-toggle")).toHaveText("Play");
  await expect(page.getByTestId("play-days")).toHaveText(/1/);
  await page.getByTestId("play-toggle").click();
  await expect(page.getByTestId("play-now")).toContainText("one turn of the Earth against the stars", { timeout: 15_000 });
  await expect(page.getByTestId("play-answer")).toContainText("23 hours 56 minutes");
  await page.getByTestId("play-toggle").click();
  await expect(page.getByTestId("play-now")).toContainText("noon", { timeout: 15_000 });
});

test("scene 2: the Moon reaches the star line before the new Moon; real months beside the molad", async ({ page }) => {
  await open(page);
  await page.getByTestId("play-scene-2").click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-01-07");
  await expect(page.getByTestId("play-month-strip").locator("li")).toHaveCount(12);
  await expect(page.getByTestId("play-month-strip")).toContainText("793 chalakim");
  await page.getByTestId("play-guess-yes").click();
  await page.getByTestId("play-stop").uncheck();
  await page.getByTestId("play-speed").selectOption("week");
  await page.getByTestId("play-toggle").click();
  await expect(page.getByTestId("play-answer")).toContainText("27.3 days", { timeout: 20_000 });
  await expect(page.getByTestId("play-months")).not.toHaveText(/^\D*0\D*$/, { timeout: 20_000 });
});

test("scene 4: nineteen rows, seven of thirteen months, from packages/calendar", async ({ page }) => {
  await open(page);
  await page.getByTestId("play-scene-4").click();
  await page.getByTestId("play-guess-eleven").click();
  for (let i = 0; i < 19; i++) await page.getByTestId("play-next-year").click();
  await expect(page.getByTestId("play-rows").locator("li")).toHaveCount(19);
  await expect(page.getByTestId("play-rows").locator('li[data-leap="1"]')).toHaveCount(7);
  await expect(page.getByTestId("play-rows").locator("li").first()).toContainText("Year 1 (5777)");
  await expect(page.getByTestId("play-answer")).toContainText("about 11 days");
  await expect(page.getByTestId("play-pesach")).toContainText("15 Nisan 5795");
  await expect(page.getByTestId("play-cycle")).toContainText("The Rambam's calculation");
});

test("scene 5: the planets' laps; Mercury finishes first", async ({ page }) => {
  await open(page);
  await page.getByTestId("play-scene-5").click();
  await page.getByTestId("play-guess-mercury").click();
  await page.getByTestId("play-speed").selectOption("year");
  await page.getByTestId("play-toggle").click();
  await expect(page.getByTestId("play-laps-Mercury")).not.toHaveText(/^\D*0\D*$/, { timeout: 20_000 });
  await expect(page.getByTestId("play-answer")).toContainText("88 days");
  await expect(page.getByTestId("play-laps-Neptune")).toHaveText(/0/);
});

test("opens from its button (the switches row; the HUD on a phone), and in Hebrew", async ({ page }) => {
  await page.goto("/?jd=2461406.5&lang=he");
  await page.getByTestId("play-open").click();
  await expect(page.getByTestId("play-panel")).toContainText("הלוח בתנועה");
  await page.getByTestId("play-close").click();
  await expect(page.getByTestId("play-panel")).toHaveCount(0);
});

test("opens from the Earth's Months and years here (U6-AUDIT S5)", async ({ page }) => {
  await page.goto("/?jd=2461383.5&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&lang=en");
  await page.getByTestId("hud-calendar").click();
  await page.getByTestId("cal-play").click();
  await expect(page.getByTestId("calendar")).toHaveCount(0);
  await expect(page.getByTestId("play-panel")).toBeVisible();
});

test("with no scene chosen, Stop at each event stops at the next sunset (U6-AUDIT S4); scene 5 has nothing to stop at", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("play-stop")).toBeChecked();
  await page.getByTestId("play-speed").selectOption("day");
  await page.getByTestId("play-toggle").click();
  await expect(page.getByTestId("play-now")).toContainText("Sunset in Jerusalem", { timeout: 15_000 });
  await expect(page.getByTestId("play-toggle")).toHaveText("Play");
  await page.getByTestId("play-scene-5").click();
  await expect(page.getByTestId("play-stop")).toBeDisabled();
});

test("is not offered in the Calculator", async ({ page }) => {
  await page.goto("/?mode=calculator&hd=4938-2-2&lang=en");
  await expect(page.getByTestId("play-open")).toHaveCount(0);
  await expect(page.getByTestId("play-panel")).toHaveCount(0);
});
