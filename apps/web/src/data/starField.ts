/**
 * The app's star field (U3 items 3, 4): one tile store, the file of stars without a distance, the sky last computed
 * from the observer, and the 32 nearest stars. The render loop calls `update` every frame; the sky is recomputed
 * only when the observer has moved enough to matter, the limit or the year has changed, or tiles have arrived.
 */
import type { Vec3 } from "@khu/sky";
import { loadExoplanets } from "./exoplanets.ts";
import { decodeHome, type HomeStars } from "./homeStars.ts";
import { TILE_BUDGET_BYTES, TileStore, loadStarIndex, workerDecoder } from "./starTiles.ts";
import { STAR_CAP, hiddenNoDistance, tileSky, type StarRef, type StarSky } from "../world/starSky.ts";
import { nearestStars, type NearStar } from "../world/nearStars.ts";

type TierName = keyof typeof STAR_CAP;
export type StarNames = { proper?: string; bf?: string; con?: string; hip?: number; hd?: number; hr?: number; gl?: string };

/** Move this fraction of the distance to the nearest star before the sky is recomputed (1 part in 10⁴ of its angle). */
const MOVE_FRACTION = 1e-4;
/** While the eye moves, the star sky is remade at most this often, milliseconds. */
export const STAR_REMAKE_MS = 100;
/** …and at most every this many frames (a slow machine must not remake it every frame). */
export const STAR_REMAKE_FRAMES = 4;

class StarField {
  private store: TileStore | null = null;
  private nodist: HomeStars | null = null;
  private started = false;
  private key = "";
  private lastObs: Vec3 = [Infinity, 0, 0];
  private storeVersion = -1;
  private frameObs: Vec3 = [Infinity, 0, 0];
  private madeMs = -Infinity;
  private sinceMade = 0;
  /** The tile sky, once every tile for the present place has arrived; null until then (the home file shows). */
  sky: StarSky | null = null;
  near: NearStar[] = [];
  hidden = 0;
  /** Changes whenever `sky` does. */
  version = 0;
  private onChange: () => void = () => {};

  start(tier: TierName, onChange: () => void): void {
    this.onChange = onChange;
    if (this.started || typeof fetch === "undefined") return;
    this.started = true;
    loadStarIndex()
      .then((index) => {
        this.store = new TileStore({
          index,
          fetchBytes: (url) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))),
          decode: workerDecoder(),
          budgetBytes: TILE_BUDGET_BYTES[tier],
          onChange: () => this.onChange(),
        });
        this.onChange();
      })
      .catch(() => {
        // No tiles: the home file stays, as in Phase 3.
      });
    void loadExoplanets().then(() => this.onChange());
    fetch("/data/stars/nodist.bin")
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        this.nodist = decodeHome(b);
        this.onChange();
      })
      .catch(() => {});
  }

  /** Called every frame: asks for tiles and recomputes the sky when it must. */
  update(observerPc: Vec3, limitMag: number, jd: number, nowMs: number, tier: TierName): void {
    const s = this.store;
    if (!s) return;
    const nearest = this.near[0]?.distPc ?? 1;
    const moved = Math.hypot(observerPc[0] - this.lastObs[0], observerPc[1] - this.lastObs[1], observerPc[2] - this.lastObs[2]);
    const year = Math.round((jd - 2451545) / 365.25);
    const key = `${limitMag.toFixed(2)}|${year}|${tier}`;
    if (moved <= MOVE_FRACTION * Math.max(nearest, 1e-6) && key === this.key && s.version === this.storeVersion) return;
    // While the eye moves the sky is remade at most every STAR_REMAKE_MS, and at once when it stops (Fable's U4
    // audit, B1: out among the stars each frame of a climb remade it from every loaded tile).
    const still = Math.hypot(observerPc[0] - this.frameObs[0], observerPc[1] - this.frameObs[1], observerPc[2] - this.frameObs[2]) <= MOVE_FRACTION * Math.max(nearest, 1e-6);
    this.frameObs = [...observerPc];
    this.sinceMade++;
    if (!still && key === this.key && s.version === this.storeVersion && (nowMs - this.madeMs < STAR_REMAKE_MS || this.sinceMade < STAR_REMAKE_FRAMES)) return;
    this.madeMs = nowMs;
    this.sinceMade = 0;
    s.want(observerPc, limitMag, nowMs);
    this.key = key;
    this.lastObs = [...observerPc];
    this.storeVersion = s.version;
    // The home file shows until the tiles for the present place have first arrived; after that, what has arrived.
    if (!s.ready() && this.sky === null) return;
    const tiles = s.tiles();
    this.sky = tileSky(tiles, this.nodist, observerPc, jd, limitMag, STAR_CAP[tier]);
    this.near = nearestStars(tiles, observerPc, jd);
    this.hidden = this.nodist ? hiddenNoDistance(this.nodist, observerPc, limitMag) : 0;
    this.version++;
  }

  private names = new Map<string, Promise<Record<string, StarNames>>>();
  /** A star's names and catalogue numbers (HYG only), loaded when it is picked (ARCHITECTURE 9.2). */
  namesOf(r: StarRef): Promise<StarNames | null> {
    if (r.source !== "hyg") return Promise.resolve(null);
    const file = r.key === "" ? "root" : r.key;
    let p = this.names.get(file);
    if (!p) {
      p = fetch(`/data/names/hyg/${file}.json`).then((x) => (x.ok ? (x.json() as Promise<Record<string, StarNames>>) : {}));
      this.names.set(file, p);
    }
    return p.then((m) => m[String(r.id)] ?? null).catch(() => null);
  }
}

export const starField = new StarField();
