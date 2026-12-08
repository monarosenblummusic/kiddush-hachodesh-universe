/**
 * Integer helpers (SPEC-RAMBAM 1.1). Every division is written inside Math.floor,
 * Math.trunc or Math.ceil, and no value here is ever fractional.
 */

/** a mod b, never negative (b > 0). */
export const mod = (a: number, b: number): number => ((a % b) + b) % b;

/** Exact integer quotient, floored. */
export const div = (a: number, b: number): number => Math.floor(a / b);

/** R(num / den) for num ≥ 0, den > 0: round to nearest, halves up (SPEC 1.1). */
export function roundRatio(num: number, den: number): number {
  return Math.floor((2 * num + den) / (2 * den));
}

/** R for a signed ratio: round the magnitude and keep the sign (SPEC 1.1). */
export function roundSigned(num: number, den: number): number {
  const r = roundRatio(Math.abs(num), den);
  return num < 0 ? -r : r;
}

/** A rational number as two integers, for the Rambam's fractions (1/3, 2/5 …). */
export type Fraction = { num: number; den: number };

export function requireInt(x: number, name: string, min: number): void {
  if (!Number.isSafeInteger(x) || x < min) throw new RangeError(`${name} must be an integer ≥ ${min}, got ${x}`);
}
