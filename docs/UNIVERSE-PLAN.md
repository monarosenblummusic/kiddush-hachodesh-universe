# UNIVERSE-PLAN — Stand anywhere, look anywhere, any time

Version 1.0 · 8 December 2026 · Proposal by Opus, for the owner's approval. Adds to `docs/PLAN.md`. It does not replace SPEC-RAMBAM, and it changes ARCHITECTURE only where section 5 says so.

> **Note added 8 December 2026 (design session).** `docs/ARCHITECTURE.md` v2 is the binding form of this plan. Where the two differ, ARCHITECTURE wins; its section 1.2 lists every departure and the reason. This file is kept as written, for the record.

## 0. In one paragraph

Today the app shows the sky from Jerusalem and a camera that circles ten bodies. This upgrade makes **the observer** the centre of the design. You can stand on any planet or moon, float at any point in space, sit beside any nearby star, or ride along with the Moon or a beam of light. From wherever you are, the whole universe is drawn as it really looks from there: the Sun shrinks to a star, the constellations come apart, the Earth goes through phases. Every place keeps a gold thread back to the hilltop near Jerusalem, so the calendar story is never lost. The calendar engine and the Calculator are not touched.

## 1. What we build on

| Already built | Keep as is | Limit this plan removes |
|---|---|---|
| `packages/calendar`, Calculator (Phase 2) | Frozen. No change. | — |
| `packages/time` | Yes | — |
| `packages/frames`: float64 frame tree, `relative()` exact to 1 m | Yes, extended | Frames are fixed when the tree is built. Stars and other star systems need frames added and removed as you travel. |
| `packages/ephemeris`: Sun, Moon, 8 planets | Yes, extended | No moons of other planets, no small bodies, no stars |
| Camera rig `apps/web/src/world/` | Replaced by the Observer (section 5.1) | Orbit-only, 10 focus bodies, 670 AU maximum, straight-line flights |
| Two layers: Earth–Moon, Solar System | Kept, more added | No ground, stars, galaxy or cosmic layers yet |
| Open flags M2–M4 | Fixed by the new camera work | Far bodies vanish (M2), flight jump-back (M3), store updated every frame (M4) |

## 2. The experience

### 2.1 Eight signature features

| # | Feature | What the user does | What they understand |
|---|---|---|---|
| 1 | **Stand here** | Tap anything: a planet, moon, star, galaxy, or empty space. A menu offers Fly to · Orbit · Land · Look from here · Ride along. | Every view is just a place and a time. Astronomy is geometry. |
| 2 | **The sky from there** | Stand on Mars, at Neptune, or beside Alpha Centauri, and look around. | The Sun is a star. Constellations are not real groups: from 20 light-years away Orion is unrecognisable. |
| 3 | **The thread home** | Always visible: a gold line back to Jerusalem, with its distance and light-travel time. | Where you are relative to the place the calendar is made. |
| 4 | **Light takes time** | A switch: "as it is now" or "as you would see it". Ride a beam of light from the Sun to the Earth (8 minutes 20 seconds) or to Neptune (about 4 hours). | Looking far is looking back in time. |
| 5 | **A calendar anywhere** | On any world, open "Months and years here": its own moons' months, its own year, and the best leap cycle for it. | Why the Jewish calendar has the shape it has: it is the answer for our Earth, our Moon and our Sun. On the Moon at the molad, you see a full Earth. |
| 6 | **Same motion, other eyes** | Turn on trails, then switch viewpoint. Mars loops backward seen from Earth and moves smoothly seen from the Sun. The Sun circles the Earth seen from Jerusalem. | The geocentric and heliocentric pictures are the same motion from two places. This ties to Lesson 3's "two models, one sky". |
| 7 | **Instruments** | Telescope (true field of view), ruler (angle and distance between any two objects from where you stand), trails, shadow cones for eclipses, a star card (colour, temperature, size, distance, light time). | Measuring, not just looking. |
| 8 | **Powers of ten** | A scale ladder on the screen edge, from a person to the observable universe. Tap a rung to jump. Each step is drawn to scale. | How empty space is, and how each scale sits inside the next. |

### 2.2 Navigation: three controllers over one observer

| Controller | Feel | Speed |
|---|---|---|
| Orbit | Circle a body, as today | Zoom is logarithmic |
| Fly | Free flight in any direction (keys, touch joystick or gamepad) | Scales with the distance to the nearest object, so crossing the galaxy and docking at a moon both feel right |
| Stand | First person on a surface: look around, walk the terminator | Fixed walking pace, time controls still work |

Flights between any two places follow an arc: rise until both ends fit in view, travel, then descend. Duration depends on how many powers of ten are crossed, as now. "Reduce motion" cuts straight there.

### 2.3 What the screen always shows

- The **honesty tag** (Real data · The Rambam's calculation · Model · Illustration), as in STORYBOARDS 1.2.
- **Where you are:** "On Mars, Jezero crater" or "14.2 light-years from the Sun, toward Draco".
- **The thread home**, with distance and light time.
- **Time**, with a rate that matches the scale: seconds near a planet, years among the stars, millions of years at galaxy scale. Labelled clearly whenever the tag changes to Model.

## 3. Content by scale

| Scale | What is in it | Source | Tag |
|---|---|---|---|
| Ground | Horizon, twilight, the crescent (Phase 3), any surface of any rocky world | Ephemeris, textures | Real data |
| Planets and moons | 8 planets, about 25 major moons, rings, atmospheres, day/night, eclipse shadows | astronomy-engine; JPL mean orbital elements for moons | Real data (moons other than ours and Jupiter's four: approximate) |
| Solar System | Asteroid belt (brightest 50,000), comets with tails, dwarf planets, Kuiper belt, heliosphere, Oort cloud | JPL Small-Body Database; heliosphere and Oort cloud are models | Real data / Model |
| Nearby stars | About 331,000 stars within 100 parsecs, true 3D, with proper motion; known exoplanet systems | Gaia Catalogue of Nearby Stars; NASA Exoplanet Archive | Real data |
| Farther stars | HYG beyond 100 parsecs (already planned) | HYG v4.2 | Real data |
| Milky Way | Bar, arms, dust, the Sun's orbit around the centre | Model | Model |
| Local Group to cosmic web | About 56,000 galaxies with measured distances, 43,533 with redshift distances, the empty band behind the Milky Way | Cosmicflows-4, 2MASS Redshift Survey | Real data (positions), Illustration (shapes) |

Gaia's next data release (DR4) was scheduled for 2 December 2026; whether it is out was not checked. This plan uses DR3/GCNS, which is settled. A switch to DR4 can come later in the data pipeline without touching the app.

## 4. Rendering upgrades

| Upgrade | Why it matters for learning |
|---|---|
| **True brightness (HDR) with eye adaptation** | The Sun is blinding, stars vanish in daylight, the Milky Way appears only in a dark sky. The crescent in twilight (Phase 3) needs this anyway. |
| **Atmospheric scattering** for Earth, Mars, Venus, Titan and the ground view | Blue sky, red sunsets, Mars's butterscotch day. Twilight decides whether the crescent is seen. |
| **Star brightness from any viewpoint** | Each star drawn from its true luminosity and distance from you, not from Earth. |
| **Eclipse shadows** | The Moon's shadow crossing the Earth, the red Moon in a lunar eclipse. Lesson material for chapter 16. |
| **Real surfaces, rings, clouds, city lights** | Recognition and delight. |
| **Glare and bloom** on bright points | Stars look like stars, not dots. |

All of this stays on the classic WebGL renderer (ARCHITECTURE 5). Post-processing uses the `postprocessing` library (zlib licence). Picking uses `three-mesh-bvh` (MIT).

## 5. Architecture changes

### 5.1 The Observer replaces the camera rig

```mermaid
flowchart LR
  O["Observer<br/>position (any frame, float64)<br/>orientation, field of view<br/>light-time mode"]
  A["Anchor<br/>surface of a body · orbit of a body<br/>star · free point · ride along"]
  C["Controller<br/>Orbit · Fly · Stand · Flight · Lesson cue"]
  O --- A
  C --> O
  O --> R["Renderer<br/>every layer drawn relative to the observer"]
  O --> H["HUD<br/>where you are, thread home, scale ladder"]
```

- The observer is a position in any frame plus an orientation. An **anchor** says what it is attached to, so standing on Mars turns with Mars and riding the Moon moves with the Moon.
- Controllers only write to the observer. Lessons drive it with a new `observer` cue (extends ARCHITECTURE 7.6).
- Today's orbit rig becomes the Orbit controller. Its behaviour, its tests and its URL format stay.

### 5.2 Frames you can add on the way

`FrameTree` gains `attach(frame)` and `detach(id)`. When the observer comes near a star with planets, a frame for that system is attached under GALAXY, with its own units. Rules: a frame is never detached while the observer or a lesson uses it, and `relative()` keeps its 1-metre guarantee with the tree changing (new tests).

### 5.3 Stars and galaxies in tiles

Catalogs are split into an octree of tiles, brightest stars in the top tiles. The app loads the tiles near and around the observer and drops the rest, within the memory budget of ARCHITECTURE 11. The same structure handles galaxies. Picking a star or galaxy searches the tiles, so a tap on any point works at any scale.

### 5.4 Two new pure packages

| Package | Holds | Tested by |
|---|---|---|
| `packages/sky` | Star brightness and colour from any point, the Sun's and planets' brightness, light-time, precession, proper motion, eclipse geometry | `docs/SPEC-SKY.md` vectors (section 8) |
| `packages/catalog` | Tile format, reading tiles, nearest-object search | Round-trip and search tests |

Both follow the existing lint boundaries: no drawing, no DOM.

### 5.5 Other changes

- `ephemeris` gains moons, small bodies and `at(jd, lightTimeFrom?)`. The existing functions keep their names and results.
- New layers: Ground (Phase 3), Stars, Galaxy, Cosmic (as planned), plus a Star-system layer that is reused for whichever system you visit.
- URL version 2 records the observer (anchor, position, look direction). Every version 1 link still opens the same view, tested.

## 6. Preserving Phases 1 and 2

1. **`packages/calendar` is frozen.** CODEOWNERS marks it, and CI fails if it changes on any `u*` branch.
2. **Every existing test must keep passing.** No test may be deleted or loosened to make room for the upgrade. Changed behaviour gets a new test beside the old one, and the reason goes in STATUS.md.
3. **The Calculator keeps its view.** "Pinned to 20 minutes after sunset in Jerusalem" becomes an observer anchored to Jerusalem's surface at that instant. Its end-to-end test (arc 11°11′ for 2 Iyar 4938) must pass unchanged.
4. **Old links keep working** (section 5.5).
5. **Work in small steps.** The Observer lands behind a switch first. The old rig is removed only after all tests pass on the new one.

## 7. Data and licences to add

| Data | Source | Licence | Note |
|---|---|---|---|
| Nearby stars (331,312) | Gaia Catalogue of Nearby Stars (EDR3) | Free with credit "ESA/Gaia/DPAC", per Gaia's licence page | ESA's archive terms say CC BY-NC 3.0 IGO and require permission for commercial use. Confirm which applies before any paid version. |
| Exoplanets (about 6,000+) | NASA Exoplanet Archive | Public, with the archive's acknowledgement | |
| Galaxy distances (55,877) | Cosmicflows-4 (Tully et al. 2023) | Published catalog | Cite |
| Asteroids, comets | JPL Small-Body Database | US government data | Confirm |
| Moons | JPL mean orbital elements; astronomy-engine for Jupiter's four | US government; MIT | |
| Textures | Solar System Scope (CC BY 4.0) plus NASA imagery | As in ARCHITECTURE 9 | NASA items still to confirm |

## 8. Revised roadmap

The new phases are marked U. Phase 3 now comes after U1, because the ground view is simply "stand on the Earth at Jerusalem". Building it on the old rig and rewriting it later would waste a phase.

| Order | Phase | Done when |
|---|---|---|
| now | **P2 Calendar core** | Fable audit clean, merged (in progress) |
| 1 | **U1 Observer core** | Observer, anchors, Orbit/Fly/Stand, tap menu on every body, arc flights, scale ladder, thread home, URL v2 with v1 links working, M2–M4 fixed, every Phase 1–2 test passing |
| 2 | **P3 Moon and Jerusalem sky** | As planned, built as "stand in Jerusalem", with HDR and atmospheric scattering for twilight. **First public release.** |
| 3 | **U2 The Solar System, alive** | Moons, rings, atmospheres, eclipse shadows, small bodies, light-time mode, instruments, "a calendar anywhere", standing on every major world |
| 4 | **U3 The stars** | `packages/sky` passes SPEC-SKY; star tiles; the sky from any point; proper motion and precession over deep time; fly to Alpha Centauri and see the Sun as a star; exoplanet systems |
| 5 | **U4 Galaxy and beyond** | Milky Way model, the Sun's galactic orbit, Local Group, cosmic web, the zone of avoidance, scale ladder to the observable universe |
| parallel | **P4 Lessons 4–10 and Journeys** | Content only. Can run beside U2–U4 because it lives in `content/` |
| 6 | **P6 Sandbox** | As planned, now using the Observer |
| 7 | **P7 Polish** | Budgets met on a real phone; accessibility; WebXR as a stretch goal |

**Journeys** (guided tours on the lesson engine) ship with the phase that has their content: "Ride a beam of light" (U2), "The molad seen from the Moon" (U2), "Grand tour of the planets" (U2), "The Sun as a star" (U3), "Orion falls apart" (U3), "Inside the Milky Way" (U4), "Where the galaxies hide" (U4).

**Honest size estimate:** U1–U4 is about as much work as Phases 1–3 together, roughly doubling the project. U1 is the riskiest, because it replaces the camera everything else uses.

## 9. Where to use Fable

| When | Job | Output | Why Fable |
|---|---|---|---|
| **Now** (beside the Phase 2 audit, docs only) | Turn this plan into the binding architecture: Observer and anchors, dynamic frames, tiling, picking, HDR pipeline, light-time, URL v2, the migration steps of section 6 | ARCHITECTURE.md v2 (edited in place) | Hard to change later. A wrong camera model means rewriting every layer. |
| **Now** | Physics and astronomy correctness spec with test vectors, the same way SPEC-RAMBAM works | `docs/SPEC-SKY.md` + vectors JSON | Wrong numbers would teach false astronomy |
| **Now** | Creative direction: the tap menu, the HUD, the eight features, seven Journeys, "a calendar anywhere" | `docs/JOURNEYS.md`, STORYBOARDS additions | Where creativity pays off most |
| After U1 | Gate audit | Audit report | The largest structural change, and the guardian of Phases 1–2 |
| After P3, after U3, before launch | Gate audits | Audit reports | First release; photometry correctness; final |
| Any time | A bug or performance problem Opus fails to fix twice | Fix or diagnosis | Escalation |

**Opus** builds everything else: all code, data pipelines, textures, shaders, UI, tests and lesson text drafts.

### Prompts for the three Fable sessions

1. *"Read CLAUDE.md, docs/UNIVERSE-PLAN.md and docs/ARCHITECTURE.md. Revise ARCHITECTURE.md to v2 so it specifies the Observer model, anchors, controllers, dynamic frames, catalog tiles, picking, the HDR pipeline, light-time and URL v2, plus the migration rules of UNIVERSE-PLAN section 6. Challenge this plan where you see a better design. Do not write app code."*
2. *"Write docs/SPEC-SKY.md: exact formulas, units and test vectors for packages/sky: star apparent magnitude and colour from any position, the Sun's and planets' brightness, light-time, precession, proper motion, eclipse geometry, and moon orbits. Include at least 40 vectors computed by a reference implementation and checked against published values. Do not write app code."*
3. *"Write docs/JOURNEYS.md and extend docs/STORYBOARDS.md: the tap menu, the HUD, the eight features of UNIVERSE-PLAN section 2, seven Journeys, and 'a calendar anywhere'. Every number must be computed, not remembered."*

## 10. Decisions for the owner

| Decision | Recommendation | Trade-off |
|---|---|---|
| Build U1 before Phase 3 | Yes | First public release moves one phase later, but the ground view is not built twice |
| Paid or school version later | Decide before U3 | Gaia's commercial terms need checking (section 7) |
| Phones | Keep them first-class | Fly mode and HDR cost performance; the tier system (ARCHITECTURE 11) handles it |

## Sources

- [Gaia EDR3 Catalogue of Nearby Stars (ESA)](https://www.cosmos.esa.int/en/web/gaia/edr3-gcns)
- [GCNS dataset record: 331,312 objects](https://b2find.eudat.eu/dataset/cd81555e-1c2f-57d9-8f8a-184c949e710e)
- [Gaia data licence](https://cosmos.esa.int/web/gaia-users/license)
- [ESA Space Science Archives terms](https://cosmos.esa.int/web/esdc/terms-and-conditions)
- [Gaia mission news: DR4 on 2 December 2026](https://www.cosmos.esa.int/web/gaia/news)
- [NASA Exoplanet Archive news, 2026](https://exoplanetarchive.ipac.caltech.edu/docs/exonews_archive.html)
- [Cosmicflows-4 (Tully et al. 2023)](https://iopscience.iop.org/article/10.3847/1538-4357/ac94d8)
- [2MASS Redshift Survey catalog, HEASARC](https://heasarc.gsfc.nasa.gov/W3Browse/all/twomassrsc.html)
- Repository state read on 8 December 2026: `main` at 2fdf575, `phase-2` at 56ba813, `docs/STATUS.md`.
- Package versions and licences: npm registry, 8 December 2026.
