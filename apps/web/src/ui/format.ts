/** Distances and light-times for people, in the current language (JOURNEYS 2.4). Numbers stay left to right. */

const nf = (lang: string, unit: string | null, digits: number) =>
  new Intl.NumberFormat(lang, { maximumSignificantDigits: digits, ...(unit ? { style: "unit", unit, unitDisplay: "short" } : {}) });

const AU_M = 149_597_870_700;
const SPEED_OF_LIGHT_M_S = 299_792_458;

/** Metres below a kilometre, kilometres below a million, then astronomical units. `au` wraps a number in the language's AU. */
export function formatDistance(m: number, lang: string, au: (n: string) => string): string {
  if (m < 1000) return nf(lang, "meter", 3).format(m);
  if (m < 1e9) return nf(lang, "kilometer", 4).format(Math.round(m / 1000));
  return au(nf(lang, null, 2).format(m / AU_M));
}

const YEAR_S = 365.25 * 86400;

export function formatLightTime(m: number, lang: string): string {
  const s = m / SPEED_OF_LIGHT_M_S;
  if (s < 60) return nf(lang, "second", 2).format(s);
  if (s < 3600) return nf(lang, "minute", 2).format(s / 60);
  if (s < 86400) return nf(lang, "hour", 2).format(s / 3600);
  if (s < YEAR_S) return nf(lang, "day", 2).format(s / 86400);
  return nf(lang, "year", 2).format(s / YEAR_S);
}
