/**
 * What the keys and the touch stick ask of Fly (ARCHITECTURE 4.4), read once per frame by the loop. Plain module
 * state: the keys held, and the stick's offset (−1 to 1 each way, y up). Turning rates are per second.
 */
import type { FlyInput } from "./fly.ts";

const DEG = Math.PI / 180;
/** How fast the keys and the stick turn the view, degrees per second. */
export const TURN_DEG_PER_S = 45;

export const held = new Set<string>();
export const stick = { x: 0, y: 0 };

const KEYS: Record<string, [keyof FlyInput, number]> = {
  w: ["throttle", 1],
  s: ["throttle", -1],
  a: ["yawRad", 1],
  d: ["yawRad", -1],
  r: ["pitchRad", 1],
  f: ["pitchRad", -1],
  q: ["rollRad", -1],
  e: ["rollRad", 1],
};

/** Is this a key Fly listens to? */
export const isFlyKey = (key: string): boolean => key.toLowerCase() in KEYS;

/** The input for a step of `dtS` seconds: keys and stick added, throttle within −1 to 1. */
export function flyInputFor(dtS: number): FlyInput {
  const out: FlyInput = { throttle: 0, yawRad: 0, pitchRad: 0, rollRad: 0 };
  for (const k of held) {
    const m = KEYS[k];
    if (m) out[m[0]] += m[1];
  }
  out.throttle += stick.y;
  out.yawRad += -stick.x;
  out.throttle = Math.max(-1, Math.min(1, out.throttle));
  const turn = TURN_DEG_PER_S * DEG * dtS;
  out.yawRad = Math.max(-1, Math.min(1, out.yawRad)) * turn;
  out.pitchRad = Math.max(-1, Math.min(1, out.pitchRad)) * turn;
  out.rollRad = Math.max(-1, Math.min(1, out.rollRad)) * turn;
  return out;
}

/** Anything asked of Fly at all (so the loop keeps drawing). */
export const flyActive = (): boolean => held.size > 0 || stick.x !== 0 || stick.y !== 0;
