# Visual audit and design for realistic bodies and light

16 December 2026. Audited: `main` at `e8e0086` (branch `claude/project-thread-jcgpi2`), production build, headless Chromium (software WebGL), tier forced through `localStorage khu.tier`. No tracked file was changed. Screenshots are in this folder; desktop shots are 1280 × 800 at device scale 2.

## 1. Verdict

The geometry is right and the picture is a diagram. Every body is a single-colour ball under a fixed lamp. No body has a surface. The Sun is a flat khaki disc with no glare. Far planets are coloured squares. Nothing a viewer would call "real" is on screen, on any tier.

The cause is not a weak art pass. Three things that ARCHITECTURE already specifies were never built:

1. **The body shader of 5.3 and 5.8 does not exist.** Bodies use three's `MeshStandardMaterial` with a hex colour, a `PointLight` of intensity 2.6 (Solar layer) or a `DirectionalLight` of 2.4 (Earth–Moon layer), and ambient 0.05–0.06. Albedo, sunlight in lux and distance from the Sun play no part. Neptune at 30 AU is lit exactly like Mercury.
2. **The shared output chunk `khu_output` of 5.4 does not exist** (no occurrence in `apps/web/src`). The computed exposure of 5.5 reaches the stars only. Bodies ignore it.
3. **The textures of section 9 and the 1k/2k/4k row of section 11 were never sourced.** `apps/web/public/data` has no image. The Earth is a canvas-drawn grid ("Real imagery waits for its licence check", `EarthMoonLayer.ts`).

So the upgrade is mostly "build what the architecture says", plus sourcing textures. Section 4 below is that design.

## 2. What is wrong, view by view

Reference photographs are named from memory; none was fetched for this audit.

| Screenshot | What it shows | Against the real thing |
|---|---|---|
| `before-contact-sheet-nine-bodies-high.png` | All nine close-ups on one sheet | Nine smooth balls that differ only in colour |
| `before-mercury-high.png` | Uniform warm grey ball | MESSENGER: dark grey-brown (albedo 0.14), saturated with craters, bright rayed craters, hard terminator with long shadows. Here: no detail, and far too light. Tagged Real data although its colour is a drawing choice |
| `before-venus-high.png` | Cream ball, pale outline | Mariner 10 and Akatsuki in visible light: almost featureless white-yellow cloud, very bright (albedo 0.69), soft limb. Closest of the nine to reality, but too dim and too brown |
| `before-earth-high.png`, `before-earth-night-side-high.png` | Blue ball with a white latitude–longitude grid, a yellow ring for Jerusalem | Apollo 17, DSCOVR: oceans, continents, cloud, ice, the Sun's glint on water, a thin blue limb, city lights at night. Here: a schoolroom globe. The scattering shell (mid and high tier) gives a believable blue limb and soft terminator; it is the one good element |
| `before-phone-earth-low.png` | The same on the low tier | Darker, no air shell, grid lines alias |
| `before-moon-high.png` | Uniform light grey ball | Apollo, LRO: dark maria, bright highlands, rays of Tycho and Copernicus; albedo 0.12, so darker than drawn. The full Moon has almost no limb darkening; Lambert shading makes it look like a billiard ball |
| `before-moon-earthshine-seam-high.png` | Moon from 9,000 km, thin phase | The silhouette is visibly a polygon (64 × 32 sphere). A hard vertical line crosses the night side where planetshine starts |
| `before-mars-high.png` | Saturated orange-red ball | Viking, Hubble: butterscotch-ochre with dark basalt regions (Syrtis Major), white polar caps, a thin haze at the limb. Here: too red, too saturated, nothing on it |
| `before-jupiter-high.png`, `-mid`, `-low` | Uniform tan ball | Cassini 2000, Juno, Hubble: cream zones, red-brown belts, the Great Red Spot, strong limb darkening. Here: none. The three tiers look alike except for edge aliasing on low |
| `before-saturn-high.png`, `before-phone-saturn-low.png` | Pale yellow ball, three flat-coloured ring bands | Cassini: soft banding, a hexagon at the pole, rings with thousands of ringlets, the Cassini Division, the planet's shadow across the rings and the rings' shadow on the planet. Here: three opaque-looking strips; no ring shadow on the globe; the C ring is a solid brown band; a pale outline circles the globe, night side included |
| `before-uranus-high.png` | Pale cyan ball | Voyager 2: pale cyan, nearly featureless. Acceptable colour; needs limb darkening |
| `before-neptune-high.png` | Strong royal-blue ball | The deep blue is the contrast-stretched Voyager look. Reprocessed Voyager data (Irwin and others, 2024) shows a pale green-blue close to Uranus's. Wrong colour, and no cloud bands |
| All close-ups | Red-orange arcs at the top and bottom of each disc; a thin light outline round the limb | Artefacts of the `rim` glow and of blending at the terminator's ends. No photograph has them |
| `before-sun-close-high.png` | Flat khaki-yellow disc, hard edge, no glow | SDO: a white disc, clearly darker and redder toward the limb, sunspots. To the eye, from space, a blinding white disc with glare. The yellow `#ffd36b` goes muddy through the ACES curve. Bloom does nothing here because the disc's value never passes the 0.9 threshold |
| `before-sun-from-far-high.png` (100 AU), `before-sun-from-neptune-high.png` | The Sun is a small hollow ring marker | ARCHITECTURE 5.5 requires "one dazzling point". At 30 AU the Sun is magnitude −19.3; it should dominate the view |
| `before-inner-solar-system-high.png`, `before-phone-solar-system-low.png` | Sun as a flat disc; planets as 6-pixel coloured squares | Planets seen from a few AU are points of light with very different brightness (Venus and Jupiter bright, Mercury and Mars faint). The squares are all equally bright and are square |
| `before-whole-solar-system-high.png`, `-true-scale-high.png` | Squares and labels; inner labels pile up on the Sun | Same. With "true scale" the picture is identical, which is correct, but nothing shows the Sun's light |
| `before-earth-moon-high.png` | From 650,000 km: Earth is a ring marker, the Moon a square | At this range the Earth is 11 pixels wide and should already read as a small blue-white disc with a phase. The marker replaces it too early |
| `before-crescent-jerusalem-high.png`, `before-phone-crescent-low.png` | Twilight sky, small crescent, constellation lines | The best view in the app. The sky gradient is convincing. The crescent is clean but has no earthshine visible and no surface |
| `before-crescent-jerusalem-telescope-high.png` | Crescent at 4° field of view | A smooth white arc. Through a real telescope: craters along the terminator, maria, earthshine on the dark part |

Across all views:

- **Exposure.** Bodies are neither too dark nor blown out, because they are not on the exposure at all. A sunlit body always peaks near 75% grey whatever its albedo or distance.
- **Night side.** Ambient 0.05–0.06 lights every night side uniformly. In space the night side is black except for planetshine and, on the Earth, city lights.
- **Terminator.** Pure Lambert is right for cloud decks, wrong for the Moon, Mercury and Mars (they stay bright nearly to the terminator, then fall fast).
- **Stars behind.** Correct behaviour (hidden when a bright body fills the view), but the constellation lines stay at full strength across an otherwise black frame and cut through the planet views.
- **Aliasing.** Low tier: stair-stepped limbs and ring edges. Mid tier has no anti-aliasing either (by design, 5.4).

## 3. The five problems that matter most

1. No surface textures on any body; the Earth is a grid.
2. No physical light: albedo, distance from the Sun and the exposure are not used for bodies; uniform ambient on night sides.
3. The Sun: flat disc close up, a hollow ring from afar; no limb darkening, no glare, wrong colour.
4. Far planets are identical coloured squares instead of points of light with their real brightness and colour, and the marker replaces the disc too early.
5. Saturn's rings are three flat strips with no fine structure and no shadow on the globe; rim and outline artefacts on every limb.

## 4. Design

Everything here stays inside ARCHITECTURE: classic `WebGLRenderer`, three 0.187, R3F 9, `postprocessing` 6.39 for bloom and tone mapping only, one output chunk, physical units and one exposure, depth bands, no logarithmic depth buffer, no new npm dependency (the KTX2 loader, if used, ships with three).

### 4.1 Textures: sources, licence, honesty tag

Licence statements below are from my knowledge, not re-read today (the hosts were not fetched). Each must be read at the source and recorded in `manifest.json` with URL, date and hash before a file is committed (ARCHITECTURE 9.1).

| Body | Recommended source | Real or made | Licence as I know it | Proposed tag |
|---|---|---|---|---|
| Earth, day | NASA Blue Marble Next Generation (2004, monthly, cloud-free composites) | Real satellite composite | NASA, public domain | Real data (a composite of one month, not today) |
| Earth, night lights | NASA Black Marble 2016 | Real composite | NASA, public domain | Real data |
| Earth, clouds | Blue Marble 2002 cloud layer | Real, but one frozen day | NASA, public domain | **Illustration** (the clouds are not today's) |
| Earth, water mask and relief | Blue Marble land–water mask; SRTM/ETOPO relief | Real | Public domain | Real data |
| Moon | NASA SVS CGI Moon Kit (LROC WAC colour, LOLA elevation) | Real mosaic | NASA, public domain | Real data |
| Mercury | MESSENGER MDIS global mosaic (USGS Astrogeology) | Real mosaic; monochrome or enhanced colour, so a natural tint is ours | NASA/JHUAPL/Carnegie; treated as public domain, **confirm** | Real data for the relief; Model for the colour |
| Mars | USGS Viking MDIM 2.1 colour mosaic; MOLA relief | Real mosaic | USGS/NASA, public domain | Real data (frozen season: caps do not change) |
| Venus | Cloud tops: a near-featureless procedural or SSS "atmosphere" map. Surface: Magellan radar (not what an eye sees) | Clouds: made. Surface: real radar, false colour | SSS: CC BY 4.0. Magellan: public domain | Clouds **Illustration**. Draw the clouds only; do not show the radar surface as if it were visible |
| Jupiter | NASA/JPL/SSI Cassini cylindrical map (PIA07782, December 2000) | Real mosaic of one date; the clouds have moved since | NASA, public domain | **Model** (real pattern, not today's; the spot is not at today's longitude) |
| Saturn | Solar System Scope Saturn (built from Cassini imagery) | Processed by an artist; no official true-colour global map is known to me | CC BY 4.0 | **Illustration** |
| Uranus, Neptune | Solar System Scope, recoloured to the 2024 true-colour result, or procedural bands | Made (Voyager saw one hemisphere, in one season) | CC BY 4.0 | **Illustration** |
| Sun | Limb darkening by formula. Optional: one SDO/HMI continuum image for sunspots | Formula; or real disc of one day | NASA SDO, public domain | Limb darkening Model; sunspots of another day or any granulation **Illustration** |
| Saturn's rings | Radial strip: colour and transparency | See 4.6 | See 4.6 | Illustration until a sourced profile is in, then Model |
| Io, Europa, Ganymede, Callisto | USGS Voyager–Galileo mosaics | Real, with filled gaps | Public domain | Real data; Model where gaps are filled |
| Titan | Flat haze colour (Cassini ISS maps are near-infrared) | Made | — | Illustration |
| Pluto, Charon, Ceres, Vesta | New Horizons and Dawn mosaics | Real; Pluto's far side is low resolution | NASA and partners, public domain; **confirm credit lines** | Real data; Model for filled areas |
| Other moons, Halley | Keep a mean colour | — | — | as today |

**Licensing flags.**
- **Solar System Scope.** Its texture page states CC BY 4.0 as I recall it; ARCHITECTURE 9 says the same. The host is likely blocked here and was not re-read. Its own page marks some maps as fictional (Venus atmosphere, several dwarf planets). CC BY allows our resizing and recolouring; the attribution page must say the files were changed. It ships 2k and 8k, so our 4k is a downscale.
- **NASA** imagery is in general not copyrighted; credit is a courtesy; the NASA insignia may not be used and no endorsement may be implied. ARCHITECTURE 9 still says "public domain (to confirm)" for Blue Marble and the Moon kit: confirm and close that note.
- **Material with a partner** (MESSENGER/JHUAPL, New Horizons/SwRI, Dawn/DLR, Hubble maps by ESA, which are CC BY 4.0, anything from JAXA's Akatsuki) can carry its own terms. Prefer the USGS Astrogeology products, which are US government works.
- **Community maps** (for example Björn Jónsson's planet and ring maps) are excellent and are the usual source of ring transparency textures, but they are under the author's own terms. Do not use without written permission.
- No texture from a game, Celestia add-on or stock site.

**Honesty tag.** ARCHITECTURE 6.6 has no row for surfaces; it needs one (owner's approval, recorded in STATUS): "A world's surface from a spacecraft mosaic: Real data. Gaps filled, a tint chosen, or a cloud pattern of another date: Model. A surface or cloud deck drawn by an artist; frozen Earth clouds: Illustration." The item is listed only when the disc is wide enough for the texture to show (reuse the 2-pixel rule), and only once the texture has loaded, since the tag is computed from what is on screen. Note that today a close view of Mercury reads Real data while showing a chosen colour; the new row corrects that too.

Consequence to accept: a close view of Venus, Saturn, Uranus or Neptune will read Illustration. A close view of the Earth with clouds will read Illustration; with clouds switched off it reads Real data or Model. I recommend a "Clouds" switch, off in lessons that need a Real data tag.

### 4.2 Resolution, format, download budget

| Tier | Size (equirectangular) | Format | Per colour map | In GPU memory with mipmaps |
|---|---|---|---|---|
| Low | 1024 × 512 | WebP (JPEG fallback not needed for current browsers) | 60–150 KB | 2.8 MB |
| Mid | 2048 × 1024 | WebP | 200–450 KB | 11 MB |
| High | 4096 × 2048 | WebP in V1; KTX2 (UASTC, zstd) as a follow-up | 0.8–1.6 MB | 45 MB as RGBA8; 11 MB as ASTC/BC7 from KTX2 |

- **Lazy, per body.** Nothing loads at start. The first-view budget (4 s, section 11) is untouched. A body's texture is requested when its disc passes about 8 pixels or when it is the flight's target, at 1k first on every tier, then the tier's size when the disc passes about 200 pixels. Until it arrives the body is drawn in its mean colour (the texture's average, so nothing jumps), then cross-fades over 0.3 s.
- **Memory.** Keep at most three full-size bodies resident, least recently seen dropped first (the pattern of the star tiles). Worst case on high in V1: 3 × 45 MB plus Earth's extra maps, about 200 MB; on a phone (mid) 3 × 11 MB. That is inside the 350 MB budget. KTX2 cuts the high tier to a quarter and is worth doing only if measurement shows a need; it adds a 0.5 MB transcoder and a build-time encoder.
- **Decode off the main thread** with `ImageBitmapLoader` (in three), so a 4k image does not stall a frame.
- **Mipmaps on, trilinear, anisotropy** 2 (low), 4 (mid), 8 (high), capped by the device. Without them a far planet shimmers.
- **Poles and seam.** Equirectangular maps pinch at the poles; sample with `textureGrad` or compute longitude in the fragment shader to avoid the one-pixel seam at ±180°.
- **Geometry.** Raise spheres from 48 × 24 and 64 × 32 to 96 × 48 (128 × 64 when the disc is over 600 pixels) to remove the polygon silhouette.
- **Total repository weight** for 9 bodies × 3 sizes plus Earth extras, Moon and Mars relief, rings and the main moons: about 25–35 MB in `apps/web/public/data/textures/`, built by `data/build/textures.ts` from pinned downloads, with rows in `manifest.json` that feed the attribution page.
- **Packing.** Earth: one RGB day map plus one RGBA map (night lights, water mask, cloud, spare). Moon and Mars: a two-channel normal map on mid and high only.

### 4.3 The body shader (`materials/body.ts`) and `khu_output`

One `ShaderMaterial` replaces `MeshStandardMaterial` for every lit body. It is cheaper per pixel than the standard material's GGX path, which matters on the low tier.

- **Light in physical units (5.3).** Sunlight at the body `E = 126,382 lux ÷ r²` (r in AU, from the frame tree). Luminance out, in cd/m², `= albedoScale × texture ÷ π × E × f(μ₀, μ, phase) × eclipseFactor + planetshine + nightLights`. `albedoScale` normalises each texture so its disc-averaged reflectance equals the body table's geometric albedo; that keeps the disc consistent with `sky.planetMagnitude`, which the point uses.
- **Reflectance law `f`, by a per-body switch:**
  - *Lambert* for Venus, Titan and as the default.
  - *Lommel–Seeliger blended with Lambert* (the "lunar–Lambert" law, one sourced weight per body) for the Moon, Mercury and the airless moons. It gives the flat full Moon and the bright limb that Lambert cannot. Oren–Nayar is an acceptable substitute; full Hapke is not needed.
  - *Lambert with a limb-darkening exponent* (Minnaert, k about 0.9–1.0) for Jupiter, Saturn, Uranus and Neptune.
  - Mars: Lambert with a mild Minnaert term and the existing rim.
- **Eclipse factor and planetshine.** `ECLIPSE_GLSL` in `materials/eclipse.ts` is already a self-contained chunk; the new shader includes it and multiplies direct light by `khuSunVisible`. `withEclipse()` (the `onBeforeCompile` route) stays for anything still on a standard material. No eclipse logic changes.
- **No ambient.** Night sides get planetshine only. Remove the 0.05–0.06 ambient in space views.
- **Earth only:** night lights where the Sun is below the horizon, faded through twilight; ocean glint (a Blinn–Phong lobe masked by the water map, roughness fixed); clouds as a second texture lookup in the same shader on low, as a shell 6 km up with a projected shadow on mid and high.
- **Normal maps** for the Moon, Mars and Mercury on mid and high: relief along the terminator, the single most "real" cue through the telescope.
- **Atmosphere rims.** Keep `scattering` for the Earth and `rim` elsewhere, but fix the rim: fade it by the Sun's height at the limb point so it does not draw red arcs at the cusps or an outline on the night side, and express its strength as a fraction of the lit surface's luminance so it follows exposure.
- **`khu_output`** (new, `materials/output.ts`): `colour × uExposure`, then `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`. On the low tier three applies the tone curve and sRGB in the shader; on mid and high the draw is into the half-float target, where three applies neither and the final pass does. That is exactly 5.4's "one set of shaders". Stars, Sun, rings, rim and atmosphere should end with it as they are next touched; V1 needs it for bodies only.

### 4.4 Exposure constants

Putting bodies on the exposure exposes a gap in 5.5 that must be decided before coding. `sourceTerm` weights a disc by its share of the view twice, so a planet filling a tenth of the view sets an adaptation luminance about a hundredth of its surface luminance. Measured in this audit: Jupiter filling half the view height gives `data-eye-cd` 6.66 cd/m², while its sunlit surface is about 750 cd/m². With `KEY = 0.18`, the surface would be written at about 20, pure white. A real camera aimed at a planet meters on the planet.

Recommendation (an addition, not an edit; `exposure()`, `adaptation()` and `exposure.test.ts` stay as they are):

- New pure function `highlightFloor(sources)`: the luminance of the brightest lit disc wider than `DISC_PX`, times `KEY ÷ WHITE`, with `WHITE` about 1.2 (a sunlit albedo-1 surface facing the Sun lands just under the shoulder of the curve). The Sun's own disc is excluded: it is allowed to clip, as in every photograph.
- The frame loop uses `max(adaptation, highlightFloor)` as the eye's luminance. Stars then fade near a large bright planet, which is correct and already what the HUD line reports.
- New test scenes beside the three of 5.5: "Jupiter filling half the view: the equatorial zone is drawn between 55% and 95% of white, no clipped pixel outside the Sun"; "the Earth and Moon in one view: the Moon is drawn darker than the Earth by about their albedo ratio"; "Neptune close up is not black" (it receives 1/900 of the Earth's sunlight; the eye adapts, so it must still be well exposed).
- This is a change to how 5.5 reads and needs the owner's approval and a line in STATUS. The fallback if it is refused: a per-body display scale outside the exposure, which works but breaks "one number" and is the present state in a better costume.

### 4.5 The Sun, bloom and glare

- **Disc** (`materials/sun.ts`): luminance `SUN_CD_M2 × (1 − u(1 − μ))` per colour channel with sourced coefficients (u about 0.5 red, 0.6 green, 0.75 blue in a linear law; Neckel and Labs 1994 give better polynomials). This makes the limb darker and redder. Colour of a 5,772 K source in linear sRGB is near (1.0, 0.93, 0.87): white, not `#ffd36b`. Tag: Model.
- **No granulation or prominences** by default. Optional sunspots from one SDO image are Illustration and I would leave them out of V2.
- **Bloom.** Once the disc is on the exposure it sits far above `BLOOM_THRESHOLD` and blooms by itself on mid and high. Tune `BLOOM_INTENSITY` and add a radius so the halo reads as glare without washing a nearby planet. Keep bloom as the only post effect.
- **Low tier has no bloom.** Draw one additive billboard round the Sun (a radial falloff, size growing with the logarithm of exposed lux, clamped). Tag: Illustration, reason "glare drawn by hand", listed only while it shows.
- **The far Sun** becomes a point through the star shader with `sky.sunMagnitude`, as 5.3 says. At 30–100 AU it is then the dazzling point 5.5's third scene demands. The hollow ring stays only as a "where is it" aid, never as the Sun's picture.
- The ground view's `sunDisplay`/`moonDisplay` scale is a separate, tested system (U2 scattering audit). Leave it alone in V1–V2.

### 4.6 Far planets: point, disc and marker

- Implement 5.3's law for planets and moons: below 0.5 px a point, above 2 px the lit sphere, blended between. The point is drawn by the star point shader from `sky.planetMagnitude`, `moonMagnitude` or `bodyMagnitude` (phase included), so Venus outshines Mars by the right factor and both follow exposure and bloom.
- **Colour of the point:** the texture's mean albedo colour times sunlight white, computed at build time and stored in the manifest (so the point and the disc agree at the blend).
- **Markers** (ARCHITECTURE 4.5) change from filled 6-pixel squares to a thin ring or tick in the UI colour, drawn only when the body is under 3 px, and clearly a pointer rather than the body. Today the square replaces an 11-pixel Earth (`before-earth-moon-high.png`); check the Earth–Moon layer's marker rule against the 3-pixel rule.
- Enlarged planets keep their true surface brightness (5.3): enlargement changes size only.

### 4.7 Saturn's rings

- One mesh, one radial strip texture (1 × 1024 on low, 1 × 4096 otherwise): colour, and optical depth τ as a function of radius from 74,500 to 140,000 km, in place of the three `SATURN_RINGS` meshes. Keep the `SATURN_RINGS` table and `RING_REACH` exported and unchanged: `rings.test.ts` and `hud.ts` read them.
- **Source for τ.** The right one is a Cassini stellar or radio occultation profile from NASA's PDS Ring-Moon Systems Node (public domain), resampled to 1,024–4,096 radial bins by `data/build/rings.ts` with the product id in the manifest. I could not fetch it today, so availability at a convenient resolution is unverified. Solar System Scope's ring strip (CC BY 4.0) is a usable stand-in and stays Illustration. Colour has no simple sourced profile; a Cassini-derived tint per ring is a Model at best.
- **Shading.** Opacity seen at elevation B is `1 − exp(−τ ÷ |sin B|)`. Lit side: single scattering with a forward-scattering term so the rings brighten when backlit. Unlit side: dim, brightest where τ is moderate (as Cassini saw). Saturn's shadow on the rings exists already; add the **rings' shadow on Saturn** in the body shader: project the surface point along the Sun's direction to the ring plane, look up τ, multiply sunlight by `exp(−τ ÷ |sin B′|)`. Add Saturn-shine on the rings' night part later, if at all.
- When τ is sourced, the ring item's tag moves from Illustration to Model. `hud.test.ts` line 127 pins "rings are an Illustration (their transparency is not yet sourced)". That test must not be edited: keep the tag at Illustration until the owner approves replacing that test through the guard's recorded-replacement route, as was done for R1-1.

### 4.8 Tone mapping

| Curve | For | Against |
|---|---|---|
| ACES filmic (now) | Already tuned into every picture test | Shifts hue and desaturates bright colours: the Sun goes khaki, Mars goes pink-orange at high values |
| AgX (in three 0.187 and `postprocessing` 6.39) | Bright saturated light goes to white gracefully; best for the Sun, bloom and the Earth's limb | Lower contrast; needs slightly higher key |
| Khronos PBR Neutral | Leaves colours below 0.8 exactly as authored: best for "the texture is data" | Abrupt highlight desaturation; poor for glare |

Recommendation: **keep ACES through V1** so that phase changes one thing. In V2, with the Sun and exposure, try AgX behind the single constant and run the whole end-to-end suite on all tiers; adopt it only if every existing test passes unedited. The twilight sky, the crescent and the Calculator's locked sky all sit on thresholds tuned under ACES, so this is the riskiest single switch in the plan.

### 4.9 Frame rate on the low tier

| Risk | Size | Mitigation or fallback |
|---|---|---|
| Fragment cost of the body shader | Lower than today (no GGX) | None needed |
| Texture upload stall | 1k: under 5 ms | `ImageBitmap` decode; upload one texture per frame |
| Memory | 1k maps, 3 bodies: under 15 MB | LRU |
| Earth's extras | One extra lookup | Low tier: no cloud shell, no cloud shadow, glint on |
| Rings' shadow on Saturn | One 1-D lookup | Keep on low; it is cheap |
| Draw calls and passes | Rings 3 → 1; clouds shell +1 on mid and high | Inside the 150 and 8 budgets |
| No bloom | — | The Sun's billboard |
| Aliasing on limbs | Visible at pixel ratio 1.25 | Smooth the limb in the shader with `fwidth` on the sphere's edge term |
| Texture fails to load or the device is short of memory | — | The mean-colour ball stays (today's look); the tag then lists no surface item |
| Software WebGL (CI) | The mid and high picture tests already run at 1–2 frames a second | Tests wait for a `data-textures="ready"` attribute on the canvas rather than a fixed time; 1k files only under `navigator.webdriver` is **not** acceptable (tests must draw what users see) |

## 5. Existing tests that the work can affect

Rule: none is edited, deleted or loosened. Where a new behaviour needs proof, a new test is added.

| Test | What it measures | Risk | How to keep it passing |
|---|---|---|---|
| `render/exposure.test.ts` (204 lines) | `adaptation`, `exposure`, `starLimit`, the three scenes | None if existing functions and constants are untouched | Add `highlightFloor` as a new function with its own tests |
| `e2e/eclipse.spec.ts` ECL-06 | Box in the middle of the sunlit Earth: mean above 40, fewer than 0.2% of pixels under 12 | **High.** Blue Marble's deep ocean is near black in sRGB; on the low tier there is no air shell | Exposure by 4.4 plus a single-scattering haze term for the Earth on the low tier (oceans from space are blue-grey because of the air above them). Check this test first in V1 |
| `e2e/eclipse.spec.ts` ECL-01 | Centre of the full Moon: mean above 40; eclipsed under a quarter of it | Medium: the centre of the disc is near Sinus Medii, mid-albedo | Exposure by 4.4 keeps the lit Moon bright when it fills the view |
| `e2e/crescentMid.spec.ts`, `lessonTiers.spec.ts`, `moonNight.spec.ts` | Crescent lit over an arc of 90°; crescent brighter than the sky; disc drawn, no flood, stars show | Medium: dark maria (Mare Crisium sits on the young crescent's limb) can cut the arc | In the ground view keep `moonDisplay`'s scale; apply the texture as a multiplier normalised to mean 1 and limited in contrast below about 30 pixels of disc; the 1-pixel limb line (R3) stays |
| `e2e/ground.spec.ts`, `tiers.spec.ts`, `eyeSky.spec.ts` | Sky colours and brightness | None in V1. **High** if the tone curve changes | Section 4.8 |
| `e2e/v2.spec.ts` M2 | Pixels with red above 180 and green above 140 where the Sun's 3-pixel disc is | Low: a white Sun passes; a limb-darkened 3-pixel disc must stay above 180 | The Sun clips under exposure; verify |
| `e2e/app.spec.ts` | Lit-pixel counts over 5,000; tag exactly "Model" on the opening view | Low for pixels. **Medium for the tag**: frozen Earth clouds would make it Illustration | Earth at 1.6 million km is about 8 pixels: list surface items only above the size where the texture shows, and keep clouds off by default or below that size |
| `e2e/tiers.spec.ts` "from space the Earth's air is drawn" | Tag contains "Model" at 30,000 km | **Medium**, same reason | Clouds off by default (recommended), or the owner accepts Illustration and a new test replaces this one by the recorded route |
| `world/hud.test.ts`, `honestyU2.test.ts` | Items and tags from `honestyItems` | Low | Pass surfaces to `honestyItems` as a new optional field of the frame (the pattern of `earthAir`, `starDisc`); tests that do not set it see no change. Line 127 (rings) as in 4.7 |
| `render/rings.test.ts` | `SATURN_RINGS` radii, `RING_REACH` | None if the table stays | Keep the table as data; draw from the strip |
| `world/parity-golden.test.ts`, `url.v1-golden.test.ts` | Positions and links | None | Not touched |
| PR 17's `e2e/smallBodyPictures.spec.ts`, `belt.spec.ts`, `comets.spec.ts` | Pictures of small bodies | Unknown until read against the new exposure | Run after rebase; see section 6 |
| Calculator's tests (ARCHITECTURE 3.1) | Locked sky | Low | The Calculator keeps `moonDisplay` and its own star limit; no exposure change reaches it |

New tests to add: the exposure scenes of 4.4; "a point and a disc of the same planet carry the same light within 10% at the blend"; "the manifest lists a licence, source and hash for every texture and the attribution page shows each"; one picture test per tier that Jupiter's belts are darker than its zones and that the Earth's night side shows lights only where the Sun is down; a load test that the first view requests no texture.

## 6. Phases, effort and conflicts

Effort is in working sessions of the kind this project has used per phase (tests first, then code, then audit).

| Phase | Contents | Touches | Effort |
|---|---|---|---|
| **V0** Decisions and data (no app code) | Owner approves: the 6.6 surface row, the 4.4 exposure addition, clouds default. Read and record every licence. `data/build/textures.ts`, files for the Earth, Moon, Mars, Jupiter at three sizes, manifest rows, attribution entries, mean colours | `docs/ARCHITECTURE.md` (5.5, 6.6, 9), `docs/STATUS.md`, `data/build/`, `apps/web/public/data/textures/`, credits strings in i18n (English and Hebrew, with a `HEBREW-REVIEW-V*.md` list) | 1 session. Needs network access to NASA, USGS and Solar System Scope hosts |
| **V1** Textures and body shader | `materials/body.ts`, `materials/output.ts`, texture loader with LRU, reflectance laws, no ambient, night lights and glint for the Earth, finer spheres, rim fix, `highlightFloor`, surface honesty items, remaining planet textures | New: `render/materials/body.ts`, `output.ts`, `render/textures.ts`, `world/surfaces.ts`. Edited: `SolarLayer.ts` (constructor's material loop and the per-body block of `update`), `EarthMoonLayer.ts` (materials, light, `gridTexture` removed), `shade.ts`, `Sky.tsx` (exposure uniform, frame snapshot), `exposure.ts` (addition), `hud.ts` (optional field) | 2–3 sessions; the largest phase |
| **V2** Sun, points, bloom | Sun disc shader, far Sun and far planets through the star shader, marker redesign, low-tier glare billboard, bloom constants, AgX trial | New: `materials/sun.ts`. Edited: `SolarLayer.ts` (Sun and marker code), `StarsLayer.ts` or `materials/stars.ts` (accept body points), `hdr.ts`, `EarthMoonLayer.ts` (markers) | 1–2 sessions |
| **V3** Rings, clouds, atmosphere polish | Ring strip and shading, rings' shadow on Saturn, Earth cloud shell and shadow, normal maps, moons' textures, optional KTX2 | New: `materials/rings.ts`, `data/build/rings.ts`. Edited: `SolarLayer.ts` (ring block), `rings.ts` (additions only), `materials/rim.ts`, `EarthMoonLayer.ts` | 1–2 sessions |

**Conflicts.**

- **PR 17 (U5 small bodies, `claude/project-thread-q9gezk`).** Against `main` it adds `render/layers/belt.ts` and `comets.ts` (new files, no conflict) and edits `SolarLayer.ts` (+73 lines), `Sky.tsx` (+28), `hud.ts` (+9), `solar.ts` (+9). V1 edits the same four files. The edits are in different regions in principle (U5 adds members and calls; V1 replaces materials and the per-body block), but `SolarLayer.update` is one long closure and a textual conflict there is likely. **Merge PR 17 first, then branch V1 from it.** V1 should also move body materials out of `SolarLayer.ts` into `materials/body.ts` at once, so later work meets a thin layer file. After V1, U5's asteroids and comet nuclei should pick up `khu_output` and the exposure, or they will look lit by a different lamp than the planets; plan a small follow-up and re-run U5's picture tests.
- **U6 ("Play the calendar", mostly panels and scenes).** Low conflict in files: likely `Sky.tsx` only if it adds scene flags. The real coupling is content: any U6 scene whose `check` or picture test assumes today's look (grid Earth, flat Moon) or a tag (Real data or Model on a view of the Earth) will meet V1's textures and the cloud decision. V0 can run in parallel with U6 since it touches no app code. V1 should start after U6's scenes are fixed, or U6 should avoid picture thresholds on body surfaces.
- **Order I recommend:** merge PR 17 → V0 alongside U6 → V1 → V2 → V3.

## 7. Open points for the owner

1. Approve the 6.6 row for surfaces, and that Venus, Saturn, Uranus and Neptune close up will read Illustration.
2. Approve the exposure addition of 4.4 (ARCHITECTURE 5.5).
3. Earth's clouds: off by default (tag stays Real data or Model), or on (more lifelike, tag Illustration).
4. Neptune's colour: the pale 2024 true colour (my recommendation) or the familiar deep blue.
5. Network access for the texture hosts in the build session, or the owner supplies the files.
6. Whether a real sourced ring profile may later replace the pinned "rings are an Illustration" test through the guard's recorded route.

## 8. Limits of this audit

- Rendering was software WebGL in headless Chromium. Colour and structure are as users see them; speed was not measured, and no frame-rate figure here is a measurement.
- No reference photograph and no licence page was opened today. Comparisons and licence statements are from knowledge and are marked where unsure.
- I did not get the Earth and the Moon as two discs in one frame: at true scale one of them is always a marker (`before-earth-moon-high.png`), which is itself finding 4.
- The mid and high close-ups were taken with the interface hidden by CSS, as the picture tests do; one checkbox ("Shadow cones") is not covered by that rule and shows in them.
- Only Jupiter was shot on all three tiers. The low tier was otherwise seen through the four phone shots.
