/** A beat's values as shown: the check function's own result, formatted, so the words and CI read the same number. */
import { formatAngle } from "../calculator/format.ts";
import { MODEL_CHECKS } from "../learn/modelChecks.ts";
import { RAMBAM_SECTION_CHECKS } from "./checks.ts";
import { iso } from "./i18n.ts";
import type { Beat, Value } from "./units.ts";

const VALUE_FNS: Record<string, (...a: (number | string | boolean)[]) => unknown> = { ...RAMBAM_SECTION_CHECKS, ...MODEL_CHECKS };
const at = (x: unknown, path?: string) => (path ? path.split(".").reduce<unknown>((v, k) => (v as Record<string, unknown>)?.[k], x) : x);

export function showValue(val: Value): string {
  const fn = VALUE_FNS[val.a.fn];
  if (!fn) throw new Error(`${val.a.fn} is not a section or model check`);
  const r = at(fn(...val.a.args), val.a.path);
  if (typeof r === "number") {
    if (val.format === "fixed0") return r.toFixed(0);
    if (val.format === "fixed2") return r.toFixed(2);
    if (val.format === "arcminDms") return formatAngle(Math.round(r * 60));
    // Parts of 60 as the seforim write them: 5;15 and 58;36.
    if (val.format === "parts") {
      const m = Math.round(r * 60);
      return `${Math.floor(m / 60)};${String(m % 60).padStart(2, "0")}`;
    }
    return r.toLocaleString("en-US");
  }
  return String(r);
}

/** Every value of a beat, isolated for a sentence in either direction. */
export const beatValues = (b: Beat): Record<string, string> => Object.fromEntries(Object.entries(b.values).map(([k, v]) => [k, iso(showValue(v))]));
