# V0 audit: surface maps and licences (pull request 20)

16 December 2026. Audited: `claude/project-thread-jcgpi2` at `c02aef1` against `main` at `60a6e1a`. No tracked file was changed; nothing was committed or pushed. Working files are in `/tmp` (`v0-contact-sheet.png`, `v0fig/*.png` with a 30° grid drawn over each 1k map, `v0src/*.html` the source pages as fetched today).

## 1. Verdict

**GO**, no blocker. Three should-fixes are best done in this pull request, because two of them change the bytes of the maps and V1 will pin pictures to those bytes: S1 (Jupiter's direction is recorded wrongly and is in fact stated at the source), S2 (the night lights lose up to 57% of their light in the small sizes), S3 (the CC BY credit lacks the link to the licence).

## 2. What was reproduced

| Check | Result |
|---|---|
| `node data/build/textures.ts` from the cache (42 s) | 31 files, 7.1 MB. `git status` clean afterwards: all 31 files and the manifest are byte-identical to the commit |
| `pnpm test` | 147 files, 2,519 tests, all pass |
| `pnpm lint`, `pnpm typecheck` (includes `data/build/tsconfig.json`), `pnpm guard` | All pass. Guard: 186 test files on main, 188 here, none deleted or loosened, frozen paths unchanged |
| CI on `c02aef1` | `check` and `guard` green; `e2e` and `e2e-pictures` still running when read |
| Mean colour, recomputed with my own code (exact band areas, sin φ₂ − sin φ₁, instead of cos at the row centre) | Agrees with the manifest to six decimals for Earth, Mars, Jupiter and the night map |
| Diff outside the maps | Only `manifest.json`, four new files in `data/build`, `ARCHITECTURE.md` section 9 (two rows), `STATUS.md` (24 lines added, none removed), `package.json` (`sharp`), the lock file. No existing test, no i18n file, no frozen path, nothing under `packages/` or `apps/web/src` |

## 3. Licences and credits, read at the source today

| Source | What the page says | Credit in the manifest | Verdict |
|---|---|---|---|
| Solar System Scope, `/textures/` | "Distributed under Attribution 4.0 International license". Also: gaps "are filled with fictional terrain"; "colors are slightly more saturated"; a "Fictional" group (Ceres, Haumea, Makemake, Eris), none used | Names the author and site, "CC BY 4.0", "Resized and converted for this app" | Short of the licence by one item: see S3 |
| NASA SVS 4720 (Moon) | "Please give credit for this item to: NASA's Scientific Visualization Studio"; Ernie Wright, Noah Petro; map "centered on 0° longitude". SVS help page: "All of our content is in the public domain (unless otherwise noted)" | As asked | Correct. The file used is the 2025 map |
| Blue Marble Next Generation | "Anyone using or republishing Blue Marble: Next Generation please credit 'NASA Earth Observatory.'"; produced by Reto Stöckli | As asked | Correct |
| Black Marble 2016 | The pinned page gives no credit line and no names | "NASA Earth Observatory, Black Marble 2016 (Joshua Stevens, Miguel Román…)" | Acceptable; the names are not on the pinned page (R6) |
| USGS, Mars Viking colour mosaic 925 m | "Access Constraints: public domain", "Use Constraints: None"; Simple Cylindrical, "Longitude Direction: Positive East", domain −180 to 180 | USGS Astrogeology (NASA/JPL/USGS) | Correct |
| PIA07782 (Jupiter) | "Credits: NASA/JPL/Space Science Institute" | As asked | Correct |

ARCHITECTURE 9's two rewritten rows match what the pages say.

## 4. Orientation (contact sheet with grid)

| Map | Evidence | Result |
|---|---|---|
| Earth day, night, water | Greenwich on the centre line, Americas left, Asia right | Centre 0°, east right: correct |
| Moon | Maria about the centre; Tycho at −11°, −43°; Mare Crisium at +59°, +17°; Orientale at −93° | Correct |
| Mars | Syrtis Major dark at +62° to +80°; Olympus Mons at −134°, +19°; Hellas bright at +70°, −42° | Correct; the USGS record also states it |
| Mercury | Rayed craters fall where Debussy (+12.5°, −34°) and Kuiper (−31°, −11°) are | Consistent with centre 0°, east right. The source page states no longitude for any map, so this rests on two craters only (R3) |
| Jupiter | See S1 | Centre 0°; east is to the right |
| Venus clouds, Saturn, Uranus, Neptune | No fixed feature | Not checkable and of no consequence |

## 5. Should-fixes

**S1. Jupiter: the manifest says `eastRight: false` and "the source page does not state the direction of longitude or the centre". Both are wrong.** The page carries a second figure, "Cylindrical Map with Grid" (`…/pia07782/figures/PIA07782_fig2.jpg`, fetched; `/tmp/v0fig/jg2.png`). Its longitude axis reads, left to right, 180, 150, 120, 90, 60, 30, 0, 330, 300, 270, 240, 210, 180. So the centre is 0° and the labels are west longitude growing to the left, which is east longitude growing to the right, as on every other map. The picture agrees: north is up (Great Red Spot at −22°) and its turbulent wake lies to its left, as in any unmirrored photograph. The Great Red Spot is at about 50° W on this map (x = 0.363 of the width). What the page really does not state is which longitude system (I, II or III) the labels use; since the clouds drift and the map is Model, that costs nothing. Fix: `eastRight: true`; the note to say "labelled in west longitude, system not stated; Great Red Spot near 50° W in December 2000"; correct flag V0-2. A V1 shader that obeyed the present value would draw Jupiter mirrored.

**S2. The maps are reduced in gamma-encoded values, not in linear light, so a small map is darker than a large one.** Night lights, area-weighted linear mean: source 0.002286; 4k 0.00168; 2k 0.00130; 1k 0.00097. The phone tier would show 43% of the light the source holds and 58% of what the high tier shows. Earth by day loses 2%; the other maps under 1%. Fix in `textures.ts`: resize in linear light (sharp's `gamma()` around the resize, or a linear 16-bit pipeline) at least for `earth-night`; then all sizes of a map agree and the manifest can hold one mean per map. This changes file bytes, so it is cheapest now.

**S3. CC BY 4.0, section 3(a)(1)(C), asks for the licence's text or its link.** The credit line names the licence but gives no link, and the credits page prints `licence` as plain text. Add `https://creativecommons.org/licenses/by/4.0/` to the Solar System Scope credit line. The ring strip is also "collapsed to one line", which "resized" covers.

**S4. Mercury is not the map the plan promised, and STATUS does not say why.** VISUAL-PLAN lists "USGS Astrogeology mosaics (Mercury, Mars, …)" and says Mercury reads Real data. V0 took Solar System Scope's map (Model). USGS serves a colour mosaic from MESSENGER on an allowed host: "Mercury MESSENGER MDIS Basemap MD3 Color Global Mosaic 665m" (`planetarymaps.usgs.gov/mosaic/Mercury_MESSENGER_MDIS_Basemap_MD3Color_Mosaic_Global_665m.tif`; the record page answered 200 today, its licence line not read). Either use it, or record the choice as a flag for the owner. The Model tag on the present map is right.

**S5. The water mask is tagged Model, and the weakest item wins.** Once V1 uses the mask for the Sun's glint, a close Earth reads Model, against the plan ("the Earth … read Real data") and probably against the pinned opening-view tag tests. The stated reason, "not an image", is not a reason for Model: where the sea is, is a measured fact. Decide before V1: either the mask is not an item for the tag, or it is Real data with its source named, or it is derived from Blue Marble itself. Flag it for the owner with V-A2.

**S6. Mars's reason omits that the colour is partly synthetic.** USGS: red and violet filters only; "A green-filter image was synthesized from an average of the red- and violet-filter data". The proposed 6.6 row makes "a chosen tint" Model. Real data is defensible (two measured bands), but the `why` should say it, and the owner should see it under V-A2. The same holds for Jupiter (750 nm and 451 nm only), which is Model already.

**S7. Tests do not look at any picture content or at the longitude fields.** `centreLonE` and `eastRight` are asserted nowhere, which is how S1 passed. The mean is tested only as "between 0 and 1"; it is never recomputed from the file. Cheap additions that would have caught S1 and S2: (a) the manifest's mean equals `meanLinear` of the committed file; (b) the means of one map's sizes agree within 1%; (c) feature probes on the 1k maps: water mask white at 0° N 150° W and black at 22° N 10° E; Mars darker at +70°, +10° than at +70°, −42°; the Moon darker at −20°, +35° than at −11°, −43°; Jupiter's reddest patch near x = 0.36, −22°.

## 6. Remarks

- **R1. Mean colour for V1.** (a) The shader needs one number per map, not per file (S2). (b) Normalise by one luminance, not per channel, or every body averages to grey. (c) The Earth's map mean is 0.061, 0.055, 0.046: brownish, and a fifth of the planet's albedo, because the map has no cloud and no air. Scaling it to the planet's albedo would clip the deserts; the Earth as a far point must not take this colour. V1 needs a surface albedo for the Earth, separate from the point's. (d) The ring strip's mean (0.098, 0.085, 0.085) ignores transparency and counts 263 fully transparent black samples; it is not usable as a colour.
- **R2. Field shapes.** `eastRight` mixes two things, the picture's handedness and the label convention (S1). Every map here is unmirrored; one field `lonOfLeftEdgeE` or the present pair with a clear definition would do. Missing for V1 and V3: the water mask's polarity (water = 255, verified), that the night map is sRGB-encoded, and the inner and outer radius of the ring strip (not on the source page). The tag strings are English literals; the app has no `"Real data"` literal in source, so V1 must map them to its own enum.
- **R3.** All Solar System Scope maps record `centreLonE: 0, eastRight: true` "as published", but the page publishes no longitude. Mercury deserves the same kind of note as Jupiter.
- **R4.** `textures.ts` runs the whole build on import, so its exported `SOURCES` cannot be imported by a test. Guard the run with a main check if V1 wants the table.
- **R5.** `mercury-4k.webp` is 2.32 MB; the plan says 0.8–1.6 MB per 4k map, and the test's limit (2.5 MB) was set above it. Total and memory budgets hold.
- **R6.** Black Marble's credit names come from elsewhere than the pinned page; add the page that gives them, or drop the names and keep "NASA Earth Observatory".
- **R7.** The manifest is fetched only by the credits page today; V1 needs mean and tag before a map loads, so it will fetch 34 KB earlier or build a small table. The credits page will list six sources whose maps nothing draws yet; harmless.
- **R8.** Jupiter's source is 3,601 × 1,801 (first and last column are the same meridian) and its south polar cap is a flat grey fill below about −80°. Model covers it.
- **R9.** The Arctic Ocean is water in the mask (no sea ice), so a glint at the North Pole is possible in V1.
- **R10.** `data/build/.cache/textures/8k_mars.jpg` is left over from an earlier choice; ignored by git.
- **R11.** CLAUDE.md rules: no breach found. Tone of the new STATUS and ARCHITECTURE text is plain and adult; no exclamation marks; no user-facing string added outside the manifest's credit lines, which the credits page shows as data by design. `sharp` is a root dev dependency (Apache-2.0), not in the app. No Hebrew changed.
