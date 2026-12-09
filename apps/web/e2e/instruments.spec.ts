import { expect, test, type Page } from "@playwright/test";

// U2 item 9 (ARCHITECTURE 6.3, JOURNEYS 2.2–2.4): the instruments and the rest of the tap menu.
const J = "jd=2461383.5";
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

async function tapBody(page: Page, id: string) {
  const label = page.locator(`[data-label="${id}"]`);
  await expect(label).toBeVisible({ timeout: 10_000 });
  const t = await label.evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t)!;
  const box = (await page.locator(".labels").boundingBox())!;
  const x = box.x + Number(m[1]);
  const y = box.y + Number(m[2]);
  // What the tap lands on, named in the failure message (a tap that lands on a panel is not a tap on the sky).
  const hit = await page.evaluate(([px, py]) => {
    const el = document.elementFromPoint(px!, py!);
    return el ? `${el.tagName.toLowerCase()}.${String(el.className)}[${el.getAttribute("data-testid") ?? ""}]` : "nothing";
  }, [x, y]);
  await page.mouse.click(x, y);
  await expect(page.getByTestId("tapmenu").getByRole("heading"), `the tap at ${Math.round(x)},${Math.round(y)} landed on ${hit}`).toHaveText(id);
}

test("at most five actions show; More shows the rest (JOURNEYS 2.4)", async ({ page }) => {
  await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
  await tapBody(page, "Earth");
  const actions = page.getByTestId("tapmenu").locator(".actions button");
  await expect(actions).toHaveCount(6);
  await page.getByTestId("action-more").click();
  await expect(actions).toHaveText(["Fly to", "Orbit", "Look from here", "Land here", "Ride along", "Measure from here", "Trail", "Card", "Months and years here"]);
});

test("the card gives the facts of the thing, each with its tag", async ({ page }) => {
  await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
  await tapBody(page, "Earth");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-card").click();
  expect(await plain(page, "card-radius")).toMatch(/6,371 km \(Real data\)/);
  await expect(page.getByTestId("card-fromSun")).toContainText("AU");
});

test("Measure from here, then a second thing: the ruler reads the angle and the distance", async ({ page }) => {
  await page.goto(`/?${J}&focus=Moon&dist=1.5e9&lang=en`);
  await tapBody(page, "Moon");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-measure").click();
  await expect(page.getByTestId("ruler-reading")).toContainText("tap a second thing");
  await tapBody(page, "Earth");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-measure").click();
  expect(await plain(page, "ruler-reading")).toMatch(/^Moon – Earth: [\d.]+° apart on your sky · [\d,]+ km between them/);
  await page.getByTestId("ruler-clear").click();
  await expect(page.getByTestId("ruler-reading")).toBeHidden();
});

test("Trail draws a path and can be cleared; the shadow cones switch on and off", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/?${J}&focus=Moon&dist=1.5e9&lang=en`);
  await tapBody(page, "Earth");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-trail").click();
  await expect(page.getByTestId("trails-clear")).toBeVisible();
  await page.getByTestId("cones").check();
  await page.waitForTimeout(500);
  await page.getByTestId("cones").uncheck();
  await page.getByTestId("trails-clear").click();
  await expect(page.getByTestId("trails-clear")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Ride along goes to the body and stays with it", async ({ page }) => {
  await page.goto(`/?${J}&focus=Moon&dist=1.5e9&lang=en`);
  await tapBody(page, "Earth");
  await page.getByTestId("action-rideAlong").click();
  await expect(page.getByTestId("hud-where")).toContainText("Earth", { timeout: 20_000 });
});

test("U2-A16: Measure from here on a point in empty space starts the ruler there", async ({ page }) => {
  await page.goto(`/?${J}&focus=Earth&dist=1e8&lang=en`);
  await expect(page.locator('[data-label="Earth"]')).toBeVisible({ timeout: 10_000 });
  const box = (await page.getByTestId("sky").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.6);
  await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText("Point in space");
  await page.getByTestId("action-measure").click();
  await expect(page.getByTestId("ruler-reading")).toContainText("tap a second thing");
  await tapBody(page, "Earth");
  await page.getByTestId("action-more").click();
  await page.getByTestId("action-measure").click();
  expect(await plain(page, "ruler-reading")).toMatch(/Earth: [\d.]+° apart on your sky · [\d,]+ km between them/);
});

test("the scale ladder's names, shown or faded, never catch a tap meant for the sky", async ({ page }) => {
  await page.goto(`/?${J}&focus=Moon&dist=1.5e9&lang=en`);
  const names = page.locator(".rung-name");
  await expect(names.first()).toBeAttached();
  for (const pe of await names.evaluateAll((els) => els.map((el) => getComputedStyle(el).pointerEvents))) expect(pe).toBe("none");
});
