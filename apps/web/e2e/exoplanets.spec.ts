import { expect, test } from "@playwright/test";

// U3 item 6 (ARCHITECTURE 9): a star with known planets says so on its card; fly there and its planets' orbits are
// drawn, and the honesty list says the pictures are an Illustration.
const AT_EPS_ERI = "jd=2461395.4166667&v=2&ctl=stand&focus=Earth&site=31.778,35.2354&look=230.81,33.10&fov=6";

test("epsilon Eridani: its card lists its planet; fly there and its orbit is drawn, tagged Illustration", async ({ page }) => {
  await page.goto(`/?${AT_EPS_ERI}&lang=en`);
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("HYG and Gaia", { timeout: 30_000 });
  await page.getByTestId("honesty-tag").click();
  const box = (await page.getByTestId("sky").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("star-card-planets")).toContainText("eps Eri b");
  await page.keyboard.press("Escape");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.getByTestId("action-flyTo").click();
  await expect(page.getByTestId("hud-where")).toContainText(/AU\u2069? from Ran/, { timeout: 20_000 });
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("planets of another star", { timeout: 10_000 });
});
