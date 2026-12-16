# Visual upgrade plan: realistic worlds, light and exposure (V0–V3)

16 December 2026. The owner asked that every planet look real, close up and from far away, and that lighting and brightness look real too, and asked when to add it. Fable's audit of `main` at `e8e0086` with screenshots is `docs/audits/VISUAL-AUDIT.md` (images in the project files, `audits/visual/before-*.png`).

## Finding

The geometry and the numbers are right; the picture is a diagram. Three things ARCHITECTURE already specifies were never built:

1. The body shader of 5.3 (albedo ÷ π × sunlight × texture × eclipse factor). Bodies are single-colour `MeshStandardMaterial` balls under a fixed lamp with ambient light, so Neptune is lit like Mercury and every night side glows.
2. The shared output chunk `khu_output` of 5.4. The computed exposure reaches the stars only.
3. The textures of sections 9 and 11 (1k / 2k / 4k by tier). There is no image in `apps/web/public/data`; the Earth is a drawn grid.

So the upgrade is mostly building what the architecture says, plus sourcing textures. No new npm dependency, no renderer change.

## Phases

| Phase | What the user sees | Main files | Effort |
|---|---|---|---|
| **V0** Decisions and data, no app code | Nothing yet | ARCHITECTURE 5.5, 6.6, 9; `data/build/textures.ts`; `apps/web/public/data/textures/`; manifest and credits | 1 session |
| **V1** Textures and body shader | Real surfaces on the Earth (day, night lights, ocean glint), Moon, Mercury, Mars, Jupiter and the rest; black night sides with planetshine; correct reflectance laws (flat full Moon, limb-darkened giants); smooth limbs; brightness from real sunlight and albedo, on the one exposure | new `materials/body.ts`, `materials/output.ts`, `render/textures.ts`, `world/surfaces.ts`; edits `SolarLayer.ts`, `EarthMoonLayer.ts`, `Sky.tsx`, `exposure.ts` (addition), `hud.ts` | 2–3 sessions |
| **V2** Sun, far planets, bloom | White limb-darkened Sun with glare (a drawn glare on the low tier); the far Sun as one dazzling point; far planets as points of their real brightness and colour, blending into discs; markers as thin pointers; AgX tone curve tried, kept only if every test passes unedited | new `materials/sun.ts`; edits `SolarLayer.ts`, star shader, `hdr.ts`, `EarthMoonLayer.ts` | 1–2 sessions |
| **V3** Rings, clouds, relief | Saturn's rings from one radial profile with real transparency and their shadow on the globe; Earth clouds (switch); relief on the Moon, Mars and Mercury along the terminator; textured main moons | new `materials/rings.ts`, `data/build/rings.ts`; edits `SolarLayer.ts`, `materials/rim.ts`, `EarthMoonLayer.ts` | 1–2 sessions |

Each phase: its own `claude/*` branch, tests first, a pull request, Fable's audit with before/after screenshots on all three tiers, merge on the owner's GO with green CI.

## Budgets

- Nothing loads at start; the 4-second first view is untouched. A body's texture loads when its disc passes about 8 pixels (1k first), then the tier's size above about 200 pixels, decoded off the main thread, cross-faded from the mean colour.
- At most three full-size bodies in memory (least recently seen dropped): about 15 MB on low, 35 MB on mid, under 200 MB on high, inside the 350 MB phone budget.
- WebP in V1 (60–150 KB per 1k map, 0.8–1.6 MB per 4k map); KTX2 only if measurement asks for it. About 25–35 MB in the repository for all sizes.
- The low tier's body shader is cheaper than today's material. Frame rate is to be measured on a real phone in V1's gate.

## Honesty tag

ARCHITECTURE 6.6 gains a row (owner to approve): a surface from a spacecraft mosaic is Real data; gaps filled, a chosen tint or a cloud pattern of another date is Model; a surface or cloud deck made by an artist, and frozen Earth clouds, are Illustration. The item counts only when the disc is wide enough for the texture to show and the texture has loaded. So close views of Venus, Saturn, Uranus and Neptune will read Illustration; Jupiter reads Model; the Earth, Moon, Mercury and Mars read Real data (or Model for a chosen tint).

## Sources and licences (to be read at the source and recorded with URL, date and hash in V0)

NASA Blue Marble and Black Marble (Earth), NASA SVS CGI Moon Kit (Moon), USGS Astrogeology mosaics (Mercury, Mars, Galilean moons), Cassini PIA07782 (Jupiter), Solar System Scope CC BY 4.0 (Saturn, Uranus, Neptune, Venus clouds; credit and note changes), PDS Ring-Moon Systems Node (Saturn's ring profile). No community, game or stock maps.

The build session needs these hosts, all refused by today's network settings: `www.solarsystemscope.com`, `svs.gsfc.nasa.gov`, `visibleearth.nasa.gov` (and `eoimages.gsfc.nasa.gov`, `neo.gsfc.nasa.gov`), `astrogeology.usgs.gov`, `planetarymaps.usgs.gov`, `photojournal.jpl.nasa.gov`, `pds-rings.seti.org`.

## Decisions for the owner

| Id | Question | Recommendation |
|---|---|---|
| V-A1 | Timing | Merge PR 17 first. V0 alongside U6 (no app code). V1–V3 after U6 merges. |
| V-A2 | The 6.6 surface row above | Approve |
| V-A3 | Exposure: a planet filling the view would be drawn pure white under today's rule (Jupiter: the eye sets 6.7 cd/m², its surface is about 750). Add `highlightFloor`, so the eye never sets darker than the brightest lit disc needs, the Sun's own disc excepted (an addition to 5.5; existing functions and tests unchanged) | Approve |
| V-A4 | Earth clouds | Off by default, a switch to show them (with clouds the tag is Illustration and two existing tag tests would fail) |
| V-A5 | Neptune's colour | The pale green-blue of the 2024 reprocessing of Voyager data, not the familiar deep blue |
| V-A6 | Ring profile | When a sourced Cassini profile is in, the pinned "rings are an Illustration" test is replaced by the guard's recorded route, as with R1-1 |

## Test risks (no test is edited; details in the audit, section 5)

Highest: `eclipse.spec.ts` ECL-06 (dark ocean pixels; needs the exposure floor and a thin haze on the low tier). Medium: the crescent arc tests (maria on the limb), the opening-view and 30,000 km tag tests (hence clouds off), `hud.test.ts` line 127 (rings). Any tone-curve change touches every sky test, which is why AgX waits for V2 and is kept only if all pass.

## Conflicts

PR 17 edits `SolarLayer.ts`, `Sky.tsx`, `hud.ts` and `solar.ts`, the same files as V1: merge it first and branch V1 from `main` after it. V1 moves body materials out of `SolarLayer.ts` into `materials/body.ts`. After V1, U5's asteroids and comet nuclei should move onto `khu_output` and the exposure (small follow-up). U6 shares little code; its scenes should avoid picture thresholds on body surfaces, or V1 waits until U6 merges.
