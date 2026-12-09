/**
 * ARCHITECTURE 6.5: URL v2. A version 2 link is a version 1 link with more fields; no version 1 field
 * changes. Every version 1 link in the golden file opens the same view through the Observer.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { DEFAULT_VIEW, parseView, serializeView, type View } from "./url.ts";
import { linkFields, observerFromV1, observerFromView, observerPose, orbitAt, standAt, startFlight } from "./world/observer.ts";
import { observerWorld as W } from "./world/world.ts";
import { setAim } from "./render/aim.ts";
import type { V1Answer } from "./testing/v1links.ts";

const D: View = { ...DEFAULT_VIEW, jd: 2461000.5, lang: "en" };
const golden = JSON.parse(readFileSync(new URL("./url.v1-golden.json", import.meta.url), "utf8")) as { answers: V1Answer[] };
const cam = new PerspectiveCamera();
const withoutUndefined = (v: object) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined));
const hasDist = (link: string) => new URLSearchParams(link).has("dist");

describe("version 1 links are untouched (ARCHITECTURE 6.5 rules 1 and 3)", () => {
  it("every golden link parses to the view it parsed to before", () => {
    for (const a of golden.answers) expect(withoutUndefined(parseView(a.link, D))).toStrictEqual(a.view);
  });

  it("every golden link opens the same view through the Observer: position and orientation bit-identical", () => {
    for (const a of golden.answers) {
      const view = parseView(a.link, D);
      const pose = observerPose(observerFromView(view, hasDist(a.link)), W, a.jd, 0);
      expect({ ...pose.position }, a.link).toStrictEqual(a.position);
      setAim(cam, pose.aim, pose.up);
      expect([cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, cam.quaternion.w], a.link).toStrictEqual(a.quaternion);
    }
  });

  it("fields of version 2 mean nothing without v=2", () => {
    const v = parseView("?focus=Mars&ctl=stand&az=1&el=0.2&site=31,35&look=90,5&fov=10&lt=1&dy=5&ov=ecliptic", D);
    expect(withoutUndefined(v)).toStrictEqual(withoutUndefined(parseView("?focus=Mars", D)));
  });

  it("v=2 with no new field opens exactly what the version 1 link opens", () => {
    const v1 = parseView("?jd=2461383.5&focus=Jupiter&dist=3e9", D);
    const v2 = parseView("?jd=2461383.5&focus=Jupiter&dist=3e9&v=2", D);
    expect(observerFromView(v2, true)).toStrictEqual(observerFromV1(v1, true));
  });
});

describe("version 2 fields (ARCHITECTURE 6.5)", () => {
  const LINK = "?jd=2461383.5&focus=Earth&dist=2e7&lang=he&v=2&ctl=stand&az=-3.02&el=0.41&site=31.7781,35.2354&look=270,10&fov=30&pos=SOLAR:1.5,-0.25,1e-7&q=0,0,0,1&lt=1&dy=-2000&ov=ecliptic,horizon-grid";

  it("parses each one", () => {
    expect(parseView(LINK, D)).toMatchObject({
      v: 2,
      ctl: "stand",
      az: -3.02,
      el: 0.41,
      site: { lat: 31.7781, lon: 35.2354 },
      look: { az: 270, alt: 10 },
      fov: 30,
      pos: { frame: "SOLAR", x: 1.5, y: -0.25, z: 1e-7 },
      q: [0, 0, 0, 1],
      lt: true,
      dy: -2000,
      ov: ["ecliptic", "horizon-grid"],
    });
  });

  it("a frame id with colons and commas survives in pos", () => {
    expect(parseView("?v=2&pos=SITE:Earth:31.7781,35.2354:0,0,1.7", D).pos).toStrictEqual({ frame: "SITE:Earth:31.7781,35.2354", x: 0, y: 0, z: 1.7 });
  });

  it("a bad field falls back alone; the rest of the link still works", () => {
    const bad: Record<string, string> = {
      ctl: "walk",
      az: "east",
      el: "2",
      site: "95,35",
      look: "270",
      fov: "0",
      pos: "SOLAR:1,2",
      q: "0,0,0,2",
      lt: "yes",
      dy: "Infinity",
      ov: "ecliptic,<script>",
    };
    for (const [k, raw] of Object.entries(bad)) {
      const v = parseView(`?jd=2461383.5&focus=Moon&v=2&${k}=${encodeURIComponent(raw)}&fov=20`, D);
      expect(v[k as keyof View], k).toBeUndefined();
      expect(v.focus).toBe("Moon");
      if (k !== "fov") expect(v.fov).toBe(20);
    }
  });

  it("the parser fills in no defaults (rule 3)", () => {
    expect(withoutUndefined(parseView("?v=2", D))).toStrictEqual({ ...withoutUndefined(D), v: 2 });
  });

  it("parse(serialize(v)) is v, for version 2 views too", () => {
    const views: View[] = [
      { ...D, v: 2, ctl: "orbit", az: -1.25, el: 0.3125, fov: 30 },
      { ...D, v: 2, ctl: "stand", site: { lat: 31.7781, lon: 35.2354 }, look: { az: 90.5, alt: -3 }, lt: true },
      { ...D, mode: "calculator", hdate: { y: 4938, m: 2, d: 2 }, v: 2, pos: { frame: "SOLAR", x: 0.1 + 0.2, y: -1e-300, z: 12345.678901234567 }, q: [0.5, -0.5, 0.5, 0.5], dy: 1.5, ov: ["ecliptic"] },
    ];
    for (const v of views) expect(parseView(serializeView(v), D)).toStrictEqual({ ...v, hdate: v.hdate });
  });

  it("the writer writes the version 1 fields first, exactly as before, then v=2 and the new fields (rule 4)", () => {
    const v1: View = { mode: "explore", jd: 2461383.5, focus: "Mars", distanceMeters: 5789500, lang: "en" };
    const s = serializeView({ ...v1, v: 2, ctl: "orbit", az: -3.02, el: 0.41 });
    expect(s.startsWith(serializeView(v1) + "&")).toBe(true);
    expect(s.slice(serializeView(v1).length)).toBe("&v=2&ctl=orbit&az=-3.02&el=0.41");
  });
});

describe("the Observer a version 2 link opens", () => {
  const base = "?jd=2461383.5&focus=Mars&dist=5789500&v=2";

  it("Orbit at the link's angles and field of view", () => {
    const o = observerFromView(parseView(`${base}&ctl=orbit&az=-3.02&el=0.41&fov=30`, D), true);
    expect(o).toStrictEqual(orbitAt("Mars", { distanceMeters: 5789500, azimuth: -3.02, elevation: 0.41 }, 30));
  });

  it("Stand at an Earth site, looking where the link says", () => {
    const o = observerFromView(parseView("?focus=Earth&v=2&ctl=stand&site=31.7781,35.2354&look=250,4&fov=20", D), false);
    expect(o).toStrictEqual(standAt("Earth", 31.7781, 35.2354, { lookAzDeg: 250, lookAltDeg: 4 }, 20));
  });

  it("Stand looks west, just above the horizon, when the link has no look", () => {
    const o = observerFromView(parseView("?focus=Earth&v=2&ctl=stand&site=31.7781,35.2354", D), false);
    expect(o.controller).toStrictEqual({ kind: "stand", lookAzDeg: 270, lookAltDeg: 10 });
  });

  it("what U1 cannot open yet opens as Orbit: Stand with no site, Stand on another world, Fly", () => {
    const orbit = observerFromView(parseView(base, D), true);
    // U2 opens Stand on another world with a site, and Fly (owner decision U2-A9, 8 December 2026): those cases are tested below.
    for (const extra of ["&ctl=stand"]) {
      expect(observerFromView(parseView(base + extra, D), true), extra).toStrictEqual(orbit);
    }
  });

  it("U2: Stand on another world with a site opens as Stand there (U2 item 3, decision U2-A9)", () => {
    const o = observerFromView(parseView(`${base}&ctl=stand&site=10,20`, D), true);
    expect(o.controller.kind).toBe("stand");
    expect(o.anchor).toMatchObject({ kind: "site", body: "Mars", latDeg: 10, lonDeg: 20 });
  });

  it("U2: a Fly link opens Fly at its point and turn (U2 item 4, decision U2-A9)", () => {
    const o = observerFromView(parseView(`${base}&ctl=fly&pos=SOLAR:1,2,3&q=0,0,0,1`, D), true);
    expect(o.controller.kind).toBe("fly");
    expect(o.anchor).toMatchObject({ kind: "point", position: { frame: "SOLAR", x: 1, y: 2, z: 3 } });
  });

  it("lt=1 is 'as you would see it'; in the Calculator it is ignored (rule 5)", () => {
    expect(observerFromView(parseView(`${base}&lt=1`, D), true).lightTime).toBe("seen");
    expect(observerFromView(parseView(`${base}&lt=1&mode=calculator`, D), true).lightTime).toBe("now");
  });
});

describe("links written from the Observer", () => {
  it("Orbit writes its angles; field of view and light time only when they are not the default", () => {
    expect(linkFields(orbitAt("Mars", { distanceMeters: 1e7, azimuth: -3.02, elevation: 0.41 }))).toStrictEqual({ v: 2, ctl: "orbit", az: -3.02, el: 0.41 });
    expect(linkFields({ ...orbitAt("Mars", { distanceMeters: 1e7, azimuth: 0, elevation: 0 }, 30), lightTime: "seen" })).toStrictEqual({ v: 2, ctl: "orbit", az: 0, el: 0, fov: 30, lt: true });
  });

  it("Stand writes its site and look", () => {
    expect(linkFields(standAt("Earth", 31.7781, 35.2354, { lookAzDeg: 250, lookAltDeg: 4 }))).toStrictEqual({ v: 2, ctl: "stand", site: { lat: 31.7781, lon: 35.2354 }, look: { az: 250, alt: 4 } });
  });

  it("in flight, the link is where the flight ends", () => {
    const target = orbitAt("Moon", { distanceMeters: 5e7, azimuth: 1, elevation: 0.2 });
    const f = startFlight(orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 }), target, W, 2461383.5, 0, false);
    expect(f.controller.kind).toBe("flight");
    expect(linkFields(f)).toStrictEqual(linkFields(target));
  });

  it("a written link opens the same Observer", () => {
    const v1: View = { mode: "explore", jd: 2461383.5, focus: "Earth", distanceMeters: 2e7, lang: "en" };
    for (const o of [orbitAt("Earth", { distanceMeters: 2e7, azimuth: 0.123456789, elevation: -0.987654321 }, 12.5), standAt("Earth", 31.7781, 35.2354, { lookAzDeg: 123.4, lookAltDeg: 5.6 })]) {
      const back = observerFromView(parseView(serializeView({ ...v1, ...linkFields(o) }), D), true);
      expect(back).toStrictEqual(o);
    }
  });
});

describe("S3: a free point in a link (ARCHITECTURE 6.5 object ids; audit U1-AUDIT S3)", () => {
  const jd = 2461383.5;
  const here = orbitAt("Earth", { distanceMeters: 1.6e9, azimuth: -1.2, elevation: 0.35 });

  it("focus=@<frame>:<x>,<y>,<z> parses to a point with v=2, and is ignored without it", () => {
    const v = parseView("?focus=@EARTH:1.5,-2.25,3e5&v=2&ctl=orbit&az=0.5&el=-0.25", D);
    expect(v.point).toEqual({ frame: "EARTH", x: 1.5, y: -2.25, z: 3e5 });
    expect(v.focus).toBe(D.focus);
    expect(parseView("?focus=@EARTH:1.5,-2.25,3e5", D)).toStrictEqual(parseView("", D));
  });

  it("a point in a frame U1 does not know, or a malformed one, falls back alone", () => {
    expect(parseView("?focus=@SITE:Earth:40,-74:1,2,3&v=2", D).point).toBeUndefined();
    expect(parseView("?focus=@EARTH:1,2&v=2", D).point).toBeUndefined();
    expect(parseView("?focus=@EARTH:1,2,x&v=2", D).point).toBeUndefined();
  });

  it("the writer writes the point as the focus, and no dist", () => {
    const s = serializeView({ ...D, v: 2, ctl: "orbit", az: 0.5, el: -0.25, point: { frame: "SOLAR", x: 1.25, y: -0.5, z: 0.001 } });
    const p = new URLSearchParams(s);
    expect(p.get("focus")).toBe("@SOLAR:1.25,-0.5,0.001");
    expect(p.has("dist")).toBe(false);
    expect(parseView(s, D).point).toEqual({ frame: "SOLAR", x: 1.25, y: -0.5, z: 0.001 });
  });

  it("after Fly here the link names the point, and reopens at it, looking the same way", async () => {
    const { applyAction } = await import("./world/menu.ts");
    const { normalize, vec3 } = await import("@khu/frames");
    const flown = applyAction("flyHere", { kind: "point", direction: normalize(vec3(0.2, 0.9, -0.1)), distanceM: 4e8 }, here, W, jd, 0, true);
    const link = linkFields(flown);
    expect(link.point?.frame).toBe("SOLAR");
    const s = serializeView({ ...D, jd, ...link });
    expect(new URLSearchParams(s).has("dist")).toBe(false);
    const reopened = observerFromView(parseView(s, D), false);
    expect(reopened.anchor).toEqual(flown.anchor);
    const a = observerPose(flown, W, jd, 0);
    const b = observerPose(reopened, W, jd, 0);
    expect(W.tree.relative(a.position, b.position, jd, "EARTH")).toEqual(vec3(0, 0, 0));
    for (const k of ["x", "y", "z"] as const) expect(b.forward[k]).toBeCloseTo(a.forward[k], 12);
  });
});
