# ARCHITECTURE — Kiddush HaChodesh Universe

Version 1.0 · 7 December 2026 · Written in Phase 0. Read with `docs/PLAN.md`, `docs/SPEC-RAMBAM.md` and `docs/STORYBOARDS.md`.

**Order of authority when documents disagree:** SPEC-RAMBAM, then this file, then STORYBOARDS, then PLAN. Where this file changes something in PLAN, section 1 says so.

## 0. The design in one page

- **One real sky, drawn in layers.** Every object has one true position, held in 64-bit numbers inside a tree of reference frames. Each scale (horizon, Earth–Moon, Solar System, stars, galaxy, cosmic web) is drawn as its own pass, in its own units, relative to the camera. This is how the app zooms from a Jerusalem hilltop to the cosmic web without jitter.
- **Engines know nothing about graphics.** `time`, `calendar`, `ephemeris`, `frames`, `physics` and `lessons` are plain TypeScript packages with no React and no three.js. They are tested alone. Only `apps/web` draws.
- **Two voices, never mixed.** The Rambam's calculation (`packages/calendar`, exact integers, per the spec) and the modern ephemeris (`packages/ephemeris`) are separate engines. The app shows them side by side and shows the gap.
- **Lessons are data, and their facts are tests.** A lesson is a script file. Every factual claim in a lesson is tied to an engine call that CI checks.
- **Boring, stable technology.** React Three Fiber 9 on the classic WebGL renderer. No beta libraries.

## 1. Changes to PLAN.md

| # | PLAN said | This file says | Why |
|---|---|---|---|
| 1 | Logarithmic depth buffer | One render pass per scale layer, depth cleared between passes | Each layer gets a sane near/far range in its own units. No shader patching, and anti-aliasing keeps working. Section 4.3. |
| 2 | "Switch between the heliocentric view and the Rambam's geocentric calculation model" | A geocentric **view** (the same real data seen from a fixed Earth) plus the Rambam's computed positions drawn on the real sky | Chapters 11–17 give a calculation, not a mechanical model. Animating circles the text does not describe would be invention. Section 8. |
| 3 | `packages/physics` = N-body | `packages/physics` = a parametric toy model first, free N-body second | The what-ifs that teach the calendar (tilt, month length, year length) need parameters, not gravity. N-body is the stretch goal. Section 7.5. |
| 4 | Four engines | Six packages: adds `frames` and `lessons` | Keeps coordinate math and lesson logic testable without a browser. |
| 5 | Sefaria for lesson quotes | Hebrew text from a public-domain edition; English wording written fresh | The English translation on Sefaria is licensed for non-commercial use only. Section 9. |
| 6 | `@hebcal/core` cross-check | Same, but as a test-only dependency | It is GPL-2.0. It must never be bundled into the app. Section 9. |

## 2. Packages and what may import what

```mermaid
flowchart TD
  web["apps/web<br/>React, R3F, UI, scenes, overlays"]
  lessons["packages/lessons<br/>script schema + player state machine"]
  physics["packages/physics<br/>toy model, calendar lab, N-body"]
  frames["packages/frames<br/>frame tree, float64 vectors"]
  eph["packages/ephemeris<br/>real positions, sky geometry, modern crescent test"]
  cal["packages/calendar<br/>fixed calendar + Rambam visibility (SPEC-RAMBAM)"]
  time["packages/time<br/>JD, civil dates, Hebrew numerals, Jerusalem time"]
  web --> lessons
  web --> physics
  web --> frames
  web --> eph
  web --> cal
  web --> time
  lessons --> time
  physics --> time
  frames --> time
  eph --> time
  eph --> frames
  cal --> time
```

Rules, enforced by lint:

- A package imports only what the arrows allow. Nothing imports `apps/web`.
- No package under `packages/` imports `three`, `react` or any DOM API.
- `packages/calendar` has no dependencies at all except `packages/time` types. It uses integers only (the spec forbids floating point there).
- `@hebcal/core` may be imported only from files ending in `.test.ts`.

## 3. Time

- **Simulation time** is one number: `jd`, a Julian Date in Universal Time, as a 64-bit float. At present-day values that resolves to about 40 microseconds.
- **The clock** is a plain object outside React: `{ jd, rate, playing }`. `rate` is simulated days per real second. It runs from real time (1/86400) to one century per second (36525). The render loop advances it. React components read it through a store that updates at most 10 times a second, so the UI never re-renders 60 times a second.
- **Jerusalem time.** The calendar counts hours from a nominal 6:00 pm in Jerusalem (spec 1.2). To place a calendar moment on the real timeline:

```
JER_LON_DEG   = 35.2354
t (chalakim)  = (jd_UT + JER_LON_DEG / 360 − 347996.25) × 25920
jd_UT         = 347996.25 + t / 25920 − JER_LON_DEG / 360
eday          = floor(t / 25920)
```

  This treats calendar time as Jerusalem mean solar time (UT + 2 h 21 m). It is a display convention. The meridian the molad refers to is a discussed question, and the app says so wherever it shows a molad on the real sky.

- **Civil dates** are Gregorian from 15 October 1582 and Julian before, labelled as such.
- **How far the real data reaches.**

| Range | Sun, Moon, planets | Stars | Label in the app |
|---|---|---|---|
| 1600–2200 | `astronomy-engine`, about 1 arcminute | catalog + proper motion | Real data |
| 3000 BCE – 3000 CE | `astronomy-engine`, degrading slowly; ΔT uncertain by minutes to hours | same | Real data, approximate |
| Beyond | mean orbital elements only | straight-line proper motion to ±50,000 years | Illustration |

  The Rambam engine runs for any date on or after its epoch (3 Nisan 4938).

## 4. Space: frames, precision and layers

### 4.1 The frame tree

```mermaid
flowchart TD
  U["COSMOS<br/>unit: megaparsec<br/>origin: Milky Way centre"]
  G["GALAXY<br/>unit: parsec<br/>origin: Milky Way centre"]
  S["SOLAR<br/>unit: astronomical unit<br/>origin: Solar System barycentre"]
  E["EARTH<br/>unit: kilometre<br/>origin: Earth's centre"]
  T["TOPO<br/>unit: metre<br/>origin: the observer<br/>axes: east, north, up"]
  U --> G --> S --> E --> T
```

- COSMOS, GALAXY, SOLAR and EARTH share one orientation: the J2000 ecliptic (x toward the J2000 equinox, z toward the ecliptic north pole). Only TOPO rotates, with the Earth.
- A frame is `{ id, parent, unitMeters, originInParent(jd), rotationToParent(jd) }`. An object's position is `{ frame, x, y, z }` in that frame's units, as 64-bit floats.
- `packages/frames` offers `relative(a, b, jd, inFrame)`: the vector from `a` to `b` expressed in `inFrame` units. It walks both to their common ancestor and subtracts there, so a nearby difference is never computed as the difference of two huge numbers.
- three.js uses y-up. `apps/web` maps ecliptic north to +y in one place only (`toThree()`).

### 4.2 Camera-relative drawing

The graphics card works in 32-bit floats, good to about 7 digits. So nothing is ever sent to it in absolute coordinates. Each frame, for every layer, the app computes each object's position **minus the camera's position** in 64-bit, in that layer's units, and only then converts to 32-bit. The camera itself sits at the origin of every pass.

### 4.3 Layers instead of a logarithmic depth buffer

| Layer | Frame | What it draws | Notes |
|---|---|---|---|
| 6 Cosmic | COSMOS | Galaxy catalog, procedural web | |
| 5 Galaxy | GALAXY | Milky Way model | |
| 4 Stars | GALAXY | Star catalog, constellation lines | Camera treated as at the Sun while inside the Solar System (parallax there is far below a pixel) |
| 3 Solar | SOLAR | Sun, planets, orbits, ecliptic overlays | |
| 2 Earth–Moon | EARTH | Earth, Moon, their overlays | Always true scale |
| 1 Ground | TOPO | Horizon, landscape, twilight | Sky gradient is drawn first as a background |

Each frame of animation: draw the visible layers from farthest to nearest, each as its own three.js scene with its own near and far planes, and clear the depth buffer between them. Within a pass, keep far ÷ near at or below 100,000. At most three layers are visible at once. Neighbouring layers cross-fade over a band of zoom.

Because every layer uses the same camera direction and the true camera position, the Moon seen from the hilltop and the Moon seen from space are the same object. Nothing is swapped for a backdrop painting. Standing in Jerusalem, the Moon's parallax and phase are correct automatically.

### 4.4 Camera

- State: `{ focus, distanceMeters, azimuth, elevation }` around a focus object, or first-person `{ lookAz, lookAlt, fov }` on the ground.
- Zoom is logarithmic: one wheel notch or pinch step multiplies distance by a fixed factor.
- `flyTo(target)` interpolates log-distance and moves the focus through the common ancestor frame. Duration grows with the number of orders of magnitude crossed, capped at 6 seconds. With "reduce motion" on, it cuts.
- The current layer is derived from focus and distance. It is never stored separately.

### 4.5 Sizes

- **Layer 2 (Earth–Moon) is always true scale.** Phases, eclipses and the crescent depend on real geometry.
- **Layer 3 (Solar System)** enlarges bodies by default so they can be seen, and scales each moon's orbit with its planet so nothing overlaps. A "true scale" switch sets the factor to 1 and falls back to markers.
- Any body smaller than 3 pixels gets a marker and a label.
- **In the ground view** the Moon is half a degree wide, about 3 pixels on a phone. It is drawn 3× larger by default, with a visible "×3" tag, and at true size inside the tap-to-open telescope lens.
- Enlargement is a drawing decision only. It never feeds back into any engine.

## 5. Rendering stack

| Choice | Version checked 7 Dec 2026 | Decision |
|---|---|---|
| three.js | 0.187.0 | Classic `WebGLRenderer` (WebGL 2) |
| React Three Fiber | 9.8.2 stable (10.0.0 is in beta) | Use 9.x. Do not install the beta. |
| drei | 10.7.9 | Helpers only: `Html`, `Line`, texture loading |
| React | 19.3.1 | |
| Vite | 8.4.1 | |
| TypeScript | 7.0.2 | If a tool does not yet support 7, pin the newest version it supports and note it in STATUS.md |

**Why not the WebGPU renderer.** three.js now points new work at `WebGPURenderer`, and React Three Fiber 10 makes it the default. But version 10 is a beta, forum reports show the new renderer slower than the old one on scenes with many objects, and every custom shader would have to be written in the newer node language. This project gains nothing from GPU compute. The classic renderer is stable, runs on older phones, and is what the largest body of examples covers. Custom shaders live in one folder (`apps/web/src/render/materials/`) so a later move is contained. Revisit after launch, once React Three Fiber 10 has been stable for six months.

**Shaders needed (GLSL):** star points (size and colour from distance and magnitude), Milky Way particles, galaxy sprites, twilight sky gradient, Earth day/night with atmosphere rim, Moon with earthshine. Nothing else is custom.

## 6. The app

### 6.1 State

- **World (not React):** clock, camera rig, per-frame cache of body positions, sandbox state. Plain mutable objects read inside the render loop.
- **Zustand stores (React):** `ui` (mode, language, open panels), `selection`, `lesson` (lesson id, step, status), `settings` (quality tier, true scale, reduce motion).
- **URL:** mode, date, focus, distance and language are mirrored to the address bar so any view can be shared as a link. Lessons use `/learn/<lesson>#<step>`.

### 6.2 One frame, in order

1. Advance the clock.
2. Ask `ephemeris` for body positions if `jd` changed; cache them.
3. Tick the lesson player.
4. Update the camera rig.
5. Compute camera-relative transforms per layer.
6. Draw the layers, far to near.
7. Position text labels (at most 30 times a second, at most 40 labels).

When nothing is moving, nothing is drawn (`frameloop="demand"`), which saves phone batteries.

### 6.3 Overlays

An overlay is a named, self-contained drawing: `ecliptic`, `mazalot`, `sun-moon-arc`, `star-flag`, `molad-marker`, `tekufot`, `horizon-grid`, `moon-latitude`, `beacon-map`, and so on. Each is registered once by id. Lessons switch overlays on and off by id. Explore mode offers a subset as toggles. Adding an overlay never touches lesson code.

### 6.4 Modes

| Mode | World it uses | Can the user move bodies? |
|---|---|---|
| Explore | Real | No |
| Learn | Real, or the toy model when a step says so | Only where a step allows |
| Calculator | Real, pinned to the evening being calculated | No |
| Sandbox | Its own copy | Yes |

Sandbox has a permanent banner ("Mah Im — not the real sky") and a different background tint. Real data is never written to by any mode.

## 7. Engine interfaces

### 7.1 `packages/time`

`jdFromCivil`, `civilFromJd`, `jdFromChalakim`, `chalakimFromJd`, `edayFromJd`, `formatHebrewNumber(5787) → תשפ"ז`, `formatMoladSign`. Pure functions.

### 7.2 `packages/calendar`

Exactly the surface in SPEC-RAMBAM section 5. Its tests load `docs/reference/rambam-vectors.json` directly. Nobody may edit an expected value to make a test pass.

### 7.3 `packages/ephemeris`

A thin wrapper over `astronomy-engine` so the rest of the app never calls the library directly.

```ts
bodyPosition(body, jd): Vec3                 // SOLAR frame, astronomical units
moonGeocentric(jd): Vec3                     // EARTH frame, kilometres
earthOrientation(jd): Quaternion             // Earth-fixed to J2000 ecliptic
observerPosition(jd, site): Vec3             // EARTH frame
eclipticOfDate(body, jd): { lon, lat }       // degrees; what the Rambam's numbers compare with
horizontal(body, jd, site): { alt, az }      // with standard refraction
sunset(jd, site): number;  moonset(jd, site): number
nextNewMoon(jd): number;   equinox(year, which): number
crescent(evening, site): CrescentReport      // elongation, altitude at sunset, lag, age, width, tilt of the horns, Yallop q
```

`JERUSALEM = { lat: 31.778, lon: 35.2354, elevationM: 750 }`.

**Modern crescent test (Yallop, 1997).** At the "best time" (sunset plus four ninths of the gap to moonset): `q = (ARCV − (11.8371 − 6.3226 W + 0.7319 W² − 0.1018 W³)) / 10`, with ARCV the geocentric altitude difference in degrees and W the topocentric crescent width in arcminutes. Bands: A above +0.216 (easily seen), B above −0.014, C above −0.160, D above −0.232, E above −0.293, F below.

> These constants are from memory. The source PDF could not be read cleanly while writing this file. Before coding, check every number against HM Nautical Almanac Office Technical Note 69 and record the check in STATUS.md. If any differ, the paper wins.

### 7.4 `packages/frames`

`Vec3` and `Quaternion` in 64-bit, the frame tree of section 4.1, `relative()`, and `toLayer(position, camera, layer) → Float32` for drawing.

### 7.5 `packages/physics`

- **Toy model (ships in Phase 6).** A Sun–Earth–Moon system on simple orbits with editable parameters: axial tilt, year length, month length (or Moon distance, linked by Kepler's third law), tilt of the Moon's orbit. Deterministic and instant.
- **Calendar lab.** Pure functions: given a year length and a month length, return the drift per year, the continued-fraction leap cycles (2, 3, 8, 11, 19, 334 years for the real values) with the error of each, and the date of a spring festival over N years under a chosen leap pattern.
- **N-body (stretch).** Leapfrog integrator in a Web Worker, units of AU, days and solar masses, `G = 2.959122082855911e-4`. Up to about 20 bodies. An energy-drift test guards it. It has no link to the calendar engines.

### 7.6 `packages/lessons`

```ts
type Lesson = { id: string; number: number; titleKey: string; minutes: number; steps: Step[] };

type Step = {
  id: string;
  say: string;                    // i18n key; narration of at most 45 words per language
  sources?: SourceRef[];          // e.g. { work: "Rambam, Kiddush HaChodesh", ref: "6:3" }
  time?: TimeCue;                 // set a Hebrew or civil date, an instant such as "sunset+20m", a rate, a stop condition
  camera?: CameraCue;             // focus, distance or layer, angles, duration
  show?: OverlayId[];  hide?: OverlayId[];
  world?: "real" | ToyParams;     // a step may switch to the toy model
  act?: Interaction;              // what the learner must do, with a goal predicate and a hint
  check?: Assertion[];            // engine facts this step states; verified in CI
  next: "auto" | "tap" | "goal";
};
```

- The player is a small state machine: `idle → entering → waiting (for tap or goal) → leaving → next step`. No animation library is required beyond the camera rig.
- **`check` is the rule that keeps lessons honest.** If a step says "the molad of Tishrei 5787 is Shabbat, 2 hours, 1063 chalakim", it carries `{ fn: "calendar.molad", args: [5787, 0], equals: 54776713303 }`. CI runs every assertion in every lesson. An engine change that would make a lesson false fails the build.
- Lessons are validated at build time (schema, every i18n key present in Hebrew and English, narration length, every overlay id registered).
- Every interaction has a tap alternative, so no lesson requires dragging.

## 8. Two models, one sky

The Calculator and Lesson 3 put the Rambam's result on the real sky.

- **Instant.** The Rambam computes for about 20 minutes after sunset in Jerusalem. The matching real instant is `ephemeris.sunset(evening, JERUSALEM) + 20 minutes`, where `evening` is the civil evening that begins the Hebrew date.
- **Coordinates.** The Rambam's longitudes are measured from the spring equinox of the date. Compare them with `eclipticOfDate`, never with J2000 coordinates.
- **Drawing.** Each of his quantities is drawn where it lives: mean and true Sun and Moon as dots on the ecliptic, the first longitude as an arc between them, the latitude as a short arc at right angles, the head (node) as a marker. The real Sun and Moon are drawn too. The gap is visible and labelled.
- **Geocentric view.** A switch that redraws the same real data with the Earth held still, so the Sun and Moon trace their paths around it. It changes where you stand, not the data.

**How close they are.** Measured with the reference implementation against `astronomy-engine`, over every in-range evening:

| Quantity (Rambam − modern) | Years 4938–4948 | Years 5780–5790 |
|---|---|---|
| Sun's longitude | +34′ on average, at most 44′ | +34′ on average, at most 47′ |
| Moon's longitude | typically 28′, at most 69′ | typically 41′, at most 86′ |
| Moon's latitude | typically 3′, at most 17′ | typically 3′, at most 16′ |

The Sun sits a steady half degree ahead of the modern position in both eras. The Moon is within about a degree and a half at worst. A bridge test asserts these bounds (Sun within 1°, Moon within 2°, latitude within 30′) so a regression in either engine is caught.

## 9. Data and licences

Everything below was checked on 7 December 2026 unless marked.

| Asset | Source | Licence | What that requires |
|---|---|---|---|
| Sun, Moon, planets | `astronomy-engine` 2.1.19 | MIT | Keep the notice |
| Stars | HYG database v4.2, about 120,000 stars | CC BY-SA 4.0 | Credit, and share our processed star file under the same licence |
| Galaxies | 2MASS Redshift Survey, 43,533 galaxies with redshifts | Public catalog | Cite Huchra et al. 2012 |
| Nearby galaxies | Hand-made table of about 80, with measured distances | Ours | Cite the sources in the file |
| Planet textures | Solar System Scope | CC BY 4.0 | Credit |
| Earth and Moon textures | NASA Blue Marble, NASA Moon kit | Public domain (to confirm) | Credit as a courtesy |
| Milky Way glow on the sky | NASA SVS Deep Star Maps | Public domain (to confirm) | Credit |
| Constellation lines | `d3-celestial` 0.7.35 data | BSD-3-Clause | Keep the notice |
| Calendar cross-check | `@hebcal/core` 6.17.1 | GPL-2.0 | **Tests only. Never in the app bundle.** |
| Rambam, Hebrew | A public-domain Hebrew edition | Public domain | Record the edition |
| Rambam, English | Written for this project | Ours | Do not copy the Touger translation: it is CC BY-NC, with commercial use needing the publisher's permission |
| Fonts | Frank Ruhl Libre, Heebo | Open Font License | Self-host |

An attribution page in the app lists all of these. It is generated from one manifest file so it cannot go stale.

**Pipeline.** `data/build/*.ts` scripts download each source at a pinned version, check its hash, and write compact binary files plus `manifest.json` (counts, source, licence, hash) into `apps/web/public/data/`. Raw downloads are not committed. Built files are.

- **Stars:** eight 32-bit floats per star (position in parsecs, velocity in parsecs per year, absolute magnitude, colour index), sorted brightest first so a phone can load only the first part. About 3.8 MB before compression. Stars with no known distance are flagged and kept out of fly-through views.
- **Galaxies:** distance from redshift with a Hubble constant of 70, except the nearby table. Four floats each. The catalog has an empty band where the Milky Way blocks the view. Leave it empty and label it. That gap is a lesson in itself.
- **Milky Way:** a seeded procedural model (bar, bulge, four arms, Sun 8.2 kiloparsecs from the centre). Labelled "model".

## 10. Language and text

- `i18next`. Hebrew and English ship together. Every string is a key. `dir="rtl"` on the root element in Hebrew, and CSS uses logical properties (`margin-inline-start`) throughout.
- Hebrew terms appear in Hebrew letters in both languages. English adds a transliteration the first time in each lesson.
- Numbers use Western digits in both languages. Hebrew dates and molad values can also be shown in Hebrew letters (5787 → תשפ"ז, 15 → ט"ו).
- Labels in the 3D scene are DOM elements positioned over the canvas, so Hebrew renders correctly and stays sharp.
- Divine names are not written out in interface text. Verses are quoted with ה׳.
- Every calendar number on screen has a source one tap away: the Rambam's chapter and halacha, the Gemara, or "modern ephemeris".

## 11. Performance budgets

The app picks a tier in its first two seconds and lets the user override it.

| | Low (older phone) | Mid (recent phone) | High (laptop) |
|---|---|---|---|
| Stars | 20,000 | 60,000 | 120,000 |
| Milky Way particles | 30,000 | 100,000 | 250,000 |
| Galaxies | 10,000 | 43,533 | 43,533 |
| Texture size | 1k | 2k | 4k |
| Pixel ratio cap | 1.25 | 1.5 | 2 |
| Target frame rate | 30 | 45 | 60 |

Also: first view of the sky within 4 seconds on a mid phone on 4G; the 3D code loads after the first paint; at most 150 draw calls; under 350 MB of memory on a phone.

## 12. Testing and gates

| Kind | What it proves | Runs |
|---|---|---|
| Golden vectors | `calendar` matches every value in `rambam-vectors.json` | Every commit |
| Cross-check | Rosh Hashanah and month lengths match `@hebcal/core` for years 1–6000 | Every commit |
| Ephemeris sanity | Known events: March equinox 2027 at 20:25 UT on the 20th, new moons, the 8 April 2024 eclipse | Every commit |
| Bridge | Rambam and modern positions stay within the bounds of section 8 | Every commit |
| Frames | Round trips are exact; the Moon's position relative to a camera on the ground is good to a metre | Every commit |
| Lesson facts | Every `check` in every lesson | Every commit |
| Lesson shape | Schema, both languages complete, narration length | Every commit |
| End to end (Playwright) | Calculator shows 11°11′ for 2 Iyar 4938; language switch flips direction; Lesson 1 can be completed by taps alone | Every pull request |
| Pictures | Fixed-date screenshots match within tolerance | Every pull request |

**Working agreement.** Opus builds each phase on a branch named `phase-N` and opens a pull request. Vercel gives each pull request a preview link. The Fable audit reviews the pull request against the specs. The owner merges. `main` is always deployable.

**What each phase must hand over:**

| Phase | Done when |
|---|---|
| 1 Foundation | Monorepo, lint rules of section 2, `time`, `frames`, `ephemeris` wrapper, layers 2–3 drawing real positions, clock controls, a live link |
| 2 Calendar core | `calendar` passes every vector and the cross-check; Calculator shows each step of the spec; Fable audit clean |
| 3 Moon and sky | Layer 1 ground view, crescent drawn from real geometry, bridge test, lesson player, Prologue and Lessons 1–3 in both languages; Fable audit clean; first public release |
| 4 Lessons | Lessons 4–10; halachic review of text done |
| 5 Universe | Layers 4–6, data pipeline, attribution page, one unbroken zoom |
| 6 Sandbox | Toy model, calendar lab, six presets; N-body if time allows |
| 7 Polish | Budgets of section 11 met on a real phone; accessibility pass; final audit |

## 13. Repository layout

```
kiddush-hachodesh-universe/
  apps/web/
    src/render/          layers, camera rig, materials (the only GLSL)
    src/overlays/        one folder per overlay id
    src/modes/           explore, learn, calculator, sandbox
    src/ui/              panels, controls, i18n setup
    public/data/         built catalogs + manifest.json
  packages/time/
  packages/calendar/
  packages/ephemeris/
  packages/frames/
  packages/physics/
  packages/lessons/
  content/lessons/NN-slug/   lesson.ts, he.json, en.json
  data/build/            catalog build scripts
  docs/                  PLAN, SPEC-RAMBAM, ARCHITECTURE, STORYBOARDS, STATUS
  docs/reference/        rambam_ref.py, rambam-vectors.json
  CLAUDE.md
```

Tooling: pnpm 10 workspaces, Node 22, Vitest, Playwright, ESLint with import-boundary rules, GitHub Actions, Vercel.

## 14. Open technical questions

1. Confirm the Yallop constants against the paper (section 7.3).
2. Confirm the two NASA image sources are public domain and record their credit lines.
3. Choose and record the public-domain Hebrew edition of the Rambam.
4. The molad's meridian: keep the Jerusalem mean-time convention of section 3, or follow the reviewer's ruling.
5. Whether the public site should be closed on Shabbat and Yom Tov. This is the owner's decision, and it affects hosting.

## Sources

- [three.js manual, WebGPURenderer](https://threejs.org/manual/en/webgpurenderer)
- [React Three Fiber 10 beta release notes](https://newreleases.io/project/npm/@react-three/fiber/release/10.0.0-beta.1)
- [three.js forum, renderer performance threads](https://discourse.threejs.org/tag/webgpu-renderer/1686)
- [Astronomy Engine](https://github.com/cosinekitty/astronomy)
- [HYG database](https://www.astronexus.com/hyg/964)
- [2MASS Redshift Survey catalog, HEASARC](https://heasarc.gsfc.nasa.gov/W3Browse/all/twomassrsc.html)
- [Solar System Scope textures, licence note](https://doc.qt.io/qt-6/qt3d-attribution-solar-system-scope.html)
- [@hebcal/core on npm](https://npmjs.com/package/@hebcal/core)
- [Sefaria export, Touger translation licence field](https://huggingface.co/Sefaria/database_export/commit/50f80705fa1e3a6c8c28f156b72b6b27f1bdb28c.diff)
- [Yallop, NAO Technical Note 69](https://webspace.science.uu.nl/%7Egent0113/islam/downloads/naotn_69.pdf)
- Package versions: npm registry, read 7 December 2026.
