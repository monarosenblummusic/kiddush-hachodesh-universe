import { expect, test, type Page } from "@playwright/test";

// U5 (docs/U5-PLAN.md section 4): Journey 8 "Rocks and ice" is listed with the Journeys, can be finished by taps
// alone, and its beats bring out the asteroids, the belt panel, the comets and the Perseids' stream, each tagged.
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

test("Journey 8 is listed after Journey 7 and can be finished by taps alone, ending on the hilltop", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/learn?lang=en");
  const list = page.getByRole("region", { name: "Journeys" });
  await expect(list.getByTestId("lesson-open-j8-rocks-ice")).toContainText("Journey 8");
  await list.getByTestId("lesson-open-j8-rocks-ice").click();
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
  expect(seen).toEqual(["hill", "belt", "gaps", "trojans", "far", "near", "stream", "home"]);
});

test("the gaps beat shows the belt and its panel with the chart", async ({ page }) => {
  await page.goto("/journey/j8-rocks-ice?lang=en#gaps");
  await waiting(page);
  await expect(page.getByTestId("belt-panel")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("belt-gaps").locator("[data-testid=gap-3-1]")).toBeVisible();
  expect(await honesty(page)).toContain("Asteroids: orbits from JPL's elements");
});

test("near the Sun in 1986, Halley's tails are drawn and tagged an Illustration", async ({ page }) => {
  await page.goto("/journey/j8-rocks-ice?lang=en#near");
  await waiting(page);
  await expect.poll(() => honesty(page), { timeout: 15_000 }).toContain("Comet tails: drawn to show their direction");
});

test("the stream beat draws the Perseids' stream, tagged, in Hebrew too", async ({ page }) => {
  await page.goto("/journey/j8-rocks-ice?lang=he#stream");
  await waiting(page);
  await expect(page.getByTestId("learn")).toContainText("סוויפט–טאטל");
  await expect.poll(() => honesty(page), { timeout: 15_000 }).toContain("זרם הפרסאידים");
});

// U5 audit B3: the Trojans beat speaks of Jupiter and two swarms; all three are on screen, clear of the lesson panel.
test("the Trojans beat shows Jupiter, Hektor's swarm and Patroclus's swarm clear of the panel", async ({ page }) => {
  await page.goto("/journey/j8-rocks-ice?lang=en#trojans");
  await waiting(page);
  const vp = page.viewportSize()!;
  await expect
    .poll(
      async () => {
        const panel = (await page.getByTestId("learn").boundingBox())!;
        const bad: string[] = [];
        for (const id of ["Jupiter", "ast.Hektor", "ast.Patroclus"]) {
          const l = page.locator(`[data-label="${id}"]`);
          const r = (await l.count()) ? await l.evaluate((el) => (getComputedStyle(el).display === "none" ? null : el.getBoundingClientRect().toJSON())) : null;
          if (!r) bad.push(`${id} not drawn`);
          else if (r.x < 0 || r.x > vp.width || r.y < 0 || r.y > vp.height) bad.push(`${id} off screen`);
          else if (r.x >= panel.x && r.x <= panel.x + panel.width && r.y >= panel.y && r.y <= panel.y + panel.height) bad.push(`${id} under the panel`);
        }
        return bad.join("; ");
      },
      { timeout: 20_000 },
    )
    .toBe("");
  expect(await honesty(page)).toContain("Jupiter");
});
