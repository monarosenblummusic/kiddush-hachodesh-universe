# V1b build design: sunlight, albedo and the one exposure on the worlds

17 December 2026. Fable. Written against `claude/project-thread-jcgpi2` at `f5c9e8f` (V0 and V1a merged). Nothing was committed. Scope, from VISUAL-PLAN V1: brightness from real sunlight and albedo on the one exposure; black night sides with planetshine; correct reflectance laws; `highlightFloor`; no ambient light. Out of scope: the Sun's disc, far planets as points, bloom constants, AgX (V2); rings, clouds, relief (V3).

Numbers marked **measured** were taken from the production build of `f5c9e8f` in headless Chromium (software WebGL, low tier, 1280 × 800) or computed with node on 17 December. Numbers marked **from memory** must be read at their source before they are coded.

## 1. What the code does today

| Fact | Where |
|---|---|
| Bodies are `MeshStandardMaterial`, patched by `withEclipse` (`materials/eclipse.ts`), Neptune also by `withLumaTint`, the Earth also by `earthShader` | `SolarLayer.ts:150-156`, `EarthMoonLayer.ts:126-136` |
| Lights: `PointLight(2.6, decay 0)` + `AmbientLight(0.06)` (Solar); `DirectionalLight` 2.4 in space, 9 from the ground + `AmbientLight` 0.05 in space, 0 from the ground (Earth–Moon) | `SolarLayer.ts:128,207`, `EarthMoonLayer.ts:81,100,107,331-332` |
| The eye loop computes `eye.luminance` and `eye.starLuminance`; only the star limit and the HUD line use them. No shader reads an exposure | `Sky.tsx:322-349` |
| The sources of `eyeScene` use **true** radii; bodies are **drawn** up to 60 times larger (`enlargement`) | `eye.ts:126-145`, `camera.ts:213` |
| Low tier: the layers draw to the canvas and three puts ACES and sRGB into every built-in material (`toneMapping` applies only when the render target is null, `WebGLPrograms.js:179-185`). Mid and high: the layers draw into the half-float buffer with no curve, and `ToneMappingEffect` (ACES) runs once | `hdr.ts`, `Sky.tsx:186,480` |
| The ground view has its own tested scale: `groundDisplayScale`, `moonDisplay` (capped at `MOON_DRAWN_MAX` 1.5), `sunDisplay`; on the low tier the Moon is `0xbdbdbd` under light 9 | `air.ts`, `EarthMoonLayer.ts:301-318` |
| Planetshine is already relative to the Sun's light: `shine = sunIntensity × lux(planet) ÷ lux(Sun)` | `shade.ts:41` |

## 2. Decisions

### D1. How the exposure reaches a body

**The exposure multiplies the sunlight, in one uniform per body. No light object carries brightness, and no new output chunk is needed for bodies.**

- `khuE = bodyExposure × sunLux(r)`: the sunlight at the body in display units. `sunLux(r) = magnitudeToLux(sunMagnitude(rAu))` from `@khu/sky` (126,382 lux at 1 AU). The shader writes `khuE × reflectance ÷ π × law × eclipse factor`. Everything before the tone curve is linear, so this equals multiplying the finished colour by the exposure, which is what ARCHITECTURE 5.4 asks of `khu_output`.
- **`khu_output` for a built-in material is three's own ending**, `<tonemapping_fragment>` then `<colorspace_fragment>`: the curve on the low tier, nothing on mid and high, exactly 5.4's rule. `materials/output.ts` exports that pair as `KHU_OUTPUT` for the `ShaderMaterial`s V2 will touch (Sun, stars, rim). V1b adds the file and uses it nowhere else.
- Not chosen: `gl.toneMappingExposure` (reaches the low tier only, and would also scale the sky, the Sun and the overlays); a `PointLight` with decay 2 (enlarged moons sit on enlarged orbits, up to ±30% wrong for Callisto at 60 times).
- `khuE` is capped at `E_MAX = 64π` (an albedo-1 surface never above 64, the value `SUN_DRAWN_MAX` already uses), so it is finite on a `mediump` phone.
- The Solar layer loses its `PointLight` and `AmbientLight`. The Earth–Moon layer loses its `AmbientLight` and keeps its `DirectionalLight` at intensity `khuE`, only for the Sun's glint on water (three's specular term).

### D2. The ground view keeps its drawing scale

From the ground the scale of `air.ts` **is** the exposure, and its tests are tuned to it. So:

- Standing on the Earth, the Moon's `khuE` is 9 (`groundSun`) and its colour is what `moonDisplay` gives, as now. Same formula, same numbers: the Lesson 3 crescent, `moonNight`, `lessonTiers`, `crescentMid`, `ground.spec` S4 and the Calculator's view are unchanged pixel for pixel in steps 2 to 4.
- The Solar layer's bodies seen from the ground (a planet in the telescope) use `bodyExposure` like any other disc.
- The other worlds' ground (`GroundLayer`, a `MeshBasicMaterial`) is not touched. Flag F5.

### D3. The floor protects surfaces; the star limit is not changed (owner question Q1)

`eye.luminance`, `eye.starLuminance`, `eye.by`, `eye.adapting`, `data-eye-cd`, `data-star-cd` and the HUD line stay exactly as they are. A third value is added:

```
eye.bodyLuminance = stepAdaptation(eye.bodyLuminance, max(target.luminance, highlightFloor(discs)), step)
bodyExposure      = exposure(eye.bodyLuminance)            // KEY ÷ L, the existing function
```

Reason: the floor at 1 AU is 6,034 cd/m² (computed). Fed to `starLimit` it gives magnitude −12, so no star would show in any view with a disc over 2 px, and bodies are enlarged by default. That would fail `eye.spec`'s "stars beside it" class of tests wherever a disc is drawn and empty most space views. The eye itself holds a bright disc and faint stars in one view by adapting locally; an 8-bit picture cannot, so the disc gets its own exposure. This departs from the sentence "the frame loop adapts to max(adaptation, highlightFloor)" in 5.5 as far as stars go; 5.5 needs one sentence saying so.

`bodyLuminance` still moving keeps the loop drawing (`invalidate`) but does not set `eye.adapting`, so no "adapting" Illustration item appears that is not there today. In the Calculator `target.luminance` is taken as `L_DARK` (its eye is not computed); only the floor acts.

### D4. `highlightFloor`: formula and constants

In `render/exposure.ts`, added below the existing code; nothing above it changes.

```ts
export const WHITE = 1.2;        // display value of an albedo-1 surface facing the Sun (5.5)
export const LIT_PX2 = 4;        // lit pixels at which a disc's sunlit part counts in full
export const E_MAX = 64 * Math.PI;
export type LitDisc = {
  id: string;
  sizePx: number;      // DRAWN diameter, pixels (enlargement and the ground Moon's ×3 included)
  inView: number;      // 0..1, as Source.inView
  sunWhite: number;    // sunLux(r) ÷ π: an albedo-1 surface facing the Sun there, cd/m²
  litShare: number;    // (1 + cos phase) ÷ 2, the lit share of the disc you see
  shineWhite?: number; // a moon: its planet's lux at the moon ÷ π
  glow?: number;       // its own light, cd/m² (the Earth's city lights when drawn)
};
export function highlightFloor(discs: readonly LitDisc[]): number   // cd/m², 0 when none
```

```
for each disc, the Sun excluded:
  wSize = discness(sizePx)                         // existing: 0 at 0.5 px, 1 at 2 px
  wView = clamp(4 × inView, 0, 1)
  wLit  = clamp(litShare × π × (sizePx/2)² ÷ LIT_PX2, 0, 1)
  ref   = max(sunWhite × wLit, shineWhite ?? 0, glow ?? 0)
floor = (KEY ÷ WHITE) × max over discs of (wSize × wView × ref)
```

- **Reading of 5.5.** "The luminance of the brightest lit disc" is taken as the luminance of an albedo-1 surface under that disc's sunlight (`sunWhite`), not the disc's own mean luminance. Only this reading agrees with 5.5's own parenthesis (albedo 1 lands at `WHITE`) and with its tests (Jupiter at 55 to 95% of white, the Moon darker than the Earth by albedo). With the disc's own luminance every body alone would be drawn at 1.2, a thin crescent would blow out, and the Moon would change brightness when the Earth entered the view. Q3 asks the owner to confirm.
- At the floor `khuE = WHITE × π = 3.77` at any distance from the Sun (computed for 1, 5.2 and 30 AU), so Neptune close up is exposed like the Earth close up.
- The eclipse factor is **not** in the floor: a shadow must not raise the exposure (ECL-06 depends on it, section 4).
- `wLit` lets the exposure rise when no sunlit ground is in view, so the night side shows what really lights it: planetshine, city lights.
- The discs come from a new pure function `litDiscs(view)` in `render/eye.ts`, built on `solarPlacements` with the true-scale rule `honestyItems` (`hud.ts`) uses for the Earth and Moon. The world stood on, the ground-view Moon (D2), the Sun and bodies with `alpha ≤ MIN_ALPHA` are left out.
- Several discs at different distances from the Sun share one exposure; the nearest to the Sun sets it. Mars (1.52 AU) beside Venus (0.72 AU) is drawn at 0.055 (sRGB 53). That is what one exposure means. Under 3 px radius the marker covers the disc anyway.

Display values through three's ACES (computed with the curve's own matrices):

| Linear | 0.0125 | 0.05 | 0.144 | 0.18 | 0.36 | 0.65 | 0.97 | 1.2 | 2 |
|---|---|---|---|---|---|---|---|---|---|
| sRGB of 255 | 12 | 50 | 111 | 127 | 177 | 210 | 225 | 232 | 242 |

### D5. The body shader

`materials/body.ts`: `withBody(mat, opts?: { ring?: boolean }): BodyUniforms`, in place of `withEclipse` on every lit body and ring. It still patches `MeshStandardMaterial` (V1a's maps, flip, emissive and roughness maps keep working; STATUS V1-6 already records that the standalone `ShaderMaterial` of VISUAL-PLAN was not built). `ECLIPSE_GLSL` and `withEclipse` in `eclipse.ts` are not edited; `withBody` includes the chunk. With no light in the scene three compiles no light loop, so the low tier's shader is cheaper than today's.

Uniforms beyond the eclipse set: `khuE` float; `khuSunDirW` vec3 (to the Sun, layer axes; moved here from `earthExtra`); `khuLaw` vec2 `(L, k)`; `khuSpec` float; `khuRing` float. Replacing the block at `#include <lights_fragment_end>`:

```glsl
float khuSeen = khuSunVisible((vKhuWorld - khuCentre) / khuDrawScale);
vec3  khuS = normalize((viewMatrix * vec4(khuSunDirW, 0.0)).xyz);
float mu0 = max(dot(normal, khuS), 0.0);
float mu  = max(dot(normal, geometryViewDir), 0.0);
float khuF = mu0 <= 0.0 ? 0.0
  : khuLaw.x * 2.0 * mu0 / (mu0 + mu + 1e-4)
  + (1.0 - khuLaw.x) * pow(mu0, khuLaw.y) * pow(max(mu, 1e-3), khuLaw.y - 1.0);
if (khuRing > 0.5) khuF = abs(dot(normal, khuS)) * (dot(normal, khuS) > 0.0 ? 1.0 : RING_BACK);
vec3 khuRho = min(diffuseColor.rgb, vec3(1.0));                 // no surface reflects more than it receives
reflectedLight.directDiffuse   = khuE * khuSeen * khuF * RECIPROCAL_PI * khuRho;   // '=': replaces three's Lambert
reflectedLight.directSpecular *= khuSeen * khuSpec;
vec3 khuL = normalize((viewMatrix * vec4(khuShineDir, 0.0)).xyz);
reflectedLight.indirectDiffuse = khuShine * max(dot(normal, khuL), 0.0) * RECIPROCAL_PI * khuRho;  // '=': no ambient
```

`world/bodyLight.ts` (pure, no three) holds the same law in TypeScript, the tables below, and `bodyLight(id, jd, eye, exposure) → { e, law, sunDir, shine }`. `shade.ts eclipseState` takes `khuE` where it took `sunIntensity`; its planetshine formula is unchanged.

**Reflectance laws.** `f = L·2μ₀/(μ₀+μ) + (1−L)·μ₀ᵏ·μᵏ⁻¹` (lunar–Lambert with a Minnaert second term).

| Bodies | L | k | Why |
|---|---|---|---|
| Moon, Mercury, every moon but Titan, Pluto, Charon, Ceres, Vesta, Halley | `L(α)` | 1 | McEwen's lunar–Lambert fit, α the phase angle at the eye in degrees: `L = 1 − 0.019α + 2.42×10⁻⁴α² − 1.46×10⁻⁶α³`, clamped to 0..1 (McEwen 1996, LPSC 27, 841; **from memory**). L is 1.00 at 0°, 0.42 at 60°, 0.19 at 90°, 0 from about 103°. It is fitted to the Moon; for the others it is a model |
| Mars | 0 | 0.7 | Minnaert, soft limb darkening (k about 0.6 to 0.8 near opposition in the literature; **from memory**) |
| Venus, Earth, Titan, Jupiter, Saturn, Uranus, Neptune | 0 | 1 | Lambert, which is Minnaert with k = 1 and is limb-darkened as μ at full phase. No sourced k per giant is in hand; I will not print remembered ones. The uniform is there for V3 |
| Saturn's rings | — | — | `|μ₀|`, the unlit face at `RING_BACK = 0.3` (drawing decision; the rings are an Illustration already) |

Computed: at α = 2° the Moon's `f` is 0.94, 1.00, 1.00, 1.01, 1.05 at −0.9, 0, 0.5, 0.9, 0.98 of its radius (flat); Lambert there falls to 0.44 at 0.9 R. A young crescent has α over 103°, so it is drawn by Lambert exactly as today.

**Albedo.** Visual **geometric** albedo, the values already in the repository with their NSSDC source: `PLANET_ALBEDO` (`eye.ts`) and `BODY_TABLE[id].albedo`. Bond albedo is not used: it is an energy total over all directions, not what a picture shows. The reflectance scale `A` is set so that the disc at full phase carries the geometric albedo: `A = p ÷ ⟨f⟩₀`, with `⟨f⟩₀ = L(0) + (1 − L(0))·2/(2k+1)` (checked numerically: 0.6666 Lambert, 0.9999 lunar, 0.8333 for k = 0.7).

| Body | p | A | Facing the Sun, linear → sRGB |
|---|---|---|---|
| Mercury | 0.142 | 0.142 | 0.17 → 123 |
| Venus | 0.689 | 1.03 (clamped to 1) | 1.20 → 232 |
| Moon | 0.12 | 0.12 | 0.144 → 111 |
| Mars | 0.17 | 0.204 | 0.245 → 150 |
| Jupiter | 0.538 | 0.807 | 0.97 → 225 |
| Saturn | 0.499 | 0.749 | 0.90 → 223 |
| Uranus | 0.488 | 0.732 | 0.88 → 222 |
| Neptune | 0.442 | 0.663 | 0.80 → 218 |
| A moon or small body | `BODY_TABLE` | `p ÷ ⟨f⟩₀` | Iapetus (no single albedo, null) takes 0.12, the fallback `eye.ts` already uses |

**Texture.** Reflectance = `A × texel ÷ lum(mean)`, a grey scale so the map's hues show (`mean` is `surfaces.json`'s area-weighted linear mean). Neptune: `A × NEPTUNE_MEAN ÷ lum(NEPTUNE_MEAN) × lum(texel) ÷ lum(mean)`. Without a map: the mean colour (or `bodyColor`) scaled to luminance `A`. New pure functions `albedoTint(mean, A)` and `albedoLumaTint(mean, target, A)` beside `mapTint`, `meanColour` and `lumaTint`, which stay exported and unchanged because `surfaces.test.ts` pins them. The clamp at 1 matters for Mars's caps and Jupiter's bright zones.

**The Earth** is the exception, because Blue Marble has no cloud and its linear mean (0.056) is not an albedo.

- Reflectance = `EARTH_MAP_SCALE × texel`, `EARTH_MAP_SCALE = 0.8`: the map's white (fresh snow) is albedo 0.8, and Antarctica no longer clips (V1A-AUDIT N3). A drawing decision; land then draws at 0.96 of today's value (0.8 × 1.2 against 1.34 × 0.764).
- Low tier haze: `EARTH_HAZE_V1B = [0.019, 0.032, 0.064]`, which is `EARTH_HAZE × (2.4/π) ÷ WHITE`. Open ocean then draws at **today's value**; section 4 shows why ECL-06 needs that. The numbers also sit in the physical range for clear air over dark water. `EARTH_HAZE` stays exported.
- Mid and high: the shell's `uScale = khuE × weight` in place of `spaceDisplayScale × weight` (its radiances are per lux of sunlight). At the floor that is 3.77 against 7.33 today, so the blue veil of flag V1-2 halves while the land keeps its value. `spaceDisplayScale` stays exported: `air.test.ts:58` pins the constant. Flag F4.
- Glint: `khuSpec = 0.5` for the Earth (water reflects 2% at normal incidence, half of the 4% the standard material assumes), 0 for every other body.
- Too small for its map: `EARTH_PLAIN` as reflectance (luminance 0.075, close to the mapped disc's mean with haze, so nothing jumps at 8 px). In `SolarLayer` the same colour replaces `bodyColor("Earth")` for the disc; the marker and orbit keep `bodyColor`.
- Honest limit: without cloud the drawn Earth reflects about a quarter of what the planet does (p = 0.434 is mostly cloud). The Moon (0.12) is drawn brighter than open ocean, which is true, and darker than snow by 0.12 ÷ 0.8. Flag F1.

**Night side.** No ambient light anywhere. Planetshine and the eclipse factor are kept as they are. City lights (step 7): `emissive = NIGHT_PEAK_CD_M2 × bodyExposure × colour`, `NIGHT_PEAK_CD_M2 = 3` for the map's white (order of magnitude from VIIRS day/night band city cores, 100 to 1,000 nW cm⁻² sr⁻¹; **from memory, uncertain by a factor of 3**). At the daylight floor that is 0.0001, invisible, as in every photograph exposed for the day side; with no sunlit ground in view the floor's `glow` term exposes them at `WHITE`. Until step 7 the lights keep V1a's constant and flag V1-3 stays open.

**Rim glows** (`rim.ts`, Illustration): `uAlpha` is multiplied by `min(1, A × khuE ÷ (π × 0.6))`, so a glow never outshines the dimmer disc it sits on. Its redesign stays in V3.

### D6. Known gaps, stated

1. **Phase.** With `A = p`, the Moon's and Mercury's disc carries too much light away from full phase: 0.75, 0.50, 0.24 of full at 30°, 60°, 90° (computed) against 0.49, 0.23, 0.09 for the real Moon (Allen's phase law). The opposition surge is inside p. V2 needs the fix anyway for "one law for discs and points": a gain per body, `lux from packages/sky ÷ the law's disc integral`. Not in V1b, because it would draw the half Moon at about 20% grey in the phase lessons before anyone has seen the new picture.
2. **The Sun** stays a flat `#ffd36b` disc off the exposure until V2. `v2.spec` M2 is therefore untouched.
3. **Earthshine beside a sunlit crescent** is 10⁻⁴ of the sunlit part and draws as black, as today. Showing both needs tone compression, not V1b.
4. **Bloom** (mid, high): values over 0.9 spill. Venus and the giants' bright zones reach 1.0 to 1.2. To be looked at in the gate's screenshots; if zones glow, `WHITE` drops to 1.0 (the tests are written as ranges).

## 3. `highlightFloor` and body-light tests (written first)

`render/highlightFloor.test.ts` (unit; 5.5's three, then the function's own):

| Test | Assertion |
|---|---|
| Jupiter filling half the view height is drawn between 55% and 95% of white | disc 400 px of 800 at 5.2 AU, adaptation 6.7 cd/m²; `aces(bodyExposure × A/π × sunLux)` ÷ 255 in [0.55, 0.95]. Expected 0.88 |
| The Moon beside the Earth is darker by their albedo ratio | one floor: Moon ÷ albedo-1 = 0.12 ± 2%; Moon ÷ Earth's snow = 0.15 ± 2%. The title says "snow", not "the planet" (F1) |
| Neptune close up is well exposed | at 30.07 AU the same display as at 1 AU for the same albedo, to 1%; Neptune in [0.5, 0.95] of white |
| The Sun's disc sets no floor | a list with only the Sun gives 0 |
| A point sets no floor; the floor grows continuously with size and with entry into view | 0 at 0.5 px; steps of 0.01 px and 0.01 `inView` change it by under 2% |
| The floor never lowers the eye | `max(a, floor) ≥ a` over a grid |
| A thin crescent keeps the full floor; an unlit disc gives only its shine or glow | `litShare` 0.02 at 400 px: full; `litShare` 0: `shineWhite` or `glow` × KEY ÷ WHITE |
| Nearest to the Sun wins | Venus and Mars in view: Venus's `sunWhite` |

`world/bodyLight.test.ts` (unit): the law's values at the table's points; the disc integral at α = 0 equals p within 1% for each law (numerical); the full Moon is flat (`f(0.95 R) ÷ f(0) ≥ 0.9` at 2°) and a Lambert giant is not (`≤ 0.5` at 0.9 R); `L(α)` stays in 0..1 and is 0 at 150°; every `COLOUR_MAP` body has an albedo; no reflectance above 1 after the clamp; **open ocean on the low tier draws within 10% of its value of 16 December** (`EARTH_HAZE_V1B × WHITE` against `EARTH_HAZE × 2.4/π`); `khuE` at the floor is `WHITE × π` at 0.39, 1, 5.2 and 30 AU; `khuE ≤ E_MAX` at the dark-adapted exposure.

`e2e/bodyLight.spec.ts` (low tier forced, so it joins `PICTURE_SPECS`; desktop only):

| Test | View | Assertion |
|---|---|---|
| Jupiter is exposed, not clipped | `?jd=2461390.5&v=2&focus=Jupiter&dist=2.6e8` | centre box mean in [140, 242]; under 1% of the disc at 255. Today's mean is 181 (measured) |
| The full Moon is flat | ECL-01's day-before view | mean of the ring 0.85 to 0.95 R ≥ 0.8 × the centre's |
| A night side is black | Moon at about 90° phase, chosen by `az` | unlit half under 4; lit half over 40 |
| Neptune is exposed | `focus=Neptune&dist=1.2e8` | lit mean in [110, 242] |
| The exposure is published | any | `canvas[data-body-cd]` is a positive number |
| City lights only where the Sun is down (step 7; V1A-AUDIT S6c) | Earth, night side with a thin lit edge out of view | lit pixels on the night side, none warm on the day side |

## 4. Existing tests at risk

None is edited. "Now" columns are measured on `f5c9e8f`, low tier.

| Test | Threshold | Now | Predicted | How it is kept |
|---|---|---|---|---|
| `eclipse.spec` **ECL-06**, clear view | mean > 40; dark (< 12) share < 0.002 | 61.9; **0.0017** | same ±5% | The 128 dark pixels are the box's two top corners, outside the disc: geometry, not light. Ocean keeps its value (haze retuned); land 0.96 |
| `eclipse.spec` **ECL-06**, eclipsed view | dark share > 0.01; mean < clear | **0.0188**; 49.1 | 0.019 to 0.021 | **The riskiest test.** Measured on today's picture: the share under 12 is 1.88%, under 10 is 1.45%, under 7 is 1.00%. An ocean 1.57 times brighter (what `WHITE` × the old haze would give) moves the threshold to about 7, exactly on the limit. Hence: the haze retuned so the ocean is unchanged; `khuSpec` 0.5 (the glint lies beside the shadow; net 0.79 of today's); no ambient; the eclipse factor kept out of the floor. Run on desktop and phone after step 4, before anything else |
| `eclipse.spec` ECL-01 | full centre > 40; eclipsed < 0.25 × full | 146; 3.3 | 111; about 0 | Moon at 0.144. Margin 2.8 times. The floor holds through totality (no eclipse factor), so the umbra is not lifted |
| `surfaces.spec` B3 small Earth | blue pixels ≥ 12 | passes | more | `EARTH_PLAIN` at 1.57 times today's value, same hue |
| `surfaces.spec` B2 Neptune | bands of lit pixels (sum > 60) > 200; green ÷ blue within 0.2; red < green | passes | passes | One hue by `albedoLumaTint`; display 0.80 |
| `surfaces.spec` B4 | ≤ 2 requests a file | passes | same | Loader untouched |
| `app.spec` Earth at 25,000 km | lit pixels > 5,000 | 165,153 | same | Sunlit Pacific, unchanged ocean |
| `app.spec` Solar System | lit > 200 | 19,551 | same | Orbits, lines, markers |
| `v2.spec` M2 | Sun-coloured pixels > 10 | passes | same | The Sun's material is not touched |
| `crescentMid` (arc ≥ 90°), `lessonTiers` (peak > sky + 40; Prologue > 6 bright), `ground.spec` S4 (dark side ≤ sky + 1), Lesson 3, the Calculator | — | pass | identical pixels through step 4 | D2: same `khuE` (9), same colour, same Lambert. In step 5 the crescent is still Lambert (L = 0 past 103°) |
| `moonNight` ×12 | peak > 150; pixels over 200 < 1% of view; stars > 3 | pass | pass | Step 5 flattens the fuller Moon: more of a 600-pixel disc near 1.5, far under 1% of 10⁶. If one fails, the ground keeps L = 0 and STATUS says so |
| `tiers.spec` "from space the Earth's air is drawn" | tag contains Model; list names the air | passes | same | No honesty item added or removed |
| `eye.spec`, `eyeSky.spec`, `stars.spec`, `starTiers`, `starFigures` | `data-limit`, `data-by`, `data-eye-cd`, `data-star-cd`, star pixels | pass | identical | D3: none of these values is touched |
| `render/exposure.test.ts`, `eyeSky.test.ts` | — | pass | identical | Additions only |
| `surfaces.test.ts`, `air.test.ts:58`, `moonTint.test.ts` | `mapTint`, `meanColour`, `lumaTint`, `spaceDisplayScale`, `moonDisplay` | pass | identical | All stay exported and unchanged. `mapTint` and `spaceDisplayScale` are then pinned but unused by the layers: a comment at each, a line in STATUS (F4) |
| `hud.test.ts`, `honestyU2.test.ts`, `hud.spec` | items and tags | pass | identical | `honestyItems` not edited |
| `smallBodyPictures`, `belt`, `comets` | dots and tails | pass | identical | Their own `ShaderMaterial`s; untouched. They stay off the exposure (VISUAL-PLAN's follow-up) |
| `planetCard`, `worlds`, `journeys`, `journeyExtras`, `play`, `playJourney`, `learn`, `lessonsP4`, `calendar`, `rambam*` | DOM, counts of overlay colours | pass | identical | No body-surface threshold in them (read 17 December). `lessonsP4`'s blue count is the month bands |
| `ladderFar.spec:40` frame time | < 34.3 ms | at its limit in CI | slightly better or equal | One more `solarPlacements` call a frame; no light loops. Watch it (V1A N1) |
| `tests/ci/pictures.test.ts` | every spec that forces a tier is listed | passes | passes | `bodyLight.spec.ts` added to `PICTURE_SPECS` in the same commit |

Not measured: the mid and high tiers, and the phone viewport. The gate takes all three tiers.

## 5. Order of work

Each step is its own commit with its tests first, and ends with `pnpm test`, `lint`, `typecheck`, `guard` and the named end-to-end runs.

| Step | What | End-to-end to run | Safe to ship alone |
|---|---|---|---|
| 1 | Tests of section 3 (unit), then `highlightFloor`, `LitDisc`, `WHITE`; `world/bodyLight.ts` (laws, albedo, tints, Earth constants); `materials/output.ts` | none | Yes: no picture changes |
| 2 | `materials/body.ts` `withBody`, with `khuLaw = (0, 1)` and `khuE` = today's 2.6, 2.4 and 9; both layers use it; the Solar layer's `PointLight` removed; ambient lights still in | `eclipse`, `surfaces`, `crescentMid`, `lessonTiers`, `moonNight`, `ground`, `app`, `v2`, `tiers`; the measured numbers of section 4 must repeat to within 1 (61.9, 0.0017, 0.0188, 146, 181). The clamp at 1 waits for step 4, since today's Earth tint passes 1 | Yes: the same picture, by a new route (parallel rays in place of the point light's, under 1% on any disc) |
| 3 | No ambient: both `AmbientLight`s removed, indirect light is planetshine only. New e2e "a night side is black" | `eclipse`, `surfaces`, `app`, `ground` | Yes: night sides go black; N11's blue night Earth is gone |
| 4 | The exposure: `litDiscs`, `eye.bodyLuminance`, `data-body-cd`; `khuE = bodyExposure × sunLux`; albedo tints for every body, rings, the Earth's scale, haze, shell and glint, the rim gain. 4a Earth–Moon layer, 4b Solar layer | **ECL-06 first**, then all of step 2's list on desktop and phone; `bodyLight.spec` | 4a and 4b together. Alone, either leaves the Moon changing brightness (0.39 to 0.144) as the two layers cross-fade between 3 and 30 million km |
| 5 | Reflectance laws: `khuLaw` per body, `L(α)` each frame. New e2e "the full Moon is flat" | `eclipse`, `moonNight`, `crescentMid`, `lessonTiers`, `ground` | Yes |
| 6 | The floor's `wLit` and `shineWhite` in use (step 4 passes `litShare = 1`, no shine): planetshine shows when no sunlit ground is in view | `eclipse`, `bodyLight` | Yes |
| 7 | City lights at `NIGHT_PEAK_CD_M2` with the `glow` term; the glint's roughness from 0.35 to 0.53 (Cox and Munk's slope variance at 7 m/s, **from memory**), kept only if ECL-06 holds. Closes V1-3 after Q2 | `eclipse`, `surfaces`, `tiers`, `bodyLight` | Yes; skip without loss if the session ends |
| 8 | Gate: STATUS (flags below), ARCHITECTURE 5.5 wording (D3, D4's reading), 5.8's "body" line, before-and-after sheets on low, mid and high, frame time, `HEBREW-REVIEW` only if a string changed (none is planned) | whole suite, both projects | — |

If the session runs out: steps 1 to 3 are a clean stopping point (old brightness, black night sides). Step 4 is the one that must not be left half done.

## 6. Flags for STATUS

- **F1.** The Earth has no cloud, so it reflects about a quarter of the real planet's light; the 5.5 test "the Moon beside the Earth" is written against the Earth's snow. Clouds are V3 (V-A4).
- **F2.** The Moon's and Mercury's law is McEwen's fit to the Moon; the coefficients, Mars's k, the city lights' luminance and the sea's roughness are quoted from memory and must be read at the source, with the reference in the code's comment, before they merge.
- **F3.** D6.1: away from full phase the airless bodies are up to 2.6 times too bright against their own full phase. V2.
- **F4.** `mapTint`, `EARTH_HAZE`, `EARTH_SURFACE_LUM` and `spaceDisplayScale` remain exported for their tests and are no longer what the layers draw with.
- **F5.** Not on the exposure after V1b: the Sun's disc, markers, orbit lines, asteroids, comets, the ground of other worlds, the ground view's sky and Moon (their own tested scale).
- **F6.** No honesty item is added. A brightness from albedo and a fitted reflectance law is a Model in 6.6's sense, but 6.6 has no row for it and today's plain colours carried none either. A row would turn the Moon's close view from Real data to Model; left for the owner with V2's point brightness, which raises the same question.

## 7. Questions for the owner

| Id | Question | Recommendation |
|---|---|---|
| Q1 | Should the highlight floor also hide stars? It would be true to a camera, and it would empty the sky in every view where a world is drawn as a disc (bodies are enlarged by default) | No. The floor sets the worlds' exposure only; which stars show stays on `adaptation()`. One sentence in 5.5 |
| Q2 | City lights (flag V1-3): at their real brightness they show only when almost no sunlit ground is in view. Or keep them brightened so they always show, with an Illustration line that turns every close view of the Earth to Illustration (and fails `tiers.spec`'s "Model" test) | Real brightness |
| Q3 | 5.5's "luminance of the brightest lit disc" is read as an albedo-1 surface in that disc's sunlight. The full Moon is then mid-grey (111 of 255; 146 today), Mercury 123, Mars 150, the giants about 220, Venus near white: each as dark as its surface is | Confirm |
