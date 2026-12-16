/**
 * Where the Rambam section stands (ARCHITECTURE 6.4, 6.5; RAMBAM-SECTION-PLAN 5.3): the unit, the section's own
 * day number N and the beat. This small store is in the main bundle so the address bar can mirror it; the section
 * itself is loaded on demand. N is the section's own clock: it never reads or moves the app's clock.
 */
import { create } from "zustand";
import type { RambamUnit } from "../../url.ts";

/** The Rambam's own example for the Sun, 14 Tammuz 4938 (13:9–10), is 100 days after the epoch. */
export const RAMBAM_DEFAULT_N = 100;
/** Units that are built; the others show as coming (plan 8: R2 builds Unit D). */
export const ACTIVE_UNITS: readonly RambamUnit[] = ["d"];

export type RambamNav = { unit: RambamUnit | null; n: number; step: number };

export const useRambamNav = create<RambamNav & { set: (p: Partial<RambamNav>) => void }>((set) => ({
  unit: null,
  n: RAMBAM_DEFAULT_N,
  step: 0,
  set: (p) => set(p),
}));

/** The store's state as the address bar's fields. */
export function rambamLink(s: RambamNav): { ru?: RambamUnit; rn: number; rs?: number } {
  return { ...(s.unit ? { ru: s.unit, rs: s.step } : {}), rn: s.n };
}
