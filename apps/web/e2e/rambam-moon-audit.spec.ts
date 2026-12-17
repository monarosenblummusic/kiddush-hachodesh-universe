import { expect, test, type Page } from "@playwright/test";

// R3 audit (docs/audits/R3-AUDIT.md): B1, S1, S2, S4, S5 and S8, in both languages, on desktop and phone.
const plain = (s: string) => s.replace(/[⁦-⁩]/g, "").trim();

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

/** Every label on the Moon's diagram that carries a figure: its id and the figure. */
const numberedLabels = (page: Page) =>
  page.getByTestId("moon-diagram").evaluate((d) =>
    [...d.querySelectorAll<HTMLElement>(".rambam-label")]
      .filter((l) => l.querySelector(".rl-value"))
      .map((l) => ({ id: l.dataset.testid!, value: (l.querySelector(".rl-value")!.textContent ?? "").replace(/[⁦-⁩]/g, "").trim() })),
  );

/** B1's rule: no label carrying a number opens a card tagged as the Rambam's unless that card shows the same number. */
async function noFloatUnderHisName(page: Page) {
  for (const l of await numberedLabels(page)) {
    await page.getByTestId(l.id).evaluate((el) => (el as HTMLElement).click());
    const card = page.getByTestId("rambam-card");
    await expect(card).toBeVisible();
    const cls = (await page.getByTestId("source-chip").locator(".tag").getAttribute("class")) ?? "";
    if (cls.includes("tag-rambam")) {
      await expect(page.getByTestId("card-value"), `${l.id} shows ${l.value} under the Rambam's name`).toHaveCount(1);
      expect(plain(await page.getByTestId("card-value").innerText()), l.id).toContain(l.value);
    }
    await page.getByTestId("rambam-card-close").click();
  }
}

for (const lang of ["en", "he"] as const) {
  test(`R3 audit B1, S1 (${lang}): outside his window the equation and the Moon are Ptolemy's construction's, tagged Model`, async ({ page }) => {
    const errors = watchErrors(page);
    for (const n of [14, 35, 100]) {
      await page.goto(`/?mode=rambam&ru=e&rn=${n}&rs=4&lang=${lang}`);
      await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-ok", "0");
      await expect(page.getByTestId("label-moonEquation")).toHaveCount(0);
      await expect(page.getByTestId("label-fullEquation")).toBeVisible();
      await noFloatUnderHisName(page);
    }
    await page.goto(`/?mode=rambam&ru=e&rn=14&rs=4&lang=${lang}`);
    expect(plain(await page.getByTestId("label-fullEquation").innerText())).toContain("5°08′");
    await page.getByTestId("label-fullEquation").click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "fullEquation");
    await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(/tag-model/);
    await expect(page.getByTestId("source-chip")).toContainText(lang === "en" ? "Almagest" : "אלמגסט");
    await page.getByTestId("rambam-card-close").click();
    // The arc itself opens the same card.
    await page.getByTestId("part-moonEquation").evaluate((el) => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "fullEquation");
    await page.getByTestId("rambam-card-close").click();
    // S1: the Moon's own chip.
    await page.getByTestId("moon-grip").click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "moonBody");
    await expect(page.getByTestId("source-chip")).toContainText(lang === "en" ? "Almagest" : "אלמגסט");
    await expect(page.getByTestId("source-chip")).toContainText(lang === "en" ? "15:2" : "טו, ב");
    await page.getByTestId("rambam-card-close").click();
    // The tag list no longer says the angles are drawn at his figures.
    await page.getByTestId("rambam-tag").click();
    await expect(page.getByTestId("rambam-tag-list")).not.toContainText(lang === "en" ? "exactly" : "בדיוק");
    // On his own evening the label and the card are his again.
    await page.goto(`/?mode=rambam&ru=e&rn=29&rs=4&lang=${lang}`);
    await expect(page.getByTestId("label-moonEquation")).toBeVisible();
    await expect(page.getByTestId("label-fullEquation")).toHaveCount(0);
    await noFloatUnderHisName(page);
    expect(errors).toEqual([]);
  });

  test(`R3 audit S2 (${lang}): the Almagest layer shows its own Moon and its gap to his`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=e&rn=29&rs=0&lang=${lang}`);
    await expect(page.getByTestId("label-fullMoon")).toHaveCount(0);
    await page.getByTestId("rambam-layer-full").click();
    await expect(page.getByTestId("part-fullMoon")).toHaveCount(1);
    expect(plain(await page.getByTestId("label-fullMoon").innerText())).toContain("3′42″");
    await page.getByTestId("label-fullMoon").click();
    await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", "fullMoon");
    await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(/tag-model/);
    await expect(page.getByTestId("source-chip")).toContainText(lang === "en" ? "Almagest" : "אלמגסט");
    expect(plain(await page.getByTestId("card-value").innerText())).toContain("3′42″");
    await page.getByTestId("rambam-card-close").click();
    await page.getByTestId("label-fullDeferent").click();
    await expect(page.getByTestId("source-chip")).toContainText(lang === "en" ? "Not in the Rambam's text" : "אינה בדברי הרמב״ם");
    await page.getByTestId("rambam-card-close").click();
    await page.getByTestId("rambam-tag").click();
    await expect(page.getByTestId("rambam-tag-list")).toContainText(lang === "en" ? "full construction" : "הבנייה המלאה");
  });

  test(`R3 audit S4 (${lang}): no label lies over another or over the Moon, and the note leaves the mazalot's names clear`, async ({ page }) => {
    const bad: string[] = [];
    for (const n of [0, 5, 10, 11, 12, 13, 14, 20, 21, 28, 29, 30, 35, 45, 58, 59, 100]) {
      await page.goto(`/?mode=rambam&ru=e&rn=${n}&rs=4&lang=${lang}`);
      await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-n", String(n));
      await page.waitForTimeout(150);
      const found = await page.getByTestId("moon-diagram").evaluate((d) => {
        const out: string[] = [];
        const box = (e: Element) => e.getBoundingClientRect();
        const area = (r: DOMRect) => r.width * r.height;
        const inter = (a: DOMRect, b: DOMRect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        const labels = [...d.querySelectorAll<HTMLElement>(".rambam-label")];
        for (let i = 0; i < labels.length; i++) {
          const a = box(labels[i]!);
          // A tap at its centre reaches it.
          const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)?.closest(".rambam-label");
          if (hit !== labels[i]) out.push(`${labels[i]!.dataset.testid} is covered at its centre by ${(hit as HTMLElement | null)?.dataset.testid ?? "something else"}`);
          for (let j = i + 1; j < labels.length; j++) {
            const b = box(labels[j]!);
            const o = inter(a, b) / Math.min(area(a), area(b));
            if (o > 0.2) out.push(`${labels[i]!.dataset.testid} and ${labels[j]!.dataset.testid} overlap ${Math.round(o * 100)}%`);
          }
        }
        const moon = d.querySelector('[data-testid="part-moon"] circle');
        if (moon) {
          const m = box(moon);
          const c = [m.x + m.width / 2, m.y + m.height / 2] as const;
          for (const l of labels) {
            const r = box(l);
            if (c[0] > r.left && c[0] < r.right && c[1] > r.top && c[1] < r.bottom) out.push(`${l.dataset.testid} lies over the Moon`);
          }
        }
        const note = document.querySelector('[data-testid="moon-outside"]');
        if (note) for (const s of d.querySelectorAll(".rambam-sign")) if (inter(box(note), box(s)) > 0) out.push(`the note lies over ${s.textContent}`);
        return out;
      });
      bad.push(...found.map((f) => `day ${n}: ${f}`));
    }
    expect(bad).toEqual([]);
  });

  test(`R3 audit S4 (${lang}): the tag list leaves its tag clear; a second tap and Escape close it`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=e&rn=29&rs=4&lang=${lang}`);
    const tag = page.getByTestId("rambam-tag");
    await tag.click();
    const list = page.getByTestId("rambam-tag-list");
    await expect(list).toBeVisible();
    const reached = await tag.evaluate((el) => {
      const b = el.getBoundingClientRect();
      return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest("[data-testid]")?.getAttribute("data-testid");
    });
    expect(reached).toBe("rambam-tag");
    await tag.click();
    await expect(list).toHaveCount(0);
    await tag.click();
    await expect(list).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
  });

  test(`R3 audit S5 (${lang}): cards, the Almagest layer and enlarged, by taps`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/?mode=rambam&ru=e&rs=0&lang=${lang}`);
    if (lang === "he") await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const open = async (part: string, card: string, tag: string) => {
      await page.getByTestId(part).first().evaluate((el) => (el as HTMLElement).click());
      await expect(page.getByTestId("rambam-card")).toHaveAttribute("data-card", card);
      await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(new RegExp(`tag-${tag}`));
      await page.getByTestId("rambam-card-close").click();
    };
    await open("label-trueMoon", "trueMoon", "rambam");
    await open("label-meanMoon", "meanMoon", "rambam");
    await open("label-epicycle", "epicycle", "model");
    await open("label-carrier", "carrier", "model");
    await open("label-correctCourse", "correctCourse", "rambam");
    await open("label-moonEquation", "moonEquation", "rambam");
    await open("label-dblElong", "dblElong", "rambam");
    await open("label-head", "head", "rambam");
    await open("label-latitude", "latitude", "rambam");
    await open("label-inclined", "inclined", "model");
    await page.getByTestId("rambam-layer-full").click();
    await open("label-fullDeferent", "fullDeferent", "model");
    await page.getByTestId("rambam-layer-full").click();
    await page.getByTestId("rambam-scale-enlarged").click();
    await expect(page.getByTestId("moon-diagram")).toHaveAttribute("data-enlarged", "1");
    await expect(page.getByTestId("rambam-tag")).toHaveAttribute("data-tag", "illustration");
    expect(plain(await page.getByTestId("label-trueMoon").innerText())).toContain("48°35′39″");
    await page.getByTestId("moon-grip").click();
    await expect(page.getByTestId("source-chip").locator(".tag")).toHaveClass(/tag-illustration/);
    await page.getByTestId("rambam-card-close").click();
    await page.getByTestId("rambam-scale-true").click();
    await expect(page.getByTestId("rambam-tag")).toHaveAttribute("data-tag", "model");
    expect(errors).toEqual([]);
  });

  test(`R3 audit S8 (${lang}): the 3D view has a key`, async ({ page }) => {
    await page.goto(`/?mode=rambam&ru=e&rn=29&rs=0&lang=${lang}`);
    await page.getByTestId("rambam-3d").click();
    const key = page.getByTestId("spheres3d-key");
    await expect(key).toBeVisible();
    await expect(key.locator("li")).toHaveCount(7);
    for (const w of lang === "en" ? ["Earth", "Sun", "Moon", "head", "mazalot"] : ["הארץ", "השמש", "הירח", "הראש", "המזלות"]) await expect(key).toContainText(w);
  });
}

/** S5: a picture test of the Moon's diagram. The labels are hidden; the drawn pixels are read. */
test("R3 audit S5: the Moon's diagram draws the Earth, the Moon and its circles where the construction puts them", async ({ page }) => {
  for (const n of [29, 14]) {
    await page.goto(`/?mode=rambam&ru=e&rn=${n}&rs=4&lang=en`);
    await page.addStyleTag({ content: ".rambam-label, .rambam-sign, .moon-grip, .rambam-diagram-note { visibility: hidden !important; } .rambam-diagram .dim { opacity: 1 !important; }" });
    // The step dims the parts it does not name; the picture reads positions, so every part is drawn at full strength.
    const svg = page.getByTestId("moon-diagram").locator("svg");
    const sb = (await svg.boundingBox())!;
    const at = async (sel: string) => {
      const b = (await page.getByTestId(sel).locator("circle").first().boundingBox())!;
      return { x: b.x + b.width / 2 - sb.x, y: b.y + b.height / 2 - sb.y };
    };
    const moon = await at("part-moon");
    const earth = await at("part-earth");
    const png = await svg.screenshot();
    await test.info().attach(`moon-diagram-${n}`, { body: png, contentType: "image/png" });
    const px = await page.evaluate(
      async ({ b64, w, pts }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext("2d")!;
        g.drawImage(img, 0, 0);
        const s = img.width / w;
        return pts.map(([x, y]) => Array.from(g.getImageData(Math.round(x * s), Math.round(y * s), 1, 1).data));
      },
      { b64: png.toString("base64"), w: sb.width, pts: [[moon.x, moon.y], [earth.x, earth.y], [4, 4]] as [number, number][] },
    );
    const [m, e, bg] = px as [number[], number[], number[]];
    // The Moon is a bright dot (white on his evenings, the construction's teal on others), the Earth blue, the corner dark.
    if (n === 29) expect(Math.min(m[0]!, m[1]!, m[2]!), `day ${n} Moon ${m}`).toBeGreaterThan(150);
    else expect(Math.min(m[1]!, m[2]!), `day ${n} Moon ${m}`).toBeGreaterThan(150);
    expect(e[2]!, `day ${n} Earth ${e}`).toBeGreaterThan(e[0]!);
    expect(Math.max(bg[0]!, bg[1]!, bg[2]!), `day ${n} corner ${bg}`).toBeLessThan(80);
    // The Moon stands on the small circle: the drawn ring passes through it.
    const r = await page.getByTestId("part-epicycle").locator("circle").first().evaluate((c) => {
      const cx = Number(c.getAttribute("cx"));
      const cy = Number(c.getAttribute("cy"));
      return { cx, cy, r: Number(c.getAttribute("r")) };
    });
    const body = await page.getByTestId("part-moon").locator("circle").first().evaluate((c) => ({ x: Number(c.getAttribute("cx")), y: Number(c.getAttribute("cy")) }));
    expect(Math.hypot(body.x - r.cx, body.y - r.cy)).toBeCloseTo(r.r, 3);
  }
});
