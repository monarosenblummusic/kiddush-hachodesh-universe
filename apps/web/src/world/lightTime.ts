/**
 * Light-time (ARCHITECTURE 3.3, U2 item 5). "As you would see it": every body where it was when the light now
 * reaching the eye left it, by `sky.lightTimeDays` (SPEC-SKY 6: the body at jd − τ, the eye at jd, no aberration).
 * The result has the shape of `positionsAt`, in SOLAR (AU), so the layers draw it unchanged. Cached per jd and
 * eye cell (the eye rounded to 1e-9 AU, 150 m).
 */
import { quatIdentity, type Position } from "@khu/frames";
import { BODY_IDS, KM_PER_AU, earthOrientation, isVisibleAt, observerPosition, solarPosition, JERUSALEM, type BodyId } from "@khu/ephemeris";
import { lightTimeDays } from "@khu/sky";
import { formatLightTime } from "../ui/format.ts";
import { seenHook, tree, type Cache } from "./world.ts";
import type { Observer } from "./observer.ts";

export type Seen = Cache & { tauDays: Map<BodyId, number> };

const C_M_S = 299_792_458;
let last: { key: string; seen: Seen } | null = null;

/** Each body as seen from `eye` at `jd`, with its light-time in days. */
export function seenFrom(eye: Position, jd: number): Seen {
  const o = tree.toFrame(eye, "SOLAR", jd);
  const key = `${jd}|${Math.round(o.x * 1e9)},${Math.round(o.y * 1e9)},${Math.round(o.z * 1e9)}`;
  if (last && last.key === key) return last.seen;
  const observer = [o.x, o.y, o.z] as const;
  const bodies = new Map<BodyId, Position>();
  const tauDays = new Map<BodyId, number>();
  for (const id of BODY_IDS) {
    if (!isVisibleAt(id, jd)) continue;
    const r = lightTimeDays((t) => {
      const p = solarPosition(id, t);
      return [p.x, p.y, p.z] as const;
    }, observer, jd);
    bodies.set(id, { frame: "SOLAR", x: r.seen[0], y: r.seen[1], z: r.seen[2] });
    tauDays.set(id, r.tauDays);
  }
  // Jerusalem and the Earth's turning, as they were when the Earth's light left.
  const tE = jd - (tauDays.get("Earth") ?? 0);
  const earth = bodies.get("Earth")!;
  const j = observerPosition(tE, JERUSALEM);
  const seen: Seen = {
    jd,
    bodies,
    tauDays,
    earthQ: tauDays.has("Earth") ? earthOrientation(tE) : quatIdentity(),
    jerusalem: { frame: "SOLAR", x: earth.x + j.x / KM_PER_AU, y: earth.y + j.y / KM_PER_AU, z: earth.z + j.z / KM_PER_AU },
  };
  last = { key, seen };
  return seen;
}
seenHook.fn = seenFrom;

/** The switch: "as it is now" or "as you would see it". It changes nothing else, and never the clock. */
export function setLightTime(o: Observer, lightTime: "now" | "seen"): Observer {
  if (o.controller.kind === "flight") return { ...o, lightTime, controller: { ...o.controller, to: { ...o.controller.to, lightTime } } };
  return { ...o, lightTime };
}

/** The echo's label: at the ghost "Mars now · seen 14.9 min late"; under the body's own name "seen 14.9 min late". */
export function echoText(id: BodyId, tauS: number, lang: string, t: (key: string, o?: Record<string, string>) => string, atGhost = true): string {
  const gap = formatLightTime(tauS * C_M_S, lang, 3);
  return atGhost ? t("echo.label", { name: t(`body.${id}`), gap }) : t("echo.under", { gap });
}
