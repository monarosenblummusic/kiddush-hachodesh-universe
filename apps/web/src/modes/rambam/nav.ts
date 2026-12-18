/**
 * Where the Rambam section stands (ARCHITECTURE 6.4, 6.5; RAMBAM-SECTION-PLAN 5.3): the unit, the section's own
 * day number N and the beat. This small store is in the main bundle so the address bar can mirror it; the section
 * itself is loaded on demand. N is the section's own clock: it never reads or moves the app's clock.
 */
import { create } from "zustand";
import type { RambamUnit } from "../../url.ts";

/** The Rambam's own example for the Sun, 14 Tammuz 4938 (13:9–10), is 100 days after the epoch. */
export const RAMBAM_DEFAULT_N = 100;
/** The Rambam's own example for the Moon, 2 Iyar 4938 (15:8, 16:19), is 29 days after the epoch (SPEC-RAMBAM 8.7). */
export const RAMBAM_MOON_N = 29;
/** Units that are built; the others show as coming (plan 8: R2 builds Unit D, R3 Unit E, R4 Unit F, R5 Units B and C). */
export const ACTIVE_UNITS: readonly RambamUnit[] = ["b", "c", "d", "e", "f"];

/** The evening a unit opens on when a link names none: the unit's own worked example (Unit F, the sighting, uses the Moon's, 17:13). */
export const defaultNFor = (unit: RambamUnit | null | undefined): number => (unit === "e" || unit === "f" ? RAMBAM_MOON_N : RAMBAM_DEFAULT_N);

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
