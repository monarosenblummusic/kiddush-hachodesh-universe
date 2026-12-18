# V3b audit: relief at true scale, maps on thirteen moons (PR 30)

18 December 2026. Independent audit standing in for Fable (owner's instruction). Audited `claude/project-thread-jcgpi2` at `4a14160` ("STATUS: unit count") against `main` at `3888942` (`git diff 3888942..HEAD`, 46 files, +1,997 / −13). Nothing was committed or pushed, and no app code was changed. Throwaway probe tests were written, run and deleted; `git status` is clean apart from this file.

What I ran:
- `pnpm typecheck` and `pnpm lint`: clean.
- `pnpm test`: 176 files, 2,908 tests, all pass.
- `node tools/guard.js`: "no test deleted or loosened; frozen paths unchanged" (225 test files on `3888942`, 228 here). Nothing under `packages/` changed. The changes to existing test files are additions only.
- E2e: not run, by instruction (a full run is in progress elsewhere).
- The source files' own TIFF and GeoTIFF tags, read from `data/build/.cache/` with a small tag dumper: the three height models and all thirteen moon mosaics.
- Probes (deleted afterwards):
  - the app's tidal frames against the IAU poles (`orientation`, `surfaceLatLon`);
  - the cost of `decodeGrey16Png`, `heightField` and `heightTexture` on the Moon's 1k and 2k maps;
  - the alignment of each colour map with its height map, and baked shading in the colour maps;
  - black texels in every moon map, Iapetus's hemispheric contrast, and the colour in Triton's source.
- Pictures from the built app at `localhost:4199`, in `/tmp/audit-v3b/`:
  - `moon-high.png`, `moon-high-off.png`, `moon-low.png`, and their `*-crop.png` (the half Moon's terminator, ×3);
  - `mercury-az90-{on,off}.png`, `mercury-az270-{on,off}.png` (both terminators), `mercury-terminators.png` (crops);
  - `pluto.png`, `triton.png`.

## Verdict

**NO-GO as it stands. It becomes GO once B1 is fixed, S1 and S5 are done, and the full e2e result is in STATUS. S2–S4 and S6 can follow in V3c if the owner agrees, but each should be listed in STATUS.**

Most of the work is sound. I checked each of these myself:

- **Height scales and offsets.** They match the sources.
  - LOLA `ldem_16_uint` is unsigned, 5760 × 2880, and centred on 0°. `v/2 − 10,000` gives metres above 1,737.4 km. The built range is −8,698 to +10,513 m, as LOLA's extremes look after averaging.
  - Mercury's GeoTIFF carries SampleFormat 2 (signed), GDAL SCALE 0.5 and OFFSET 0, nodata −32768, and ProjCenterLong 180 with its tie point at −πR. So its left edge is 0°, and turning it by half a row is right.
  - Mars's ISIS label gives SignedWord, Base 0, Multiplier 1, CenterLongitude 0. ISIS's StartByte 184,974 (counted from 1) is the TIFF's first strip offset, 184,973.
- **The TIFF reader, the box reduction and the 16-bit PNG.**
  - `boxWeights` splits by area, and its test checks that every source cell is used whole.
  - Paeth works on bytes with 2 bytes a pixel, in the writer and in the reader alike, and the reader handles all five filters.
  - The round-trip test covers every value.
  - The known-height tests (the Selenean summit, South Pole–Aitken, Olympus Mons, Hellas, and Rachmaninoff at 57.6° E against 57.6° W) pin the centring and the east direction. A map mirrored or off by 180° would fail them.
- **Slopes, tangent frame and texture rows.**
  - `heightField`'s east slope is (H(x+1) − H(x−1)) / (2R·Δλ·cos φ). The north slope is (H(north) − H(south)) / (R·Δφ·rows), one-sided at the edge rows.
  - In the shader, E = P × n, N = n × E, and n′ = n − (sE·E + sN·N). That is the normal of a height field, with the right signs.
  - In three's `SphereGeometry`, u grows along +Y × n, so the map's east is the geometry's east. Body-fixed +z goes to the mesh's +Y through `quatToThree`, so turning +Y by the world quaternion gives the pole.
  - The colour maps are ImageBitmaps with `flipY = false` and the transform (1, −1) / (0, 1). The height texture is a DataTexture with `flipY = false`, its first row the north. Both are read at `vMapUv`, so their rows agree.
  - The pictures agree: with the Sun on the left, each crater's left inner wall is dark and its right inner wall lit (`moon-high-crop.png`).
- **The shadow march's geometry.**
  - A ray from a point at height h0 that rises at tan A sits h0 + d·tan A + d²/2 above the sphere (units of the radius, to second order in d). The clearance distance solves that height = maxH.
  - Steps are placed by f², with the mip level set by the step spacing. The penumbra is linear in the edge's angle (ray − hT)/d across ±α☉.
  - Past the smooth terminator, tan A < 0. The ray dips and rises again, so lit peaks beyond the terminator are physical. On mid and high the march shadows them correctly.
  - The cap of 0.25 rad shortens only rays that are still below the ground.
- **Each moon's orientation against the app's tidal frame.**
  - The prograde moons' tidal +z is their planet's IAU north (dot product 1.000 for Io, Phobos and Charon), and their +y is the trailing hemisphere. So an east-positive IAU map needs no change.
  - Triton's tidal +z has a dot product of −0.930 with Neptune's IAU north, so it is Triton's IAU south. Lat → −lat and lon → −lon is a half turn about the sub-Neptune axis, and `rotate(180)` of a map centred on 0° does exactly that. **Triton's turnover is right.**
  - **Charon needs none.** astronomy-engine 2.1.19 gives Pluto WGCCRE 2015's right-hand pole (α 132.993°, δ −6.163°, W rate +56.36°/d). Charon's orbit pole is that pole, and New Horizons' maps use the same convention.
  - **Pluto is right too.** Charon stands at 0.1° N, 1.5° E in Pluto's body frame, so the prime meridian faces Charon, and the heart, centred near 180°, faces away.
  - No other mapped moon is retrograde.
- **Each mosaic's centring.** ProjCenterLongGeoKey (3088) and the tie points give:
  - Europa, Ganymede, Callisto and Pluto: centred on 180°, turned;
  - Enceladus and Rhea: ProjCenterLong 180, but with the tie point at x = 0, so already centred on 0°;
  - the rest: centred on 0°.
- **The data-textures signal.** It waits for the relief through its whole sequence (index asked, index done, PNG pending), with no frame in which it reads "ready" early.
- **i18n.** Both new keys are in `en.json` and `he.json`, and the Hebrew is listed in `docs/HEBREW-REVIEW-V3.md`. No other user-facing string was added.

The main problem: the honesty sentences shown for the thirteen moons state things that are not true of what is drawn.

## Blockers

**B1. The new honesty sentences make false claims, and leave out what the manifest already knows.**
`apps/web/src/ui/locales/en.json:446-447` (and `he.json`), `apps/web/src/render/surfaces.ts:73`, the colours at `apps/web/src/render/layers/SolarLayer.ts:97-102`, and the sources at `data/build/textures.ts:253,261,269,285`.

What is wrong:

1. **"drawn in the moon's mean colour" is false for all thirteen.**
   - The hue is `bodyColor(b)` (`lumaTarget` returns `plainLinear`).
   - That colour is a hand-picked hex value. The code says so: "Colours are drawing decisions" (`SolarLayer.ts:97`).
   - Enceladus, Tethys, Dione, Rhea, Iapetus and Phobos have no entry, so they take the default grey `#a8a39c`.
   - The brightness comes from the albedo scale, which is defensible. The hue is not a measured mean.
2. **Triton is not "a mosaic in one filter".** The source, `Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif`, has three bands that differ (mean RGB of the seen ground 153 / 159 / 134; mean |R − B| 20). The build makes it grey.
3. **Pluto is not a moon.** It is listed under "the moon's mean colour", and `HEBREW-REVIEW-V3.md` acknowledges this rather than fixing it.
4. **Phobos is drawn as a sphere.** The manifest's `why` says "Phobos is not round". The sentence on screen does not.
5. **Iapetus's brightness was evened out by the mosaic's makers.** The manifest says so; the screen does not, and the effect is large. I measured the 1k map in linear light: the leading hemisphere (−90° E, Cassini Regio) reads 0.095 and the trailing hemisphere (+90° E) 0.159, a ratio of 1.7. The real albedos (about 0.03–0.05 against 0.5–0.6) give a ratio of about 10. See S4.

Why it blocks: the honesty list is where the app says what is approximate. Here it states, as fact, a measurement that was never made, and it is silent on Phobos's shape and Iapetus's contrast, which a reader would least expect.

Fix:
- Reword, for example: "{{names}}: a spacecraft mosaic shown in grey, in one colour chosen for the body; ground never imaged is filled with its mean".
- Give Triton (a colour mosaic made grey), Phobos (not round) and Iapetus (brightness evened out) their own `why` keys, taking the wording from the manifest rows that already have it.
- Change the Hebrew to match, and list it in `HEBREW-REVIEW-V3.md`.
- Extend `surfaces.test.ts` so it checks that each of these three maps to its own key.

## Should fix

**S1. Mercury's colour map has measurable baked shading, lit from the east. The relief adds to it at one terminator and works against it at the other. V3-5 rests on one picture.**
`docs/STATUS.md:278`; `apps/web/src/render/relief.ts:88`.

What I measured:
- I correlated the colour map's high-passed brightness with the height map's slopes, over latitudes within ±60°:

  | Map | East slope | North slope |
  |---|---|---|
  | Mercury | −0.20 | −0.04 |
  | Moon | +0.015 | +0.007 |
  | Mars | +0.015 | +0.024 |

- On Mercury, ground that faces east is brighter in the map itself, so the map is lit from the east. The Moon's and Mars's maps carry no such shading.
- Alignment is not the cause: the same test, shifted in longitude, peaks within ±1 texel (0.35°) for all three maps.

What it means:
- Near Mercury's morning terminator (the Sun in the east), the relief and the map shade the same slopes, which is the doubling D3 warned of.
- Near the evening terminator they oppose.
- STATUS reports one side-lit picture. It does not say which terminator it shows.
- My crops of both terminators (`/tmp/audit-v3b/mercury-terminators.png`, 2×) are too small to settle it by eye.

D3 says Mercury's relief "stays off if the shadows double".

Fix:
- Put these numbers and a picture of each terminator into V3-5.
- Until the owner looks, either turn Mercury's relief off (drop it from `HEIGHT_MAP`), or state plainly in V3-5 that the doubling exists at the morning terminator by construction.

**S2. Nothing tests the shadow march.**
`apps/web/e2e/v3.spec.ts` (new block) runs on the low tier only, where `khuReliefMarch` is 0. `relief.test.ts:63` checks only that `khuReliefShadow(` appears in the shader text.
- An inverted or always-zero march, a sign error in `off.y`, or a wrong clearance distance would pass every test.
- The "ragged terminator" test would also pass with a mirrored tangent frame. My pictures show the frame is right today, but no test holds it there.

Fix, either:
- a JS twin of `khuReliefShadow` with analytic cases: flat ground gives 1; a step of height H at distance D with the Sun at elevation A gives 0 when H/D > tan A + α☉ and 1 when H/D < tan A − α☉; and 0.5 at the edge; or
- a mid-tier run of the half-Moon picture asserting that, with relief, the band within N px of the terminator is darker on mid than on low.

Add one assertion that holds the direction: for example, that the lit wall of a known crater near the terminator is on the side away from the Sun.

**S3. The 2k height maps cost about 270 ms on the main thread and about 50 MB each, and nothing evicts them.**
`apps/web/src/render/relief.ts:157-174` and `:200` (`cache`).

My probe (Node, this machine, the Moon):

| | Decode | `heightField` and mips | Half-float conversion | GPU memory |
|---|---|---|---|---|
| 1k | 20 ms | 29 ms | 31 ms | 5.6 MB |
| 2k | 53 ms | 98 ms | 120 ms | 22.4 MB |

- On a mid phone the 2k step is likely near a second. ARCHITECTURE 11 allows 4 ms of engine work a frame on a mid phone.
- three keeps the CPU arrays after upload, and `heightTexture` converts level 0 twice (once for `image`, once in `mipmaps[0]`). So a 2k map holds about 22 MB on the GPU and about 28 MB in JavaScript.
- The 1k map stays cached beside it.
- Visiting the Moon, Mars and Mercury on mid holds roughly 190 MB against the 350 MB phone budget. Unlike the colour maps (`dropUnseen`), the height maps are never dropped.

Fix:
- Build the field in a worker, or in row chunks across frames.
- Convert level 0 once.
- Release `image.data` and `mipmaps` after upload (`onUpdate`).
- Drop the 1k map once the 2k map is in.
- Drop maps not drawn for a while, as `dropUnseen` does.

**S4. Iapetus's two faces are drawn about six times too alike.**
`data/build/textures.ts:253`.
- Measured contrast between the hemispheres: 1.7. The real contrast: about 10 (B1, item 5).
- Because the mean is set to Iapetus's albedo, Cassini Regio is drawn too bright and the bright side too dark. This is the one moon whose look is known for that contrast.

Fix, either:
- scale the map's leading and trailing halves to the measured hemispheric albedos (cited); or
- keep it as built, say so on screen (B1), and add it to the owner's flags.

**S5. The gate report is not finished.**
`docs/STATUS.md:284` still holds the placeholder "Full local e2e: CHECKS_V3B_E2E".

Fix: replace it with the result of the run in progress, including the frame-time rows (`ladderFar`, desktop and phone), as V3A-AUDIT S5 asked.

**S6. The design and STATUS differ on two points, and neither is recorded as a change.**
`docs/V3-DESIGN.md` D3 and `docs/STATUS.md:274`.
- D3 asks for height maps "at 1k, 2k and 4k" with "the height scale in `surfaces.json` (`kind: "height"`)". The build makes 1k and 2k only, indexed in their own `relief.json`.
- Both choices are reasonable (high's 4k texel would add about 30 MB more per body on top of S3). They should be written down as departures from D3.

Fix: add a line under D3, as was done for D1 ("D3 as built … is in STATUS §V3b"), and a flag if the owner should decide on 4k.

## Nits

- **N1.** `data/build/_t.ts` is a scratch probe with hard-coded relative paths and a top-level `await sharp(...)` over 0.5 GB files. Delete it.
- **N2.** `apps/web/src/render/relief.ts:208` says `row` is "the map's entry in surfaces.json". It is `relief.json`.
- **N3.** `materials/relief.ts:59` reads the point's own height again at every step (12 extra fetches a pixel). The lod takes few distinct values, so most of these could be reused. That matters only on mid phones with a full-screen Moon.
- **N4.** `materials/relief.ts:49`: past 87° latitude, the floor `cl ≥ 0.05` shortens the march's longitude steps, so ridges more than one step away are read too close. Polar shadows are slightly wrong. This is harmless at the sizes drawn; a comment would do.
- **N5.** `data/build/textures.ts:307`: the coverage mask is reduced with `cubic` and the image with `lanczos3`, so near a gap's edge the division by the share can ring. The image is encoded with sharp's gamma 2.2 but decoded with the sRGB curve (`toLinear`). Both are small. They may add to the soft arc V3-7 describes on Triton.
- **N6.** `data/build/relief-lib.ts:31`: the type-size table lacks RATIONAL (5) and DOUBLE (12). Those tags are never read, so nothing is wrong today. If 5 and 12 are added, a future read of a GeoTIFF tag will be safe.
- **N7.** The relief adds no honesty row. The heights are Real data, so the tag cannot change. The low tier draws slopes without shadows, though, and a "slopes only, no shadows on this tier" note would match how the rings and clouds are explained.
- **N8.** A few true-zero texels remain in maps without `noData` (Enceladus 0.47 % under 4/255, Dione 0.42 %, Tethys 0.26 %, Iapetus 0.24 %). They sit mostly at high latitudes and near the south pole. Most are probably shadowed crater floors in the source and are real. One look at Enceladus's south pole row would confirm it.
