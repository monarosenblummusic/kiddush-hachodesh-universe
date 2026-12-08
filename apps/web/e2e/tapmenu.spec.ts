import { expect, test, type Page } from "@playwright/test";

// JOURNEYS 2 and ARCHITECTURE 4.9: a tap opens the menu for what is under it. U1 builds Fly to, Orbit and
// Look from here (Earth sites), and Fly here for a point in empty space.
const OBSERVER = process.env.VITE_KHU_OBSERVER !== "rig"; // the default since the U1 gate
const J = "jd=2461383.5";

/** Where a body's label is anchored: the body's place on screen, in page pixels. */
async function screenOf(page: Page, id: string): Promise<{ x: number; y: number }> {
  const label = page.locator(`[data-label="${id}"]`);
  await expect(label).toBeVisible({ timeout: 10_000 });
  const t = await label.evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(t)!;
  const box = (await page.locator(".labels").boundingBox())!;
  return { x: box.x + Number(m[1]), y: box.y + Number(m[2]) };
}

test.describe("the tap menu", () => {
  test.skip(!OBSERVER, "the menu moves the Observer, so it opens only with the switch on observer (STATUS U1-A7)");

  test("a tap on the Earth offers Fly to, Orbit and Look from here; Esc closes it", async ({ page }) => {
    await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
    const p = await screenOf(page, "Earth");
    await page.mouse.click(p.x, p.y);
    const menu = page.getByTestId("tapmenu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("heading")).toHaveText("Earth");
    await expect(menu.getByRole("button")).toHaveText(["×", "Fly to", "Orbit", "Look from here"]);
    for (const b of await menu.locator(".actions button").all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  test("Look from here on the Earth stands you on the ground", async ({ page }) => {
    await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
    const p = await screenOf(page, "Earth");
    await page.mouse.click(p.x, p.y);
    await page.getByTestId("action-lookFrom").click();
    await expect(page.getByTestId("tapmenu")).toBeHidden();
    await expect(page).toHaveURL(/ctl=stand/, { timeout: 20_000 });
  });

  test("the Sun says why it has no Look from here", async ({ page }) => {
    await page.goto(`/?${J}&focus=Sun&dist=3e10&lang=en`);
    const p = await screenOf(page, "Sun");
    await page.mouse.click(p.x, p.y);
    await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText("Sun");
    const greyed = page.getByTestId("action-lookFrom");
    await expect(greyed).toHaveAttribute("aria-disabled", "true");
    // Greyed, not dead: pressing it says why (JOURNEYS 2.3). Playwright waits for aria-disabled to clear unless forced.
    await greyed.click({ force: true });
    await expect(page.getByRole("status")).toHaveText("The Sun has no ground. Try Orbit.");
    await expect(page.getByTestId("tapmenu")).toBeVisible();
  });

  test("a tap on empty space offers Fly here, and goes there", async ({ page }) => {
    await page.goto(`/?${J}&focus=Earth&dist=1e8&lang=en`);
    await screenOf(page, "Earth");
    const box = (await page.getByTestId("sky").boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.85, box.y + box.height * 0.6);
    const menu = page.getByTestId("tapmenu");
    await expect(menu.getByRole("heading")).toHaveText("Point in space");
    await expect(menu.locator(".actions button")).toHaveText(["Fly here"]);
    const dist = () => new URL(page.url()).searchParams.get("dist");
    await expect.poll(dist).not.toBeNull();
    const before = dist();
    await page.getByTestId("action-flyHere").click();
    await expect(menu).toBeHidden();
    // The eye ends at the point, so its distance from what it orbits changes.
    await expect.poll(dist, { timeout: 20_000 }).not.toBe(before);
  });

  test("B1: standing at a tapped site, Fly here keeps the sky alive past the 10 s sweep (U1-AUDIT)", async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/?${J}&focus=Earth&lang=en&v=2&ctl=stand&site=40,-74&look=250,20`);
    await expect(page.getByTestId("hud-where")).toContainText("74.00");
    const box = (await page.getByTestId("sky").boundingBox())!;
    // Tap the sky until the first frames are drawn and the menu opens.
    await expect(async () => {
      await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.3);
      await expect(page.getByTestId("action-flyHere")).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 20_000 });
    await page.getByTestId("action-flyHere").click();
    await expect(page.getByTestId("tapmenu")).toBeHidden();
    await expect(page).not.toHaveURL(/ctl=stand/, { timeout: 20_000 });
    // The site frame is swept once nobody has wanted it for 10 s; the sweep runs once a second.
    await page.waitForTimeout(13_000);
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(1_000);
    expect(errors).toEqual([]);
  });

  test("in Hebrew the menu reads right to left", async ({ page }) => {
    await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=he`);
    const p = await screenOf(page, "Earth");
    await page.mouse.click(p.x, p.y);
    await expect(page.getByTestId("tapmenu").getByRole("heading")).toHaveText("כדור הארץ");
    await expect(page.getByTestId("action-flyTo")).toHaveText("טוס לשם");
    expect(await page.getByTestId("tapmenu").evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
  });
});

test("with the old rig a tap opens no menu", async ({ page }) => {
  test.skip(OBSERVER, "the rig only");
  await page.goto(`/?${J}&focus=Earth&dist=2.5e7&lang=en`);
  const p = await screenOf(page, "Earth");
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(300);
  await expect(page.getByTestId("tapmenu")).toHaveCount(0);
});
