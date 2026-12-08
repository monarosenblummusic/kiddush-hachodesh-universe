/**
 * The globe inset of Stand (JOURNEYS 4.1, ARCHITECTURE 1.2 row 8): a small orthographic picture of the world,
 * centred where you stand, north up and east right, with the edge of day drawn on it. Tapping it stands you
 * somewhere else; "Follow the sunrise line" carries you along the morning edge of day. Pure.
 * Picture coordinates: the disc has radius 1, x to the right, y up.
 */
import { sunBodyFixed, sunriseLongitude, type BodyId } from "@khu/ephemeris";
import { standAt, type Observer } from "./observer.ts";

const DEG = Math.PI / 180;

/** Where a place is drawn on a globe centred on (lat0, lon0). */
export function globeProject(latDeg: number, lonDeg: number, lat0Deg: number, lon0Deg: number): { x: number; y: number; visible: boolean } {
  const φ = latDeg * DEG;
  const φ0 = lat0Deg * DEG;
  const dλ = (lonDeg - lon0Deg) * DEG;
  const cosc = Math.sin(φ0) * Math.sin(φ) + Math.cos(φ0) * Math.cos(φ) * Math.cos(dλ);
  const x = Math.cos(φ) * Math.sin(dλ);
  const y = Math.cos(φ0) * Math.sin(φ) - Math.sin(φ0) * Math.cos(φ) * Math.cos(dλ);
  return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y, visible: cosc >= 0 };
}

/** The place drawn at (x, y) on a globe centred on (lat0, lon0), or null off the disc. */
export function globeUnproject(x: number, y: number, lat0Deg: number, lon0Deg: number): { latDeg: number; lonDeg: number } | null {
  const ρ = Math.hypot(x, y);
  if (ρ > 1) return null;
  if (ρ === 0) return { latDeg: lat0Deg, lonDeg: lon0Deg };
  const c = Math.asin(ρ);
  const φ0 = lat0Deg * DEG;
  const lat = Math.asin(Math.cos(c) * Math.sin(φ0) + (y * Math.sin(c) * Math.cos(φ0)) / ρ);
  const lon = lon0Deg * DEG + Math.atan2(x * Math.sin(c), ρ * Math.cos(c) * Math.cos(φ0) - y * Math.sin(c) * Math.sin(φ0));
  return { latDeg: lat / DEG, lonDeg: ((((lon / DEG + 180) % 360) + 360) % 360) - 180 };
}

/** `count` points of the edge of day (where the Sun is on the horizon), as latitude and longitude. */
export function globeTerminator(id: BodyId, jd: number, count: number): { latDeg: number; lonDeg: number }[] {
  const s = sunBodyFixed(id, jd);
  // Two unit vectors square to the Sun's direction span the great circle of the terminator.
  const a = Math.abs(s.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  const u0 = { x: a.y * s.z - a.z * s.y, y: a.z * s.x - a.x * s.z, z: a.x * s.y - a.y * s.x };
  const n = Math.hypot(u0.x, u0.y, u0.z);
  const u = { x: u0.x / n, y: u0.y / n, z: u0.z / n };
  const v = { x: s.y * u.z - s.z * u.y, y: s.z * u.x - s.x * u.z, z: s.x * u.y - s.y * u.x };
  const out: { latDeg: number; lonDeg: number }[] = [];
  for (let i = 0; i < count; i++) {
    const t = (2 * Math.PI * i) / count;
    const p = { x: u.x * Math.cos(t) + v.x * Math.sin(t), y: u.y * Math.cos(t) + v.y * Math.sin(t), z: u.z * Math.cos(t) + v.z * Math.sin(t) };
    out.push({ latDeg: Math.asin(Math.max(-1, Math.min(1, p.z))) / DEG, lonDeg: Math.atan2(p.y, p.x) / DEG });
  }
  return out;
}

/** Stand at another place on the same world, looking the same way. */
export function standElsewhere(o: Observer, latDeg: number, lonDeg: number): Observer {
  const a = o.anchor;
  if (a.kind !== "site" || o.controller.kind !== "stand") return o;
  return standAt(a.body, latDeg, lonDeg, o.controller, o.fovDeg);
}

/** Start following the sunrise line at this latitude, or stop where the line has brought you. */
export function toggleSunrise(o: Observer, jd: number): Observer {
  const a = o.anchor;
  if (a.kind !== "site" || o.controller.kind !== "stand") return o;
  if (a.follow === "sunrise") return standAt(a.body, a.latDeg, sunriseLongitude(a.body as BodyId, a.latDeg, jd), o.controller, o.fovDeg);
  return standAt(a.body, a.latDeg, a.lonDeg, o.controller, o.fovDeg, "sunrise");
}
