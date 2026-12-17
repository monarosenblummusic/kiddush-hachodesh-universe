import { expect, test, type Page } from "@playwright/test";

// Rambam section, phase R4 (RAMBAM-SECTION-PLAN 8): Unit F, will the Moon be seen (chapter 17), on Diagram 4 (the
// western horizon sketch and the limits chart). Every control by taps alone, in both languages; the Playwright
// projects run each test on desktop and on a phone. The last two tests are the R3 re-check's N1 and N2.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));
const n = async (page: Page) => Number(await page.getByTestId("vis-diagram").getAttribute("data-n"));

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Unit F from the top bar, by taps alone: every beat, the guess, to the end. Returns the beats' titles. */
async function unitFByTaps(page: Page, lang: "en" | "he"): Promise<string[]> {
  await page.goto(`/?lang=${lang}`);
  await page.getByTestId("mode-rambam").click();
  await expect(page.getByTestId("rambam")).toBeVisible();
  await page.getByTestId("rambam-unit-f").click();
  // The unit opens on the Rambam's own example for the sighting, 2 Iyar 4938.
  expect(await n(page)).toBe(29);
  const titles: string[] = [];
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId("rambam-done").isVisible()) break;
    titles.push((await plain(page, "beat-title")).trim());
    await expect(page.locator("[data-testid^=halacha-kh] blockquote").first()).toBeVisible();
    if (await page.getByTestId("rambam-predict").isVisible()) {
      await expect(page.getByTestId("rambam-next-beat")).toBeDisabled();
      await page.getByTestId("predict-seen").click();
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

test("R4: Unit F can be completed by taps alone in English", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitFByTaps(page, "en");
  expect(titles).toHaveLength(8);
  await page.getByTestId("rambam-again").click();
  expect(await plain(page, "rendering-kh.17.1")).toMatch(/\w/);
  await page.getByTestId("rambam-home").click();
  await expect(page.getByTestId("rambam-unit-f")).toBeEnabled();
  expect(errors).toEqual([]);
});

test("R4: Unit F can be completed by taps alone in Hebrew, right to left", async ({ page }) => {
  const errors = watchErrors(page);
  const titles = await unitFByTaps(page, "he");
  expect(titles).toHaveLength(8);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("[data-testid^=rendering-kh]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("R4: 2 Iyar 4938 is worked step by step to an arc of vision of 11°11′, and it is seen", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=f&rs=4&lang=en");
  expect(await n(page)).toBe(29);
  await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-ok", "1");
  for (const [id, fig] of [
    ["line-long1", "11°27′"],
    ["line-parallax", "10°27′"],
    ["line-circuit", "11°28′"],
    ["line-long4", "13°46′"],
    ["line-arc", "11°11′"],
  ] as const)
    expect(await plain(page, id), id).toContain(fig);
  expect(await plain(page, "beat-say")).toContain("11°11′");
  const chart = page.getByTestId("vis-chart");
  await expect(chart).toHaveAttribute("data-verdict", "VISIBLE");
  await expect(chart).toHaveAttribute("data-stage", "LIMITS");
  await expect(chart).toHaveAttribute("data-north", "1");
  expect(errors).toEqual([]);
});

test("R4: the printed and the corrected readings stand side by side (17:5, 17:8)", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rs=1&lang=en");
  const say = await plain(page, "beat-say");
  for (const f of ["0°52′", "0°43′", "0°27′", "0°24′"]) expect(say).toContain(f);
  await page.goto("/?mode=rambam&ru=f&rs=1&lang=he");
  const sayHe = await plain(page, "beat-say");
  for (const f of ["0°52′", "0°43′", "0°27′", "0°24′"]) expect(sayHe).toContain(f);
});

test("R4: every part of Diagram 4 opens its card, with its tag and source", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=en");
  const open = async (part: string, card: string, tag: string) => {
    await page.getByTestId(part).first().click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", card);
    await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(new RegExp(`tag-${tag}`));
    await page.getByTestId("rambam-card-close").click();
  };
  await open("label-long1", "long1", "rambam");
  await open("label-arc", "arc", "rambam");
  await open("label-long4", "long4", "rambam");
  await open("label-horizon", "horizon", "illustration");
  await open("part-tonight", "verdict", "rambam");
  await open("label-tonight", "verdict", "rambam");
  await open("label-seen", "limits", "rambam");
  await page.getByTestId("part-tonight").click();
  await expect(page.getByTestId("card-value")).toContainText("seen");
  await page.getByTestId("card-read").click();
  await expect(page.getByTestId("rambam-reader")).toBeVisible();
  await page.getByTestId("rambam-reader-close").click();
  await page.getByTestId("rambam-card-close").click();
  // The tag: his figures beside a sketch of the horizon, so the drawing is an Illustration.
  await expect(page.getByTestId("rambam-tag")).toHaveAttribute("data-tag", "illustration");
  await page.getByTestId("rambam-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).toContainText(/horizon/i);
});

test("R4: the region layer turns the shaded region off and on; the labels stay apart", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=5&lang=en");
  await expect(page.getByTestId("part-region")).toHaveCount(1);
  await page.getByTestId("rambam-layer-region").click();
  await expect(page.getByTestId("part-region")).toHaveCount(0);
  await expect(page.getByTestId("label-seen")).toHaveCount(0);
  await page.getByTestId("rambam-layer-region").click();
  await expect(page.getByTestId("part-region")).toHaveCount(1);
  await page.getByTestId("rambam-layer-steps").click();
  await expect(page.getByTestId("part-long2")).toHaveCount(0);
  await page.getByTestId("rambam-layer-steps").click();
  await expect(page.getByTestId("part-long2")).toHaveCount(1);
});

test("R4: dragging the Moon along the Sun's road chooses another evening, and its figures are the calendar's", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=en");
  const moon = (await page.getByTestId("part-moonTrue").locator("circle").first().boundingBox())!;
  const sun = (await page.getByTestId("part-visSun").locator("circle").first().boundingBox())!;
  const sx = moon.x + moon.width / 2;
  const sy = moon.y + moon.height / 2;
  // Away from the Sun along the road: a larger first longitude, a later evening.
  const dx = sx - (sun.x + sun.width / 2);
  const dy = sy - (sun.y + sun.height / 2);
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  for (let k = 1; k <= 10; k++) await page.mouse.move(sx + (k / 10) * dx * 0.9, sy + (k / 10) * dy * 0.9);
  await page.mouse.up();
  await expect.poll(() => n(page)).toBe(30);
  await expect(page).toHaveURL(/rn=30/);
  await expect(page.getByTestId("vis-chart")).toHaveAttribute("data-stage", "QUICK_RULE");
  await page.getByTestId("rambam-example").click();
  expect(await n(page)).toBe(29);
  expect(errors).toEqual([]);
});

test("R4: an evening the Rambam does not carry through chapter 17 says so", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=100&rs=4&lang=en");
  await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-ok", "0");
  await expect(page.getByTestId("vis-outside")).toBeVisible();
  await expect(page.getByTestId("part-tonight")).toHaveCount(0);
  await expect(page.getByTestId("line-arc")).toContainText(/does not/);
  await page.goto("/?mode=rambam&ru=f&rn=100&rs=4&lang=he");
  await expect(page.getByTestId("vis-outside")).toBeVisible();
});

test("R4: in Hebrew the parts open their cards and the figures stay left to right", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=he");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByTestId("label-arc").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "arc");
  expect(await plain(page, "card-value")).toContain("11°11′");
  await page.getByTestId("rambam-card-close").click();
  await page.getByTestId("part-tonight").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "verdict");
  await expect(page.getByTestId("card-value")).toContainText("יראה");
  expect(errors).toEqual([]);
});

test("R4: the Calculator and Unit F link to the same evening, both ways", async ({ page }) => {
  await page.goto("/?jd=2461383.5&lang=en&mode=calculator&hd=4938-2-2");
  await page.getByTestId("calc-rambam-visibility").click();
  await expect(page.getByTestId("rambam-unit")).toBeVisible();
  expect(await n(page)).toBe(29);
  await expect(page).toHaveURL(/mode=rambam.*ru=f&rn=29&rs=4/);
  await expect(page.getByTestId("beat-f5")).toBeVisible();
  expect(await plain(page, "line-arc")).toContain("11°11′");
  await page.getByTestId("rambam-compare").click();
  await expect(page.getByTestId("calculator")).toBeVisible();
  await expect(page.getByTestId("calc-hebrew-date")).toContainText("2 Iyar 4938");
  await expect(page.getByTestId("step-arc")).toContainText("11°11′");
});

for (const lang of ["en", "he"] as const) {
  test(`R4 (${lang}): no label of Diagram 4 lies over another, and each is reached by a tap`, async ({ page }) => {
    const bad: string[] = [];
    for (const day of [29, 30, 58, 59, 88, 307855, 307856]) {
      for (const rs of [0, 4, 5]) {
        await page.goto(`/?mode=rambam&ru=f&rn=${day}&rs=${rs}&lang=${lang}`);
        await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-n", String(day));
        await page.waitForTimeout(150);
        for (const host of ["vis-diagram", "vis-chart"]) bad.push(...(await labelClashes(page, host)).map((f) => `day ${day} beat ${rs} ${host}: ${f}`));
      }
    }
    expect(bad).toEqual([]);
  });
}

// R3 re-check N1: on the phone in English the label "Equation by Ptolemy's construction" ran off the screen.
test("R4 (R3 N1): the equation's label stays inside the drawing and on the screen", async ({ page }) => {
  const bad: string[] = [];
  for (const day of [6, 7, 8, 15, 16, 34, 42, 43, 44, 48, 49, 280, 1000]) {
    await page.goto(`/?mode=rambam&ru=e&rn=${day}&rs=4&lang=en`);
    await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-n", String(day));
    await page.waitForTimeout(150);
    const out = await page.getByTestId("moon-diagram").evaluate((d) => {
      const l = d.querySelector('[data-testid="label-fullEquation"], [data-testid="label-moonEquation"]');
      if (!l) return null;
      const r = l.getBoundingClientRect();
      const h = d.getBoundingClientRect();
      const w = document.documentElement.clientWidth;
      return { left: r.left, right: r.right, hl: h.left, hr: h.right, w };
    });
    if (!out) continue;
    if (out.left < Math.max(0, out.hl) - 1 || out.right > Math.min(out.w, out.hr) + 1) bad.push(`day ${day}: ${Math.round(out.left)}–${Math.round(out.right)} in ${Math.round(out.hl)}–${Math.round(out.hr)}, screen ${out.w}`);
  }
  expect(bad).toEqual([]);
});

// R3 re-check N2: with the Almagest layer on, "Ptolemy's Moon" sat under "Mean Moon" and over mazal names.
for (const lang of ["en", "he"] as const) {
  test(`R4 (R3 N2, ${lang}): with the Almagest layer on, Ptolemy's Moon stands clear of other labels and of the mazalot's names`, async ({ page }) => {
    const bad: string[] = [];
    for (const day of [30, 58, 59]) {
      await page.goto(`/?mode=rambam&ru=e&rn=${day}&rs=4&lang=${lang}`);
      await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-n", String(day));
      await page.getByTestId("rambam-layer-full").check();
      await expect(page.getByTestId("label-fullMoon")).toBeVisible();
      await page.waitForTimeout(200);
      const found = await page.getByTestId("moon-diagram").evaluate((d) => {
        const out: string[] = [];
        const box = (e: Element) => e.getBoundingClientRect();
        const inter = (a: DOMRect, b: DOMRect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        const full = d.querySelector('[data-testid="label-fullMoon"]')!;
        const f = box(full);
        for (const l of d.querySelectorAll<HTMLElement>(".rambam-label")) {
          if (l === full) continue;
          const o = inter(f, box(l)) / Math.min(f.width * f.height, box(l).width * box(l).height);
          if (o > 0.05) out.push(`over ${l.dataset.testid} ${Math.round(o * 100)}%`);
        }
        for (const s of d.querySelectorAll(".rambam-sign")) if (inter(f, box(s)) > 4) out.push(`over the name ${s.textContent}`);
        return out;
      });
      bad.push(...found.map((x) => `day ${day}: ${x}`));
    }
    expect(bad).toEqual([]);
  });
}
