import { expect, test, type Page } from "@playwright/test";

// R5 audit (docs/audits/R5-AUDIT.md), on desktop and phone: B2 the true Sun's tekufah only in the Rambam's time;
// S2 no card gives the guess away; S3–S4 each card shows and names its own figure; S7 every label stays inside its
// drawing over a sweep of months and years with every layer on, in both languages; S9 b3 draws his example.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

/** Labels and names of a drawing that run outside it or past the screen's side, or that a tap does not reach. */
function outside(page: Page, host: string) {
  return page.getByTestId(host).evaluate((d) => {
    const out: string[] = [];
    const b = d.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    for (const l of d.querySelectorAll<HTMLElement>(".rambam-label, .rambam-sign")) {
      const r = l.getBoundingClientRect();
      if (r.width === 0) continue;
      const name = l.dataset.testid ?? l.textContent ?? "?";
      if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1) out.push(`${name} leaves the drawing`);
      if (r.left < -1 || r.right > vw + 1) out.push(`${name} runs past the screen`);
    }
    for (const l of d.querySelectorAll<HTMLElement>(".rambam-label")) {
      l.scrollIntoView({ block: "center", inline: "center" });
      const r = l.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest(".rambam-label");
      if (hit !== l) out.push(`${l.dataset.testid} is covered at its centre`);
    }
    return out;
  });
}

for (const lang of ["en", "he"] as const) {
  test(`R5 audit S7 (${lang}): the week ring's labels stay inside it, month after month`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=b&rs=5&lang=${lang}`);
    const ring = page.getByTestId("cal-diagram");
    for (const year of [1, 2, 4930, 5787]) {
      await page.getByTestId("cal-year").fill(String(year));
      await page.getByTestId("cal-year").press("Enter");
      await expect(ring).toHaveAttribute("data-year", String(year));
      for (let m = 0; m < 12; m++) {
        expect(await outside(page, "cal-diagram"), `${year} month ${m}`).toEqual([]);
        await page.getByTestId("cal-next-month").click();
      }
    }
  });

  test(`R5 audit S7 (${lang}): the year ring's labels stay inside it, every layer on`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=c&rs=5&lang=${lang}`);
    await page.getByTestId("rambam-layer-trueTekufah").click();
    const ring = page.getByTestId("tek-diagram");
    for (const year of [1, 2, 100, 1000, 4922, 4930, 4938, 5000, 5787, 9000]) {
      await page.getByTestId("cal-year").fill(String(year));
      await page.getByTestId("cal-year").press("Enter");
      await expect(ring).toHaveAttribute("data-year", String(year));
      expect(await outside(page, "tek-diagram"), `${year}`).toEqual([]);
    }
  });
}

test("R5 audit B2: the true Sun's tekufah is drawn in the Rambam's time, and not in 5787", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=c&rs=5&lang=en");
  await page.getByTestId("rambam-layer-trueTekufah").click();
  await expect(page.getByTestId("tek-diagram")).toHaveAttribute("data-year", "4930");
  await expect(page.getByTestId("part-tTrue")).toHaveCount(1);
  await page.getByTestId("cal-year").fill("5787");
  await page.getByTestId("cal-year").press("Enter");
  await expect(page.getByTestId("tek-diagram")).toHaveAttribute("data-year", "5787");
  await expect(page.getByTestId("part-tTrue")).toHaveCount(0);
  await expect(page.getByTestId("label-tTrue")).toHaveCount(0);
  await expect(page.getByTestId("tek-true-none")).toContainText(/his own time/);
  await page.getByTestId("rambam-calc-tag").click();
  await expect(page.getByTestId("rambam-tag-list")).not.toContainText(/two days/i);
});

for (const lang of ["en", "he"] as const) {
  test(`R5 audit S2 (${lang}): during the guess of c3 no card shows the tekufah's moment`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=c&rs=2&lang=${lang}`);
    await expect(page.getByTestId("rambam-predict")).toBeVisible();
    for (const part of ["part-tShmuel", "part-tAda", "part-tShmuel-tevet"]) {
      await page.getByTestId(part).first().click();
      const v = await plain(page, "card-value");
      expect(v, part).not.toMatch(/\d-\d+-\d+/);
      expect(v, part).toContain("?");
      await page.getByTestId("rambam-card-close").click();
    }
    await page.getByTestId("predict-thu").click();
    await page.getByTestId("part-tShmuel").first().click();
    expect(await plain(page, "card-value")).toContain("5-6-0");
  });
}

test("R5 audit S3 and S4: each tick and label opens a card with its own figure, named, and none says evening", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=c&rs=3&lang=en");
  const value = async (part: string) => {
    await page.getByTestId(part).first().click();
    const v = await plain(page, "card-value");
    await page.getByTestId("rambam-card-close").click();
    return v;
  };
  const nisan = await value("part-tShmuel");
  expect(nisan).toContain("5-6-0");
  expect(nisan).toMatch(/Nisan/);
  expect(nisan).toMatch(/4930/);
  expect(nisan).not.toMatch(/evening/i);
  expect(await value("part-tShmuel-tammuz")).toMatch(/Tammuz.*5-13-540/);
  expect(await value("part-tShmuel-tishrei")).toMatch(/Tishrei.*4931.*5-21-0/);
  expect(await value("part-tShmuel-tevet")).toMatch(/Tevet.*4931.*6-4-540/);
  expect(await value("label-tShmuel-tevet")).toMatch(/Tevet.*6-4-540/);
  expect(await value("part-tAda-tevet")).not.toContain("3-14-86");
  await page.goto("/?mode=rambam&ru=b&rs=5&lang=en");
  await page.getByTestId("cal-year").fill("1");
  await page.getByTestId("cal-year").press("Enter");
  await page.getByTestId("cal-next-month").click();
  expect(await value("label-prevMolad")).toMatch(/2-5-204/);
  const m = await value("part-molad");
  expect(m).toMatch(/3-17-997/);
  expect(m).not.toMatch(/evening/i);
});

for (const lang of ["en", "he"] as const) {
  test(`R5 audit S9 (${lang}): beat b3 draws his example, 1-17-107 to 3-5-900, until the ring is moved`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=b&rs=2&lang=${lang}`);
    const ring = page.getByTestId("cal-diagram");
    await expect(ring).toHaveAttribute("data-molad", "3-5-900");
    await expect(ring).toHaveAttribute("data-prev", "1-17-107");
    expect(await outside(page, "cal-diagram")).toEqual([]);
    await page.getByTestId("cal-next-month").click();
    await expect(ring).not.toHaveAttribute("data-molad", "3-5-900");
  });
}

/** PR 28 CI (phone, wider fonts): Tammuz's label lay over its own tick, so the tick could not be tapped. Each tick of
 * the tekufah ring is reached at its centre by a tap, in both languages and with the labels' type set wider. */
for (const lang of ["en", "he"] as const) {
  for (const wide of [false, true]) {
    test(`PR 28 CI (${lang}${wide ? ", wide type" : ""}): a tap at each tekufah tick reaches that tick, not a label`, async ({ page }) => {
      await page.goto(`/?mode=rambam&ru=c&rs=3&lang=${lang}`);
      if (wide) await page.addStyleTag({ content: ".rambam-label { letter-spacing: 0.12em !important; }" });
      for (const year of [4930, 5000, 5787]) {
        await page.getByTestId("cal-year").fill(String(year));
        await page.getByTestId("cal-year").press("Enter");
        await expect(page.getByTestId("tek-diagram")).toHaveAttribute("data-year", String(year));
        const missed = await page.getByTestId("tek-diagram").evaluate((d) => {
          const out: string[] = [];
          for (const g of d.querySelectorAll<SVGGElement>('[data-testid^="part-tShmuel"], [data-testid^="part-tAda"]')) {
            g.scrollIntoView({ block: "center", inline: "center" });
            const r = g.getBoundingClientRect();
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            if (!hit || !g.contains(hit)) out.push(`${g.dataset.testid} covered by ${hit?.closest("[data-testid]")?.getAttribute("data-testid") ?? hit?.tagName}`);
          }
          return out;
        });
        expect(missed, `${year}`).toEqual([]);
      }
    });
  }
}

/** PR 28 CI: under load the 3D view opened with its picture below the window, so a drag at its centre missed it.
 * Opened, the whole picture is in sight, and the turn buttons work as soon as they can be pressed. */
test("PR 28 CI: the 3D view opens with its whole picture in sight, under a slowed processor too", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await page.goto("/?mode=rambam&ru=e&rn=29&rs=0&lang=en");
  await page.getByTestId("rambam-3d").click();
  const view = page.getByTestId("spheres3d");
  await expect(view).toHaveAttribute("data-ready", "1");
  const box = (await view.locator("canvas").boundingBox())!;
  const vh = page.viewportSize()!.height;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(vh + 1);
  await page.getByTestId("spheres3d-left").click();
  await expect.poll(async () => Number(await view.getAttribute("data-azimuth"))).not.toBeCloseTo(0, 3);
});
