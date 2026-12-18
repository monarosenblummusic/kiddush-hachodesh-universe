import { expect, test, type Page } from "@playwright/test";

// R5 re-check (docs/audits/R5-AUDIT.md, "Re-check"), on desktop and phone: N1 the gates panel shows the year's
// molad of Tishrei whatever month the ring shows; N2 his example of 6:7 is named as his example, with no year;
// N3 Next month steps his example by the month's remainder.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

for (const lang of ["en", "he"] as const) {
  test(`R5 re-check N1 (${lang}): the gates panel shows Tishrei's molad of the year`, async ({ page }) => {
    // b3, year 1, the ring on his example of Iyar: Tishrei of year 1 is BaHaRaD.
    await page.goto(`/?mode=rambam&ru=b&rs=2&lang=${lang}`);
    const tishrei = page.getByTestId("cal-tishrei");
    await expect(tishrei).toHaveAttribute("data-molad", "2-5-204");
    // b6, Nisan of its year.
    await page.goto(`/?mode=rambam&ru=b&rs=5&lang=${lang}`);
    const y = Number(await page.getByTestId("cal-diagram").getAttribute("data-year"));
    expect(y).toBeGreaterThan(0);
    await expect(tishrei).toHaveAttribute("data-molad", y === 1 ? "2-5-204" : /\d-\d+-\d+/);
    // 5787 from Tishrei, then Cheshvan: 7-2-1063 both times.
    await page.getByTestId("cal-year").fill("5787");
    await page.getByTestId("cal-year").press("Enter");
    await expect(page.getByTestId("cal-diagram")).toHaveAttribute("data-year", "5787");
    await expect(tishrei).toHaveAttribute("data-molad", "7-2-1063");
    await page.getByTestId("cal-next-month").click();
    await expect(page.getByTestId("cal-diagram")).not.toHaveAttribute("data-molad", "7-2-1063");
    await expect(tishrei).toHaveAttribute("data-molad", "7-2-1063");
  });

  test(`R5 re-check N2 (${lang}): b3's cards name his example, with no year`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=b&rs=2&lang=${lang}`);
    await page.getByTestId("label-molad").click();
    const v = await plain(page, "card-value");
    expect(v).toContain("3-5-900");
    expect(v).toMatch(lang === "en" ? /From his example \(6:7\)/ : /מדוגמתו \(ו, ז\)/);
    expect(v).not.toMatch(lang === "en" ? /year 1\b/ : /שנת 1\b/);
    await page.getByTestId("rambam-card-close").click();
    await page.getByTestId("label-prevMolad").click();
    const p = await plain(page, "card-value");
    expect(p).toContain("1-17-107");
    expect(p).toMatch(lang === "en" ? /From his example \(6:7\)/ : /מדוגמתו \(ו, ז\)/);
    expect(p).not.toMatch(lang === "en" ? /year 1\b/ : /שנת 1\b/);
  });

  test(`R5 re-check N3 (${lang}): Next month steps his example by 1-12-793, and back`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=b&rs=2&lang=${lang}`);
    const ring = page.getByTestId("cal-diagram");
    await expect(ring).toHaveAttribute("data-molad", "3-5-900");
    await page.getByTestId("cal-next-month").click();
    await expect(ring).toHaveAttribute("data-prev", "3-5-900");
    await expect(ring).toHaveAttribute("data-molad", "4-18-613");
    await page.getByTestId("label-molad").click();
    expect(await plain(page, "card-value")).toContain("4-18-613");
    await page.getByTestId("rambam-card-close").click();
    await page.getByTestId("cal-prev-month").click();
    await expect(ring).toHaveAttribute("data-molad", "3-5-900");
    await expect(ring).toHaveAttribute("data-prev", "1-17-107");
  });
}

test("R5 re-check: the true Sun's card closes when the year leaves the Rambam's time", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=c&rs=5&lang=en");
  await page.getByTestId("rambam-layer-trueTekufah").click();
  await page.getByTestId("cal-year").fill("4930");
  await page.getByTestId("cal-year").press("Enter");
  await page.getByTestId("part-tTrue").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "tTrue");
  await page.getByTestId("cal-year").fill("5787");
  await page.getByTestId("cal-year").press("Enter");
  await expect(page.getByTestId("rambam-card")).toHaveCount(0);
});
