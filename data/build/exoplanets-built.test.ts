/** U3 item 6: the built exoplanet file holds what the manifest says, and well-known systems sit on the right stars. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DATA = join(import.meta.dirname, "..", "..", "apps", "web", "public", "data");
const raw = readFileSync(join(DATA, "exoplanets.json"), "utf8");
const X = JSON.parse(raw) as { format: string; hosts: { star: string; name: string; planets: { name: string; a: number | null }[] }[] };
const manifest = JSON.parse(readFileSync(join(DATA, "manifest.json"), "utf8")) as { files: { path: string; sha256?: string; report?: { matchedHosts: number }; source?: { sha256: string; credit: string } }[] };
const proper = JSON.parse(readFileSync(join(DATA, "names", "proper.json"), "utf8")) as [number, string, string][];
const host = (n: string) => X.hosts.find((h) => h.name === n)!;

describe("exoplanets.json", () => {
  it("matches its manifest entry: hash, the pinned archive download, the archive's acknowledgement", () => {
    const e = manifest.files.find((f) => f.path === "exoplanets.json")!;
    expect(e.sha256).toBe(createHash("sha256").update(raw).digest("hex"));
    expect(e.source?.sha256).toBe("e5fb496b13db11a7b1cfe4cd2bbae3dda8a81a893d343cdd3b33cc749ee2d0c5");
    expect(e.source?.credit).toContain("NASA Exoplanet Archive");
    expect(e.report?.matchedHosts).toBe(X.hosts.length);
    expect(X.format).toBe("khu-exoplanets-1");
  });
  it("Proxima Centauri's planets are on HYG's Proxima Centauri, inner first", () => {
    const prox = proper.find((p) => p[1] === "Proxima Centauri")!;
    expect(host("Proxima Cen").star).toBe(`hyg:${prox[0]}`);
    const a = host("Proxima Cen").planets.map((p) => p.a!);
    expect([...a].sort((x, y) => x - y)).toEqual(a);
  });
  it("TRAPPIST-1's seven planets are on its Gaia star (it is too faint for HYG)", () => {
    const t = host("TRAPPIST-1");
    expect(t.star.startsWith("gaia:")).toBe(true);
    expect(t.planets.map((p) => p.name.slice(-1))).toEqual(["b", "c", "d", "e", "f", "g", "h"]);
  });
  it("every host is one star, named once", () => {
    expect(new Set(X.hosts.map((h) => h.star)).size).toBe(X.hosts.length);
  });
});
