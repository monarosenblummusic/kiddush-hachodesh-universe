# V3 build design: Saturn's rings, the Earth's clouds, relief, and maps on the main moons

17 December 2026. Opus (Fable's quota is used up until 22 December). Written against `main` at `e9fb442` (V2 merged). Scope, from VISUAL-PLAN V3 and the leftovers V2 handed on (V2-9): Saturn's rings from one radial profile, with real transparency and their shadow on the globe; the Earth's clouds behind a switch (off by default, owner's V-A4); relief along the terminator on the Moon, Mars and Mercury; surface maps on the main moons. Out of scope: a sourced colour for the rings, Titan's surface, Uranus's moons (Voyager saw one hemisphere), new tone curves.

How each fact was obtained is marked. **Read at source**: fetched and read on 17 December from this session. **From memory**: must be read at its source before it is coded.

## 1. What the code does today

| Fact | Where |
|---|---|
| The rings are three flat annuli (C, B, A) of one colour and one opacity each, chosen by eye; the Cassini Division is an empty band. Radii from the NSSDC fact sheet. Saturn's shadow falls on them (the eclipse chunk, Saturn the occulter). The rings cast no shadow on Saturn | `render/rings.ts`, `SolarLayer.ts:244-261,620-630` |
| The rings' unlit face shows 30 % of sunlight (`RING_BACK`), whatever the ring | `SolarLayer.ts:86`, `materials/body.ts` `khuRing` |
| A radial colour-and-alpha strip of the rings (Solar System Scope, CC BY 4.0) is already built into `public/data/textures/saturn-rings.png` (V0) and not yet used. Its alpha is the map author's | `data/build/textures.ts:146-220` |
| The honesty item `rings` is Illustration whenever the rings are 2 px or more, pinned by `hud.test.ts:127` | `world/hud.ts:280-283` |
| There are no clouds. The Earth's day map is the cloud-free Blue Marble of July 2004 | `surfaces.json` |
| Every world is a smooth sphere lit by the law of V1b; no height data is loaded | `materials/body.ts` |
| Moons other than our Moon are plain-coloured balls (`bodyColor`) | `SolarLayer.ts:68-93` |

## 2. Sources (all reachable from the build session on 17 December)

| What | Source | Size | Status |
|---|---|---|---|
| Ring transparency | Cassini radio occultation profiles, PDS Ring-Moon Systems Node (`pds-rings.seti.org`, volume `CORSS_8001`) | ~10 MB per profile | **The host answers 521 (origin down) all day.** The build tries it first |
| Ring transparency, fallback | Normal optical depth by region: C 0.05–0.12, B 0.4 to over 5, A 0.4–0.9, Cassini Division about 0.1 (Hedman and Nicholson 2016, arXiv 1601.07955; en.wikipedia.org "Rings of Saturn", read at source). Gap edges from NSSDC | — | Coarse: a few steps, not the real fine structure |
| Earth clouds | Solar System Scope `8k_earth_clouds.jpg` (CC BY 4.0, made from NASA imagery) | 8k | Read at source (HTTP 200). NASA's own Blue Marble clouds page now redirects and the old file names answer 404 |
| Moon heights | NASA SVS CGI Moon Kit `ldem_16_uint.tif` (LOLA, 16 px per degree) | 5760 × 2880 | Read at source (HTTP 200 via assets.science.nasa.gov) |
| Mars heights | USGS `Mars_MGS_MOLA_DEM_mosaic_global_463m.tif` | 2.1 GB, 46080 × 23040, 16-bit, striped, byte ranges allowed | Read at source. Read by rows, every Nth row, with `geotiff` (new devDependency), about 100 MB fetched |
| Mercury heights | USGS `Mercury_Messenger_USGS_DEM_Global_665m_v2.tif` | 531 MB, 23040 × 11520 | Read at source, same way |
| Moon maps | USGS global mosaics: Io, Europa, Ganymede, Callisto (Galileo and Voyager), Enceladus, Tethys, Dione, Rhea, Iapetus (Cassini and Voyager), Triton (Voyager 2, gaps filled), Pluto and Charon (New Horizons), Phobos | 8–300 MB each | Read at source (bucket listing of `asc-pds-services`) |

## 3. Decisions

### D1. Rings: one radial profile, transparency from the optical depth

- **Geometry.** One `RingGeometry` from the C ring's inner edge (74,658 km) to the A ring's outer edge (136,775 km), 256 radial segments in the texture's direction. A new `materials/rings.ts` adds to the body shader: the radial coordinate `s = (r − r_in) / (r_out − r_in)` picks a sample from two 1-D textures, colour (the V0 strip) and normal optical depth τ (new, `data/build/rings.ts`, 2,048 samples).
- **Transparency is physics, not a chosen opacity.** Light crossing a ring at the angle B to its plane passes `T = exp(−τ / sin|B|)`. The ring covers `1 − T` of what is behind it, so it is drawn with `alpha = 1 − exp(−τ / |μ_view|)`. Seen nearly edge-on, every ring turns opaque and thin, as in Cassini pictures; seen from above, the C ring is a veil.
- **Lit and unlit faces.** The lit face reflects sunlight with the same factor, `1 − exp(−τ / μ₀)` (a ring too thin to stop the light reflects little of it). The unlit face shows light that came through: `exp(−τ/μ₀) × (1 − exp(−τ/μ₀))`, which is largest where τ is near 0.7 (the A ring and the C ring glow from below, the B ring core is dark). This replaces the fixed 30 % `RING_BACK`. The particles' own phase function is not drawn (Lambert as today).
- **The rings' shadow on Saturn.** The globe's shader finds where the line to the Sun crosses the ring plane, reads τ there and multiplies direct sunlight by `exp(−τ / μ_sun)`, with `μ_sun` the Sun's height above the ring plane. One plane intersection and one texture read per pixel; on every tier.
- **Honesty.** With a sourced transparency the rings' **colour** is still the map author's, and the weakest item wins, so the `rings` item stays Illustration and `hud.test.ts:127` stays as it is. The `why` text changes to say what is measured and what is drawn (one changed string, `hud.why.rings`, in English and Hebrew). See Q1.

### D2. Earth clouds behind a switch

- **A shell at 1.004 Earth radii** (about 25 km, enough to separate it from the ground at any distance the Earth is drawn), its own material: the cloud map as both colour and alpha, lit by the body law with the Earth's eclipse factor, so clouds are dark on the night side and in the Moon's shadow.
- **Their shadow on the ground** is not drawn (5 km of cloud height on a 6,371 km Earth is under a pixel at 1,000 km).
- **The switch** sits with the overlays (Instruments row, "Clouds"), off by default (V-A4). With clouds on, the Earth's surface item turns Illustration (V-A2's row for frozen clouds), which is why the default view's tag tests are not touched.
- Low tier: 1k map. Mid: 2k. High: 4k. Loaded only when switched on.

### D3. Relief along the terminator: a height map, read for light and for shadow

- **Build.** `data/build/relief.ts` turns each height model into a 16-bit PNG of heights at 1k, 2k and 4k (Moon, Mars, Mercury), recording the height scale in `surfaces.json` (`kind: "height"`, metres per step).
- **True scale.** Heights are drawn as they are, not exaggerated. The Moon's highest relief is about 0.6 % of its radius, yet near the terminator a 2 km crater rim throws a shadow over 100 km long. See Q2.
- **Light.** The shader derives the surface normal from the height map's slopes (finite differences in longitude and latitude, using the planet's radius and the map's metres per step) and uses it for the Sun's angle `μ₀` only. The view angle keeps the smooth sphere, so the limb stays round and the V1b laws are unchanged on a flat surface.
- **Shadow.** On mid and high, a march of 12 steps through the height map towards the Sun, over a distance set by the Sun's height (longer near the terminator), decides whether a point sees the Sun. Not on low; there the normal alone shades the slopes.
- **Only where it shows.** The relief texture loads with the colour map's size rule. The terms switch off smoothly when the disc is under 60 px across, where a texel is a pixel or less.
- **Baked shading.** The Moon's map (LROC, normalised to one lighting) and Mars's (Viking, mostly albedo) have little shading of their own. Mercury's map (Solar System Scope, built from MESSENGER images) may carry its own; the build compares its pictures with relief on and off, and Mercury's relief stays off if the shadows double (a flag, not a question).

### D4. Maps on the main moons

- Colour maps, 1k and 2k (the moons are never big on screen except when visited), built like V0's from the USGS mosaics listed in section 2, with rows in `surfaces.json` and the same honesty rules: a spacecraft mosaic is Real data; a mosaic with filled gaps (Triton, parts of Europa and Io) is Model with its `why`.
- **Grey mosaics.** Most of these mosaics are one filter (grey). They are tinted to the moon's known mean colour by the existing `mapTint` (the same rule as Neptune), which makes the colour a Model.
- **Titan stays a haze-coloured ball.** Its surface maps are infrared and radar; to the eye Titan is its orange haze.
- **Uranus's moons, Proteus, Nereid, Hyperion, Phoebe and the small moons** stay plain: no global map exists.

> D3 and D4 as built (1k and 2k height maps with their own index, Mercury without relief, the 13 moons at 1k in a chosen colour) are in `docs/STATUS.md`, phase V3b, which supersedes the D3 and D4 text above where they differ.

> D1 as built (4,096 samples, Chandrasekhar's single-scattering layer and a two-stream term) is in `docs/STATUS.md`, phase V3a, which supersedes the D1 text above.

### D5. V2-9 leftovers

Taken as they fall in the files above, each with a test: a point keeps the eclipse factor (a Moon in the Earth's shadow drawn as a point dims); the low tier's glare goes through the sRGB step; a moon's point behind its planet's disc is hidden. The rectangle view test for very large discs seen edge-on stays as it is (a note).

## 4. Order of work and pull requests

Two pull requests, so the owner sees the rings and clouds before the data-heavy part:

1. **V3a**: D1 rings (profile build, material, shadow on Saturn), D2 clouds, D5. Tests: `rings.test.ts` (τ → alpha, faces, gap places: the Cassini Division at 117,580–122,170 km and the Encke Gap centred at 133,589 km, 325 km wide (en.wikipedia.org "Rings of Saturn", citing NSSDC; read at source), within one sample), a picture test of Saturn from 20° above the rings (the Cassini Division dark, the B ring's shadow band on the globe), a clouds-switch e2e (off by default; on turns the tag to Illustration), V2-9 tests.
2. **V3b**: D3 relief, D4 moon maps. Tests: a picture test of the half Moon's terminator (rough, against today's smooth edge), relief off below 60 px, each moon map's row and honesty tag, `textures-built.test.ts` extended.

Each with an Opus audit and the owner's merge.

## 5. Risks to existing tests

| Test | Risk | Plan |
|---|---|---|
| `hud.test.ts:127` rings Illustration | None (the tag stays) | — |
| Tag tests at 30,000 km and the opening view | Clouds would turn them Illustration | Clouds off by default |
| `eclipse.spec` ECL-01/06, crescent arc tests | Relief darkens pixels near the terminator | Relief fades in only above 60 px; the crescent tests' Moon is smaller from the ground. To be run early in V3b |
| `ladderFar` phone frame time | Ring texture reads and the march cost frame time | The march is off on low (the phone tier); ring reads are two per pixel |

## 6. Questions for the owner

- **Q1. The rings' honesty tag.** Their transparency becomes measured (Cassini), but their colour stays the map author's, so the rings stay an Illustration under the weakest-item rule. Recommended: keep Illustration and say in the tag's text what is measured. The other choice is to source a colour too (from Cassini colour images), which adds a session.
- **Q2. Relief height.** Recommended: true scale. The other choice is to exaggerate the heights (for example 3 times) so relief shows away from the terminator, which would be marked Model.
- **Q3. Which moons get maps.** Recommended: those with a global visible-light mosaic (Io, Europa, Ganymede, Callisto, Enceladus, Tethys, Dione, Rhea, Iapetus, Triton, Pluto, Charon, Phobos), with Titan kept as its haze. The other choice is the four Galilean moons only, which is smaller and faster.
