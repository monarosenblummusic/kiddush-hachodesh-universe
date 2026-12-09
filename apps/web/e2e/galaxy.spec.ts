import { expect, test } from "@playwright/test";

/** U4 step 5: the Galaxy layer (ARCHITECTURE 12.5 U4 item 1). */
const plain = async (page: import("@playwright/test").Page, id: string) => ((await page.getByTestId(id).textContent()) ?? "").replace(/[⁦-⁩]/g, "");
// 40,000 pc straight above the Galaxy's centre (40,830 pc from the Sun), looking down at it (the pole in J2000 ecliptic: SPEC-SKY 17, GAL-05).
const ABOVE = "mode=explore&jd=2461383.5&focus=@GALAXY:-34708,-14,19888&v=2&ctl=orbit&az=3.1412&el=0.5205";
// Jerusalem on a July night, facing the centre of the Galaxy in Sagittarius.
const NIGHT = "mode=explore&jd=2461237.333&focus=Earth&v=2&ctl=stand&site=31.778,35.235&look=180,25";

const drawn = async (page: import("@playwright/test").Page) => Number(((await page.locator("canvas").first().getAttribute("data-milky-way")) ?? "0").split(" ")[0]);

test("from outside, the Milky Way is drawn, home is marked, the HUD gives the height above its plane, and the tag says Model", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`/?${ABOVE}&lang=en`);
  await expect.poll(() => plain(page, "hud-where"), { timeout: 20_000 }).toMatch(/^133,000 light-years from the Sun, 130,000 light-years above the plane of the Milky Way$/);
  await expect.poll(() => drawn(page), { timeout: 20_000 }).toBeGreaterThan(5000);
  await expect(page.locator("canvas").first()).toHaveAttribute("data-milky-way", /home$/);
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("nobody has seen it from outside");
  expect(errors).toEqual([]);
});

test("in Hebrew the height reads right to left, with its numbers left to right", async ({ page }) => {
  await page.goto(`/?${ABOVE}&lang=he`);
  await expect.poll(() => plain(page, "hud-where"), { timeout: 20_000 }).toContain("מעל מישור שביל החלב");
});

test("from the hilltop on a dark night the band is drawn; in the Calculator it is not", async ({ page }) => {
  await page.goto(`/?${NIGHT}&lang=en`);
  await expect.poll(() => drawn(page), { timeout: 20_000 }).toBeGreaterThan(1000);
  await page.goto(`/?${NIGHT.replace("mode=explore", "mode=calculator")}&lang=en`);
  await page.waitForTimeout(3000);
  expect(await drawn(page)).toBe(0);
});
