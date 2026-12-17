import { expect, test, type Page } from "@playwright/test";

// R4 audit (docs/audits/R4-AUDIT.md), written before the fixes: B1 (beat f6's reason), B2 (the second latitude's
// line), S2 (the change of sight's card), S5 (the horizon sketch's layout), S6 and S7 (every card of Diagram 4 opens,
// with the labels on and with them off), S8 (the chart names the half of the mazalot whose bounds it draws).
// The Playwright projects run each test on desktop and on a phone.
const plain = (page: Page, id: string) => page.getByTestId(id).first().evaluate((el) => (el.textContent ?? "").replace(/[⁦-⁩]/g, ""));

test("R4 audit B2: the second latitude takes the change of sight of 17:8, with both directions", async ({ page }) => {
  for (const [day, want] of [
    [324, "second latitude: 0°10′ north − 0°12′ = 0°02′ south"],
    [1209, "second latitude: 0°21′ north − 0°27′ = 0°06′ south"],
    [29, "second latitude: 3°53′ south + 0°10′ = 4°03′ south"],
  ] as const) {
    await page.goto(`/?mode=rambam&ru=f&rn=${day}&rs=4&lang=en`);
    await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-n", String(day));
    expect(await plain(page, "line-parallax"), `day ${day}`).toContain(want);
  }
  await page.goto("/?mode=rambam&ru=f&rn=324&rs=4&lang=he");
  expect(await plain(page, "line-parallax")).toContain("0°10′ צפוני − 0°12′ = 0°02′ דרומי");
});

test("R4 audit B1 and S1: beats f6 and f7 name the limit that decides each evening", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rs=5&lang=en");
  const f6 = await plain(page, "beat-say");
  expect(f6).toContain("above 10° but not above 11°");
  expect(f6).toContain("12°");
  expect(f6).not.toContain("below 10°");
  await page.goto("/?mode=rambam&ru=f&rs=6&lang=en");
  const f7 = await plain(page, "beat-say");
  expect(f7).toContain("above 11° but not above 12°");
  expect(f7).toContain("11° or more");
});

test("R4 audit S2: the change of sight's card shows 1°00′ and the second longitude it gives", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=en");
  await page.getByTestId("label-long2").click();
  await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "parallax");
  expect(await plain(page, "card-value")).toContain("1°00′ → 10°27′");
});

/** Every card of Diagram 4, and the part or line that opens it. */
const PARTS: [string, string][] = [
  ["part-horizon", "horizon"],
  ["part-visSun", "visSun"],
  ["part-long1", "long1"],
  ["part-lat1", "lat1"],
  ["part-long2", "parallax"],
  ["part-lat2", "lat2"],
  ["part-moonSeen", "lat2"],
  ["part-long3", "long3"],
  ["part-long4", "long4"],
  ["part-geo", "geo"],
  ["part-arc", "arc"],
  ["part-quick", "quickRules"],
  ["part-region", "limits"],
  ["part-tonight", "verdict"],
  ["line-circuit", "circuit"],
];

for (const labels of [true, false]) {
  test(`R4 audit S6–S7: every card of Diagram 4 opens from the drawing, labels ${labels ? "on" : "off"}`, async ({ page }) => {
    await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=en");
    if (!labels) {
      await page.getByTestId("rambam-layer-labels").uncheck();
      await expect(page.locator("[data-testid=vis-diagram] .rambam-label")).toHaveCount(0);
    }
    const opened = new Set<string>();
    for (const [part, card] of PARTS) {
      // The region and the horizon are tapped on their shaded areas, which the middle of the whole group may miss.
      if (part === "part-horizon") {
        // The ground, near its lower corner, away from the Sun and the marks.
        const ground = page.getByTestId(part).locator("rect").first();
        const box = (await ground.boundingBox())!;
        await ground.click({ position: { x: 6, y: box.height - 6 }, timeout: 3000 });
      } else if (part === "part-quick") {
        // Its upper line, near the top, which the evening's point does not cover.
        const rules = page.getByTestId(part);
        const box = (await rules.boundingBox())!;
        await rules.click({ position: { x: box.width - 0.5, y: box.height * 0.15 }, timeout: 3000 });
      } else {
        const target = part === "part-region" ? page.getByTestId(part).locator("rect").first() : page.getByTestId(part).first();
        await target.click({ timeout: 3000 });
      }
      await expect(page.getByTestId("rambam-card"), part).toHaveAttribute("data-card", card);
      await page.getByTestId("rambam-card-close").click();
      opened.add(card);
    }
    // The Moon's true place is the handle: a tap opens the first longitude.
    await page.getByTestId("part-moonTrue").click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "long1");
    await page.getByTestId("rambam-card-close").click();
    expect(opened.size).toBe(14);
  });
}

/** What on the horizon sketch is out of place: labels over marks, outside the drawing, leaders missing or crossing; parts no tap reaches. */
function sketchFaults(page: Page) {
  return page.getByTestId("vis-diagram").evaluate((d) => {
    const out: string[] = [];
    const host = d.getBoundingClientRect();
    const screenW = document.documentElement.clientWidth;
    const inter = (a: DOMRect, b: DOMRect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const labels = [...d.querySelectorAll<HTMLElement>(".rambam-label")];
    const marks = [...d.querySelectorAll<SVGGraphicsElement>(".pt, .tick-mark")];
    for (const l of labels) {
      const r = l.getBoundingClientRect();
      if (r.left < Math.max(host.left, 0) - 1 || r.right > Math.min(host.right, screenW) + 1 || r.top < host.top - 1 || r.bottom > host.bottom + 1) out.push(`${l.dataset.testid} outside the drawing`);
      for (const m of marks) {
        const b = m.getBoundingClientRect();
        const grown = new DOMRect(b.x - 0.5, b.y - 0.5, b.width + 1, b.height + 1);
        if (inter(r, grown) > 1) out.push(`${l.dataset.testid} over ${m.closest("[data-testid]")?.getAttribute("data-testid")}`);
      }
    }
    // Each label of a mark on the road has a leader from the mark to it, and the leaders keep the marks' order.
    const callouts = labels.filter((l) => l.classList.contains("rambam-callout"));
    const ends: { y: number; from: number }[] = [];
    for (const l of callouts) {
      const id = l.dataset.testid!.replace("label-", "");
      const lead = d.querySelector<SVGLineElement>(`[data-testid="leader-${id}"]`);
      if (!lead) {
        out.push(`no leader for ${id}`);
        continue;
      }
      const svg = lead.ownerSVGElement!;
      const ctm = svg.getScreenCTM()!;
      const p = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(ctm);
      const a = p(lead.x1.baseVal.value, lead.y1.baseVal.value);
      const b = p(lead.x2.baseVal.value, lead.y2.baseVal.value);
      const r = l.getBoundingClientRect();
      const near = b.x >= r.left - 3 && b.x <= r.right + 3 && b.y >= r.top - 3 && b.y <= r.bottom + 3;
      if (!near) out.push(`leader of ${id} does not reach its label`);
      ends.push({ y: r.top + r.height / 2, from: a.y });
    }
    const byLabel = [...ends].sort((p, q) => p.y - q.y).map((e) => e.from);
    for (let i = 1; i < byLabel.length; i++) if (byLabel[i]! < byLabel[i - 1]! - 1) out.push("leaders cross");
    return out;
  });
}

/** Parts of the sketch that no tap reaches at any point of their drawn shape. */
function unreachable(page: Page) {
  return page.getByTestId("vis-diagram").evaluate((d) => {
    const out: string[] = [];
    for (const g of d.querySelectorAll<SVGGElement>("svg > [data-testid^=part-]")) {
      const id = g.dataset.testid!;
      if (id === "part-horizon") continue;
      const pts: [number, number][] = [];
      for (const s of g.querySelectorAll<SVGGraphicsElement>(".ln, .pt")) {
        const svg = s.ownerSVGElement!;
        const ctm = svg.getScreenCTM()!;
        if (s instanceof SVGLineElement) {
          for (let k = 0; k <= 10; k++) {
            const x = s.x1.baseVal.value + ((s.x2.baseVal.value - s.x1.baseVal.value) * k) / 10;
            const y = s.y1.baseVal.value + ((s.y2.baseVal.value - s.y1.baseVal.value) * k) / 10;
            const q = new DOMPoint(x, y).matrixTransform(ctm);
            pts.push([q.x, q.y]);
          }
        } else {
          // A dot: its centre and four points halfway to its edge.
          const b = s.getBoundingClientRect();
          const [cx, cy, h] = [b.x + b.width / 2, b.y + b.height / 2, b.width / 4];
          pts.push([cx, cy], [cx + h, cy], [cx - h, cy], [cx, cy + h], [cx, cy - h]);
        }
      }
      const reached = pts.some(([x, y]) => document.elementFromPoint(x, y)?.closest("[data-testid^=part-]") === g);
      if (!reached) out.push(id);
    }
    return out;
  });
}

const EVENINGS = [28, 29, 30, 58, 59, 176, 324, 382, 441, 1209, 307855];

for (const lang of ["en", "he"] as const) {
  test(`R4 audit S5 (${lang}): on the horizon sketch no label lies over a mark or past the edge, and each mark's label has its leader`, async ({ page }) => {
    const bad: string[] = [];
    for (const day of EVENINGS) {
      for (const rs of [0, 4]) {
        await page.goto(`/?mode=rambam&ru=f&rn=${day}&rs=${rs}&lang=${lang}`);
        await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-n", String(day));
        await page.getByTestId("vis-diagram").scrollIntoViewIfNeeded();
        await page.waitForTimeout(150);
        bad.push(...(await sketchFaults(page)).map((f) => `day ${day} beat ${rs}: ${f}`));
      }
    }
    expect(bad).toEqual([]);
  });
}

test("R4 audit S5: with the labels off, a tap reaches every part of the sketch", async ({ page }) => {
  const bad: string[] = [];
  for (const day of EVENINGS) {
    await page.goto(`/?mode=rambam&ru=f&rn=${day}&rs=4&lang=en`);
    await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-n", String(day));
    await page.getByTestId("rambam-layer-labels").uncheck();
    await page.getByTestId("vis-diagram").scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    bad.push(...(await unreachable(page)).map((p) => `day ${day}: ${p}`));
  }
  expect(bad).toEqual([]);
});

test("R4 audit S5: the sketch uses its room: the example's marks span a fifth of the drawing", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=en");
  const span = await page.getByTestId("vis-diagram").evaluate((d) => {
    const host = d.getBoundingClientRect();
    const sun = d.querySelector("[data-testid=part-visSun] .pt")!.getBoundingClientRect();
    const moon = d.querySelector("[data-testid=part-moonTrue] .pt")!.getBoundingClientRect();
    return Math.hypot(moon.x - sun.x, moon.y - sun.y) / host.width;
  });
  expect(span).toBeGreaterThan(0.2);
});

test("R4 audit S8: the chart says whose bounds it draws, on an evening he computes and on one he does not", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=5&lang=en");
  await expect(page.getByTestId("vis-chart-half")).toContainText("Gedi");
  await expect(page.getByTestId("vis-chart-half")).toContainText("9°");
  await page.goto("/?mode=rambam&ru=f&rn=100&rs=5&lang=en");
  await expect(page.getByTestId("vis-chart-half")).toContainText(/Gedi|Sartan/);
  await page.goto("/?mode=rambam&ru=f&rn=100&rs=5&lang=he");
  await expect(page.getByTestId("vis-chart-half")).toBeVisible();
});

test("R4 re-check N4: the Moon's drag area is at least 24 px across, and a drag from its edge chooses another evening", async ({ page }) => {
  await page.goto("/?mode=rambam&ru=f&rn=29&rs=4&lang=en");
  await expect(page.getByTestId("vis-diagram")).toHaveAttribute("data-n", "29");
  await page.getByTestId("vis-diagram").scrollIntoViewIfNeeded();
  const area = page.getByTestId("moon-drag-area");
  await expect.poll(async () => (await area.boundingBox())!.width).toBeGreaterThanOrEqual(23.5);
  const b = (await area.boundingBox())!;
  const moon = (await page.getByTestId("part-moonTrue").locator(".pt").boundingBox())!;
  const cy = moon.y + moon.height / 2;
  // Start on the area's edge, beyond the Moon's own dot, where no other part is drawn.
  const dx = b.x + b.width / 2 > moon.x + moon.width / 2 ? 1 : -1;
  const start = { x: moon.x + moon.width / 2 + dx * (b.width / 2 - 2), y: cy };
  const hit = await page.evaluate(({ x, y }) => {
    const e = document.elementFromPoint(x, y);
    return e?.getAttribute("data-testid") ?? e?.closest("[data-testid]")?.getAttribute("data-testid") ?? "";
  }, start);
  test.skip(hit !== "moon-drag-area" && hit !== "part-moonTrue", `another part is drawn at the area's edge (${hit})`);
  // Away from the Sun along the road, as in the drag test of rambam-visibility.spec.ts.
  const sun = (await page.getByTestId("part-visSun").locator("circle").first().boundingBox())!;
  const ux = moon.x + moon.width / 2 - (sun.x + sun.width / 2);
  const uy = cy - (sun.y + sun.height / 2);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let k = 1; k <= 10; k++) await page.mouse.move(start.x + (k / 10) * ux * 0.9, start.y + (k / 10) * uy * 0.9);
  await page.mouse.up();
  await expect(page.getByTestId("vis-diagram")).not.toHaveAttribute("data-n", "29");
});
