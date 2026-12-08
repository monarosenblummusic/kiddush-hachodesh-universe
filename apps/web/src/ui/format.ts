/** Distances and light-times for people, in the current language (JOURNEYS 2.4). Numbers stay left to right. */

const nf = (lang: string, unit: string | null, digits: number) =>
  new Intl.NumberFormat(lang, { maximumSignificantDigits: digits, ...(unit ? { style: "unit", unit, unitDisplay: "short" } : {}) });

const AU_M = 149_597_870_700;
const SPEED_OF_LIGHT_M_S = 299_792_458;

export type Units = "km" | "mi";
const MILE_M = 1609.344;

/**
 * Metres below a kilometre, kilometres below a million, then astronomical units. `au` wraps a number in the
 * language's AU. With `million`, distances up to 0.2 AU read in millions (of kilometres, or of miles), as the
 * HUD wants. With `units: "mi"`: feet below a mile, miles below a million, then millions of miles and AU.
 */
export function formatDistance(
  m: number,
  lang: string,
  au: (n: string) => string,
  o: { million?: (n: string) => string; digits?: number; units?: Units } = {},
): string {
  if (o.units === "mi") {
    const mi = m / MILE_M;
    if (mi < 1) return nf(lang, "foot", 3).format(m / 0.3048);
    if (mi < 1e6) return nf(lang, "mile", 4).format(Math.round(mi));
    if (o.million && m < 0.2 * AU_M) return o.million(nf(lang, null, 3).format(mi / 1e6));
    if (m < 0.2 * AU_M) return nf(lang, "mile", 4).format(Math.round(mi));
    return au(nf(lang, null, o.digits ?? 2).format(m / AU_M));
  }
  if (m < 1000) return nf(lang, "meter", 3).format(m);
  if (m < 1e9) return nf(lang, "kilometer", 4).format(Math.round(m / 1000));
  if (o.million && m < 0.2 * AU_M) return o.million(nf(lang, null, 3).format(m / 1e9));
  return au(nf(lang, null, o.digits ?? 2).format(m / AU_M));
}

const YEAR_S = 365.25 * 86400;

export function formatLightTime(m: number, lang: string, digits = 2): string {
  const s = m / SPEED_OF_LIGHT_M_S;
  if (s < 60) return nf(lang, "second", digits).format(s);
  if (s < 3600) return nf(lang, "minute", digits).format(s / 60);
  if (s < 86400) return nf(lang, "hour", digits).format(s / 3600);
  if (s < YEAR_S) return nf(lang, "day", digits).format(s / 86400);
  return nf(lang, "year", digits).format(s / YEAR_S);
}
