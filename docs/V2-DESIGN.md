# V2 build design: the Sun, far worlds as points, and the exposure fixes V1b left

17 December 2026. Fable. Written against `claude/project-thread-jcgpi2` at `10722b5` (V1b merged). Nothing was committed and no code was changed. Scope, from VISUAL-PLAN V2 and STATUS V1b: the Sun's disc and glare; far planets and moons as points of their real brightness, blending into discs; markers as thin pointers; the per-body phase gain (V1b-4); city lights and earthshine made visible (V1b-11, RS1, RN5, N1/RN1, N2); the AgX trial; honesty, i18n, frame cost. Out of scope: rings, clouds, relief (V3); the ground view's own drawing scale; the star shader's own form.

How each number was obtained is marked. **Computed**: with node on 17 December from the repository's own code (`packages/sky`, `render/starColour.ts`, three 0.187's tone-mapping chunk). **Read at source**: fetched and read on 17 December. **From memory**: must be read at its source before it is coded. I ran no test suite and took no pictures for this design; every "predicted" below is arithmetic, not a measurement.

## 1. What the code does today

| Fact | Where |
|---|---|
| The Sun is a `MeshBasicMaterial` disc of `#ffd36b`, off every exposure; from the ground under scattering air it takes `sunDisplay` (capped at 64). Beyond 15,000 AU it is a star in the star sky (`SUN_STAR`, B−V 0.656) | `SolarLayer.ts:178,423-431`, `world/air.ts:121`, `world/starSky.ts:22,73` |
| A body under 3 px in radius gets a 6 px dot in its plain colour (`PointsMaterial`, normal blending, in every depth band). Its disc is still drawn beneath, at any size, on the worlds' exposure | `SolarLayer.ts:225-230,493-495`, `EarthMoonLayer.ts:165,487-489` |
| Stars are drawn by `starPoint(mag, limit)`: size `1 + 1.2·√d` px, opacity `1 − 10^(−0.4d)`, `d = limit − mag`. The limit comes from `eye.starLuminance`. No body is drawn by its magnitude | `world/sky.ts:111`, `StarsLayer.ts:212-214` |
| `luxAt(id, toBody, toSun)` already gives every body's light at the eye from `packages/sky` (Mallama and Hilton's planets, the Moon, the generic sunlit ball). The `extrapolated` flag is dropped; nothing in `apps/web` reads it, so ARCHITECTURE 6.6's row for it has never been built | `render/eye.ts:50-62`, `packages/sky/src/index.ts:67-177` |
| The worlds' exposure is `exposure(max(target.luminance, floor))`. `target` counts a hidden Sun, and counts a disc's whole light when its lit part is off screen | `Sky.tsx:377-381`, `eye.ts:129-145` |
| `highlightFloor` returns a number only; `Sky.tsx` finds which disc set it by calling it once per disc, twice a frame (RN7) | `Sky.tsx:340-346` |
| The floor's `inView` uses the cone through the view's corners (`discInView`); only `litInView` uses the rectangle | `discView.ts:8-20`, `Sky.tsx:336-337` |
| RS2 and RS3 are done (`LIT_GRID` 32, the horizon cut, `discView.test.ts`, the S2 test). RS4 is half done: the layer asks for one more frame when the night flag changes, but the disc is still pushed before `dress` sets the flag | `EarthMoonLayer.ts:443,481-485` |
| Both tiers use ACES: three's `ACESFilmicToneMapping` in each material on low (React Three Fiber's default), `ToneMappingMode.ACES_FILMIC` in one pass on mid and high. `postprocessing` 6.39.6 has an `AGX` mode; three has `AgXToneMapping` | `hdr.ts:26`, three's `tonemapping_pars_fragment` |
| The asteroids and comets draw in `smallScene`, one pass with no depth, before the bodies' bands, only when something in it is visible | `Sky.tsx:566-577` |

## 2. Decisions

### D1. Three scales, each stated

| What | Its scale | Why |
|---|---|---|
| A world's disc | The worlds' exposure, `exposure(eye.bodyLuminance)` (V1b) | Unchanged |
| A point (a far world, the far Sun) | The stars' rule, `starPoint(mag, eye.limitMag)` | A planet of magnitude m must look like a star of magnitude m beside it. Venus then outshines Sirius by the catalogue's own rule |
| The Sun's disc | Its own (D2) | On any exposure that shows a world, the Sun's surface (1.86×10⁹ cd/m², computed from 126,382 lux) is over 10⁵ times past white. ARCHITECTURE 5.5 already says it may clip |

### D2. The Sun's disc

New `materials/sun.ts`, a `ShaderMaterial` on the Sun's sphere, ending with `KHU_OUTPUT` (its first use).

```glsl
float mu = max(dot(normalize(vNormal), normalize(-vViewPosition)), 0.0);
float ld = uLimb > 0.5 ? 0.3 + 0.93 * mu - 0.23 * mu * mu : 1.0;
gl_FragColor = vec4(uColour * uPeak * ld, uAlpha);
```

- **Limb darkening**: `I(μ)/I(1) = 0.3 + 0.93μ − 0.23μ²`, the Sun at 550 nm; the limb is 30 % of the centre and the disc's mean 80.5 % (**read at source**: en.wikipedia.org/wiki/Limb_darkening; the builder records the paper that page cites). One law for all three channels; the real limb is also redder, which is not drawn.
- **Colour**: `starColour(SUN_STAR.bv)` = (1, 0.876, 0.818) linear (**computed**), the colour the far Sun already has as a star, so the disc and the point agree. The Sun's B−V 0.656 and "white" are **read at source** (en.wikipedia.org/wiki/Sun) and equal the repository's value.
- **Peak by size** (drawing decision): `uPeak = exp(mix(ln 64, ln 1.6, smoothstep(2, 24, sizePx)))`, `sizePx` the drawn diameter. A disc of 24 px or more is drawn as through a filter, centre 1.6 and limb 0.48 (238 and 195 of 255 through ACES, **computed**), so its darkened limb shows. A small disc is written at up to `SUN_DRAWN_MAX` (64, the existing constant), which bloom spreads on mid and high.
- **From the ground** nothing changes in step 4: `uLimb = 0` and `uPeak × uColour` is `sunDisplay(...)` as today, or (1, 1, 1) × the colour on the low tier where the disc was `#ffd36b`. The ground view keeps its tested scale (V1B-DESIGN D2). The Sun turns from yellow to white there too.
- `uAlpha = discness(sizePx)`: the disc fades into the point of D4.

### D3. Glare

One measure drives it, from functions that exist: `over = exposedOverThreshold(sunMag, eye.starLuminance) × seen`, `d = 2.5·log10(over)`, the Sun's magnitudes above the star limit. `seen` is the share of the Sun's disc not hidden (D7). When the Sun sets the eye, d is 20.4 at 1 AU and 20.9 at 100 AU (**computed**), so the glare keeps its size as the Sun recedes and grows under "Shade your eyes".

- **Mid and high: bloom.** No new geometry. The disc's peak (D2) and the point's boost (D4) put values up to 64 in the half-float buffer; `hdr.ts`'s bloom constants are not changed.
- **Low: a drawn glare.** New `materials/glare.ts`: one camera-facing quad in `smallScene`, additive, no depth, colour as D2.
  - `R = clamp(6 × (d − 12), 0, 96)` px beyond the limb (51 px at d = 20.5); half-size of the quad `rDisc + R`.
  - `v(s) = 1.0 × a² ÷ (a² + s²) × (1 − smoothstep(0.6R, R, s))`, `s` pixels beyond the limb, `a = 4` px.
  - Not drawn when `R < 4` px, when `rDisc > 96` px (the view is the Sun's face), from the ground, or on mid and high.
  - Drawn before the bodies, so a planet in front covers it.
- All constants here are drawing decisions. A physical veil (Stiles–Holladay, from memory) would whiten everything within 6° of the Sun at the worlds' exposure and is not used.

### D4. Far worlds as points

New pure file `world/points.ts` (no three): `bodyPoint(lux, limitMag, sizePx) → { sizePx, alpha, boost }` and `pointColour(id, index)`.

```
mag    = −2.5·log10(lux ÷ E0_LUX)          lux = luxAt(...) × eclipse factor (as eye.ts), × seen for the Sun
d      = limitMag − mag
size   = starPoint(mag, limitMag).sizePx    (× the canvas's pixel ratio, as the stars)
alpha  = starPoint(mag, limitMag).alpha × (1 − discness(discSizePx)) × placement alpha
boost  = clamp(10^(0.4·(d − 12)), 1, 64)    multiplies the colour; 1 for every world, 64 for the Sun
disc   : mesh opacity × discness(discSizePx)
```

- **One rule for both ends** (ARCHITECTURE 5.3): `discness` is 0 at 0.5 px and 1 at 2 px of drawn diameter. The disc is drawn exactly as far as it counts in the highlight floor, which already uses `discness`. This closes N2: in the Solar System view the inner planets' sub-pixel discs, 27 times over-exposed on Jupiter's floor, are no longer drawn.
- **Brightness** is `packages/sky`'s, unchanged: `planetMagnitude`, `moonMagnitude`, `bodyMagnitude`, `sunMagnitude`. A new `brightnessAt` in `eye.ts` returns `{ lux, extrapolated }`; `luxAt` stays and calls it.
- **Colour**: what the small disc has today, largest channel scaled to 1: `EARTH_PLAIN` for the Earth (V1A-AUDIT B3), the map's mean for a mapped world, `bodyColor` otherwise.
- **Where**: one `Points` object with the existing `starMaterial`, in `SolarLayer.smallScene`, each point at 1 AU along its direction (lifted by refraction from the ground). Additive points in the banded scene would be drawn once per band. `SolarLayer.updatePoints(list, limitMag, pixelRatio)` is called from `Sky.tsx` after both layers update; the Earth–Moon layer hands over its two bodies with its weight. `smallScene` is drawn only while a point, pointer, glare, asteroid or comet is visible, so the far sky pays nothing.
- **The far Sun** between 1 AU and 15,000 AU is this point with boost 64 and D3's glare: the "one dazzling point" of ARCHITECTURE 5.5. Past 15,000 AU the star sky draws it as now, without glare (flag F5).
- **What the default Solar System view becomes** (**computed**, eye 40 AU above the Sun, Sun in view, star limit 2.3): Jupiter V 3.4, Venus 4.3, Saturn 5.3, Earth 5.5, Mercury 8.2, Uranus 8.4, Mars 9.0, Neptune 9.6. No planet's point passes the limit. With "Shade your eyes" the limit is 6.5 and Jupiter, Venus, Saturn and the Earth appear. This is true, and it is the largest change the owner will see (Q3).

### D5. Pointers

The 6 px dot becomes a reticle: four ticks 1 px wide, from 4 to 8 px from the centre, in `bodyColor`, opacity 0.6 × the placement's, shown by today's rule (drawn radius under 3 px). The gap leaves the point of light visible. Not a ring: the Thread's home marker is a gold ring. Same `Points` geometry with a small `ShaderMaterial` (`materials/pointer.ts`, sprite 17 px), moved to `smallScene` so a half-transparent sprite is drawn once. None for the Sun. Shown from the ground too, where the dots are shown today (flag F6). The light-time ghosts are unchanged.

### D6. The phase gain (V1b-4)

New pure functions in `world/bodyLight.ts`:

```
lawDisc(law, α)   = the law's mean over the visible disc ÷ its mean at α = 0   (numeric, 48 × 48, cached per 0.5°)
                    for k = 1:  L(α)·Φ_LS(α) + (1 − L(α))·⅔·Φ_Lambert(α),  ÷ (L(0) + (1 − L(0))·⅔)
                    Φ_LS(α) = 1 − sin(α/2)·tan(α/2)·ln cot(α/4)
skyPhase(id, α)   = 10^(−0.4·(V(α) − V(0)))  at fixed distances, V from packages/sky
phaseGain(id, α)  = clamp(skyPhase ÷ lawDisc, 0.1, 1.5)      → { gain, extrapolated }
```

`Φ_LS` is the Lommel–Seeliger sphere's phase function, **from memory**; I checked it against the numeric integral today (the half Moon's `lawDisc` is 0.249 both ways). The unit test pins the closed form against the grid.

| Phase | 0° | 10° | 30° | 60° | 90° | 120° | 150° |
|---|---|---|---|---|---|---|---|
| Moon: law's disc | 1.00 | 0.93 | 0.75 | 0.49 | 0.25 | 0.087 | 0.013 |
| Moon: `moonMagnitude` | 1.00 | 0.79 | 0.49 | 0.23 | 0.091 | 0.026 | 0.004 |
| Moon: gain | 1.00 | 0.85 | 0.65 | 0.47 | 0.37 | 0.30 | 0.33 |
| Mercury: gain | 1.00 | 0.68 | 0.48 | 0.35 | 0.29 | 0.26 | 0.19 |
| Mars: gain | 1.00 | 0.86 | 0.73 | 0.79 | 0.81 | 0.66 | 0.75 |
| A moon by the generic ball: gain | 1.00 | 1.06 | 1.17 | 1.26 | 1.28 | 1.26 | 1.16 |

All **computed**. So the half Moon is 2.7 times too bright today, not "about twice".

- **Who gets it**: every body on the lunar law, and Mars. Not the worlds drawn by Lambert (Venus, the Earth, Titan, the giants): their ratio stays within 0.74 to 1.01 up to 90°, the Earth's formula is for a cloudy planet and its map has no cloud (V1b-2), and past 120° Venus's formula rises 60 times above Lambert by forward scattering in haze, which a gain on a surface cannot carry.
- **How**: `u.khuE.value = e × gain`. No shader change. Planetshine, the rim's gain and the rings keep the ungained `e`.
- **The floor (Q1).** Recommended: `LitDisc` gains an optional `gain` (default 1) and the floor's reference becomes `sunWhite × gain × wLit`. The disc that sets the floor is then drawn exactly as today (`khuE` at the floor stays `WHITE × π`), and every other body in the view is right against it. This is the rule the floor already follows for distance: Neptune close up is exposed like the Earth close up, because its weak sunlight is how it is lit, not what it is made of. Phase is the same kind of thing.
- **Without that**, the existing test `bodyLight.spec.ts` "a night side is black: Mercury as a thick crescent" fails: its view is at phase 120.4° (**computed** from the test's date and default angles), gain 0.26, and the share of the midline over 40 falls from about 16 % to about 0.7 % against the test's 3 % (**predicted**). No test may be loosened, so that route needs the owner and the guard's recorded replacement.
- The generic ball is brighter than the lunar law by up to 1.28: `bodyMagnitude` uses a Lambert sphere's phase curve (SPEC-SKY 4). The disc follows it so that disc and point agree. Flag F2.

### D7. A hidden Sun is left out of the eye (RN5)

- `discView.ts`: new pure `sunSeen(sun, discs) → 0..1`, each `{ dir, angR, dist }`: the product over discs nearer than the Sun of `1 − discOverlap(sun.angR, disc.angR, separation).obscuration` (`@khu/sky`).
- `EyeView` gains an optional `hides?: { sun, discs }`. With it, the Sun's `lux` is multiplied by `sunSeen`, and at 0 the Sun is not a source. Without it (every existing unit test) `eyeScene` is unchanged.
- `Sky.tsx` fills `hides` from this frame's `solarPlacements` (the drawn sizes, so an enlarged planet that covers the Sun in the picture covers it for the eye). One more call of a pure function a frame; the layer may be handed the same list to save its own.
- Consequence, intended: with the Sun behind the Earth the HUD no longer says "the Sun" and the stars come out. The same `seen` scales the Sun's point and glare (D3, D4).

### D8. The worlds' exposure follows the floor when nothing sunlit is in view (V1b-11, RS1, RS4)

`exposure.ts`, added: `highlightFloorBy(discs) → { floor, by: LitDisc | null }`; `highlightFloor` returns its `floor`. `Sky.tsx`:

```
{ floor, by } = highlightFloorBy(discs)
w        = by?.litInView === undefined ? 1 : clamp(by.litInView ÷ LIT_SHARE_FULL, 0, 1)
without  = adaptation(scene with the source by.id removed, shade).luminance        (only when w < 1)
bodyBase = exp(w·ln(target.luminance) + (1 − w)·ln(without))
bodyTarget = max(bodyBase, floor)
```

- The eye's model counts a disc's whole light even when its lit part is off screen. For the worlds' exposure that one disc is left out in step with what of it is lit and in view. Everything else the eye counts stays: a Sun in view beside a night-side Earth still holds the exposure up.
- `w` is continuous, so dragging a terminator across the edge does not step the picture; `stepAdaptation` follows as now. `data-floor-by` is written from `by` (closes RN7's double work).
- **RS4**: in `EarthMoonLayer.update` the block that pushes `litDiscs` moves below `dress`, so the Earth's disc carries this frame's night flag. The extra `invalidate` stays.
- **Numbers (computed)**. The night Earth: floor = `KEY ÷ WHITE × NIGHT_PEAK_CD_M2` = 0.45 cd/m², so the lights' brightest texels are drawn at `WHITE` and typical ones (0.05 to 0.3 of the map's white) at 60 to 177 of 255. The new Moon with no sunlit ground in view: the Earth gives 15.2 lux at the Moon, `shineWhite` 4.83 cd/m², floor 0.72, and the earthshine is drawn at 0.14 (111 of 255), as the full Moon is in sunlight.
- A sunlit Moon anywhere in the view (8.7 px across from 25,000 km above the Earth) sets the floor at 6,000 and the lights go dark. That is what one exposure means.
- **Mid and high, to look at in the gate**: the Earth's scattering shell is scaled by `khuE`, which at this exposure is the cap `E_MAX` (201 against 3.77 at the daylight floor). A sunlit strip of air on the limb will be over-exposed and will bloom. If it does more than a thin bright arc, cap the shell's scale at `4 × WHITE × π`.

### D9. The floor's view test is the rectangle (N1, RN1)

`discView.ts`: new pure `discInRect(rel, angR, basis, fovDeg, aspect)`: on each axis `w = clamp((half + angR − |θ|) ÷ (2·angR + 1°), 0, 1)`, `θ` the centre's angle from the axis, and the result `wx × wy`; 0 for a disc wholly behind the eye. `worldsFloor` uses it with the `basis` it already builds. `discInView` stays exported and unchanged (`discView.test.ts`). `render/eye.ts` keeps its cone: changing the eye would move the star limit in tested views (flag F4).

### D10. The AgX trial

`hdr.ts` gets one constant, `TONE_CURVE: "aces" | "agx"`, read by `Hdr` (`ToneMappingMode.AGX`) and by the low tier (`gl.toneMapping = AgXToneMapping`, set where the tier is chosen). Shipped as `"aces"`. The trial is its own commit, last, and changes nothing else.

Grey through each curve, of 255 (**computed** from three 0.187's chunks):

| Linear | 0.005 | 0.0125 | 0.05 | 0.18 | 0.36 | 0.65 | 1.0 | 1.2 | 2 | 4 |
|---|---|---|---|---|---|---|---|---|---|---|
| ACES | 3 | 11 | 50 | 127 | 177 | 210 | 226 | 232 | 242 | 250 |
| AgX | 6 | 23 | 70 | 128 | 160 | 185 | 202 | 208 | 224 | 239 |

AgX lifts the darks and lowers and desaturates the brights. **Prediction: it will not be kept.** `eclipse.spec` ECL-06's eclipsed view needs over 1 % of pixels under 12; V1B-DESIGN measured 1.00 % under 7 on ACES, and under AgX a value of 12 is reached at about half the light. Also at risk: `tiers.spec` (blue sky `b > r + 25`), `lessonsP4.spec:327` (a gold band by channel ratios), `starFigures` and `starTiers` (blue lines `b > 100`, `b > r + 30`; a line at 225 falls to 207, safe). Run ECL-06 first; if it fails, revert the constant to `"aces"`, record the failing tests in STATUS and stop. No other constant is tuned to rescue it. Not verified: that `postprocessing`'s AGX is three's curve; compare a low and a high picture before trusting a pass.

### D11. Honesty tag and strings

- **Built at last: "a brightness flagged `extrapolated` by `packages/sky`: Model"** (6.6's existing row). `Shown` gains an optional `brightnessExtrapolated?: string[]`: the bodies whose point is drawn above the limit, or whose disc carries a gain, on an extrapolated formula. `honestyItems` adds `{ id, tag: "model", why: "brightnessExtrapolated" }`. Optional, so `hud.test.ts` and `honestyU2.test.ts` pass unedited. Saturn's formula is flagged past 6.5° of phase, so Saturn seen from anywhere but near the Earth reads Model while its point shows.
- **Not items** (Q2): the glare, drawn or by bloom; the Sun's disc on its own scale; the pointers. They are how a picture shows a light too bright for the display, in the class of the tone curve, which has never been an item. An item for the low tier's glare would make the tag depend on the tier wherever the Sun is in view and would break `app.spec.ts:98` (the opening view reads exactly "Model") if the Sun is in it.
- **V1b-7** (Q2): no row for brightness from albedo. One sentence in 6.6: a lit surface's brightness (sourced albedo, sunlight by distance, a published reflectance law, the phase gain) carries the tag of its body and its map; where `packages/sky` flags the brightness as extrapolated it is a Model. A row of its own would turn every close view of the Moon, Mercury and Mars from Real data to Model.
- **Strings**: one new key in both locales, `honesty.why.brightnessExtrapolated`. English: "{{names}}: brightness continued past the range its published formula covers". Hebrew draft for the owner: "{{names}}: הבהירות חושבה מעבר לתחום שהנוסחה שפורסמה מכסה". It goes in a new `docs/HEBREW-REVIEW-V2.md`. No other text changes; `eye.what.Sun` simply shows less often.

### D12. Frame cost on the low tier

| Change | Cost |
|---|---|
| Points: one draw call, at most about 30 vertices | Negligible |
| Pointers: the markers' own draw call, now once instead of once per band | Equal or less |
| Glare quad: at most 384 × 384 px of additive fill, only with the Sun in view | Under 15 % of one full-screen fill at worst; about 2 % for a point Sun |
| `smallScene` now drawn in most Solar System views | One more `gl.render` with two or three draw calls |
| CPU: `solarPlacements` once more, `luxAt` per body, one more `adaptation`, `sunSeen`, cached gains | Well under 0.1 ms |
| The Sun's shader | Cheaper than a lit material; no light loop |

`ladderFar.spec`'s bound is twice the Solar System median plus one step. V2 adds to the Solar System side and, with `smallScene` skipped when empty, nothing to the far sky, so the bound gets no tighter. Measure draw calls and frame time in both at the gate, as V1b-9 did, on desktop and phone.

## 3. Tests to write first

Unit:

| File | Assertions |
|---|---|
| `world/bodyLight.test.ts` (added) | `lawDisc` closed form equals the grid within 1 %; `phaseGain("Moon", 0)` is 1 ± 0.01, at 60° 0.47 ± 0.02, at 90° 0.37 ± 0.02; Mercury at 120° 0.26 ± 0.02; the Earth, Venus and Jupiter give 1; for the Moon every 10° to 150°, `lawDisc × gain` equals `skyPhase` within 2 % (the disc carries the point's light); the clamp holds at 0.1 and 1.5 |
| `render/highlightFloor.test.ts` (added) | `highlightFloorBy` names the winning disc and `highlightFloor` equals its `floor`; with `gain` the floor scales by it; `khuE × gain` at the floor is `WHITE × π` for a lone disc at gain 0.37; without `gain` every existing value is unchanged |
| `render/discView.test.ts` (added) | `discInRect` is 1 at the centre, 0 for a disc 15° above the top edge that `discInView` still counts, 0 behind the eye, and moves by under 2 % per 0.01° step; `sunSeen` is 1 with no disc, 0 behind a larger nearer disc, 1 behind a farther one, and falls steadily as the disc slides on |
| `render/eye.test.ts` (new) | with `hides` covering the Sun there is no "Sun" source and `adaptation().by` is not the Sun; half covered, half the lux; without `hides` the scene equals today's, value for value |
| `world/points.test.ts` (new) | `bodyPoint` equals `starPoint` for a point (`discSizePx` 0.4); alpha is 0 at 2 px and continuous between; boost is 1 at d ≤ 12 and 64 at d ≥ 16.5; Venus at −4.4 is larger and no dimmer than Sirius at −1.46 under one limit; `pointColour` has largest channel 1 and the Earth's is bluer than red |
| `world/points.test.ts`, the Sun's part (`limbDarkening`, `sunPeak` and `glareRadiusPx` are pure and live in `world/points.ts`; the materials only read them) | the limb law is 1 at μ = 1, 0.3 at μ = 0, and its disc mean 0.805 ± 0.002; `sunPeak` is 64 at 2 px, 1.6 at 24 px, monotone; `glareRadiusPx` is 0 at d ≤ 12, 51 at 20.5, capped at 96 |
| `world/hud.test.ts` (added) | `brightnessExtrapolated: ["Saturn"]` adds one Model item; absent, the list is unchanged |

End to end, low tier forced, desktop (added to `bodyLight.spec.ts` and `eye.spec.ts`; no existing test edited):

| Test | View | Assertion |
|---|---|---|
| City lights show on a dark Earth (the design's test, owed since V1b) | `focus=Earth&dist=2.5e7&el=0`, `az` set opposite the Sun's ecliptic longitude at the date | `data-body-cd` in 0.3 to 1; `data-floor-by` starts `Earth:0.000`; at least 200 warm pixels (`r > 60`, `r ≥ b`) on the disc |
| No lights by day | the same with `az` toward the Sun | `data-body-cd` over 1,000; `data-floor-by` does not end `:0.000` |
| The Sun behind the Earth does not set the eye | the first view | `hud-eye` `data-by` is not `Sun`; `data-limit` at least 6 |
| Earthshine shows on the new Moon | `jd=2461088&focus=Moon&dist=2.6e6`, an azimuth with no sunlit ground in view | `data-floor-by` starts `Moon:0.000`; the disc's mean over 60; and at an azimuth with the lit limb in view, `data-body-cd` over 1,000 |
| The exposure does not step across the edge | the Moon view, azimuth in 20 steps across the terminator | no two neighbouring `data-body-cd` values differ by more than 3 times |
| The half Moon beside the Earth is darker than alone (Q1 as recommended) | first quarter, both in view with the Earth's disc setting the floor; then the Moon alone | the Moon's lit mean with the Earth in view is under 0.6 of its lit mean alone |
| The far Sun is one bright point with glare | `focus=Sun&dist=1.496e13` | over 150 pixels above 200 within 60 px of the centre, under 20 beyond 120 px; `data-by` `Sun` and limit over 3 as the existing test says |
| The Sun's face is white and darker at its limb | `focus=Sun&dist=3e9` | centre ring mean over 225; ring 0.9 to 0.98 R between 0.75 and 0.92 of the centre; `|r − b|` under 30 |
| A far planet is a point of its own colour, not a dot | True scale on, `focus=Sun`, "Shade your eyes" pressed | within 6 px of Jupiter's label anchor the peak is over 60; with the hand lowered it is under 30 apart from the reticle's ticks |
| Disc into point without a jump | `focus=Mars`, distance in 12 steps from 2 px to 0.5 px of disc | the summed light within 10 px changes by under 2 times between neighbours |

## 4. Existing tests at risk

None is edited. Nothing here was run; "predicted" is arithmetic from the code.

| Test | Threshold | Change that touches it | Predicted | How it is kept |
|---|---|---|---|---|
| `bodyLight.spec` "a night side is black: Mercury" | over 3 % of the midline above 40 | D6's gain, 0.26 at 120.4° | **Fails without the floor's gain** (about 0.7 %); identical picture with it | Q1 as recommended |
| `bodyLight.spec` Jupiter, the full Moon, Neptune, B1, B2, S1, S2, S5, the limb pair | various | D6 (no gain on Lambert worlds; the Moon's cancels at the floor), D8, D9 | Identical where the lit disc is in view (`w = 1`) | Run after steps 2 and 3 |
| `eclipse.spec` ECL-06, both views | dark share under 0.002 and over 0.01 | D8, D9; no Sun in view; the Earth has no gain | Identical | The floor's winner is the Earth with sunlit ground in view. Run first after step 2 |
| `eclipse.spec` ECL-01 | full over 40; eclipsed under a quarter | D6 (gain 0.97 near full, cancelled); D8 (`litInView` counts geometry, not the shadow, so `w = 1` in totality) | Identical | — |
| `v2.spec` M2 | over 10 pixels with `r > 180`, `g > 140` near the Sun | D2, D3 | Passes with more: a 7 px disc at peak 39 is white, plus glare | The glare is drawn before Mars, which covers its share |
| `eye.spec` (all), `eyeSky.spec` | `data-by`, `data-limit`, the HUD line | D7 | Identical: the Sun is not hidden in any of them (9 December 2026, a day after new moon, no eclipse) | `hides` changes nothing unless a disc covers the Sun |
| `tiers.spec` "the Sun's disc is not darker than the sky round it" (both tiers, two times) | disc mean ≥ halo mean | D2 from the ground | Identical on mid and high (`sunDisplay` kept); no low-tier case | `uLimb = 0` from the ground |
| `lessonTiers`, `crescentMid`, `moonNight`, `ground.spec`, Lesson 3, the Calculator | peaks, arcs, star counts | D4: planets in the ground sky are points by the sky's limit instead of dots | Passes: the thresholds are lower bounds on the Moon's or the stars' light; a planet adds at most a few pixels | Look at each ground picture in the gate. The Calculator's tests are DOM |
| `smallBodyPictures` S4, `smallWorldJourney` (Halley's tails near the Sun) | a tail pixel is `b > 40`, `b > r + 15` | D3 on the low tier | **At risk** within about 30 px of the Sun: the glare adds white under the tail | Run in step 4; if it fails, lower `a` or `R`, never the test |
| `lessonsP4.spec` (gold and blue counts), `journeyExtras` (the beam leaves the Sun) | colour classes of overlay pixels | D3 | Passes: overlays are drawn after `smallScene`, over the glare | Run in step 4 |
| `smallBodyPictures` B1, `belt`, `comets` | a dot's peak over 20 at each asteroid's label | D4, D5 share `smallScene` | Identical: their own materials are untouched | Run in step 5 |
| `app.spec` Solar System (lit over 200), Earth at 25,000 km (lit over 5,000), opening tag exactly "Model" | — | D4, D5, D11 | Pass: orbit lines alone exceed 200; the Earth view has sunlit ground; no Illustration item is added | — |
| `surfaces.spec` B3 small Earth | at least 12 plainly blue pixels | D4 | Identical: the disc is 14 px across, far above 2 px | — |
| `hud.spec` "enlarged planets make an Illustration" | first list item "drawn larger than life" | D4 | Passes: `honestyItems`' enlarged rule (drawn radius 0.5 px) is not touched | — |
| `hud.test.ts`, `honestyU2.test.ts`, `exposure.test.ts`, `eyeSky.test.ts`, `highlightFloor.test.ts`, `discView.test.ts`, `v1bAudit.test.ts`, `starDisc.test.ts`, `pixelRatio.test.ts` | — | additions with optional fields | Identical | Existing exports and signatures unchanged |
| `starTiers`, `starFigures`, `stars.spec` | star and line pixels | `starMaterial` is reused, not edited | Identical | — |
| `ladderFar.spec:40` | far ≤ 2 × solar + 16.7 ms | D12 | No tighter | Measure on the phone project |
| `tests/ci/pictures.test.ts` | every spec that forces a tier is listed | — | Passes | New tests go in files already listed |
| Every picture test | — | D10 | **AgX likely fails ECL-06** | Reverted if any test fails |

## 5. Order of work

Each step is its own commit, tests first, ending with `pnpm test`, `lint`, `typecheck`, `guard` and the named end-to-end runs on desktop and phone.

| Step | What | Files | End to end | Alone |
|---|---|---|---|---|
| 0 | Baseline on `10722b5`, low tier: ECL-06's two shares, Mercury's lit share, M2's count, draw calls and median frame time in the Solar System view and at the far rung | none | the named tests | — |
| 1 | Pure functions and their unit tests of section 3; nothing wired | `world/bodyLight.ts`, `world/points.ts` (new), `render/exposure.ts`, `render/discView.ts`, `render/eye.ts`, `render/materials/sun.ts`, `glare.ts`, `pointer.ts` (new) | none | Yes: no picture changes |
| 2 | The exposure fixes: D7, D8, D9, RS4's order. New tests: city lights, no lights by day, the hidden Sun, earthshine, no step | `Sky.tsx`, `EarthMoonLayer.ts`, `eye.ts` | **ECL-06 first**, then `eclipse`, `bodyLight`, `eye`, `eyeSky`, `surfaces`, `app`, `tiers` | Yes. Closes V1b-11 |
| 3 | The phase gain, D6, with the floor's gain per Q1 | `SolarLayer.ts`, `EarthMoonLayer.ts`, `Sky.tsx` | `bodyLight` (Mercury first), `eclipse`, `surfaces` | Yes. Closes V1b-4 |
| 4 | The Sun's disc and the glare, D2 and D3 | `SolarLayer.ts`, `Sky.tsx` | `v2`, `tiers`, `ground`, `lessonTiers`, `crescentMid`, `smallBodyPictures`, `smallWorldJourney`, `comets`, `belt`, `lessonsP4`, `journeyExtras`, `eye` | Yes |
| 5 | Points, the disc's fade, pointers, the extrapolated item and its string, D4, D5, D11 | `SolarLayer.ts`, `EarthMoonLayer.ts`, `Sky.tsx`, `world/hud.ts`, `world/pick.ts` (`Shown`), `ui/locales/*.json`, `docs/HEBREW-REVIEW-V2.md` | the whole suite, both projects; `ladderFar` on the phone | Yes. The step the owner will notice |
| 6 | The AgX trial, D10 | `hdr.ts`, `Sky.tsx` | ECL-06, then the whole suite | Kept or reverted whole |
| 7 | Gate: STATUS (flags below, V1b-4, V1b-7 and V1b-11 closed or answered); ARCHITECTURE 5.3 (the blend is on drawn size; points on the stars' rule), 5.5 (D7, D8, the floor's gain), 5.8 (the Sun, glare, pointer), 6.6 (D11's sentences); before-and-after sheets on low, mid and high; frame time | docs | the whole suite | — |

If the session runs short: after step 2 the owed fix is in; after step 3 the worlds are right against each other. Steps 4 and 5 can each wait a session. Step 5 must not be left half done: discs that fade with no point beneath would empty the view.

## 6. Flags for STATUS

- **F1.** I ran no tests and took no pictures. Every prediction in section 4 is to be measured in step 0 and after each step.
- **F2.** A moon or small body without a formula of its own follows SPEC-SKY 4's Lambert sphere, up to 1.28 times brighter at half phase than the lunar law draws, and about 3.5 times brighter there than a Moon-like surface would be. The gain follows the specification so that disc and point agree. Whether SPEC-SKY 4 should use a lunar phase curve for airless bodies is a specification question, not V2's.
- **F3.** The Lambert worlds get no gain. Their discs carry 0.74 to 1.01 of their formula's light up to 90° of phase and less of it beyond 120°, where real haze scatters forward.
- **F4.** `render/eye.ts` still takes a disc as in view by the cone through the corners, and still counts a disc's whole light when its lit part is off screen. So beside a night-side Earth the HUD can say "the light of Earth" and hide stars while the city lights are drawn bright. The picture is right; the line is not. A follow-up: hand the eye the same `litInView`.
- **F5.** Beyond 15,000 AU the Sun is a star of the star sky, without glare; a nearby star approached in a Journey gets none either. Glare for the star layer is not in V2.
- **F6.** Pointers are shown from the ground wherever dots are today. The real sky has none; removing them there is a separate choice.
- **F7.** The Sun's limb law is the 550 nm one on all channels, and the Sun is flat from the ground and through the telescope, where the ground scale's cap hides any limb.
- **F8.** From memory, to be read at source before coding: the Lommel–Seeliger phase function (checked numerically here); that `postprocessing`'s AGX equals three's; point-sprite size limits (hence a quad for the glare). Read at source: the limb-darkening coefficients and the Sun's B−V. Computed: every table above.
- **F9.** Mid and high: the Earth's air at the night exposure (D8) and bloom round the 64-valued Sun are to be judged from the gate's sheets.
- **F10.** Two exposures remain, as V1b D3 decided: points and stars on the eye, discs on the worlds' exposure. Across the blend from disc to point the light is continuous in form, not equal in amount.

## 7. Questions for the owner

| Id | Question | Recommendation |
|---|---|---|
| Q1 | The phase gain makes the half Moon 0.37 and a crescent Mercury 0.26 of what V1b draws. Should the exposure follow it? (a) Yes: the floor takes the gain, a world alone looks as it does today, and worlds sharing a view are right against each other. (b) No: one fixed reference; the half Moon alone is drawn at about 33 of 255, and the existing Mercury test fails and would need the recorded replacement route | (a) |
| Q2 | Honesty. Build 6.6's existing row (an extrapolated brightness is a Model) with one new line of text; add no item for glare, bloom, the Sun's own scale or the pointers; answer V1b-7 with one sentence in 6.6 instead of a row, so close views of the Moon, Mercury and Mars stay Real data | Approve |
| Q3 | With real brightness, no planet's point shows in the default Solar System view while the Sun is in it (Jupiter is magnitude 3.4 from 40 AU; the limit there is 2.3). The view shows the Sun, the orbit lines, the names and a thin reticle at each planet; "Shade your eyes" brings out Jupiter, Venus, Saturn and the Earth. (a) Accept. (b) Keep a least brightness for points while bodies are enlarged, tagged Illustration, which that view already is | (a), decided from the gate's before-and-after sheets |
