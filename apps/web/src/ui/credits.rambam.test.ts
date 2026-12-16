/** ARCHITECTURE 9 (Rambam section): the Wikisource transcription quoted in the section is credited on the attribution page. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { creditsFrom, type Manifest } from "./credits.ts";

const manifest = JSON.parse(readFileSync(new URL("../../public/data/manifest.json", import.meta.url), "utf8")) as Manifest;

describe("the Rambam's Hebrew is credited", () => {
  it("names Hebrew Wikisource and its licence, CC BY-SA 4.0", () => {
    const c = creditsFrom(manifest).filter((x) => x.licence === "CC BY-SA 4.0" && /Wikisource/.test(x.credit));
    expect(c).toHaveLength(1);
    expect(c[0]!.credit).toContain("via the Sefaria export");
  });
});
