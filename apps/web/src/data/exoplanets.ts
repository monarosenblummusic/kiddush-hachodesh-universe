/** Loads data/exoplanets.json once (U3 item 6): hosts by "hyg:<id>" or "gaia:<source id>". */
import type { ExoHost } from "../world/exoplanets.ts";

let hosts: Map<string, ExoHost> | null = null;
let p: Promise<Map<string, ExoHost> | null> | null = null;

export function loadExoplanets(): Promise<Map<string, ExoHost> | null> {
  p ??= fetch("/data/exoplanets.json")
    .then((r) => (r.ok ? (r.json() as Promise<{ format: string; hosts: ExoHost[] }>) : null))
    .then((j) => (j && j.format === "khu-exoplanets-1" ? (hosts = new Map(j.hosts.map((h) => [h.star, h]))) : null))
    .catch(() => null);
  return p;
}

/** The known planets of a star, once the file has loaded; null otherwise. */
export function exoHostOf(s: { source: string; id: bigint }): ExoHost | null {
  return hosts?.get(`${s.source}:${s.id}`) ?? null;
}
