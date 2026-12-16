# V1a audit: surface maps on the worlds (pull request 22)

16 December 2026. Audited: `claude/project-thread-jcgpi2` at `7247f47` against `main` at `a2e93b5`. No tracked file was changed; nothing was committed or pushed. `main` was built beside the branch in a temporary worktree (`/tmp/khu-main`, removed afterwards) so that every picture could be taken twice. Working files are in `/tmp/v1a` (`cmp-bodies.png` main beside branch for eight bodies, `cmp-earth-low.png`, `far-crops.png`, `moon-crop.png`, `b-Neptune.png`, `sheet3.png`, `deep-after.png`, the scripts `shot.cjs`, `deep.cjs`, `lum.cjs`).

## 1. Verdict

**NO-GO as it stands; GO once B1 to B4 are fixed.** All four are small, and none needs a design change. The maps are the right way up and turn the right way, the colour spaces are right, the old tests pass unedited, and no CLAUDE.md rule on frozen paths, packages, licences or i18n is broken. What stops the merge:

- **B1** the honesty tag counts surface items of worlds that are not on screen, and of worlds that are not drawn at all (deep time). This breaks the non-negotiable "computed from what is on screen".
- **B2** Neptune is not the pale green-blue the owner chose: it is mauve at the poles and green at the equator.
- **B3** the Earth as a small disc (under 8 px radius, which includes the opening view) is now khaki, where it was blue.
- **B4** a map that fails to load is asked for again on every frame, without end.

## 2. What was reproduced

| Check | Result |
|---|---|
| `pnpm test` | 2,687 tests pass |
| `pnpm lint`, `pnpm typecheck`, `pnpm guard` | All pass. Guard: 202 test files on main, 203 here, none deleted or loosened, frozen paths unchanged |
| Diff | 16 files. Nothing under `packages/`, no frozen path, no existing test edited, no new dependency, no `@hebcal/core` import |
| End to end, desktop: `eclipse` (ECL-01, ECL-06), `crescentMid`, `moonNight`, `tiers`, `hud`, `app` (with the Calculator), `lessonTiers`, `worlds`, `planetCard`, `journeys`, `lighttime` | 89 pass, unedited |
| End to end, phone: `eclipse`, `crescentMid`, `moonNight`, `tiers`, `hud`, `lessonTiers`, `worlds`, `planetCard` | 41 pass |
| `ladderFar.spec.ts:40` (frame time) | Branch, desktop: failed twice (66.7 ms and 50 ms against < 34.3 ms) while other runs shared the machine, then passed 3 of 3 alone; phone passed. Main: passed 4 of 4. Not attributable to this pull request on this evidence; see N1 |
| CI on `7247f47` | Not read (GitHub's checks API is closed to this session) |
| The rest of the end-to-end suite | Not run |
| Cost of `orientation()` per frame | Measured: 1 to 28 µs a body, 0.14 ms if all 36 bodies were turned in one frame. No concern |

## 3. Orientation and colour space

| Item | Evidence | Result |
|---|---|---|
| Convention | `SphereGeometry` puts u = 0.5 on local +x and u grows towards −z; with +y the pole that is east. `quatToThree` maps body x (prime meridian), y (90° E), z (pole) to mesh x, −z, y. So a map with `centreLonE: 0, eastRight: true` needs no offset. Every map in the manifest has those values | Correct |
| Flip | `createImageBitmap(…, { imageOrientation: "flipY" })` with `flipY = false` gives north at v = 1 | Correct in Chromium; see S4 for Safari 15 and 16 |
| Earth, low tier, 15 December 2026 12:00 UT (`cmp-earth-low.png`) | Africa faces the Sun, north up, Arabia to the east; the Jerusalem marker, which is placed by its own arithmetic, sits on Israel | Correct |
| Moon from the Earth's side, ECL-01's view (`moon-crop.png`) | The near side: Mare Crisium upper right, Imbrium upper left, Tycho's rays at the bottom | Correct; libration replaces `lookAt` without harm |
| Mars, Jupiter, Mercury (SolarLayer) | Same geometry class and same `quatToThree` as the two above; not checked against an independent sub-observer longitude | Correct by construction |
| Saturn's rings | Counter-turned each frame (`SolarLayer.ts:397`); picture identical to main | Correct |
| Colour and night maps | `SRGBColorSpace`, `colorSpaceConversion: "none"`, mipmaps made by the GPU in linear light | Correct |
| Water mask | `NoColorSpace`, read as `.g`, 255 is water | Correct |

Brightness, main beside branch, low tier, linear mean of the drawn disc after tone mapping (`lum.cjs`): Mercury +6%, Venus −3%, Moon +9%, Jupiter 0%, Saturn +7%, Neptune +11%, Uranus +15%, Mars +36%. In scene-linear terms `mapTint` does keep each mean; the differences come from the tone curve acting on a less saturated colour (Mars) and from which hemisphere faces the eye. The Earth is not kept: see N3.

## 4. Blockers

**B1. The honesty tag counts surface maps and the haze of worlds that are not on screen, or not drawn.** `apps/web/src/world/hud.ts:308-310` pushes every entry of `s.surfaces` and `s.earthHaze` without the `onScreen` test that every other body item passes (compare line 307, `s.earthAir && earthPx >= RIM_MIN_PX`, written for the same reason after the U4 audit). The layers fill `surfacesShown` for any mesh that is `visible`, which is true behind the eye. Two cases reproduced:
- Low tier, `?jd=2461390.5&v=2&focus=Moon&dist=8e6`. The Earth is off screen (the Home arrow points off the edge; "placed by the ephemeris" lists the Moon only). The list reads "Illustration: Earth: the blue haze of the air is drawn by eye" and "Real data: Earth, Earth: the surface is a composite…". The tag is Illustration; on main it is Model. The same happens in ECL-01's view.
- Low tier, Earth close, then the deep-time dial moved to 1,000 years (`deep.cjs`). The planets are hidden, the list says so, and it still carries the Earth's haze and map. `Sky.tsx:469` passes weight 0 to the layer under deep time, the layer returns early and keeps last frame's `surfacesShown` and `hazeShown`, and `Sky.tsx:472` tests the outer `weight`.

Fix: in `honestyItems`, record the on-screen radius in pixels of each body inside the existing loop (it already skips bodies off screen, hidden by deep time, or stood upon), then keep a surface item only if its id is in that set, and the haze only if `earthPx >= MAP_MIN_PX`. In `EarthMoonLayer.update`, clear `surfacesShown` and `hazeShown` before the early return at line 274. Add unit tests beside the existing "only what is on screen counts" test: a surface item for a body behind the eye, and one under `deepYears`, are dropped.

**B2. Neptune is two colours, neither of them the one chosen in V-A5.** `apps/web/src/render/surfaces.ts:70-74` moves the map's mean to `NEPTUNE_MEAN` with a separate gain per channel: 3.60 red, 2.30 green, 0.68 blue. The map's red and green vary across latitude far more than its blue does, so the gains turn that variation into hue. Computed from `neptune-1k.webp`, row means after the tint: 60° N (0.106, 0.090, 0.179), mauve; equator (0.187, 0.465, 0.431), green; 60° S (0.100, 0.086, 0.163), mauve. Seen in `b-Neptune.png` and in the author's own `v1a-high-neptune.png`. The unit test checks the mean only, so it passes. Fix: draw Neptune as `NEPTUNE_MEAN × (the texel's luminance ÷ the map's mean luminance)`, either in the build (`data/build/textures.ts`: write the recoloured map, and the manifest then holds its true mean) or in two shader lines for this body. Add a test on the file: after the tint, green ÷ blue at 60° N, 0° and 60° S stays within about 15% of `NEPTUNE_MEAN`'s.

**B3. A small Earth is khaki.** Below `MAP_MIN_PX` both layers draw the Earth in its map's mean colour (`EarthMoonLayer.ts:236`, `SolarLayer.ts:320`). The map has no air and no cloud; its mean is (0.061, 0.056, 0.046), a grey-brown. `far-crops.png`: at 1.2 million km the Earth's disc is blue on main and brown here. The opening view (1.6 million km) is inside this range, as is every view of the inner Solar System where the Earth is a few pixels. V0-AUDIT R1(c) warned of exactly this. The haze cannot help: it is added only from 8 px (`EarthMoonLayer.ts:241`) and only on the low tier. Fix: below `MAP_MIN_PX` keep the Earth's plain colour (`bodyColor("Earth")` in SolarLayer, `0x1d4e89` in EarthMoonLayer), on every tier; do not use `meanColour` for `earth-day`. Add a picture test: the Earth's disc at 1.2 million km has blue above red.

**B4. A map that fails to load is fetched again on every frame.** `apps/web/src/render/surfaces.ts:143-147`: on failure the key leaves `pending`, nothing records the failure, and `finally` calls `invalidate()`. The next frame finds the key neither held nor pending and fetches again. Reproduced by aborting `**/data/textures/**`: 151 requests for three files in about eight seconds, under software drawing at a few frames a second; a phone at 60 frames a second would send some 180 a second, and the frame loop never rests. A dropped connection on a phone is enough. Fix: keep a `failed` map of key to time; do not ask again for 30 seconds (or until the next change of view), and do not call `invalidate()` after a failure. Add a unit test with a stubbed `fetch` that rejects: a second call inside the wait sends nothing.

## 5. Should-fixes

**S1. "Earth, Earth" in the tag's list.** `EarthMoonLayer.ts:229` and `:233` push the day map and the night map, both with id Earth and reason `surfaceComposite`; `honestyTag` (`hud.ts:154`) joins ids without removing repeats. Every close view of the Earth shows "Real data: Earth, Earth: the surface is a composite…". Fix: skip an id already in the group at `hud.ts:154`, or give the night map its own line (see S2).

**S2. The city lights are brightened by a very large factor and carry only the Real data tag.** `NIGHT_LIGHTS` (`EarthMoonLayer.ts:46`) draws them at an emissive value of 1.0, as bright as the sunlit side beside them; real city light is some 10⁴ to 10⁵ times fainter than daylit ground. ARCHITECTURE 6.6 makes "anything enlarged" an Illustration, and the turned-up crescent from the ground is tagged so. Fix: either an Illustration item when the night map is drawn ("the city lights are brightened so they can be seen", English and Hebrew), or a flag in STATUS for the owner to rule on before V1b's exposure. The same question, smaller, for the Sun's glint: the water's roughness of 0.35 (`:186`) is chosen by eye and is not recorded as a flag.

**S3. `smoothstep(0.05, -0.15, sunUp)` has its edges reversed** (`EarthMoonLayer.ts:194`). GLSL leaves the result undefined when edge0 ≥ edge1; desktop drivers happen to give the intended ramp, a phone's driver need not. Fix: `1.0 - smoothstep(-0.15, 0.05, sunUp)`.

**S4. The flip at decode is not safe on Safari 15 and 16 or Firefox before 98.** `surfaces.ts:129` relies on `imageOrientation: "flipY"`. three's own `GLTFLoader` (line 2707 in 0.187) refuses `createImageBitmap` on exactly those browsers because the option is not honoured there. On an older iPhone every map could be drawn upside down. Not reproduced here (no Safari). Fix: decode without the option and flip in the texture's transform (`tex.repeat.y = -1; tex.offset.y = 1`, which applies to `map`, `emissiveMap` and `roughnessMap` alike), or probe once with a two-pixel image and fall back.

**S5. `data-textures` reads "ready" before anything has been asked for.** `surfacesSettled()` (`surfaces.ts:109`) is true while `pending` is empty, which includes the frames before `surfaces.json` arrives. A picture test that waits for "ready" can take its picture of plain discs. Fix: settled only once the index has arrived or failed and `pending` is empty.

**S6. No test pins what this pull request shows.** The new unit tests cover `wantedSize`, `mapTint` and the strings; nothing looks at a picture, and "existing tests, unchanged" is the stated test for orientation, the night side and the haze. B1 to B3 and S1 all passed CI. Add, on the low tier: (a) Earth at 12:00 UT, a point in the Sahara is brighter and redder than a point in the Atlantic at the same distance from the centre (pins orientation and the flip); (b) the tag's list in the Moon's close view has no Earth line (B1); (c) the night side of the Earth has no lit pixels on the day side of the terminator and some on the night side; (d) a unit test that every map in the manifest has `centreLonE: 0` and `eastRight: true`, since the code assumes both and reads neither.

**S7. The CC BY credit does not say Neptune's colour was changed.** CC BY 4.0, section 3(a)(1)(B), asks that modifications be indicated. The manifest's Solar System Scope credit says "Resized, converted and, for the rings, reduced to one line". Add "Neptune recoloured" in `data/build/textures.ts`, which regenerates the manifest (and is where the recolouring belongs if B2 is fixed in the build).

**S8. Decoded bitmaps are kept for the life of the texture, and the water mask is held as four channels at 4k.** `surfaces.ts:131`: each 4k map is 33 MB as a bitmap and 45 MB on the GPU with its mipmaps. The Earth on the high tier is three such maps, about 235 MB; `MAX_FULL = 6` allows about 470 MB. `dropUnseen` (`:156-162`) disposes the texture and does not close the bitmap. Fix: call `close()` on the bitmap in `dropUnseen`; cap the water mask at 2k (it only sets roughness); consider closing each bitmap after its first upload if the renderer is never rebuilt.

## 6. Notes

- **N1. Frame time.** The shared sphere went from 48 × 24 to 96 × 48 segments (the Earth to 128 × 64), four times the triangles for some forty meshes, and `ladderFar.spec.ts:40` is already at its limit on the phone in CI (PR 20). Watch that check on this pull request; if it moves, give bodies under about 30 px the old sphere.
- **N2. Doc wording.** STATUS says a map loads once a world is "8 px wide"; `MAP_MIN_PX` and `MOON_MAP_MIN_PX` are radii (16 and 30 px wide). ARCHITECTURE 6.6 says "at least `DISC_PX` wide" (2 px); the code's rule is stricter and is the one that holds. STATUS says "a map unused for a while is dropped"; only maps larger than 1k are dropped, and only past six.
- **N3. The Earth's brightness is not "as before".** `EARTH_SURFACE_LUM` is 0.1 against the old grid's 0.075, and the low tier adds the haze (about 0.05). Antarctica is drawn at an albedo above 1 (the tint is 1.78) and clips to white. All of it is V1b's to settle; STATUS should say the Earth is the exception.
- **N4. Phones now read Illustration for any close view of the Earth** (the haze), where main read Real data. That follows from the approved rows, but the owner may not expect it; say so in STATUS.
- **N5. Mercury's close view goes from Real data to Model**, as the manifest says it should.
- **N6. Marker, label and orbit colours still come from `bodyColor`.** Neptune's orbit line and its marker under 3 px are deep blue, its disc pale; Mars's marker is more saturated than its disc. A step in colour at 3 px.
- **N7. Wording of the new lines.** "The surface" is said of Venus's cloud tops and of the four giants, which have none; ARCHITECTURE's own row says "a surface or cloud deck". Suggested: "{{names}}: the clouds are drawn by an artist…" for those five, or "what is drawn on the globe". Mars's line does not say its green channel is synthesised (V0-AUDIT S6; the owner kept Mars as Real data under V0-3). The tone is plain and adult in both languages; no exclamation marks; all six keys exist in `en.json` and `he.json` and are listed in `HEBREW-REVIEW-V1.md`.
- **N8. Light-time.** With "as you would see it" on, a body is placed where it was and turned as it is now: Mars up to 5° of rotation, Jupiter up to 30°. Jupiter's map is a Model already; for Mars pass the earlier time to `orientation`.
- **N9. Maps are loaded for worlds behind the eye** (`SolarLayer.ts:377` tests `mesh.visible` only). Harmless at 1k; fixed for free if B1's on-screen set is shared with the layers.
- **N10. `dropUnseen` sorts by the frame of the last exact request.** A larger map returned as "the best one held" is not marked seen (`surfaces.ts:150-152`) and can be dropped while in use; it comes back at 1k the next frame. More than six large maps wanted in one frame would load and drop in turn; no view does that today.
- **N11. The night side of the Earth on the low tier is faintly blue**: the ambient light (0.05) falls on the haze's added reflectance. V1b removes the ambient light.
- **N12. The index is checked by its `format` field only**; other data files in the app pass through zod.
- **N13. Files.** VISUAL-PLAN names `materials/body.ts`, `render/textures.ts` and `world/surfaces.ts`; this half put the loader in `render/surfaces.ts` and kept three's standard material. Say so in STATUS so V1b's diff is read against the right plan.
- **N14. Flag V1-2 holds** (`sheet3.png`): on the mid and high tiers the scattering shell lays a strong blue over the day side; the land shows through, the sea is flat blue. Not worse than main.
- **N15. CLAUDE.md rules.** No breach found other than B1. Integer-only calendar, frozen files, packages free of three and the DOM, the Calculator's locked sky and its tests, licences: all untouched.

## 7. Re-audit, 16 December 2026 (addendum)

Audited: `claude/project-thread-jcgpi2` at `c78024b` (`git diff 7247f47..c78024b`, 12 files). Nothing was committed or pushed; this addendum is the only change in the working tree. Pictures and logs are in `/tmp/v1a` with the prefix `re-`.

### 7.1 Verdict

**GO.** B1 to B4 are fixed and each was reproduced as fixed in the built app. S1 and S3 to S8 are fixed; S2 went to the owner as flag V1-3, which section 5 allowed. No new blocker. Three small items remain (R1 to R3 below); R1 is a wording correction in STATUS plus three cheap tests, and can ride with this pull request or open V1b.

### 7.2 What was run

| Check | Result |
|---|---|
| `pnpm typecheck`, `pnpm lint`, `pnpm guard` | Pass. Guard: 202 test files on main, 203 here, none deleted or loosened, frozen paths unchanged |
| `pnpm test` | 2,692 pass (2,687 before; five new) |
| Tests touched by the fix | `hud.test.ts`: the one edited test was added by this pull request, not on main; its haze assertion moved into the new B1 test and the "listed once" test, where it is unconditional. Nothing from main edited. No `*.spec.ts` changed |
| End to end, desktop and phone: `eclipse`, `crescentMid`, `moonNight`, `tiers`, `starTiers`, `hud`, `app`, `lessonTiers`, `worlds`, `planetCard`, `deepTime` | 178 tests, no failure (175 in one run that hit this session's time limit, the last phone `worlds` and `planetCard` tests in a second run, 7 of 7) |
| `ladderFar.spec.ts`, the rest of the suite, CI on `c78024b` | Not run, not read |

### 7.3 The blockers

| Item | Evidence at `c78024b` | Result |
|---|---|---|
| B1, Moon close, Earth off screen (low tier, `?jd=2461390.5&v=2&focus=Moon&dist=8e6`) | List: "Model: Moon: its night side…", "Real data: Moon, placed by the ephemeris", "Real data: Moon: the surface is a spacecraft mosaic". No Earth line; tag Model, as on main | Fixed |
| B1, deep time (`deep.cjs` again: Earth close, dial to 2,000 years) | Before: haze, Earth, Earth's map. After: the deep-time line only | Fixed |
| B1, code | `hud.ts:261,273,313-314`: a surface or the haze counts only for an id that passed the loop's on-screen test, which already skips deep time and the world stood upon. `EarthMoonLayer.ts:278-283` clears both lists when the layer is hidden | Correct |
| B2 (`re-Neptune-low.png`, `re-Neptune-high.png`) | Seven samples down the lit limb: green ÷ blue 0.89 to 0.90, red ÷ blue 0.63 to 0.67 at every latitude, on both tiers. One pale blue-green; no mauve, no green band | Fixed |
| B3 (`re-Earth-far-crop.png`, `re-Earth-far-high-crop.png`, 1.2 million km) | The disc is blue on the low and the high tier; no map is asked for | Fixed |
| B4 (`**/data/textures/**` aborted, five seconds) | Two requests in all: `surfaces.json` and `earth-day-1k.webp`, once. 151 before. `data-textures` reads "ready"; the Earth is drawn plain | Fixed |

### 7.4 The should-fixes

- **S1** fixed: "Real data: Earth: the surface is a composite…" appears once (`Sky.tsx:152`).
- **S2** is flag V1-3 for the owner. Accepted; the lights still carry only the Real data tag until the owner rules.
- **S3** fixed: `1.0 - smoothstep(-0.15, 0.05, sunUp)` (`EarthMoonLayer.ts:196`).
- **S4** fixed, and checked on all three maps. three 0.187 gives `map`, `emissiveMap` and `roughnessMap` each its own UV transform from the texture's matrix, so `repeat (1, −1)`, `offset (0, 1)` reaches each. `re-Earth-low.png`: Africa north up, the Jerusalem marker on Israel (day map). `re-Earth-night.png`: the city lights of eastern North America, north up, on the dark side only (night map). `re-Earth-low.png` again: the Sun's glint lies on the Atlantic and stops at Africa's coast (water mask).
- **S5** fixed: "ready" waits for the index (`surfaces.ts:154`).
- **S6** partly done: (b) and (d) are tests now; (a) and (c), the two picture tests, are not. See R1.
- **S7** fixed: the credit says Neptune was redrawn.
- **S8** fixed: the bitmap is closed with its texture (`surfaces.ts:217`); the water mask loads at 2k on the high tier (seen in the request list: `earth-day-4k`, `earth-night-4k`, `earth-water-2k`).

### 7.5 What the fixes were checked for

- **Neptune's shader beside the eclipse shader.** `withEclipse` runs first and sets the cache key `khu-eclipse`; `withLumaTint` (`surfaces.ts:89-103`) calls the earlier `onBeforeCompile`, then adds its uniform and two lines, and its key is `khu-eclipse-luma`. Only Neptune's material has it, so no other body can be handed Neptune's program or the reverse. Both replacements find their anchors (`#include <common>` survives the eclipse chunk's own replacement; the eclipse chunk does not touch `map_fragment`). The line is inside `#ifdef USE_MAP`, so the small plain disc is unchanged. Neptune drew correctly on both tiers with no shader error.
- **Closed bitmaps.** A texture is closed only when it leaves the cache, and both layers ask the cache again before every frame they draw a body in, so a material never draws a closed picture. A hidden mesh may still point at one, and is dressed again before it is next drawn.
- **`dropUnseen`'s guard.** It cannot drop a map that is being asked for by its exact size. Two loose ends, R2.
- **Tests.** None loosened (guard, and read by hand).

### 7.6 Remaining items

**R1 (should fix). STATUS says the four blockers are "all fixed with tests"; two have none, and one has a test of a stand-in.** B3 (small Earth blue) and B4 (no refetch) have no test. B2's test (`surfaces.test.ts:71-82`) checks `lumaTinted`, a TypeScript copy of the shader line, not the shader and not the file. S4's flip has no test, and a wrong sign there would pass CI as B1 to B3 did. Fix, in `apps/web/e2e` on the low tier, one new spec: (1) `?focus=Earth&dist=1.2e9`: the Earth's disc has blue above red; (2) `?focus=Earth&dist=3e7` at `jd=2461390.0`: a point in the Sahara is brighter and redder than a point in the Atlantic at the same distance from the centre (pins the flip and the orientation); (3) `?focus=Neptune&dist=1.2e8`: green ÷ blue at three heights on the lit limb agree within 10%; (4) with `page.route("**/data/textures/**", abort)`, at most one request per file in five seconds. Until then, STATUS should read "fixed; B1 and B2 with unit tests".

**R2 (note). `dropUnseen` does a little less than its comment says** (`surfaces.ts:203-205, 212-215`). (a) A map handed back as "the best one held" is still not marked seen, so the guard does not cover the case N10 described; add `best.seen = frame` after the loop at line 204 (through a typed reference to the cache entry). (b) `dropUnseen(frame)` at line 192 gets the frame number of the request, captured when the fetch began, not the frame in which the map arrived; anything seen since the request began is kept, so the cache can hold more than `MAX_FULL` large maps until the next arrival. Harmless in every view tried; pass the current frame (keep the latest `frame` in a module variable set at line 161).

**R3 (note). On the low tier the haze is added while the Earth's map has not arrived, or has failed** (`EarthMoonLayer.ts:244` tests the index entry, not `dayTex`). With the maps blocked, the plain blue Earth is drawn with the haze on top and the tag reads Illustration. The tag is true to the picture, so this is not B1 again; but the comment says the haze goes "only on the surface's colours". Test `dayTex` there.

Notes N1, N6 to N9, N11, N12 and N14 of section 6 stand as written for V1b.
