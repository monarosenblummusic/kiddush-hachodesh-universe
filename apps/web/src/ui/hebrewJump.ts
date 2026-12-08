/**
 * The time machine's Hebrew date (PLAN, "jump to any Hebrew or civil date"): a Hebrew date opens on the evening
 * that begins it, 20 minutes after sunset in Jerusalem, the same instant the Calculator pins (ARCHITECTURE 8).
 */
import { hebrewToEday, monthLength, monthOrder, type Month } from "@khu/calendar";
import { pinTarget } from "../modes/calculator/pin.ts";

export type HebrewJump = { kind: "ok"; jd: number } | { kind: "bad" } | { kind: "outOfRange" } | { kind: "noSunset" };

export function hebrewJump(y: number, m: number, d: number): HebrewJump {
  if (!Number.isInteger(y) || y < 1 || y > 9999 || !Number.isInteger(m) || !Number.isInteger(d)) return { kind: "bad" };
  if (!monthOrder(y).includes(m as Month) || d < 1 || d > monthLength(y, m)) return { kind: "bad" };
  const pin = pinTarget(hebrewToEday(y, m, d));
  return pin.kind === "pinned" ? { kind: "ok", jd: pin.jd } : pin;
}
