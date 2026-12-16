import { expect, test } from "@playwright/test";

// U6 step 2: the Next event buttons run the clock to the next sunset, new Moon, molad, season or Rosh Hashanah.
const START = "/?jd=2461406.5&lang=en"; // 1 January 2027, 00:00 UT

test("Next runs the clock to each kind of event and says what was reached", async ({ page }) => {
  await page.goto(START);
  const kind = page.getByTestId("clock-next-kind");
  const next = page.getByTestId("clock-next");
  const reached = page.getByTestId("clock-next-reached");

  await kind.selectOption("sunset");
  await next.click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-01-01");
  await expect(reached).toContainText("a new Hebrew day begins");
  await expect(reached).toContainText("Real data");
  await expect(page.getByTestId("clock-play")).toHaveText("Play");

  await kind.selectOption("newMoon");
  await next.click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-01-07");
  await expect(reached).toContainText("same longitude");

  await kind.selectOption("molad");
  await next.click();
  await expect(reached).toContainText("Molad by the Rambam's calculation");
  await expect(reached).toContainText("The Rambam's calculation");

  await kind.selectOption("season");
  await next.click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-03-20");
  await expect(reached).toContainText("March equinox");

  await kind.selectOption("roshHashanah");
  await next.click();
  await expect(page.getByTestId("clock-date")).toHaveText("2027-10-01");
  await expect(reached).toContainText("1 Tishrei 5788");
});

test("in the Calculator the Next buttons are locked with the rest of the clock", async ({ page }) => {
  await page.goto("/?mode=calculator&hd=4938-2-2&lang=en");
  await expect(page.getByTestId("clock-next")).toBeDisabled();
  await expect(page.getByTestId("clock-next-kind")).toBeDisabled();
  await expect(page.getByTestId("clock-date")).toHaveText("1178-04-20");
});
