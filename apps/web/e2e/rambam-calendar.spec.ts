import { expect, test, type Page } from "@playwright/test";

// Rambam section, phase R5 (RAMBAM-SECTION-PLAN 8): Unit B, the fixed calendar (chapters 6–8), on the week ring,
// the 19-year wheel and the gates; Unit C, the tekufot (chapters 9–10), on the year ring of Shmuel and Rav Ada.
// Every control by taps alone, in both languages; the Playwright projects run each test on desktop and on a phone.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const attr = (page: Page, id: string, a: string) => page.getByTestId(id).first().getAttribute(a);

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** A unit from the top bar, by taps alone: every beat, the guess, to the end. Returns the beats' titles. */
async function unitByTaps(page: Page, lang: "en" | "he", unit: "b" | "c", guess: string): Promise<string[]> {
  await page.goto(`/?lang=${lang}`);
  await page.getByTestId("mode-rambam").click();
  await expect(page.getByTestId("rambam")).toBeVisible();
  await page.getByTestId(`rambam-unit-${unit}`).click();
  const titles: string[] = [];
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId("rambam-done").isVisible()) break;
    titles.push((await plain(page, "beat-title")).trim());
    await expect(page.locator("[data-testid^=halacha-kh] blockquote").first()).toBeVisible();
    if (await page.getByTestId("rambam-predict").isVisible()) {
      await expect(page.getByTestId("rambam-next-beat")).toBeDisabled();
      await page.getByTestId(`predict-${guess}`).click();
      await expect(page.getByTestId("predict-reveal")).toBeVisible();
    }
    await page.getByTestId("rambam-next-beat").click();
  }
  await expect(page.getByTestId("rambam-done")).toBeVisible();
  return titles;
}

/** Labels in a diagram host that overlap one another, or that a tap at their centre does not reach. */
function labelClashes(page: Page, host: string) {
  return page.getByTestId(host).evaluate((d) => {
    const out: string[] = [];
    const box = (e: Element) => e.getBoundingClientRect();
    const area = (r: DOMRect) => r.width * r.height;
    const inter = (a: DOMRect, b: DOMRect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const labels = [...d.querySelectorAll<HTMLElement>(".rambam-label")];
    for (let i = 0; i < labels.length; i++) {
      labels[i]!.scrollIntoView({ block: "center", inline: "center" });
      const a = box(labels[i]!);
      const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)?.closest(".rambam-label");
      if (hit !== labels[i]) out.push(`${labels[i]!.dataset.testid} is covered at its centre by ${(hit as HTMLElement | null)?.dataset.testid ?? "something else"}`);
    }
    for (let i = 0; i < labels.length; i++) {
      const a = box(labels[i]!);
      for (let j = i + 1; j < labels.length; j++) {
        const o = inter(a, box(labels[j]!)) / Math.min(area(a), area(box(labels[j]!)));
        if (o > 0.2) out.push(`${labels[i]!.dataset.testid} and ${labels[j]!.dataset.testid} overlap ${Math.round(o * 100)}%`);
      }
    }
    return out;
  });
}

test("R5: Unit B can be completed by taps alone in English", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitByTaps(page, "en", "b", "thu");
  expect(titles).toHaveLength(8);
  await page.getByTestId("rambam-again").click();
  expect(await plain(page, "rendering-kh.6.1")).toMatch(/\w/);
  await page.getByTestId("rambam-home").click();
  await expect(page.getByTestId("rambam-unit-b")).toBeEnabled();
  await expect(page.getByTestId("rambam-unit-c")).toBeEnabled();
  await expect(page.getByTestId("rambam-unit-a")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("R5: Unit B can be completed by taps alone in Hebrew, right to left", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitByTaps(page, "he", "b", "thu");
  expect(titles).toHaveLength(8);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("[data-testid^=rendering-kh]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("R5: Unit C can be completed by taps alone in English and in Hebrew", async ({ page }) => {
  const errors = watchErrors(page);
  expect(await unitByTaps(page, "en", "c", "thu")).toHaveLength(6);
  expect(await unitByTaps(page, "he", "c", "thu")).toHaveLength(6);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  expect(errors).toEqual([]);
});

test("R5: the first molad is BaHaRaD, and a month's remainder moves it round the week ring", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=b&rs=3&lang=en");
  const ring = page.getByTestId("cal-diagram");
  await expect(ring).toHaveAttribute("data-year", "1");
  await expect(ring).toHaveAttribute("data-k", "0");
  expect(await attr(page, "cal-diagram", "data-molad")).toBe("2-5-204");
  // Before BaHaRaD there is no molad to step back to.
  await expect(page.getByTestId("cal-prev-month")).toBeDisabled();
  await page.getByTestId("cal-next-month").click();
  expect(await attr(page, "cal-diagram", "data-molad")).toBe("3-17-997");
  // Twelve months on is the next year's Tishrei; year 2's molad is 6-14-0 (vector A2).
  for (let i = 0; i < 11; i++) await page.getByTestId("cal-next-month").click();
  await expect(ring).toHaveAttribute("data-year", "2");
  await expect(ring).toHaveAttribute("data-k", "0");
  expect(await attr(page, "cal-diagram", "data-molad")).toBe("6-14-0");
  await page.getByTestId("cal-prev-year").click();
  await expect(ring).toHaveAttribute("data-year", "1");
  expect(errors).toEqual([]);
});

test("R5: the gates panel shows which gates close for a year, and Rosh Hashanah's day", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=b&rs=6&lang=en");
  await expect(page.getByTestId("cal-diagram")).toHaveAttribute("data-year", "3");
  const gates = page.getByTestId("cal-gates");
  // Until a guess is made the gates do not give the answer away.
  await expect(gates.locator("li[data-closed=true]")).toHaveCount(0);
  await expect(page.getByTestId("cal-rh")).toHaveCount(0);
  await page.getByTestId("predict-thu").click();
  // Year 3 (vector A3): molad 3-22-876, so molad zaken, then lo ADU: Thursday.
  await expect(gates.locator("li[data-closed=true]")).toHaveCount(2);
  await expect(page.getByTestId("cal-rh")).toContainText("Thursday");
  await page.getByTestId("cal-year").fill("2");
  await page.getByTestId("cal-year").press("Enter");
  await expect(gates.locator("li[data-closed=true]")).toHaveCount(1);
  await expect(page.getByTestId("cal-rh")).toContainText("Shabbat");
  expect(errors).toEqual([]);
});

test("R5: the 19-year wheel marks the seven leap years; a tap on a year moves the ring to it", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=b&rs=4&lang=en");
  const wheel = page.getByTestId("cal-wheel");
  await expect(wheel.locator("[data-leap=true]")).toHaveCount(7);
  await page.getByTestId("cal-year-8").click();
  await expect(page.getByTestId("cal-diagram")).toHaveAttribute("data-year", "8");
  await expect(page.getByTestId("cal-year-8")).toHaveAttribute("aria-pressed", "true");
});

test("R5: every part of the week ring and the wheel opens its card, with its tag and source", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=b&rs=3&lang=en");
  const open = async (part: string, card: string) => {
    await page.getByTestId(part).first().click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", card);
    await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(/tag-rambam/);
    await page.getByTestId("rambam-card-close").click();
  };
  await open("part-molad", "baharad");
  await open("label-molad", "baharad");
  await open("part-weekRing", "weekRing");
  await open("part-cycleWheel", "cycleWheel");
  await page.getByTestId("cal-next-month").click();
  await open("part-molad", "molad");
  await open("part-moladStep", "moladStep");
  await page.getByTestId("part-molad").click();
  expect(await plain(page, "card-value")).toContain("3-17-997");
  await page.getByTestId("card-read").click();
  await expect(page.getByTestId("rambam-reader")).toBeVisible();
  await page.getByTestId("rambam-reader-close").click();
  await page.getByTestId("rambam-card-close").click();
  // The whole drawing is the Rambam's calculation: no Model or Illustration tag.
  await expect(page.getByTestId("rambam-calc-tag")).toBeVisible();
  await expect(page.getByTestId("rambam-tag")).toHaveCount(0);
  expect(await labelClashes(page, "cal-diagram")).toEqual([]);
});

test("R5: the tekufot of 4930, Shmuel's and Rav Ada's, on the year ring", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=c&rs=2&lang=en");
  const ring = page.getByTestId("tek-diagram");
  await expect(ring).toHaveAttribute("data-year", "4930");
  // Vectors S2 and R2: Shmuel's Nisan 5-6-0 on 8 Nisan; Rav Ada's 3-14-86 (and 4 moments), 28 Adar.
  expect(await attr(page, "tek-diagram", "data-shmuel")).toBe("5-6-0");
  expect(await attr(page, "tek-diagram", "data-ada")).toBe("3-14-86");
  // c3 asks for a guess first; its cards show the moment only after it (R5 audit S2).
  await page.getByTestId("predict-thu").click();
  await page.getByTestId("part-tShmuel").first().click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "tShmuel");
  expect(await plain(page, "card-value")).toContain("5-6-0");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("part-tGap").first().click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "tGap");
  await page.getByTestId("rambam-card-close").click();
  // The year 1: Rav Ada's tekufah is seven days after Shmuel's (9:3, 10:3).
  await page.getByTestId("cal-year").fill("1");
  await page.getByTestId("cal-year").press("Enter");
  await expect(ring).toHaveAttribute("data-year", "1");
  expect(await attr(page, "tek-diagram", "data-shmuel")).toBe("4-0-0");
  expect(await attr(page, "tek-diagram", "data-ada")).toBe("4-0-0");
  await page.getByTestId("cal-next-year").click();
  await expect(ring).toHaveAttribute("data-year", "2");
  expect(await labelClashes(page, "tek-diagram")).toEqual([]);
  expect(errors).toEqual([]);
});

test("R5: the tekufah layers: Rav Ada's hands off and on, and the true Sun's tekufah (10:7) with its tag", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=c&rs=5&lang=en");
  await expect(page.getByTestId("part-tAda")).toHaveCount(1);
  await page.getByTestId("rambam-layer-ada").click();
  await expect(page.getByTestId("part-tAda")).toHaveCount(0);
  await page.getByTestId("rambam-layer-ada").click();
  await expect(page.getByTestId("part-tAda")).toHaveCount(1);
  await expect(page.getByTestId("part-tTrue")).toHaveCount(0);
  await page.getByTestId("rambam-layer-trueTekufah").click();
  await expect(page.getByTestId("part-tTrue")).toHaveCount(1);
  await page.getByTestId("rambam-calc-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).toContainText(/two days/i);
});

test("R5: in Hebrew the rings open their cards and the figures stay left to right", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=c&rs=2&lang=he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByTestId("predict-thu").click();
  await page.getByTestId("part-tAda").first().click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "tAda");
  expect(await plain(page, "card-value")).toContain("3-14-86");
  await page.getByTestId("rambam-card-close").click();
  await page.goto("/?mode=rambam&ru=b&rs=3&lang=he");
  await page.getByTestId("part-molad").first().click();
  expect(await plain(page, "card-value")).toContain("2-5-204");
  expect(await labelClashes(page, "cal-diagram")).toEqual([]);
  expect(errors).toEqual([]);
});

test("R5: the Calculator's link still opens the Calculator from the fixed calendar", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=b&rs=0&lang=en");
  await page.getByTestId("rambam-compare").click();
  await expect(page.getByTestId("rambam")).toHaveCount(0);
});
