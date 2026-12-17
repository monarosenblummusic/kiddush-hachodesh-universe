# V1b audit: real light and brightness on the worlds (pull request 25)

17 December 2026. Fable. Audited: `claude/project-thread-jcgpi2` at `0009df4` against `main` at `f5c9e8f`. No tracked file was changed; nothing was committed, pushed or commented. Both commits were built into temporary folders (`/tmp/v1b-audit/dist-branch`, `dist-main`; `main` from a temporary worktree, removed afterwards) and served on ports 4190 and 4191, so the end-to-end run on 4173 and `apps/web/dist` were not touched. Pictures: 32 views, low and high tier on both commits, mid tier on the branch, headless Chromium with software WebGL, 1280 × 800. Working files are in `/tmp/v1b-audit` (scripts in `scripts/`); sheets are in `/mnt/project-files/audits/visual/` (`v1b-before-after-low.png`, `v1b-before-after-high.png`, `v1b-B1-after-fly-to.png`, `v1b-views-low-1.png`, `v1b-views-low-3.png`, `v1b-branch-mid.png`).

Not run by me: Playwright's own suite (port 4173 was in use by the full run), the phone viewport, a real GPU. Not pictured: the Earth seen while standing on the Moon.

## 1. Verdict

**NO-GO as it stands; GO once B1 and B2 are fixed.** S1 to S3 are small and should go in the same pass. The base is sound: unit tests 2,762 pass, typecheck and lint are clean, `guard` reports no test deleted or loosened and frozen paths unchanged, no string changed (no i18n or Hebrew review needed), the honesty tag is identical to `main` in all 32 views, drawing stops when the eye has settled, and the ground view, Lesson 3, the night Moon and the Calculator draw the same picture as `main`.

## 2. Blockers

**B1. After "Fly to" from the Earth, the far planets are drawn black.** `apps/web/src/render/layers/EarthMoonLayer.ts:305-310`: when the layer's weight falls to 0.001 the function returns without clearing `litDiscs`, so the last Earth and Moon discs (their direction, size and weight at that moment) stay in the highlight floor for ever (`Sky.tsx:339-344`). Measured on the branch, low tier, pressing the "Fly to" buttons from `focus=Earth&dist=2.5e7`:

| Flight | `data-body-cd` on arrival | The same URL loaded fresh |
|---|---|---|
| Earth (az 0) → Saturn | 6,230 | 68.1 |
| Earth (az 0) → Neptune | 146 | 6.76 |
| Earth (az 3) → Uranus | 159 | 16.0 |
| Earth (az 2, az 4) → Neptune | 6.76 | 6.76 |

Saturn is exposed 91 times too dark and Neptune 22 times: both discs are black (`v1b-B1-after-fly-to.png`; the fresh Saturn is beside it). It happens whenever the stale direction falls inside the view's cone, which it does on the default arrival view.
Fix: in the `!visible` branch set `this.litDiscs = []` and `this.nightShown = false`. Add an end-to-end test: fly Earth → Saturn, then `data-body-cd` is within 5% of the fresh load's value and the disc's lit mean is over 90.

**B2. Jupiter's bright zones are written white, on every tier; Venus and Neptune lose their colour.** The tint `albedoTint(mean, A)` (`world/bodyLight.ts:74-77`) scales the whole map so its mean is A, and the shader then clamps each channel at 1 (`materials/body.ts:55`, `khuClamp` set at `SolarLayer.ts:445`). With A = 0.807 every texel brighter than 1.24 times the mean is flattened, and a per-channel clamp turns cream into white. Measured on the disc (pixels whose smallest channel is at least 225):

| View | `main` | Branch low | Branch mid | Branch high |
|---|---|---|---|---|
| Jupiter, share of lit pixels | 0.2% | 14.2% | 14.8% | 14.4% |
| Venus, mean chroma (max − min channel) | 68 | 43 | 42 | 42 |

Jupiter's equatorial zone and south tropical zone are flat white bands with no cloud detail (`v1b-before-after-low.png`, `-high.png`); Venus (A clamped to 1, so every texel above the mean clips) is a pale, nearly featureless disc; Neptune's lit limb goes from blue to white-cyan. On mid and high the clipped zones, Venus and Io also spill bloom past the limb, the case V1B-DESIGN D6.4 named. The phase's own headline test ("Jupiter is exposed, not written white") does not see it: see S4.
Fix: (a) keep the map's bright end under 1: `k = min(A ÷ lum(mean), 1 ÷ p99)` with `p99` the map's 99th-percentile linear luminance, added to `surfaces.json` by the tool that writes `mean` (state in STATUS that Jupiter's and Venus's discs then carry less than their albedo); (b) clamp by luminance, not per channel, so a hue is kept: `rho *= min(1.0, khuClamp / max(rho.r, max(rho.g, rho.b)))`; (c) if bloom still spills on mid and high, lower `WHITE` to 1.0 as D6.4 says (`exposure.ts:140`; the unit tests are ranges). Add to `bodyLight.spec.ts`: under 2% of Jupiter's disc with its smallest channel over 225.

## 3. Should fix

**S1. The floor is read one frame late, and nothing asks for the next frame.** `Sky.tsx:339-372` computes the floor from the discs of the frame before; `Sky.tsx:637` invalidates only if the eye was unsettled against that old floor. (a) After any change drawn in one frame the exposure stays wrong until the next input: ticking "True scale" in the Solar System view leaves `data-body-cd` at 212 for at least 5 s (it should be 0.148) and it moves only when the view is dragged; unticking it leaves 0.148 where 212 is due, so discs are exposed 1,400 times too bright (hidden there by the markers, not in a nearer view). (b) On every load the first frames have no discs: Jupiter's view sat at 39.8 cd/m² for about 600 ms before 213, a white flash.
Fix: after `layers.solar.update` and `layers.earth.update`, compute the floor again from this frame's discs; if `!settled(eye.bodyLuminance, max(target, floorNow))` call `invalidate()`; and when the discs were empty the frame before (first frame, or a return from deep time) set `eye.bodyLuminance` straight to the new target. This also closes flag V1b-8.

**S2. A moon's sunlight is taken from its enlarged orbit.** `SolarLayer.ts:436`: `rAu = |trueRel − sunTrue|`, but `solarPlacements` returns the drawn place, with a moon's orbit multiplied by up to 60. Measured: at `focus=Earth&dist=8e10` the Moon, drawn 0.15 AU sunward, raises the floor from 6,230 to 8,270 cd/m², so the Earth and everything else at 1 AU is drawn 25% darker; Callisto swings ±30% round Jupiter. V1B-DESIGN D1 rejected a decaying point light for exactly this.
Fix: take the distance from the true positions: `length(tree.relative(pos.bodies.get("Sun")!, pos.bodies.get(b)!, jd, "SOLAR"))` with `pos = drawnPositionsAt(jd)`. The phase and the Sun's direction may stay on the drawn places, since they must match the picture.

**S3. Planetshine and city lights can in practice never be seen; the STATUS row says otherwise.** Two causes. (a) `exposure.ts:142,176-177`: `wLit` counts the lit pixels of the whole disc against 4 px², in view or not. A disc 600 px across is "fully lit" unless its phase is within half a degree of 180°. At new Moon (`jd=2461088`, `focus=Moon&dist=1e7`) `data-body-cd` was 6,180 at all eight azimuths tried, including three where the disc in view is black. The Earth's night side with a lit limb gives the same, so the city lights (`NIGHT_PEAK_CD_M2 = 3`) draw at 0.0001 and V1a's lights are gone from every view I could reach (`v1b-views-low-1.png`, earthNight and earthCresc), while `earth-night` is still fetched. This is my design's formula (D4); the fault is mine, the effect is real. (b) `shade.ts:41`: `shine = khuE × lux ÷ sunLux`, and `khuE` is capped at `E_MAX` (201). Earthshine is about 10⁻⁴ of sunlight, so it can never be drawn above 0.02 × 0.12 ÷ π, whatever the floor does.
Fix: (a) weight by the lit part that is on screen: `wLit = clamp(litShareInView ÷ 0.02, 0, 1)`, with `litShareInView` the lit share of the disc's pixels inside the view (Sky.tsx can estimate it from the terminator's side and `discInView`); (b) give `eclipseState` the exposure itself and set `shine = min(E_MAX, bodyExposure × lux)`; (c) until then, correct the STATUS row "City lights at their real luminance … show only when little sunlit ground is in view" and tell the owner under V1b-1 Q2 that the lights are not visible at all today.

**S4. Three of the four new end-to-end tests pass on the old picture, and one assertion cannot fail.** Evaluated on `main`'s pictures of the same views:

| `e2e/bodyLight.spec.ts` | `main` | Branch | Verdict |
|---|---|---|---|
| :55 Jupiter's centre mean in 110..242 | 171 | 212 | passes on `main`; the design's lower bound was 140 and would also pass |
| :53 share of pixels ≥ 254 under 1% | 0 | 0 | three's ACES tops out at 237 on the low tier, so no picture can fail it |
| :85 ring 0.75–0.85 R ÷ centre > 0.8 | 0.811 | 0.946 | passes on `main`. The design's ring, 0.85–0.95 R, gives 0.746 on `main` and 1.01 on the branch |
| :118 Neptune's lit mean > 90 | 94.7 | 115 | passes on `main` |
| Mercury: dark share > 0.5 | 0.10 | 0.73 | discriminates |

Also missing: the design's city-lights test, any test of the rings, any test of B1 or S1. `highlightFloor.test.ts:44` (`moon / white ≈ 0.12`) restates `reflectanceScale("Moon")`.
Fix: move the Moon's ring to 0.85–0.95 R; replace the ≥ 254 count with B2's assertion; assert Jupiter's limb darkening instead of a mean (ring 0.85–0.95 R ÷ centre under 0.6, a Lambert giant; and the Moon's over 0.8 beside it); add the tests named under B1 and S1. These are additions and tightenings, so 12.3 allows them.

**S5. Saturn's rings vanish from their unlit side.** `SolarLayer.ts:190-199`: the ring is a double-sided standard material under `withBody`, so the face turned from the Sun gets μ0 = 0 and, with the ambient light gone, is pure black. From `focus=Saturn&dist=4e8&az=2.2&el=0.3` the rings are not in the picture at all (on `main` they were faint but there). V1B-DESIGN D5 gave the unlit face `RING_BACK = 0.3`; it was not built. The real unlit face is dim but plainly visible in transmitted light.
Fix: a `khuRing` uniform as designed: for the ring, `f = abs(dot(N, S)) × (dot(N, S) > 0 ? 1 : 0.3)`, eclipse factor kept.

**S6. Mars's limb can run to 7.9 times the law's centre value.** `materials/body.ts:32-33` with `MARS_K = 0.7` (`bodyLight.ts:39`): `μ0^0.7 · μ^−0.3` grows without bound toward the limb when the Sun is high there (phase 60° and more); only `max(μ, 1e-3)` stops it. A fixed Minnaert k under 1 is a near-opposition fit. In the crescent view (marsB) the lit limb is a bright line; part of it is the rim glow.
Fix: let k rise to 1 with phase, `k = 0.7 + 0.3 × clamp(α ÷ 90°, 0, 1)`, set each frame beside `lawL`; or cap `khuF` at 1.5.

## 4. Notes

- **N1.** `discInView` (`Sky.tsx:163-171`) uses the cone through the view's corners (38° half-angle at 45° and 16:10), so a disc up to 15° above the top edge, off screen, sets the floor in full. Venus out of sight above Mars darkens Mars. `render/eye.ts` does the same for the eye; for the floor a rectangle test would be truer.
- **N2.** In the Solar System view Jupiter (a disc of 2 px under its marker) sets the floor at 212, so the inner planets' discs are 27 times over-exposed. The markers cover them; it will show when V2 draws points.
- **N3.** The cross-fade between the Earth–Moon and Solar layers (3 to 30 million km): pictured at eight distances for the Earth and the Moon; the discs are under 3 px and under their markers throughout, and the crops are equal to `main` within 2 of 255. The Solar layer's Earth has no haze, glint or night lights (`SolarLayer.ts:357`), which nothing shows today. The 33% step at 8e10 m is S2.
- **N4.** The lunar-Lambert weight `exp(−α/60°)`: arXiv:2504.08252 exists and is "Stereophotoclinometry Revisited"; I did not check the equation number. L is 0.08 at 150°, so a crescent's limb is up to a third brighter than Lambert's; correct in sign for the Moon and not visible as a fault in moonC. The ground view keeping Lambert is right (D2).
- **N5.** Checked and correct: SOLAR placements in AU and Earth–Moon in km; `khuSunDir` per body from the drawn places; `khuE` per body (`data-body-cd` 28,900 at Mercury, 11,700 Venus, 6,230 at 1 AU, 2,250 Mars, 213 Jupiter, 68.1 Saturn, 16.0 Uranus, 6.76 Neptune, each `KEY ÷ WHITE × sunLux ÷ π`); the Calculator branch (floor only, `L_DARK` beneath); deep time (Earth–Moon weight 0, only the Sun drawn); the ground Moon on `groundSun` 9 with `khuClamp` off; `RING_GAIN` returns the rings to their 16 December value at the floor; nothing under `packages/` changed.
- **N6.** Frame loop: in five views (Jupiter, the Earth's night side, the Moon, the Calculator, the opening view) no frame was drawn in 4 s after settling, and the number of frames to settle equals `main`'s.
- **N7.** Housekeeping: the comment at `EarthMoonLayer.ts:114` describes the removed ambient light and now sits over `orbitJd`; ARCHITECTURE 5.8's "body" line was not updated (design step 8); `KHU_OUTPUT` (`materials/output.ts`) is unused, as designed.
- **N8.** Flag V1b-4 stands: the half Moon carries about twice its real share of the full Moon's light. The full Moon at 91 to 108 of 255 (146 to 165 on `main`) is what Q3 asks the owner to confirm.
- **N9.** The opening view logs one 404 on both commits; not from this pull request.

---

# Re-check of the fix pass (516ea35)

17 December 2026. Fable. Re-checked: `claude/project-thread-jcgpi2` at `516ea35` (`git diff 0009df4..516ea35`: c49d9d3 the fixes, 516ea35 STATUS, and the two separate commits 68112b7 and 2dd5dd6) against `main` at `f5c9e8f`. Nothing was committed, pushed or commented; the only tracked file changed is this one. The build pictured is a copy of `apps/web/dist` (built 02:31 UTC), whose source map I compared with the working tree: all 189 project sources identical to the head. It was served on port 4195 and `main`'s old build on 4196; both servers are stopped. Pictures: 37 views on each of low, mid and high, headless Chromium with software WebGL, 1280 × 800. Working files: `/tmp/v1b-recheck`. Sheets: `/mnt/project-files/audits/visual/v1b-recheck-{low,mid,high}.png`, `v1b-recheck-saturn-rings.png`, `v1b-recheck-earth-night-high.png`.

Not run by me: Playwright's own suite (the full run held port 4173), the phone viewport, a real GPU.

**The sheets `v1b-fixed-{low,mid,high}.png` are not pictures of the head.** `/tmp/lf/dist-v1b` (built 02:07) has the gain at 1 ÷ p99, without `MAP_HEADROOM`; its source map differs from the head in `world/bodyLight.ts`. The pictures behind those sheets (shot 02:33 to 02:39) measure as that build (Jupiter 2.3 to 2.6% of the crop over 225, against 0.5 to 0.6% on the head). Use the `v1b-recheck-*` sheets, or re-shoot.

## R1. Verdict

**GO.** B1 and B2 are fixed on all three tiers, S1, S2, S5 and S6 are fixed, S4 is answered, and nothing that was right before is changed: unit tests 2,774 pass (165 files), typecheck and lint are clean, `guard` reports no test deleted or loosened and frozen paths unchanged, the honesty tag equals `main`'s in all 32 earlier views on low and high (and the earlier branch's on mid), no frame is drawn in 4 s after settling in eight views, and the ground view at sunset, the telescope view, the night Moon, Lesson 3, the Calculator and the Solar System view are `main`'s pictures (largest difference 7 of 255 off the Calculator's one-pixel star edges). No blocker remains.

One thing should go in before the merge because it is a sentence the owner will read as fact: RS1 (docs only). RS2 to RS4 are small and can follow.

## R2. The findings, one by one

| Finding | Result | Measured on the head |
|---|---|---|
| B1 stale Earth disc after Fly to | Fixed | `data-body-cd` on arrival: Earth az 0 → Saturn 68.1 (was 6,230), az 0 → Neptune 6.76 (was 146), az 3 → Uranus 16.0 (was 159), az 2 and az 4 → Neptune 6.76. Each equals the fresh load. |
| B2 zones written white, hue lost | Fixed | Share of Jupiter's disc with its smallest channel over 225, by the new test's own measure: 0.17% low, 0.24% high (`main` 0.0%; my first audit 14%). Venus's chroma 63 to 66 (`main` 67 to 69, was 43). Neptune's lit limb is blue (mean 83, 108, 121). No bloom past Venus's or Jupiter's limb on mid or high. |
| S1 floor a frame late | Fixed | "True scale" ticked and unticked four times with no other input: 212 → 0.148 → 212 → 0.148 → 212, and no frame in the 4 s after each. On load Jupiter's first published value is 212 (was 39.8 for 600 ms). |
| S2 moon's light from its enlarged orbit | Fixed | `focus=Earth&dist=8e10`: 6,230 and 6,240 a week apart (was 8,270). Callisto 212 on three dates four days apart (was ±30%). |
| S3 planetshine and city lights | The rule is fixed; the lights and the earthshine are still not seen | See RS1. |
| S4 tests that passed on the old picture | Answered | See R3 (2). |
| S5 rings black from the unlit side | Fixed | `focus=Saturn&dist=4e8&az=2.2&el=0.3`: the rings are drawn, dim, a little brighter than `main`'s (`v1b-recheck-saturn-rings.png`). The lit side is unchanged. |
| S6 Mars's limb line | Fixed | `lawK` reaches 1 by 90°; the crescent's limb is the rim glow only, as on `main`. |
| N7 housekeeping | Done | The stale comment is gone; ARCHITECTURE 5.8 has its body line. |

## R3. The two departures

**(1) `MAP_HEADROOM` 0.85, `WHITE` kept at 1.2: accepted.** `world/bodyLight.ts:87`. At 0.85 Jupiter's disc has 0.17 to 0.24% over 225, a wide margin under 2%; at 1.0 it sat on the line. The cost is stated in STATUS V1b-10 (Jupiter's map at a mean of 0.43 against 0.81) and I checked the number (gain 0.85 ÷ 0.727 = 1.169 on a mean luminance of 0.366). Jupiter's centre is still brighter than `main`'s (190 against 177 of 255). Capped by p99: Jupiter, Venus, Saturn and Uranus; not capped: the Moon, Mercury, Mars. Since no bloom spills on mid or high, `WHITE` has no reason to move.

**(2) Jupiter's limb under 0.85 and under the Moon's ratio less 0.15: accepted; my 0.6 was wrong.** `e2e/bodyLight.spec.ts:200-201`. Measured with the test's own code: Jupiter's ring 0.85 to 0.95 R against its centre is 0.766 (low) and 0.762 (high); `main`'s Jupiter, also Lambert, is 0.763. No Lambert picture can pass 0.6 through this tone curve. The first line (under 0.85) alone passes on `main`, but the pair does not: the Moon's ratio is 1.009 on the head and 0.724 on `main`, so `main` fails both "Moon over 0.8" and "Jupiter under the Moon less 0.15". The test discriminates as a whole.

## R4. The new code

- **`discInView` now normalises `look`** (`render/discView.ts:8-19`): correct, and a real find. `frame.look` is the eye-to-target vector, so before the fix every disc was "in view". `render/eye.ts:119` already normalised, so the eye itself was never affected. Consequence checked: a world behind the eye no longer sets the floor; Fly to and the views above behave.
- **`litInView`** (`discView.ts:40-68`): the axes are right (`aim` is set at `Sky.tsx:301`, before both reads; the Earth–Moon layer's `sunDir` is converted from three's axes correctly, `EarthMoonLayer.ts:443`). Two limits, RS2 and RN2.
- **`khuRing`** (`materials/body.ts:76`): right. three turns the normal to the viewer on a double-sided material, so `khuNS > 0` is "the viewer is on the sunlit side"; the lit side is the old formula.
- **`lawK`** (`bodyLight.ts:77-80`), **the S1 re-read and snap** (`Sky.tsx:521-534`), **S2's parent distance** (`SolarLayer.ts:444-446`), **`shine = min(E_MAX, exposure × lux)`** (`shade.ts:44`, the same units as `bodyE`, `bodyLight.ts:131`): all correct. On a snap the frame in hand is still drawn on the old exposure, one frame; not visible in any run.
- **68112b7, stars sized for the canvas's pixel ratio**: correct and tested (`pixelRatio.test.ts`). At a device pixel ratio of 1 the picture is unchanged (the Solar System view is identical to `main`'s to the pixel). On a phone's low tier the stars now cover 0.39 of the device pixels they did; that is the intended size, but the phone run should be read for it.
- **2dd5dd6, `ladderFar`'s bound** (`e2e/ladderFar.spec.ts:79`): in substance this loosens a bound that an `expect` reads, which `guard` cannot see; it stands on the owner's decision of 17 December 01:57 UTC, recorded in STATUS V1b-9 and in `tools/guard-lib.js`. The reason given (medians come in whole display steps, 166.7 against 166.6 ms) would be met by `2 * solar + 1`, the same 1 ms the target's bound allows; a whole step lets the far sky run at 2.2 times the Solar System's frame time. The owner chose the step; I only record that the narrower bound answers the stated cause.

## R5. Should fix

**RS1. STATUS says the city lights show; they do not, in any view I could reach. Correct it before the merge.** `docs/STATUS.md:225` ("They show only when under 2 % of the Earth's disc is both sunlit and in view") and V1b-11 (`:241`, which names only the Moon's earthshine). The floor's rule now lets go as designed, but the worlds' exposure is `max(eye, floor)` (`Sky.tsx:378-380`), and the eye stays high:

| View (high tier) | Lit and in view | `data-eye-cd` = `data-body-cd` | Set by | Lights |
|---|---|---|---|---|
| `focus=Earth&dist=2.5e7&az=1.5&el=0` | 0 | 28.0 | "the Sun", which is behind the Earth | none drawn; `main` shows them (`v1b-recheck-earth-night-high.png`) |
| `focus=Earth&dist=1.5e7&az=1.5&el=0` | 0 | 28.4 | the same | none |
| `focus=Earth&dist=8e6&az=1.3 … 2.1` (low) | 0 | 30 to 891 | "the light of Earth", its whole disc | none |
| `jd=2461088&focus=Moon&dist=2.6e6&az=1.4 … 2.3` (low) | 0 | 38 to 291 | "the light of Moon" | no earthshine |

Lights of 3 cd/m² at most on an exposure for 28 cd/m² and more are below one grey level for nearly every texel. So V1a's lights, which `main` draws, are gone from the app, and the owner's Q2 ("city lights at real brightness") was answered on the understanding that they would show on a dark Earth.
Fix now (docs): rewrite the row to say that the lights are computed at their real luminance but are not seen in any view today, because the eye is still set by the hidden Sun or by the Earth's whole disc; widen V1b-11 to the Earth's lights; and tell the owner under V1b-1 Q2. Fix in code (V2, with V1b-4): let the worlds' exposure follow the floor alone when the disc that sets it has `litInView` 0, `bodyTarget = floorBy.litInView === 0 ? max(floor, L_DARK) : max(target.luminance, floor)`, and in `render/eye.ts` leave out a Sun that `sunVisible` reports hidden. Then add the design's city-lights test.

**RS2. `litInView`'s grid is too coarse for the 2% it feeds.** `discView.ts:26` (`LIT_GRID = 10`): 76 points fall on the disc, so the share moves in steps of 1.3% and the floor's weight takes only the values 0, 0.66 and 1. Measured at the new Moon, `dist=2.6e6`: at az 1.3 the share is 0.025 and the exposure 6,180; at az 1.4 it is 0.000 and the exposure 291, with about 4,000 sunlit pixels still on screen, drawn 21 times over-exposed (a pale strip at the edge, not white, because it is terrain at the terminator). Dragging across that azimuth makes the picture step.
Fix: `LIT_GRID = 32` (about 800 points, steps of 0.12%; still trivial work twice a frame), and sample only the cap the eye can see: skip points with `x² + y² > 1 − (R ÷ d)²`. Today the whole facing hemisphere is projected, so close to a world sunlit ground beyond the horizon can count as in view.

**RS3. Three fixes have no test that would fail without them.** (a) `discInView`'s normalisation, the pass's own find, and `litInView` and `pointInRect` have no unit test (`render/v1bAudit.test.ts` tests only the floor's rule with a share handed in). Add: `discInView(dir, r, scale(look, 1e8), …)` equals the unit-vector result, and is 0 for a disc behind the eye; `litInView` is 0 for a face turned from the Sun, near 1 for a full face in view, 0 for a lit face outside the rectangle. (b) S2 has no test (STATUS's table says so): assert `data-body-cd` at `focus=Earth&dist=8e10` within 2% of 6,230 on two dates a week apart. (c) `v1bAudit.test.ts:33` allows Neptune's channel up to 1 where the code promises `MAP_HEADROOM`; assert `≤ MAP_HEADROOM + 1e-9`.

**RS4. The night lights enter the floor a frame late, and nothing asks for that frame.** `EarthMoonLayer.ts:443` pushes the Earth's disc with `nightShown` as `dress` left it the frame before (`dress` runs at `:481`). At `focus=Earth&dist=2.5e7&az=1.5&el=0` on the high tier the page settles with `data-floor-by` empty though the lights' map is loaded; at `dist=1.5e7` it reads `Earth:0.000`. Harmless today (the eye is above that floor, RS1), but it will bite when RS1's code fix lands.
Fix: call `dress` before the discs are pushed, or have `dress` call `ctx.surfaces.invalidate()` when `nightShown` changes.

## R6. Notes

- **RN1.** N1 stands for the disc as a whole: `discInView` still uses the cone through the view's corners; only `litInView` uses the rectangle. N2, N4, N8 and N9 stand unchanged. N3: the cross-fade's 25% step is gone with S2.
- **RN2.** `litInView` is skipped under 6 px, where the old pixel rule holds; right.
- **RN3.** Io has no map, so no p99 cap; on mid and high a faint yellow glow passes its limb (lit mean 209, 198, 129). Not a fault at this size.
- **RN4.** The Sun's glint on the sea near the limb is written white from 3,600 km (`focus=Earth&dist=1e7&az=3.3`). `main` draws the same; not from this pull request.
- **RN5.** "Your eyes are set for: the Sun" is shown with the Sun behind the Earth, on `main` too (`render/eye.ts`); it is the cause in RS1's first two rows.
- **RN6.** `e2e/bodyLight.spec.ts:53` (share of pixels ≥ 254) still cannot fail; it stays under 12.3, and B2's test now does its work.
- **RN7.** `data-floor-by` and the second `worldsFloor` call build three vectors and two arrays twice a frame (`Sky.tsx:327-347`); negligible, but the `by` string is test-only and could be computed in the second call alone.
