import { expect, test, type Page } from "@playwright/test";

// U2 item 4 (ARCHITECTURE 4.4, JOURNEYS 3.1 and 3.3): Fly, its keys, its stick and its speed readout.
const J = "jd=2461383.5";
const plain = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

test("Fly freely starts at rest where you are, shows the speed, and writes a Fly link", async ({ page }) => {
  await page.goto(`/?${J}&focus=Mars&dist=2e7&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible(); // the sky has drawn, so its controls are attached
  await page.getByTestId("fly-free").click();
  await expect(page.getByTestId("fly-free")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("hud-speed")).toBeVisible();
  expect(await plain(page, "hud-speed")).toBe("Speed: 0 c");
  await expect(page).toHaveURL(/ctl=fly/);
  await expect(page).toHaveURL(/pos=/);
  await expect(page.getByTestId("fly-stick")).toBeVisible();
});

test("holding W flies ahead; letting go stops", async ({ page }) => {
  await page.goto(`/?${J}&focus=Mars&dist=2e7&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible(); // the sky has drawn, so its controls are attached
  await page.getByTestId("fly-free").click();
  await page.keyboard.down("w");
  await expect.poll(() => plain(page, "hud-speed"), { timeout: 10_000 }).not.toBe("Speed: 0 c");
  await page.keyboard.up("w");
  await expect.poll(() => plain(page, "hud-speed"), { timeout: 10_000 }).toBe("Speed: 0 c");
});

test("pressing Fly freely again stops and looks about", async ({ page }) => {
  await page.goto(`/?${J}&focus=Mars&dist=2e7&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible(); // the sky has drawn, so its controls are attached
  await page.getByTestId("fly-free").click();
  await expect(page).toHaveURL(/ctl=fly/);
  await page.getByTestId("fly-free").click();
  await expect(page.getByTestId("fly-free")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("hud-speed")).toBeHidden();
  await expect(page.getByTestId("fly-stick")).toBeHidden();
});

test("a Fly link opens Fly at that place", async ({ page }) => {
  await page.goto(`/?${J}&v=2&ctl=fly&pos=SOLAR:1.5,0,0&q=0,0,0,1&lang=en`);
  await expect(page.getByTestId("fly-free")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("hud-speed")).toBeVisible();
});

test("pushing the stick up flies ahead; letting go stops", async ({ page }) => {
  await page.goto(`/?${J}&focus=Mars&dist=2e7&lang=en`);
  await expect(page.getByTestId("hud-where")).toBeVisible(); // the sky has drawn, so its controls are attached
  await page.getByTestId("fly-free").click();
  const pad = page.locator(".fly-pad");
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 2, { steps: 4 });
  await expect.poll(() => plain(page, "hud-speed"), { timeout: 10_000 }).not.toBe("Speed: 0 c");
  await page.mouse.up();
  await expect.poll(() => plain(page, "hud-speed"), { timeout: 10_000 }).toBe("Speed: 0 c");
});
