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
