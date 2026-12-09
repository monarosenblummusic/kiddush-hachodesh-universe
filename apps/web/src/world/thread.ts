/**
 * The gold Thread (JOURNEYS 3.3, ARCHITECTURE 6.3 `thread-home`), drawn in the sky, with its menu: Take me home
 * and What time is it at home? (JOURNEYS 2.2–2.3). Pure apart from the cached ephemeris.
 */
import { add, cross, dot, length, normalize, scale, vec3, type Vec3 } from "@khu/frames";
import { JERUSALEM } from "@khu/ephemeris";
import { DEFAULT_LOOK, standAt, startFlight, type Observer, type ObserverWorld } from "./observer.ts";
import type { Shown } from "./pick.ts";

/** The overlay camera's reach, in km: a home farther than this is drawn at its direction (OverlayLayer SKY_KM). */
export const THREAD_FAR_KM = 1e9;
/** The Thread leaves the eye a little ahead and below, as a line held in the hand: 20 m ahead, 8 m down. */
const AHEAD_KM = 0.02;
const BELOW_KM = 0.008;
/** The arrow keeps this far inside the screen's edge, in CSS pixels: clear of the scale ladder along the end edge. */
export const EDGE_PX = 56;

/** The line to draw, camera-relative in km: from beside the eye to home (`homeKm`), capped at the far plane. */
export function threadLine(homeKm: Vec3, forward: Vec3, up: Vec3): { from: Vec3; to: Vec3 } {
  const f = normalize(forward);
  const from = add(scale(f, AHEAD_KM), scale(normalize(up), -BELOW_KM));
  const d = length(homeKm);
  return { from, to: d > THREAD_FAR_KM ? scale(homeKm, THREAD_FAR_KM / d) : homeKm };
}

export type ThreadMarker = { inView: boolean; x: number; y: number; angleRad: number };

/** The Thread as last drawn: its end on the screen, its direction (camera-relative km) and length (m). */
export const threadShown: { marker: ThreadMarker | null; dir: Vec3 | null; distanceM: number } = { marker: null, dir: null, distanceM: 0 };

/**
 * Where the Thread meets the screen (JOURNEYS 3.3): a ring on home when it is in view; otherwise an arrow on the
 * edge, pointing the short way round. `x`, `y` in CSS pixels from the top-left; `angleRad` on screen, y down.
 */
export type Insets = { top: number; bottom: number; left: number; right: number };
export function threadMarker(s: Shown, homeDir: Vec3, inset: Insets = { top: EDGE_PX, bottom: EDGE_PX, left: EDGE_PX, right: EDGE_PX }): ThreadMarker {
  const f = normalize(s.look);
  let right = cross(f, s.up ?? vec3(0, 0, 1));
  if (length(right) < 1e-12) right = cross(f, Math.abs(f.x) < 0.9 ? vec3(1, 0, 0) : vec3(0, 1, 0));
  right = normalize(right);
  const u = cross(right, f);
  const d = normalize(homeDir);
  const z = dot(d, f);
  const tanH = Math.tan(((s.fovDeg / 2) * Math.PI) / 180);
  const halfW = s.width / 2;
  const halfH = s.height / 2;
  if (z > 1e-9) {
    const x = halfW + (dot(d, right) / z / (tanH * (s.width / s.height))) * halfW;
    const y = halfH - (dot(d, u) / z / tanH) * halfH;
    // In view only where nothing covers it: inside the insets (the bars and the ladder take the rest).
    if (x >= inset.left && x <= s.width - inset.right && y >= inset.top && y <= s.height - inset.bottom) return { inView: true, x, y, angleRad: Math.atan2(y - halfH, x - halfW) };
  }
  // The short way round: the direction on the screen's plane; straight behind, down.
  const sx = dot(d, right);
  let sy = -dot(d, u);
  if (Math.hypot(sx, sy) < 1e-9) sy = 1;
  const angleRad = Math.atan2(sy, sx);
  // From the centre of the free part of the screen, out to its edge along the arrow's angle.
  const cx = (inset.left + s.width - inset.right) / 2;
  const cy = (inset.top + s.height - inset.bottom) / 2;
  const c = Math.cos(angleRad);
  const n = Math.sin(angleRad);
  const kx = c > 1e-9 ? (s.width - inset.right - cx) / c : c < -1e-9 ? (inset.left - cx) / c : Infinity;
  const ky = n > 1e-9 ? (s.height - inset.bottom - cy) / n : n < -1e-9 ? (inset.top - cy) / n : Infinity;
  const k = Math.max(0, Math.min(kx, ky));
  return { inView: false, x: cx + c * k, y: cy + n * k, angleRad };
}

/** "What time is it at home?": now, and as you would see it from here, earlier by the light-time (JOURNEYS 2.3). */
export function homeTimes(jd: number, lightTimeS: number): { nowJd: number; seenJd: number } {
  return { nowJd: jd, seenJd: jd - lightTimeS / 86400 };
}

/** Take me home: a flight back along the Thread to the hilltop, standing in Jerusalem (JOURNEYS 2.2). */
export function takeMeHome(current: Observer, w: ObserverWorld, jd: number, nowMs: number, reduceMotion: boolean): Observer {
  return startFlight(current, { ...standAt("Earth", JERUSALEM.lat, JERUSALEM.lon, DEFAULT_LOOK, current.fovDeg), lightTime: current.lightTime }, w, jd, nowMs, reduceMotion);
}

/**
 * Whether the gold Thread home is drawn (ARCHITECTURE 6.3, JOURNEYS 1.2 rule 1): always outside the Calculator; in
 * Learn only during a Journey, since a lesson draws its own thread (U2-A14). Journey ids are `j<n>-…` (lesson schema).
 */
/**
 * `finding`: a Journey step that asks the learner to find something, before its hint. The Thread would point at the
 * answer (Journey 4's "find the Sun"), so it waits for the hint, as the names do (U3 re-audit R3).
 */
export function threadDrawn(mode: string, lessonId: string | null, finding = false): boolean {
  if (mode === "calculator") return false;
  if (finding) return false;
  if (mode === "learn") return lessonId !== null && /^j\d-/.test(lessonId);
  return true;
}
