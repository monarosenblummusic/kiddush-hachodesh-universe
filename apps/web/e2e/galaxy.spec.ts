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

/** U4 step 6: the galaxies from anywhere (ARCHITECTURE 12.5 U4 item 2). */
// 300 kpc from Andromeda (its place from the Local Group table, LOCAL pc), on the side of the Sun, looking at it.
const ANDROMEDA = "mode=explore&jd=2461383.5&focus=@LOCAL:578315,305547,430445&v=2&ctl=orbit&pd=9.257e21&az=3.6&el=-0.6";
// 1 Mpc out from the Sun toward l = 90, b = 0, looking on along the plane of the Milky Way, where no map can see.
const STRIPE = "mode=explore&jd=2461383.5&focus=@LOCAL:49410943,-11099091,86228585&v=2&ctl=orbit&pd=3.0549e24&az=2.9206&el=-1.0398";
const galaxiesDrawn = async (page: import("@playwright/test").Page) => Number((await page.locator("canvas").first().getAttribute("data-galaxies")) ?? "0");
// ARCHITECTURE 11: the brightest 10,000 on the low tier, 43,533 on mid, all 87,581 on high.
const CAP: Record<string, number> = { low: 10_000, mid: 43_533, high: 87_581 };
const cap = async (page: import("@playwright/test").Page) => CAP[(await page.locator("canvas").first().getAttribute("data-tier")) ?? "low"]!;

test("out among the galaxies: the map is drawn, and a tap on Andromeda opens its card", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`/?${ANDROMEDA}&lang=en`);
  await expect.poll(async () => { const n = await galaxiesDrawn(page); return n > 0 && n === (await cap(page)); }, { timeout: 30_000 }).toBe(true);
  await expect(page.locator('[data-label="galaxy.Andromeda"]')).toBeVisible({ timeout: 10_000 });
  const box = (await page.getByTestId("sky").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  const menu = page.getByTestId("tapmenu");
  await expect(menu.locator(".kind")).toHaveText("galaxy");
  await expect(menu).toContainText("Andromeda Galaxy");
  await expect(menu.locator(".actions button")).toHaveText(["Fly to", "Card"]);
  await page.getByTestId("action-card").click();
  await expect(page.getByTestId("galaxy-card-known")).toContainText("Local Group table");
  await expect.poll(() => plain(page, "galaxy-card-fromSun")).toContain("2.55 million light-years");
  await page.getByTestId("honesty-tag").click();
  await expect(page.getByTestId("honesty-list")).toContainText("Cosmicflows-4");
  expect(errors).toEqual([]);
});

test("looking along the plane of the Milky Way from outside it, the empty stripe is labelled, not filled", async ({ page }) => {
  await page.goto(`/?${STRIPE}&lang=en`);
  await expect.poll(async () => { const n = await galaxiesDrawn(page); return n > 0 && n === (await cap(page)); }, { timeout: 30_000 }).toBe(true);
  await expect(page.locator('[data-label="zone.notMapped"]')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('[data-label="zone.notMapped"]')).toHaveText("Not mapped here (hidden behind the Milky Way)");
});
