import { expect, test, type Page } from "@playwright/test";

// Phase 4b (U2-AUDIT O1): what Journeys 1–3 lacked against JOURNEYS 6.

async function waiting(page: Page) {
  await expect(page.getByTestId("learn")).toHaveAttribute("data-phase", "waiting", { timeout: 20_000 });
}
const seconds = async (page: Page) => {
  const [m, s] = ((await page.getByTestId("beam-time").textContent()) ?? "0:0").split(":").map(Number);
  return m! * 60 + s!;
};

test("Journey 1: the beam leaves the Sun, its stopwatch runs at the pace chosen, and it crosses Mercury's road, then Venus's", async ({ page }) => {
  await page.goto("/journey/j1-beam?lang=en#ride");
  await waiting(page);
  await expect(page.getByTestId("overlay-beam-stopwatch")).toBeVisible();
  await expect(page.locator("canvas").first()).toHaveAttribute("data-beam", "1");
  // Real time: the stopwatch moves about a second a second.
  const a = await seconds(page);
  await page.waitForTimeout(2000);
  const b = await seconds(page);
  expect(b - a).toBeGreaterThan(1);
  expect(b - a).toBeLessThan(4);
  await expect(page.getByTestId("beam-mark-Mercury")).toHaveAttribute("data-passed", "false");
  // Sixty times faster: Mercury's road at 3.07 minutes comes within a few seconds.
  await page.getByTestId("beam-pace-fast").click();
  await expect(page.getByTestId("beam-mark-Mercury")).toHaveAttribute("data-passed", "true", { timeout: 15_000 });
  await expect(page.getByTestId("beam-mark-Venus")).toHaveAttribute("data-passed", "true", { timeout: 15_000 });
  await expect(page.getByTestId("beam-landed")).toBeVisible({ timeout: 15_000 });
  // PHASE4B-AUDIT S3: the stopwatch stops at the landing, at the light's 8:19 from the Sun.
  await expect(page.getByTestId("beam-time")).toHaveText(/^8:1[89]\.\d$/);
  const stopped = await page.getByTestId("beam-time").textContent();
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("beam-time")).toHaveText(stopped!);
  // Landed means at sunset on the hilltop's day, 4 October 2021.
  await expect(page.getByTestId("clock-date")).toContainText("2021-10-04");
});

test("Journey 1 in Hebrew: the stopwatch reads left to right", async ({ page }) => {
  await page.goto("/journey/j1-beam?lang=he#ride");
  await waiting(page);
  await expect(page.getByTestId("beam-time")).toHaveAttribute("dir", "ltr");
  await expect(page.getByTestId("beam-pace-fast")).toHaveText("פי 60 מהר יותר");
});

const pct = async (page: Page, id: string) => Number(((await page.getByTestId(id).textContent()) ?? "").replace(/[^\d.]/g, ""));

test("Journey 2: the two pictures add up to a whole and change together a day on and a day back", async ({ page }) => {
  await page.goto("/journey/j2-molad-moon?lang=en#whole");
  await waiting(page);
  await expect(page.getByTestId("overlay-two-pictures")).toBeVisible();
  // At the molad of Tishrei 5787 (the beat's checks): Earth 99.47 %, Moon 0.53 %.
  expect(await pct(page, "two-earth")).toBeCloseTo(99.47, 1);
  expect(await pct(page, "two-moon")).toBeCloseTo(0.53, 1);
  const date = await page.getByTestId("clock-date").textContent();
  for (let i = 0; i < 3; i++) await page.getByTestId("two-on").click();
  await expect(page.getByTestId("clock-date")).not.toHaveText(date!);
  const earth = await pct(page, "two-earth");
  const moon = await pct(page, "two-moon");
  expect(moon).toBeGreaterThan(5);
  expect(earth).toBeLessThan(95);
  expect(earth + moon).toBeGreaterThan(99);
  expect(earth + moon).toBeLessThan(101);
  for (let i = 0; i < 3; i++) await page.getByTestId("two-back").click();
  await expect(page.getByTestId("clock-date")).toHaveText(date!);
});

test("Journey 2: the light meter reads the full Earth's light against a full Moon's at home; the eclipse beat draws the shadow cones", async ({ page }) => {
  await page.goto("/journey/j2-molad-moon?lang=en#light");
  await waiting(page);
  await expect(page.getByTestId("overlay-two-pictures")).toHaveCount(0);
  await expect(page.getByTestId("overlay-light-meter")).toBeVisible();
  const ratio = await pct(page, "meter-ratio");
  expect(ratio).toBeGreaterThan(30);
  expect(ratio).toBeLessThan(60);
  await page.goto("/journey/j2-molad-moon?lang=en#eclipses");
  await waiting(page);
  await expect(page.getByTestId("overlay-light-meter")).toHaveCount(0);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-cones", "1");
});

test("Journey 2 in Hebrew: the two pictures and the light meter", async ({ page }) => {
  await page.goto("/journey/j2-molad-moon?lang=he#whole");
  await waiting(page);
  await expect(page.getByTestId("overlay-two-pictures").locator("h3")).toHaveText("שתי תמונות");
  await expect(page.getByTestId("two-on")).toHaveText("יום קדימה");
});

test("Journey 3: the lap counter ticks four laps of Io and two of Europa for one of Ganymede", async ({ page }) => {
  await page.goto("/journey/j3-grand-tour?lang=en#jupiter");
  await waiting(page);
  await expect(page.getByTestId("overlay-lap-counter")).toBeVisible();
  await page.getByTestId("laps-reset").click();
  await expect(page.getByTestId("laps-Ganymede")).toHaveAttribute("data-laps", "1", { timeout: 30_000 });
  const io = Number(await page.getByTestId("laps-Io").getAttribute("data-laps"));
  const eu = Number(await page.getByTestId("laps-Europa").getAttribute("data-laps"));
  expect(io).toBe(4);
  expect(eu).toBe(2);
});

test("Journey 3: after the guess at Neptune the beat goes on to Pluto, with Charon hanging in its sky", async ({ page, isMobile }) => {
  await page.goto("/journey/j3-grand-tour?lang=en#neptune");
  await waiting(page);
  await expect(page.getByTestId("lesson-after-choice")).toHaveCount(0);
  await page.getByTestId("lesson-choice-moons").click();
  await expect(page.getByTestId("lesson-reveal")).toBeVisible();
  await expect(page.getByTestId("lesson-after-choice")).toContainText("Pluto");
  if (!isMobile) await expect(page.locator('[data-label="Charon"]')).toBeVisible({ timeout: 15_000 });
  // Still the same beat: Next goes home.
  await page.getByTestId("lesson-next").click();
  await expect(page.getByTestId("learn")).toHaveAttribute("data-step", "home", { timeout: 20_000 });
});

test("PHASE4B-AUDIT S1: Journey 3's lap counter starts at zero when the beat is opened by a link or a reload", async ({ page }) => {
  for (const open of ["link", "reload"]) {
    if (open === "link") await page.goto("/journey/j3-grand-tour?lang=en#jupiter");
    else await page.reload();
    await waiting(page);
    await expect(page.getByTestId("overlay-lap-counter")).toBeVisible();
    for (const id of ["Io", "Europa", "Ganymede"]) expect(Number(await page.getByTestId(`laps-${id}`).getAttribute("data-laps"))).toBeLessThan(5);
    await expect(page.getByTestId("laps-Ganymede")).toHaveAttribute("data-laps", "1", { timeout: 30_000 });
    expect(Number(await page.getByTestId("laps-Io").getAttribute("data-laps"))).toBe(4);
  }
});
