import * as A from "astronomy-engine";
import { J2000 } from "@khu/time";

/**
 * A body's barycentric state at `jd`, remembered for that one moment (Fable's U4 audit, B1): a frame asks for the same
 * bodies at the same moment from many places (the frame tree, the HUD, the placements, the eclipse factor). Pure, so
 * remembering it changes no answer.
 */
let baryJd = Number.NaN;
const baryMemo = new Map<string, A.StateVector>();
export function baryState(body: string, jd: number): A.StateVector {
  if (jd !== baryJd) {
    baryJd = jd;
    baryMemo.clear();
  }
  let s = baryMemo.get(body);
  if (!s) {
    s = A.BaryState(body as A.Body, A.MakeTime(jd - J2000));
    baryMemo.set(body, s);
  }
  return s;
}

