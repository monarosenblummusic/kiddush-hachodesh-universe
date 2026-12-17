/**
 * The Rambam's Hebrew as held in content/sources (phase R0): the Hebrew Wikisource transcription, not yet
 * proofread against the Warsaw–Vilna print (`proofread: false`), and the English renderings written for this app.
 */
import kh from "@khu/content/sources/kiddush-hachodesh";
import renderings from "./locales/renderings.en.json";
import moonRenderings from "./locales/renderings.moon.en.json";
import visRenderings from "./locales/renderings.vis.en.json";
import calRenderings from "./locales/renderings.cal.en.json";

export type Halacha = { id: string; chapter: number; halacha: number; text: string; source: string; proofread: boolean };

const ALL = kh.halachot as Halacha[];
export const HALACHOT: ReadonlyMap<string, Halacha> = new Map(ALL.map((h) => [h.id, h]));
// Chapters 11–13 (phase R2), 14–16 (phase R3), 17 (phase R4) and 6–10 (phase R5), each in its own file.
const RENDERINGS = {
  ...(renderings as Record<string, string>),
  ...(moonRenderings as Record<string, string>),
  ...(visRenderings as Record<string, string>),
  ...(calRenderings as Record<string, string>),
};

export function halacha(id: string): Halacha {
  const h = HALACHOT.get(id);
  if (!h) throw new Error(`no halacha ${id} in content/sources`);
  return h;
}

/** The fresh English rendering of a halacha, or undefined if none is written yet. */
export const rendering = (id: string): string | undefined => (id.startsWith("_") ? undefined : RENDERINGS[id]);

/** "kh.13.9" → "13:9". */
export const refOf = (id: string) => id.split(".").slice(1).join(":");
