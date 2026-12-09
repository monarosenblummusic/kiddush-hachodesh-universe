/**
 * The globe inset of Stand (JOURNEYS 4.1): a small globe of the world in a corner, centred where you stand, with
 * the edge of day on it. Tap it to stand somewhere else. "Follow the sunrise line" keeps the Sun on your horizon.
 * It reads the published store; a tap changes the Observer through the same path as the tap menu.
 */
import { useTranslation } from "react-i18next";
import { isBodyId, sunBodyFixed, sunriseLongitude, type BodyId } from "@khu/ephemeris";
import { useUi, useWorldView } from "../state/stores.ts";
import { world } from "../world/world.ts";
import { globeProject, globeTerminator, globeUnproject, standElsewhere, toggleSunrise } from "../world/globe.ts";

const R = 54; // picture radius, px
const DEG = Math.PI / 180;

function path(points: { latDeg: number; lonDeg: number }[], lat0: number, lon0: number, closed: boolean): string {
  let d = "";
  let pen = false;
  for (const p of closed ? [...points, points[0]!] : points) {
    const q = globeProject(p.latDeg, p.lonDeg, lat0, lon0);
    if (!q.visible) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${(q.x * R).toFixed(1)},${(-q.y * R).toFixed(1)}`;
    pen = true;
  }
  return d;
}

export function GlobeInset() {
  const { t } = useTranslation();
  const link = useWorldView((s) => s.link);
  const focus = useWorldView((s) => s.focus);
  const jd = useWorldView((s) => s.jd);
  // Explore only: a lesson or the Calculator places the eye itself, and its panel needs the room.
  const explore = useUi((s) => s.mode === "explore");
  if (!explore || !link || link.ctl !== "stand" || !link.site || !focus || !isBodyId(focus)) return null;
  const body: BodyId = focus;
  const a = world.observer.anchor;
  const following = a.kind === "site" && a.follow === "sunrise";
  const lat0 = link.site.lat;
  const lon0 = following ? sunriseLongitude(body, lat0, jd) : link.site.lon;

  const graticule: string[] = [];
  for (let lat = -60; lat <= 60; lat += 30) graticule.push(path(Array.from({ length: 73 }, (_, i) => ({ latDeg: lat, lonDeg: i * 5 - 180 })), lat0, lon0, false));
  for (let lon = -180; lon < 180; lon += 30) graticule.push(path(Array.from({ length: 37 }, (_, i) => ({ latDeg: i * 5 - 90, lonDeg: lon })), lat0, lon0, false));
  const edge = path(globeTerminator(body, jd, 96), lat0, lon0, true);
  const s = sunBodyFixed(body, jd);
  const sun = globeProject(Math.asin(s.z) / DEG, Math.atan2(s.y, s.x) / DEG, lat0, lon0);

  const onTap = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left - box.width / 2) / R;
    const y = -(e.clientY - box.top - box.height / 2) / R;
    const at = globeUnproject(x, y, lat0, lon0);
    if (!at) return;
    world.observer = standElsewhere(world.observer, at.latDeg, at.lonDeg);
    world.invalidate();
  };
  const onSunrise = () => {
    world.observer = toggleSunrise(world.observer, world.clock.jd);
    world.invalidate();
  };

  return (
    <section className="globe-inset" data-testid="globe-inset" aria-label={t("ground.globe", { world: t(`body.${body}`) })}>
      <svg width={2 * R + 4} height={2 * R + 4} viewBox={`${-R - 2} ${-R - 2} ${2 * R + 4} ${2 * R + 4}`} onClick={onTap} role="img" aria-label={t("ground.globe", { world: t(`body.${body}`) })}>
        <circle r={R} className="globe-disc" />
        {graticule.map((d, i) => (
          <path key={i} d={d} className="globe-grid" />
        ))}
        <path d={edge} className="globe-edge" />
        {sun.visible && <circle cx={sun.x * R} cy={-sun.y * R} r={3} className="globe-sun" />}
        <circle r={3.5} className="globe-here" data-testid="globe-here" />
      </svg>
      <button type="button" className={following ? "on" : ""} aria-pressed={following} onClick={onSunrise} data-testid="sunrise-line">
        {t(following ? "ground.sunriseStop" : "ground.sunrise")}
      </button>
    </section>
  );
}
