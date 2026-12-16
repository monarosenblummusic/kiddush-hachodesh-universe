/**
 * The credits page, read from the one data manifest (ARCHITECTURE 9: "generated from one manifest file so it
 * cannot go stale"; PHASE3-AUDIT S5). Each built file names its source; the libraries the app ships are listed
 * beside them. A credit line is shown in the words its licence asks for, so it is data, not translated.
 */
export type Source = { name: string; version: string; licence: string; credit: string; url?: string };
/** `models`: published values a drawing is computed from, where no data file is shipped (U4: the Milky Way, the observable universe). */
/** `texts`: source texts the app quotes (Rambam section, R2: the Wikisource transcription, CC BY-SA). */
export type Manifest = { files: { path: string; source: Source }[]; libraries?: Source[]; models?: Source[]; texts?: Source[] };
export type Credit = Source;

export function creditsFrom(m: Manifest): Credit[] {
  const out: Credit[] = [];
  const key = (c: Source) => `${c.name}@${c.version}`;
  for (const c of [...m.files.map((f) => f.source), ...(m.models ?? []), ...(m.texts ?? []), ...(m.libraries ?? [])]) {
    if (out.some((x) => key(x) === key(c))) continue;
    out.push({ name: c.name, version: c.version, licence: c.licence, credit: c.credit, url: c.url });
  }
  return out;
}

/** The manifest as served with the app. */
export async function loadCredits(): Promise<Credit[]> {
  const r = await fetch(`${import.meta.env.BASE_URL}data/manifest.json`);
  return creditsFrom((await r.json()) as Manifest);
}
