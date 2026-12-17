# ARCHITECTURE — Kiddush HaChodesh Universe

Version 2.0 · 8 December 2026 · Version 1.0 was written in Phase 0 (7 December 2026). Version 2 makes `docs/UNIVERSE-PLAN.md` binding. Read with `docs/PLAN.md`, `docs/SPEC-RAMBAM.md`, `docs/SPEC-SKY.md`, `docs/STORYBOARDS.md` and `docs/JOURNEYS.md`.

**Order of authority when documents disagree:** SPEC-RAMBAM, then SPEC-SKY (for formulas and numbers of `packages/sky`), then this file, then STORYBOARDS, then JOURNEYS, then PLAN, then UNIVERSE-PLAN. Where this file changes something in PLAN, section 1.1 says so. Where it departs from UNIVERSE-PLAN, section 1.2 says so. Where it changes its own version 1, section 1.3 says so. **Every decision of version 1 that is not in the table of section 1.3 still stands.**

**Amendment of 16 December 2026 (Rambam section).** Sections 1.1 (row 2), 2, 6.4, 6.5, 6.6, 8, 9 and 13 gain the text marked "Rambam section" below, and section 14 item 3 is rewritten. `docs/SPEC-RAMBAM-MODEL.md` is the specification of `packages/rambam-model`; in the order of authority it stands after SPEC-SKY and before this file, for the formulas and numbers of that package only. Nothing else in this file changes.

**What this file was checked against.** The code on `main` at `a3021a5` (Phases 1 and 2 merged), read on 8 December 2026. Where a rule below names a file or a function, that file or function exists there today.

## 0. The design in one page

- **One real sky, drawn in layers.** Every object has one true position, held in 64-bit numbers inside a tree of reference frames. Each scale (ground, planet and moons, star system, stars, galaxy, cosmic web) is drawn as its own pass, in its own units, relative to the observer. This is how the app zooms from a Jerusalem hilltop to the cosmic web without jitter.
- **One observer.** The camera is an **Observer**: a place, a direction and a time. The place is an *anchor* (a body, a spot on a surface, a free point, or a moving path) plus an offset. A *controller* (Orbit, Stand, Fly) moves it. Standing in Jerusalem, circling Saturn and sitting beside Alpha Centauri are the same code with different anchors. New in version 2.
- **Frames come and go.** The tree has a fixed spine (COSMOS, GALAXY, SOLAR, EARTH, TOPO). Frames for other worlds, other surfaces and other stars are attached when the observer needs them and detached afterwards. Adding a frame can never change a result between frames that were already there. New in version 2.
- **Light is measured.** Brightness is carried in physical units (lux and candela per square metre) from the engines to the screen. One exposure value, computed from what is in view, plays the part of the eye. That is why the Sun fades to a star as you leave, and why stars vanish beside a sunlit ground. New in version 2.
- **Engines know nothing about graphics.** `time`, `calendar`, `ephemeris`, `frames`, `sky`, `catalog`, `physics` and `lessons` are plain TypeScript packages with no React and no three.js. They are tested alone. Only `apps/web` draws.
- **Two voices, never mixed.** The Rambam's calculation (`packages/calendar`, exact integers, per the spec) and the modern ephemeris (`packages/ephemeris`) are separate engines. The app shows them side by side and shows the gap.
- **Lessons are data, and their facts are tests.** A lesson or a Journey is a script file. Every factual claim in it is tied to an engine call that CI checks.
- **The calendar is home.** `packages/calendar`, `SPEC-RAMBAM.md` and the Calculator are frozen. The Calculator's sky stays pinned to 20 minutes after sunset in Jerusalem, and nothing in this upgrade can move it (section 3.1). Every place in the universe keeps a thread back to the hilltop.
- **Boring, stable technology.** React Three Fiber 9 on the classic WebGL renderer. No beta libraries.

## 1. Changes

### 1.1 Changes to PLAN.md (from version 1, unchanged)

| # | PLAN said | This file says | Why |
|---|---|---|---|
| 1 | Logarithmic depth buffer | One render pass per scale layer, depth cleared between passes | Each layer gets a sane near/far range in its own units. No shader patching, and anti-aliasing keeps working. Section 4.3. |
| 2 | "Switch between the heliocentric view and the Rambam's geocentric calculation model" | A geocentric **view** (the same real data seen from a fixed Earth) plus the Rambam's computed positions drawn on the real sky | Chapters 11–17 give a calculation, not a mechanical model. Animating circles the text does not describe would be invention. Section 8. **Rambam section (16 December 2026).** In the Rambam section (`docs/RAMBAM-SECTION-PLAN.md`) the eccentric circle, the small sphere on its carrying sphere and the inclined circle, which the Rambam states in Kiddush HaChodesh 11:13–15, 14:1 and 16:1, are drawn at sizes that reproduce his tables, and so are the mechanisms that the classic commentaries and the Almagest supply. Each is tagged Model and carries a source chip that says who states it (section 6.6; SPEC-RAMBAM-MODEL section 9). Outside that section this row stands as written. |
| 3 | `packages/physics` = N-body | `packages/physics` = a parametric toy model first, free N-body second | The what-ifs that teach the calendar (tilt, month length, year length) need parameters, not gravity. N-body is the stretch goal. Section 7.5. |
| 4 | Four engines | Six packages: adds `frames` and `lessons` | Keeps coordinate math and lesson logic testable without a browser. |
| 5 | Sefaria for lesson quotes | Hebrew text from a public-domain edition; English wording written fresh | The English translation on Sefaria is licensed for non-commercial use only. Section 9. |
| 6 | `@hebcal/core` cross-check | Same, but as a test-only dependency | It is GPL-2.0. It must never be bundled into the app. Section 9. |

### 1.2 Departures from UNIVERSE-PLAN

UNIVERSE-PLAN asked to be challenged. Each row is a place where this file does something else.

| # | UNIVERSE-PLAN said | This file says | Why |
|---|---|---|---|
| 1 | U1 holds everything about the Observer: Orbit, Fly and Stand, the tap menu on every body, the scale ladder | U1 is cut to what Phase 3 needs: Observer, Orbit, Stand on Earth, arc flights, picking, depth bands, the clock lock, URL v2. **Fly, landing on other worlds and the ladder's far rungs move to U2–U4.** | U1 replaces the camera under a working app. It is the riskiest step, so it must be the smallest. Nothing in Phase 3 needs free flight. A ladder rung with nothing drawn behind it teaches nothing. Section 12.5. |
| 2 | Phase 3 is built "with HDR and atmospheric scattering for twilight" | Phase 3 uses a simple twilight sky behind the same interface the full atmosphere will use. The HDR target, bloom and the scattering model arrive in U2. | The first public release should not wait on the hardest shader in the project. The crescent verdicts come from numbers, not from the picture. Section 5.6. |
| 3 | Moons from "JPL mean orbital elements" | Moons from a fit to JPL Horizons, with the error of every moon measured and published | The JPL table was tested and missed by 5° to 165° for the moons of Saturn, Uranus and Neptune. SPEC-SKY section 10. |
| 4 | "Each star system gets a frame under GALAXY" | One heliocentric frame, **LOCAL** (parsecs, origin at the Solar System barycentre), holds every star. Only a star you visit gets its own frame, `SYS:<id>`, under LOCAL. | At 8,200 parsecs from the Galaxy's centre a 64-bit number steps by 56 km (computed). Star catalogues are heliocentric anyway. And LOCAL hangs under SOLAR, so no existing frame path changes and no existing test changes. Section 4.1. |
| 5 | `ephemeris` gains `at(jd, lightTimeFrom?)` | `ephemeris` stays geometric. Light-time is one function in `packages/sky` that wraps any position function. | One formula, already tested by five vectors, that also works for moons, spacecraft and the Sandbox. Section 3.3. |
| 6 | "HDR + eye adaptation" (by measuring the picture) | Eye adaptation is **computed** from what is in view, not measured from pixels | It is the same on every device, so picture tests stay stable. It works on phones with no float buffers. It can be explained on screen ("your eyes are set for sunlit ground"), and a lesson can assert it. Section 5.5. |
| 7 | `three-mesh-bvh` for picking | Picking is plain geometry on the CPU: ray against spheres, rings and points. `three-mesh-bvh` is allowed only for landscape meshes. | Stars and planets are points and spheres. A triangle tree buys nothing there, and CPU picking works across separate layer passes. Section 4.9. |
| 8 | Stand: "fixed walking pace … walk the terminator" | Stand is look-around. You move by tapping a spot on a small globe, or by choosing "follow the sunrise line", which keeps you on the terminator as the world turns. | At walking pace nothing in the sky changes. The terminator on Mars moves at about 860 km/h at the equator (computed). The point of walking it is to stay in permanent dawn, and an anchor can do that exactly. Section 4.4. |
| 9 | Time rate "millions of years at galaxy scale" on the clock | The clock keeps its range (3000 BCE to 3000 CE). A second dial, **deep time**, moves only the stars and the Galaxy, by up to ±100,000 years for stars. It is always tagged Model. | The clock's limits are tested and the ephemeris is meaningless outside them. A separate dial cannot disturb the calendar, the Calculator or any Phase 1–2 test. Section 3.2. |
| 10 | `packages/sky` is finished in U3 | `packages/sky` starts in U2 with the groups U2 needs (bodies, planets, light-time, eclipses, moons, cycles) and is completed in U3 (stars, motion, colour, precession) | Light-time, planet brightness and eclipse shadows are U2 features. Section 12.5. |
| 11 | Scattering atmospheres for Earth, Mars, Venus and Titan | Earth in U2. Mars, Venus and Titan only when their parameters have a source we can cite. Until then they get a simple rim glow tagged Illustration. | No invented numbers. Section 14. |
| 12 | Galaxies and stars use the same tile system | Octree tiles for stars only. The two galaxy catalogues are small enough to load whole. | About 100,000 points at four numbers each is under 2 MB. A tile system there is cost without benefit. Section 9. |
| 13 | The tag "Real data" for everything from the ephemeris | The honesty tag is computed each frame from what is on screen, and the weakest item wins | A view with Mimas in it is not "Real data" (its place on its orbit is off by up to 83°). The user should never have to guess which part of the picture to trust. Section 6.6. |
| 14 | Fly has no speed limit and no comment | Fly shows its speed in units of the speed of light. Above 1 it adds the tag "Illustration: faster than light". | Honesty. Crossing the Galaxy in a minute is a camera move, not a trip. |

Everything else in UNIVERSE-PLAN is adopted as written, including the order "U1 before Phase 3". Section 12.5 gives the reasons and one condition.

### 1.3 Changes from version 1 of this file

| # | Version 1 said | Version 2 says | Why |
|---|---|---|---|
| 1 | Camera state is `{ focus, distanceMeters, azimuth, elevation }`, or first-person on the ground (4.4) | The camera is the Observer of section 4.4. The old state is the Orbit controller's state, with the same maths and the same tests. | One model for every place. |
| 2 | The frame tree is fixed when it is built (4.1) | A fixed spine plus frames attached and detached at run time (4.7) | Other worlds and other stars. |
| 3 | Layer 4, Stars: "camera treated as at the Sun while inside the Solar System" (4.3) | The observer's true position is always used | "The sky from there" is the point of the upgrade. The cost is one subtraction per tile. |
| 4 | "At most three layers are visible at once" (4.3) | Every layer with something to show is drawn. The budget is eight scene passes (section 11). | Standing on any world at night shows ground, moons, planets and stars together. |
| 5 | Within a pass far ÷ near ≤ 100,000, "the nearest object wins" and farther things become markers (4.3) | A layer splits into **depth bands** when its contents span more than 100,000 : 1. Nothing is ever cut off by a far plane. | This is flag M2. Turning depth testing off does not stop clipping. Section 4.3. |
| 6 | `flyTo` "moves the focus through the common ancestor frame" (4.4) | A flight starts from the observer's current pose and follows an arc | This is flag M3, and arcs read better than straight lines. |
| 7 | Layer 3 is "Solar", layer 2 is "Earth–Moon", layer 1 is "Ground" at Jerusalem (4.3) | Same numbers, wider meaning: 3 is any star system, 2 is any planet with its moons, 1 is any surface | The same code draws Jupiter's moons and the ground of Mars. |
| 8 | Stars: one file, brightest first (9) | Octree tiles with the same eight numbers per star (9.2) | You can fly among them. |
| 9 | Stars: "straight-line proper motion to ±50,000 years", tagged Illustration (3) | ±100,000 years, tagged Model; Illustration beyond | SPEC-SKY decision S10, with tested vectors. |
| 10 | Colours go straight to an 8-bit canvas (5) | Light in physical units, one exposure, tone mapping at the end (5.3–5.5) | The Sun as a star, earthshine and twilight all need real brightness ratios. |
| 11 | "Nothing else is custom" after six shaders (5) | The shader list of section 5.8 | Atmospheres, rings, eclipse shadows. |
| 12 | URL: mode, date, focus, distance, language (6.1) | URL v2, a strict superset. Every version 1 link opens the same view (6.5). | More places to share. |
| 13 | `Step.camera?: CameraCue` (7.6) | `Step.observer?: ObserverCue`. `camera` is still read and means an Orbit cue. | Lessons can stand, ride and look. |
| 14 | Six packages (2) | Eight: adds `sky` and `catalog` | UNIVERSE-PLAN 5.4. |
| 15 | `ephemeris` knows ten bodies (7.3) | A body table: planets, moons, dwarf planets, small bodies, spacecraft. The ten old functions keep their signatures. | UNIVERSE-PLAN 5.5. |
| 16 | Phase 5 "Universe" builds layers 4–6 (12) | Phase 5 is replaced by U3 (stars) and U4 (galaxy and beyond). U1 comes before Phase 3. | UNIVERSE-PLAN section 8. |
| 17 | Galaxies: 2MASS Redshift Survey only (9) | Cosmicflows-4 distances where they exist, 2MRS elsewhere | UNIVERSE-PLAN section 3. Measured distances beat redshift distances nearby. |
| 18 | Performance table (11) | Same rows, same numbers, with new rows added | New features need budgets. |
| 19 | The store "updates at most 10 times a second" (3) | Same rule, now also true while paused, with one last update when motion stops | This is flag M4. The rule did not change; the code never met it. |
| 20 | Yallop's "best time" and constants "from memory" (7.3) | The best-time rule is confirmed against the paper. The polynomial and the band limits are still unconfirmed. | The copy of the paper that could be read has garbled digits. Section 14. |

## 2. Packages and what may import what

```mermaid
flowchart TD
  web["apps/web<br/>React, R3F, UI, observer, layers, overlays, tile loader"]
  lessons["packages/lessons<br/>script schema + player state machine"]
  physics["packages/physics<br/>toy model, calendar lab, N-body"]
  catalog["packages/catalog<br/>tile format, octree, which tiles to load"]
  eph["packages/ephemeris<br/>where bodies are, how they turn, sky geometry, modern crescent test"]
  sky["packages/sky<br/>brightness, colour, light-time, precession, shadows, moon orbits (SPEC-SKY)"]
  frames["packages/frames<br/>frame tree, float64 vectors"]
  cal["packages/calendar<br/>fixed calendar + Rambam visibility (SPEC-RAMBAM)"]
  time["packages/time<br/>JD, civil dates, Hebrew numerals, Jerusalem time"]
  web --> lessons
  web --> physics
  web --> catalog
  web --> eph
  web --> sky
  web --> frames
  web --> cal
  web --> time
  lessons --> time
  physics --> time
  catalog --> sky
  catalog --> frames
  catalog --> time
  eph --> sky
  eph --> frames
  eph --> time
  sky --> frames
  sky --> time
  frames --> time
  cal --> time
  rmodel["packages/rambam-model<br/>the geometry behind the Rambam's tables (SPEC-RAMBAM-MODEL)"]
  web --> rmodel
  rmodel --> cal
```

Rules, enforced by lint (`tools/eslint-plugin-khu.js`, table `ARROWS`):

- A package imports only what the arrows allow. Nothing imports `apps/web`.
- No package under `packages/` imports `three`, `react` or any DOM API. `packages/catalog` decodes bytes and decides which tiles are wanted. It does not fetch. Fetching and caching live in `apps/web/src/data/`.
- `packages/calendar` has no dependencies at all except `packages/time` types. It uses integers only (the spec forbids floating point there). **It is frozen.**
- `@hebcal/core` may be imported only from files ending in `.test.ts`.
- **Rambam section.** `packages/rambam-model` imports `packages/calendar` and nothing else. It may use floating point. It draws; it does not compute the Rambam's figures: no value it returns is shown as the Rambam's, and nothing it returns feeds `packages/calendar`. `packages/calendar` imports nothing from it and stays frozen. New row for `ARROWS`: `"rambam-model": ["calendar"]`; the row for `web` gains `"rambam-model"`. No other row changes. The lint tests gain cases; none is removed.
- New rows for `ARROWS`: `sky: ["time", "frames"]`, `catalog: ["time", "frames", "sky"]`, and `ephemeris: ["time", "frames", "sky"]`. No other row changes. The lint tests gain cases; none is removed.

## 3. Time

- **Simulation time** is one number: `jd`, a Julian Date in Universal Time, as a 64-bit float. At present-day values that resolves to about 40 microseconds.
- **The clock** is a plain object outside React: `{ jd, rate, playing }`. `rate` is simulated days per real second. It runs from real time (1/86400) to one century per second (36525). The render loop advances it. React components read it through a store that updates at most 10 times a second, so the UI never re-renders 60 times a second. That limit holds while paused too. When motion stops, the store gets one last update so the screen ends on the true value.
- **Jerusalem time.** The calendar counts hours from a nominal 6:00 pm in Jerusalem (spec 1.2). To place a calendar moment on the real timeline:

```
JER_LON_DEG   = 35.2354
t (chalakim)  = (jd_UT + JER_LON_DEG / 360 − 347996.25) × 25920
jd_UT         = 347996.25 + t / 25920 − JER_LON_DEG / 360
eday          = floor(t / 25920)
```

  This treats calendar time as Jerusalem mean solar time (UT + 2 h 21 m). It is a display convention. The meridian the molad refers to is a discussed question, and the app says so wherever it shows a molad on the real sky.

- **Civil dates** are Gregorian from 15 October 1582 and Julian before, labelled as such.
- **How far the real data reaches.** The clock stops at both ends of the second row (`JD_MIN`, `JD_MAX` in `apps/web/src/world/clock.ts`). That does not change.

| Range | Sun, Moon, planets | Moons of other planets | Stars | Label in the app |
|---|---|---|---|---|
| 1600–2200 | `astronomy-engine`, about 1 arcminute | fitted orbits; Model inside 1970–2050 (SPEC-SKY 10.5) | catalog + proper motion | Real data |
| 3000 BCE – 3000 CE | `astronomy-engine`, degrading slowly; ΔT uncertain by minutes to hours | Illustration outside 1970–2050 | same | Real data, approximate |
| Deep time, up to ±100,000 years (stars only) | not drawn | not drawn | straight-line motion and long-term precession (SPEC-SKY 3, 7) | Model |
| Beyond | — | — | — | Illustration |

  The Rambam engine runs for any date on or after its epoch (3 Nisan 4938).

### 3.1 The clock gate and the Calculator's lock

Today any code can replace `world.clock`. The Calculator pins the sky by writing the clock once, and the clock panel disables its buttons in Calculator mode (`pinClock` in `CalculatorPanel.tsx`, `ClockPanel.tsx`). That holds only as long as every new feature remembers to stay away. This upgrade adds many features that touch time. So the pin becomes a lock.

- `apps/web/src/world/clock.ts` gains one gate. It is the only code allowed to assign `world.clock`. A lint rule forbids the assignment anywhere else.

```ts
writeClock(patch: Partial<Clock>, by: Writer): boolean   // false, and nothing changes, if another writer holds the lock
lockClock(owner: "calculator", jd: number): void         // sets jd, stops play, refuses every other writer
unlockClock(owner: "calculator"): void
type Writer = "loop" | "panel" | "url" | "lesson" | "journey" | "observer" | "calculator";
```

- The Calculator calls `lockClock("calculator", pin.jd)` where it calls `pinClock` today, and `unlockClock` when the user leaves the mode. `pinTarget` in `pin.ts` (sunset in Jerusalem plus `MINUTES_AFTER_SUNSET = 20`) is not touched.
- While the lock is held: the loop does not advance the clock; the panel, the URL, a lesson cue, a Journey cue and a flight cannot move it; the light-time switch is off; the deep-time dial is at zero. **Time is locked. Place is free**: the user may still look around and move the observer.
- `advance`, `setRate`, `clampJd` and `dataQuality` keep their signatures, so `clock.test.ts` is unchanged.
- **Test (new, every commit):** with the lock held, a generated sequence of 1,000 mixed actions (advance, play, rate change, date jump, URL parse, lesson cue, flight, light-time toggle, deep-time change, controller change) leaves `world.clock.jd` bit-identical to the pinned value. The two F3 end-to-end tests and the 11°11′ test stay as they are.

### 3.2 Rates and deep time

- The rate list of `clock.ts` (`RATES`, real time to one century per second) stays. The HUD offers the rates that suit the scale: seconds and minutes near a surface, days and months in a planet system, years in the Solar System.
- **Deep time** is a second number, `world.deepYears`, zero by default. It is added to the epoch only where SPEC-SKY allows long spans: star positions (section 3 of the spec), precession (section 7) and, in U4, the Sun's path round the Galaxy. Planets and moons are hidden while it is not zero, because nothing true can be said about where they will be. The tag is Model up to ±100,000 years and Illustration beyond.
- Deep time has its own writer gate and is forced to zero while the Calculator holds the clock.

### 3.3 Light-time

- The observer has a switch: **as it is now** (every body at the same instant, the default, and what Phases 1–2 draw) or **as you would see it** (every body where it was when the light now arriving left it).
- The rule is SPEC-SKY section 6 and decision S9: the body's place is taken at `jd − τ`, the observer's at `jd`, with τ found by iteration; no aberration. Stars shift by `(|r| − |r − o|) / c`, so a star's motion seen from the Sun is unchanged.
- `sky.lightTimeDays(bodyAt, observer, jd)` does it for any position function. `ephemeris` is not changed. The app caches the result per body, per `jd` and per observer cell (the observer's position rounded to one thousandth of its distance from the body).
- The switch changes what is **drawn**. It never changes the clock, and it never changes a number that the Calculator or a crescent report shows. Those come from `ephemeris` calls that already include what they should.
- Riding a beam of light is an anchor (section 4.4), not a time mode.

## 4. Space: frames, precision and layers

### 4.1 The frame tree

```mermaid
flowchart TD
  U["COSMOS<br/>megaparsec<br/>origin: Milky Way centre"]
  G["GALAXY<br/>parsec<br/>origin: Milky Way centre"]
  S["SOLAR<br/>astronomical unit<br/>origin: Solar System barycentre"]
  E["EARTH<br/>kilometre<br/>origin: Earth's centre"]
  T["TOPO<br/>metre<br/>origin: Jerusalem site<br/>axes: east, north, up"]
  L["LOCAL (new)<br/>parsec<br/>origin: Solar System barycentre"]
  Y["SYS:id (run time)<br/>astronomical unit<br/>origin: a star"]
  B["BODY:id (run time)<br/>kilometre<br/>origin: a body's centre"]
  X["SITE:... (run time)<br/>metre<br/>origin: a spot on a surface<br/>axes: east, north, up"]
  U --> G --> S --> E --> T
  S --> L --> Y
  S --> B
  Y --> B
  B --> B
  B --> X
  E --> X
```

- **The spine** is COSMOS, GALAXY, SOLAR, EARTH, TOPO, exactly as `realFrameTree()` builds it today, plus LOCAL. Spine frames are permanent.
- COSMOS, GALAXY, LOCAL, SOLAR, EARTH, `SYS` and `BODY` frames share one orientation: the J2000 ecliptic (x toward the J2000 equinox, z toward the ecliptic north pole). Only TOPO and `SITE` frames rotate, each with its world.
- **LOCAL** has the same origin and axes as SOLAR. Only the unit differs. It is a child of SOLAR, so the path from TOPO to the root is the same five frames as before.
- A frame is `{ id, parent, unitMeters, originInParent(jd), rotationToParent(jd) }`. An object's position is `{ frame, x, y, z }` in that frame's units, as 64-bit floats.
- `packages/frames` offers `relative(a, b, jd, inFrame)`: the vector from `a` to `b` expressed in `inFrame` units. It walks both to their common ancestor and subtracts there, so a nearby difference is never computed as the difference of two huge numbers.
- three.js uses y-up. `apps/web` maps ecliptic north to +y in one place only (`toThree()`).

| Run-time frame | Parent | Made for | Origin moves with |
|---|---|---|---|
| `BODY:<id>` for a planet, dwarf planet or small body | SOLAR, or `SYS:<id>` at another star | The body the observer is near | `ephemeris.position(id, jd)` |
| `BODY:<id>` for a moon | The `BODY` frame of its planet (EARTH for our Moon) | Same | `ephemeris.position(id, jd)`, planet-centred |
| `SITE:<body>:<lat>,<lon>` | The `BODY` frame of that world (EARTH for Earth) | A place to stand | The world's rotation (section 4.6) |
| `SYS:<id>` | LOCAL | A star the observer is within 15,000 AU of | The star's straight-line motion (SPEC-SKY 3.2) |

EARTH is the `BODY` frame of the Earth and TOPO is the `SITE` frame of Jerusalem. They keep their short names, and they are never detached.

### 4.2 Camera-relative drawing

The graphics card works in 32-bit floats, good to about 7 digits. So nothing is ever sent to it in absolute coordinates. Each frame, for every layer, the app computes each object's position **minus the observer's position** in 64-bit, in that layer's units, and only then converts to 32-bit. The camera itself sits at the origin of every pass.

Star tiles hold too many points to convert one by one each frame. For them the subtraction is done once per tile:

- A star's position is stored in 32-bit, relative to the centre of its tile. In a tile 64 parsecs wide one 32-bit step is at most 0.4 AU (computed).
- Each frame the app computes, in 64-bit, the vector from the observer to each tile centre, and hands those vectors to the shader in a small data texture. The shader adds the two. All tiles draw in one call.
- That is exact enough for a point far away and not for a point nearby. So the **32 stars nearest the observer** are taken out of the tiles and placed on the CPU in 64-bit each frame. A star within 15,000 AU gets its own `SYS` frame and is drawn as a sphere by layer 3.

### 4.3 Layers and depth bands instead of a logarithmic depth buffer

| Layer | Frame | What it draws | Notes |
|---|---|---|---|
| 6 Cosmic | COSMOS | Galaxy catalogues, procedural web | U4 |
| 5 Galaxy | GALAXY | Milky Way model, Local Group | U4. Near the Sun it is the Milky Way glow on the sky. |
| 4 Stars | LOCAL | Star tiles, constellation lines | U3. Phase 3 draws the home file only (section 9.2). The observer's true position is always used. |
| 3 Star system (was "Solar") | SOLAR, or `SYS:<id>` at another star | The star, planets, orbits, small bodies, trails, the thread home | Exists for SOLAR |
| 2 Planet system (was "Earth–Moon") | EARTH, or the `BODY` frame of the nearest planet | The planet, its moons, rings, shadow cones | Always true scale. Exists for EARTH. |
| 1 Ground | TOPO, or a `SITE` frame | Horizon, landscape, the sky of that world | Phase 3 for Jerusalem, U2 elsewhere. The sky is drawn first as a background. |

Each frame of animation: draw the layers that have something to show, from farthest to nearest, each as its own three.js scene with its own near and far planes, and clear the depth buffer between them. Neighbouring layers cross-fade over a band of distance. For the Earth the band is the one in `earthMoonWeight` today (3×10⁹ to 3×10¹⁰ m); other planets scale it by the size of their moon system.

Because every layer uses the same camera direction and the true observer position, the Moon seen from the hilltop and the Moon seen from space are the same object. Nothing is swapped for a backdrop painting. Standing in Jerusalem, the Moon's parallax and phase are correct automatically. The same holds for Phobos from Mars.

**Depth bands.** A 24-bit depth buffer handles a range of about 100,000 : 1. One layer can need far more: from 800 km above Mars to the Sun is about 285,000 : 1. Version 1 kept the near things and let the far plane cut the rest (flag M2). Version 2 never cuts.

1. Each layer lists its items as today: `{ distance, radius }` from the observer (`DepthItem` in `camera.ts`).
2. Items whose distance intervals overlap are joined into a cluster. A planet and a moon passing in front of it are one cluster. Clusters cannot overlap in distance, so they have an order.
3. Clusters are grouped, nearest first, into **bands**. A band takes the next cluster while far ÷ near stays at or below 100,000. Otherwise a new band starts.
4. Bands are drawn farthest first. The depth buffer is cleared between bands, exactly as between layers.
5. A band's far plane always covers its farthest item. If one cluster alone spans more than 100,000 : 1, it still gets one band, and depth is coarse at its far end. That is harmless for one convex body.

`depthRange()` stays as it is, with its tests, and is used inside each band. `depthBands(items)` is new and pure. The budget is eight scene passes in all (section 11).

**Standing on a world.** The ground near your feet and the globe under it would be one cluster spanning millions to one. So while the observer stands, the world it stands on is drawn by layer 1 as ground and horizon, and layer 2 does not draw that globe.

### 4.4 The Observer (was "Camera")

```ts
// apps/web/src/world/observer.ts — plain TypeScript, no three, no React
type ObjectId = string;                      // section 6.5
type Anchor =
  | { kind: "body";  id: ObjectId; axes: "inertial" | "orbit" }           // the centre of a planet, moon, star or galaxy
  | { kind: "site";  body: ObjectId; latDeg: number; lonDeg: number }     // a spot fixed on a turning surface
  | { kind: "point"; position: Position }                                 // a free point at rest in its frame
  | { kind: "path";  id: string };                                        // a moving point: a light beam, a spacecraft, the sunrise line

type Observer = {
  anchor: Anchor;
  offsetM: Vec3;            // metres from the anchor, in the anchor's axes
  orientation: Quaternion;  // camera axes to J2000 ecliptic axes
  fovDeg: number;           // 45 by default, as FOV in Sky.tsx
  lightTime: "now" | "seen";
  controller: Orbit | Stand | Fly | Flight;
};

observerPose(o: Observer, jd: number, nowMs: number): { position: Position; orientation: Quaternion };
```

- **The position is always "anchor plus a small offset".** The anchor's place comes from its own frame. The offset is in metres. So an eye 1.7 m above the ground of Mars is held to far better than a millimetre, whatever the tree looks like above it.
- **The orientation is always in J2000 ecliptic axes.** Moving the observer to another frame never touches it.

| Anchor | Axes | Frame the position is given in | Examples |
|---|---|---|---|
| body, inertial | J2000 ecliptic | The body's own frame | Orbit the Earth (today's view). Sit beside Sirius. |
| body, orbit | Forward along the body's motion, up along its orbit's pole | The body's own frame | "Ride along" with the Moon, looking where it is going |
| site | East, north, up | TOPO or a `SITE` frame | Stand in Jerusalem. Stand in Jezero crater. |
| point | J2000 ecliptic | Any frame | A tap on empty space |
| path | J2000 ecliptic | Set by the path | Ride a beam of light. Follow Voyager 1. Follow the sunrise line. |

| Controller | State | What moves it | Phase |
|---|---|---|---|
| **Orbit** | `{ distanceMeters, azimuth, elevation }`, the `Orbit` type of `camera.ts` | Drag, wheel, pinch, keys, as `controls.ts` does today. Zoom is logarithmic (`ZOOM_FACTOR`). | U1 |
| **Stand** | `{ lookAzDeg, lookAltDeg }`, eye height 1.7 m | Drag to look. Pinch to change the field of view (the telescope). Move by tapping a spot on the globe inset. | U1 on Earth, U2 elsewhere |
| **Fly** | `{ throttle }` plus the orientation | Keys, a touch stick or a gamepad. Full throttle covers half the distance to the nearest surface each second, so you can cross the Galaxy and dock at a moon with the same stick. The HUD shows the speed in units of the speed of light. | U2 |
| **Flight** | `{ from: pose, to: Observer, startMs, durationS }` | Nothing. It runs to its end, or a new flight replaces it. | U1 |

- Controllers are pure functions: `step(observer, input, realSeconds) → observer`. They are tested without a browser, as `camera.test.ts` tests the rig today.
- **Orbit keeps version 1 behaviour exactly.** `cameraOffset`, `zoom`, `clampDistance` and `flyDuration` keep their code and tests. The view looks at the anchor with ecliptic north up. `MIN_DISTANCE_M` stays. `MAX_DISTANCE_M` (10¹⁴ m, 668 AU) stays as the limit for Solar System bodies; stars and galaxies get limits from their own layer.
- **Flights.** A flight starts from the observer's **current pose**, never from a named body. So a second flight started in mid-air continues from where you are (flag M3). The path is an arc: rise until both ends fit in the view, travel, descend. In the first half the observer is "start anchor plus offset"; in the second half it is "end anchor plus offset". Both are equal at the middle to within one step of the common frame, where nothing is near. So precision is best exactly where things are close. Duration is `flyDuration()` as today: longer across more powers of ten, at most 6 seconds, zero with "reduce motion".
- **Home frame.** A free observer (Fly, or a point anchor) is stored in the frame of the nearest thing: a `BODY` frame within 100 radii of a body, SOLAR or a `SYS` frame within 15,000 AU of a star, LOCAL out to 1,000 parsecs, GALAXY out to 100,000 parsecs, then COSMOS. When the nearest thing changes, the position is re-expressed once. The step this can cause is far below a pixel, because nothing is near at that moment (test T-F5).
- **A lesson or Journey cue** is not a controller. It builds a target Observer and starts a Flight.
- The current layers are derived from the observer. They are never stored separately.

### 4.5 Sizes

- **Layer 2 (a planet and its moons) is always true scale.** Phases, eclipses and the crescent depend on real geometry.
- **Layer 3 (a star system)** enlarges bodies by default so they can be seen, and scales each moon's orbit with its planet so nothing overlaps. A "true scale" switch sets the factor to 1 and falls back to markers. (`enlargement`, `sunEnlargement` in `camera.ts`.)
- **Stand and "look from here" always use true sizes.** The sky from a place must be the real sky. Enlargement is for Orbit views only.
- Any body smaller than 3 pixels gets a marker and a label.
- **In the Jerusalem ground view** the Moon is half a degree wide, about 3 pixels on a phone. It is drawn 3× larger by default, with a visible "×3" tag, and at true size inside the telescope. This is the one exception to the rule above, and the tag says so.
- Enlargement is a drawing decision only. It never feeds back into any engine.

### 4.6 How worlds turn, and standing on them

- `ephemeris.orientation(id, jd)` returns the quaternion from body-fixed axes to J2000 ecliptic axes.
- For the Sun, the Moon, the eight planets and Pluto it comes from astronomy-engine's `RotationAxis` (pole direction and spin angle). Those eleven bodies are the ones that function supports (read in its source). `earthOrientation(jd)` stays as it is for the Earth.
- For other moons there is no rotation model in the library. They are drawn keeping one face toward their planet, tagged Model. Section 14 lists the moons for which that is known to be wrong.
- A `SITE` frame is built the way TOPO is built today (`observerPosition`, `topoRotation`): its origin is the surface point carried round by the rotation, and its axes are east, north, up at that point. The surface is a sphere of the body's mean radius, except the Earth, which keeps its present model.
- Latitude and longitude on other worlds follow the pole and prime meridian that `RotationAxis` uses. Place names come from a short table in the data pipeline (section 9).

### 4.7 Frames attached and detached at run time

```ts
class FrameTree {
  // everything that exists today, unchanged, plus:
  attach(frame: Frame): void;        // the parent must exist; the id must be new
  detach(id: FrameId): void;         // only a run-time frame, only a leaf, only if nobody holds it
  hold(id: FrameId): () => void;     // returns a release function; holds the frame and its ancestors
  has(id: FrameId): boolean;
  readonly version: number;          // goes up on every attach and detach, so caches know
}
```

- Frames passed to the constructor are the spine. `detach` refuses them.
- `attach` only ever adds a leaf. A frame's path depends only on its ancestors, and an ancestor cannot be detached while it has a child. **So attaching or detaching can never change the path, or any result, between frames that were already there.** That is what keeps Phases 1–2 safe (test T-F2).
- `apps/web/src/world/frames.ts` owns the policy. It attaches a frame when an anchor, a pick result, a lesson or a Journey asks for it, and gives back a hold. The observer holds its anchor's frame. A lesson holds every frame its steps name, from its first step to its last. An unheld run-time frame is detached after 10 seconds. At most 64 run-time frames exist at once.
- Frame ids are text: `BODY:Mars`, `SITE:Mars:18.44,77.45`, `SYS:HIP71683`. They are stable, so a link or a lesson can name them.

### 4.8 The precision guarantee, and the tests that prove it

A 64-bit float holds 53 binary digits. The size of one step depends on how big the number is (all values computed):

| A coordinate of | in units of | steps by |
|---|---|---|
| 30 (Neptune) | AU | 0.5 mm |
| 173 (Voyager 1, December 2026) | AU | 4 mm |
| 15,000 | AU | 0.27 m |
| 10 | parsec | 55 m |
| 100 | parsec | 440 m |
| 1,000 | parsec | 3.5 km |
| 8,200 (the Sun, in GALAXY) | parsec | 56 km |
| 100 | megaparsec | 440,000 km |

**The guarantee (stated in full; the bounds decided by the owner on 8 December 2026, flag U1-A1).** If two positions each lie within 15,000 AU of the origin of their own frame, and so does every frame origin on the way up to their common ancestor, then `relative(a, b)` is right to 2 metres; within 5,000 AU, to 1 metre. (One step at 15,000 AU is 0.27 m and `relative()` rounds several times; the measured worst case is 1.08 m.)

**The homing rule (new).** Anything the observer can come close to must live in a frame whose origin is within 15,000 AU of it. That is why a visited star gets a `SYS` frame, a visited world a `BODY` frame, and a standing place a `SITE` frame. Far things may stay in LOCAL, GALAXY or COSMOS: their positions are coarse by the amounts in the table, and from far away that is nothing: 56 km seen from one parsec is 2×10⁻¹² of a radian.

| Test | What it proves | Status |
|---|---|---|
| T-F1 | The three precision tests of `frames.test.ts` (the Moon from the ground to 1 m with the tree rooted in megaparsecs; naive subtraction at the root misses by more than 1 km; `toLayer` gives 32-bit camera-relative vectors) | Exists. Must stay unchanged. |
| T-F2 | Attach 1,000 run-time frames, then detach them. `relative()`, `toFrame()` and `path()` for spine positions return bit-identical values before, during and after (`toBe`, not `toBeCloseTo`). | New, U1 |
| T-F3 | A camera 1.7 m above a site on Mars and Phobos in `BODY:Mars`: `relative()` agrees to 1 m with a reference worked entirely in kilometres round Mars, at three instants | New, U1 (uses a test tree; Mars sites ship in U2) |
| T-F4 | A planet 1 AU from a star 1,000 parsecs away, with a camera 10,000 km above it: `relative()` is right to 1 m through `SYS` and `BODY` frames. A second test shows that subtracting in LOCAL misses by more than 100 m, so the first test has teeth. | New, U1 |
| T-F5 | Re-homing: carrying the observer from SOLAR to LOCAL to a `SYS` frame moves it by less than 10⁻⁹ of its distance to the nearest object | New, U1 |
| T-F6 | `detach` refuses a spine frame, a frame with children and a held frame. `attach` refuses a duplicate id and an unknown parent. | New, U1 |
| T-F7 | For 10,000 random pairs in random trees without rotation, whose origins are whole numbers of millimetres, `relative()` agrees with exact integer arithmetic to 1 m within 5,000 AU, and to 2 m within 15,000 AU | New, U1 |

### 4.9 Picking, at every scale and in empty space

A tap must always mean something. Picking runs on the CPU, on the tap only, never per frame.

1. **The ray.** The tap gives a direction in camera axes, in 64-bit.
2. **Candidates.** Every layer that is drawn lists what it shows: `{ id, direction, angularRadius, distance, weight }`, all relative to the observer. Bodies and stars taken out of tiles come from the layer's item list. Tiled stars come from the loaded tiles: a tile is skipped unless its bounding sphere meets the pick cone, and only stars bright enough to be on screen count.
3. **The pick radius** is 22 CSS pixels for a finger and 8 for a mouse.
4. **The winner.** If the tap is inside one or more discs, the nearest of them wins. Otherwise the candidate with the smallest distance on screen wins, with labelled objects ahead of unlabelled ones at equal distance. A faint star exactly under the finger beats a bright one 10 pixels away.
5. **Where on it.** For a body the ray is intersected with its sphere, in the body's own frame, giving latitude and longitude. That is how "Land here" knows where. Rings are a ray against a flat annulus.
6. **Empty space.** If nothing is within the radius, the result is a **point**. Its direction is the ray. Its depth is chosen in this order: where the ray meets the reference plane of the current scale (the plane of the planets inside a star system, the plane of the Galaxy at galaxy scale), if that is in front of the observer, the ray meets the plane at more than 10°, and the point is within ten times the present distance to the anchor; otherwise the point on the ray as far away as the anchor is. The menu shows a ghost marker there with a drop-line to the plane, and a slider that pushes it nearer or farther before you go.
7. **The result** is `{ id?, point, surface?: { latDeg, lonDeg } }` and holds the frames it needs while the menu is open.

Every pickable thing can also be reached from the search box and from a keyboard list, so nothing requires a precise tap.

`pick(ray, candidates, radiusPx)` is a pure function with table-driven tests: the disc under the finger wins; nearest disc wins when two overlap; a faint star under the finger beats a bright neighbour; an empty tap returns a point on the reference plane; an edge-on plane falls back to the anchor's distance.

## 5. Rendering

### 5.1 The stack

| Choice | Version checked | Decision |
|---|---|---|
| three.js | 0.187.0 (7 Dec 2026) | Classic `WebGLRenderer` (WebGL 2) |
| React Three Fiber | 9.8.2 stable (10.0.0 is in beta) | Use 9.x. Do not install the beta. |
| drei | 10.7.9 | Helpers only: `Html`, `Line`, texture loading |
| React | 19.3.1 | |
| Vite | 8.4.1 | |
| TypeScript | 7.0.2 | If a tool does not yet support 7, pin the newest version it supports and note it in STATUS.md |
| `postprocessing` (new) | 6.39.6, Zlib licence (8 Dec 2026) | Bloom and tone mapping only. It accepts three from 0.168 up to, but not including, 0.188. So 0.187 fits, and a later upgrade of three must wait for it. |
| `three-mesh-bvh` (new) | 0.10.0, MIT licence (8 Dec 2026) | Landscape meshes only (section 4.9) |

### 5.2 Why not the WebGPU renderer

**Why not the WebGPU renderer.** three.js now points new work at `WebGPURenderer`, and React Three Fiber 10 makes it the default. But version 10 is a beta, forum reports show the new renderer slower than the old one on scenes with many objects, and every custom shader would have to be written in the newer node language. This project gains nothing from GPU compute. The classic renderer is stable, runs on older phones, and is what the largest body of examples covers. Custom shaders live in one folder (`apps/web/src/render/materials/`) so a later move is contained. Revisit after launch, once React Three Fiber 10 has been stable for six months.

### 5.3 Light in physical units

Version 1 chose colours. Version 2 carries light.

| Quantity | Unit | Who computes it | Rule |
|---|---|---|---|
| Light from a point (a star, a far planet, the far Sun) | lux at the observer | `packages/sky` | Magnitude to lux: V = 0 is 2.54×10⁻⁶ lux (SPEC-SKY 3.6, decision S3) |
| Sunlight falling on a surface | lux at the surface | `packages/sky` | The Sun gives 126,382 lux at 1 AU by the same rule (SPEC-SKY check), falling with the square of distance |
| Light leaving a surface | candela per square metre | The body shader | Lambert: albedo ÷ π × sunlight × cosine of the Sun's height, times the texture, times the eclipse factor of section 5.7 |
| A point on the screen | candela per square metre | The star shader | Its lux divided by the solid angle of the small disc it is drawn as. Brighter points get wider discs, so no light is thrown away when a pixel is full. |
| The sky of a world with air | candela per square metre | The atmosphere (5.6) | |

- **One number, `exposure`, multiplies everything before it is written.** A half-float buffer tops out near 65,000, and the Sun at 1 AU gives 2×10¹³ times the light of a magnitude 6.5 star (computed). Multiplying first keeps every value in range. It also lets the cheapest phones skip the float buffer altogether.
- **One law for discs and points.** A body is a lit sphere when it is wider than 2 pixels and a point when it is narrower than half a pixel. In between the two are blended. The point's light is `sky.planetMagnitude`, `sky.moonMagnitude`, `sky.bodyMagnitude` or `sky.sunMagnitude`. That is how the Sun becomes a star without a seam.
- Colours of stars come from `sky.starColour(bv)` (SPEC-SKY 3.5), in linear sRGB.
- **As built (V2, docs/V2-DESIGN.md D4).** The blend is on the drawn diameter by `discness` (0 at 0.5 px, 1 at 2 px), the same weight the highlight floor uses. A point is drawn by the stars' rule (`starPoint(mag, limit)`), so a planet of magnitude m looks like a star of magnitude m beside it, with its small disc's colour; the far Sun's point is brightened up to 64 times. Points and stars sit on the eye's exposure, discs on the worlds' (5.5). An airless body's disc takes a phase gain, the ratio of its catalogue phase curve to its drawn law's, so disc and point agree at every phase.
- Enlargement (section 4.5) makes a disc bigger, not brighter: its surface brightness is unchanged.

### 5.4 The passes of one frame

1. The sky of the world you stand on (section 5.6), or black.
2. Layers, farthest first, each in its depth bands (section 4.3), into one scene buffer.
3. Bloom: light spilling round very bright things.
4. Tone mapping and conversion to sRGB, onto the canvas.
5. Labels and the HUD, as DOM elements (section 10).

| Tier | Scene buffer | Anti-aliasing | Bloom | Tone mapping |
|---|---|---|---|---|
| Low | None. Shaders write to the 8-bit canvas. | The canvas's own | None | Inside each shader, from one shared GLSL chunk |
| Mid | Half-float | None (pixel ratio 1.5 hides most of it) | 3 levels | One pass |
| High | Half-float | 4× multisampling | 5 levels | One pass |

Every material ends with the same shared chunk, `khu_output`. On the low tier it applies the tone curve. On the others it writes the exposed linear value and the last pass does the rest. So there is one set of shaders, not two.

### 5.5 Eye adaptation, computed

The eye sets itself to the brightest large thing in view. The app does the same with arithmetic it can explain.

- **Adaptation luminance.** Each frame, on the CPU: for every body in view, its surface brightness times the share of the view it covers; plus the brightness of the sky if the observer is under air, times the share of the view that is sky; plus a glare term, a constant times the lux of every point and small disc in view.
- **Exposure** is a constant divided by the adaptation luminance. It cannot go higher than the value for a fully dark-adapted eye.
- **It moves in real seconds**, not simulated ones: quickly when the scene brightens, slowly when it darkens. Real dark adaptation takes many minutes; the app compresses that and the tag says Illustration for it. While exposure is still moving, the loop keeps drawing; when it settles, drawing stops (section 6.2).
- **Which stars show** then follows by itself. A star is drawn if its exposed peak passes the display's threshold. The constants are set so that a dark-adapted eye, at the default 45° field of view, sees to magnitude 6.5. Because exposure is inversely proportional to adaptation luminance, the limit is `6.5 − 2.5·log10(L / L_dark)`: every factor of 100 in surrounding brightness costs five magnitudes.
- **The telescope** is a narrower field of view. Narrowing it N times spreads the sky over N² times as many pixels while a star stays a point. The limit gains `5·log10(N)` magnitudes. That is exactly the gain of a real telescope that magnifies N times and fills the eye's pupil, since such a telescope collects N² times the light.
- **The HUD says what the eye is set for**: "Your eyes are set for: sunlit ground. Stars fainter than magnitude 1 are hidden." A button, **Shade your eyes**, leaves the single brightest source out of the sum, as a hand held up against the Sun does.

The constants (the key value, `L_dark`, the glare factor, the two time constants, the tone curve) are drawing decisions. They live in one file, `apps/web/src/render/exposure.ts`, and are set in U2 against three scenes whose outcome is known:

| Scene | Must show |
|---|---|
| Jerusalem, moonless night, dark sky | Stars to magnitude 6.5 |
| Standing on the Moon by day, ground in view | No stars. With "Shade your eyes" and the ground out of view, stars. |
| 100 AU from the Sun, Sun in view | The Sun as one dazzling point, and stars beside it. (At 100 AU the Sun is magnitude −16.74, by `sky.sunMagnitude`.) |

`adaptation()` and `exposure()` are pure functions with tests: more light in view never raises exposure; exposure is continuous as a body enters the view; the three scenes give the stated star limits.

**Highlight floor (amendment, approved by the owner 16 December 2026, VISUAL-PLAN V-A3).** Weighting a disc by its share of the view lets a planet that fills a tenth of the view set the eye about a hundred times darker than its own surface (Jupiter filling half the view height: adaptation 6.7 cd/m², sunlit surface about 750 cd/m²), so the surface would be written pure white. A new pure function, `highlightFloor(sources)`, gives the luminance of the brightest lit disc wider than `DISC_PX` times `KEY ÷ WHITE` (`WHITE` about 1.2: a sunlit surface of albedo 1 facing the Sun lands just under the shoulder of the tone curve). The Sun's own disc is left out; it may clip, as in any photograph. The frame loop adapts to `max(adaptation, highlightFloor)`. `adaptation()`, `exposure()`, their constants and their tests are unchanged; the floor brings its own tests (Jupiter filling half the view is drawn between 55% and 95% of white; the Moon beside the Earth is darker by about their albedo ratio; Neptune close up is well exposed).

**The floor and the stars (V1b, 17 December 2026; docs/V1B-DESIGN.md D3, D4).** The floor sets the worlds' own exposure, `exposure(max(adaptation, highlightFloor))`, followed in real seconds like the eye. Which stars show stays on `adaptation()` alone: at 1 AU the floor is about 6,000 cd/m², which would hide every star in any view with a disc, and the eye holds a bright disc and faint stars in one view by adapting locally, which an 8-bit picture cannot. "The luminance of the brightest lit disc" is read as an albedo-1 surface in that disc's sunlight, so each world is drawn as dark as its surface is. The Sun's disc, markers, asteroids, comets and the ground view's own drawing scale stay off this exposure for now (V2).

**V2 (17 December 2026; docs/V2-DESIGN.md D6–D9).**
- A Sun covered by a nearer world sends the eye only what of it shows (`sunSeen`, the product of `1 − discOverlap` over the worlds in front; in space only). Behind the Earth the eye no longer adapts to the Sun and the stars come out.
- The worlds' target leaves out the light of the disc that sets the floor in step with what of it is sunlit and in view (`w = litInView ÷ 0.02`), and blends the two ends, eye and floor at none and at full lit share, geometrically on w (`worldsTarget`). With no sunlit ground in view the night Earth sits at 0.45 cd/m² and shows its city lights; the new Moon's dark face at 0.72 shows the earthshine. A Sun in view still holds the exposure up.
- The floor's reference for a disc with a phase gain is its sunlit white times that gain, so the disc that sets the floor is drawn as before and the others are right against it.
- The floor's view test is the view's rectangle (`discInRect`), not the cone through its corners. The eye keeps its cone.

### 5.6 Atmospheres

```ts
type Atmosphere = {
  skyLuminance(viewDir: Vec3, sunDir: Vec3, heightM: number): Rgb;   // cd/m²
  transmittance(viewDir: Vec3, heightM: number): Rgb;                 // 0..1, how much light gets through
};
```

| Implementation | Used | What it is | Tag |
|---|---|---|---|
| `gradient` | Phase 3, and the low tier always | Version 1's "twilight sky gradient": colours keyed to the Sun's height above or below the horizon | Illustration |
| `scattering` | U2, mid and high tiers | Scattering by air and haze, with ozone, using small lookup textures (the method of Hillaire, 2020) | Model |
| `rim` | Worlds whose air has no sourced parameters yet | A glow at the limb | Illustration |

- From the ground it fills the sky behind everything. From space it is a thin shell on the globe: the blue limb, the red ring round a night-side Earth.
- `transmittance` dims and reddens the Sun, the Moon and the stars near the horizon.
- The sky's brightness feeds the adaptation of section 5.5. That, not a rule, is why stars come out as the Sun sinks.
- **Refraction.** In layer 1 a body near the horizon is lifted by the same refraction that `ephemeris.horizontal()` applies to its numbers. The picture and the numbers must agree, most of all for the crescent.
- Each world's parameters come from one table with a source per row. A world without a row gets `rim`. Section 14 lists what is missing.
- **Phase 3 does not depend on `scattering`.** Whether the new moon will be seen is decided by `packages/calendar` and by `ephemeris.crescent()`, never by how the sky is painted.

### 5.7 Shadows and eclipses

No shadow maps. Shadows of round bodies are exact geometry.

- For each lit point, the shader asks how much of the Sun's disc is hidden by each possible occulter. It is the formula of `sky.discOverlap` (SPEC-SKY 9.1), ported to GLSL. Direct sunlight is multiplied by what is left.
- The CPU chooses at most four occulters per body per frame, with `sky.shadowAt`.
- The Earth's shadow on the Moon uses the enlarged Earth of decision S11 (Danjon), as the numbers do.
- Rings: Saturn's shadow on its rings and the rings' shadow on Saturn are the same kind of geometry. How much light the rings let through needs a sourced profile; until then it is tagged Illustration.
- **Planetshine.** A moon's night side is lit by its planet. The planet is treated as a sunlit ball (`sky.bodyMagnitude`), giving lux at the moon. Earthshine on our Moon is this rule. Tag: Model.
- The shadow-cone instrument draws the cones of `sky.shadowCones` as an overlay.
- **Picture tests** pin two known events: the Moon inside the Earth's umbra on 14 March 2025, and the Moon's umbra on the Earth on 8 April 2024 (SPEC-SKY vectors in group `eclipses`).

### 5.8 Shaders

**GLSL, all in `apps/web/src/render/materials/`:** star points (tile offsets, motion over deep time, light in lux, disc size from brightness); Milky Way particles; galaxy sprites; body (its sunlight `khuE` and reflectance law: lunar-Lambert, Minnaert or Lambert, V1b; texture; eclipse factor; planetshine; night lights for the Earth; a ring's unlit face by `khuRing`); the Sun's disc (V2: limb-darkened 0.3 + 0.93μ − 0.23μ² in space, its peak 64 when small and 1.6 from 24 px; flat from the ground); the low tier's glare round the Sun (a quad reaching 6(d − 12) px, d the Sun's magnitudes over the star limit; bloom does this on mid and high); the pointer (a reticle of four ticks, so the point inside shows); rings; atmosphere sky; atmosphere limb; the twilight gradient; Moon with earthshine (version 1's, now a case of the body shader); the shared output chunk. Bloom and tone mapping come from `postprocessing`. Nothing else is custom.

## 6. The app

### 6.1 State

- **World (not React):** the clock (behind its gate, section 3.1), deep time, the observer, the frame manager, the per-frame cache of body positions, the tile cache, the exposure state, sandbox state. Plain mutable objects read inside the render loop.
- **Zustand stores (React):** `ui` (mode, language, open panels), `selection`, `lesson` (lesson id, step, status), `settings` (quality tier, true scale, reduce motion, light-time), `hud` (where you are, the thread home, the honesty tag, speed, what the eye is set for). Stores are written at most 10 times a second, by one function.
- **URL:** section 6.5. Lessons use `/learn/<lesson>#<step>`. Journeys use `/journey/<journey>#<step>`.

### 6.2 One frame, in order

1. Advance the clock through its gate. A locked clock does not move.
2. Tick the lesson or Journey player. It may start a flight or ask for frames.
3. Step the observer's controller. Attach the frames its anchor needs. Compute its pose.
4. Ask `ephemeris` for the positions this frame needs; cache them by `jd`. If light-time is "seen", get the delayed positions; cache them by `jd` and observer cell.
5. Update the list of wanted star tiles (at most 4 times a second). Loading itself happens off the frame.
6. Compute the adaptation luminance and step the exposure.
7. Compute camera-relative transforms and depth bands per layer.
8. Draw (section 5.4).
9. Position labels (at most 30 times a second, at most 40 labels). Publish to the stores (at most 10 times a second).
10. Ask for another frame only if something is still moving: the clock, a flight, the exposure, a fade, or tiles arriving. When the last of these stops, publish once more and stop.

When nothing is moving, nothing is drawn (`frameloop="demand"`), which saves phone batteries.

### 6.3 Overlays and instruments

An overlay is a named, self-contained drawing: `ecliptic`, `mazalot`, `sun-moon-arc`, `star-flag`, `molad-marker`, `tekufot`, `horizon-grid`, `moon-latitude`, `beacon-map`, and so on. Each is registered once by id. Lessons switch overlays on and off by id. Explore mode offers a subset as toggles. Adding an overlay never touches lesson code.

The instruments of UNIVERSE-PLAN 2.1 are overlays too, except the telescope, which is the observer's field of view.

| Instrument | Overlay id | What it computes |
|---|---|---|
| Thread home | `thread-home` | `relative(observer, TOPO origin)`: direction, distance, and distance ÷ c as light-time. Always on outside Calculator mode. |
| Ruler | `ruler` | Between two picked things, from where you stand: the angle between their directions, and the distance between them |
| Trails | `trails` | The path of a body **relative to the current anchor**, sampled from the ephemeris over a span of time. It is computed, not recorded, so it works backwards, and a lesson can assert it. Mars seen from the Earth loops; seen from the Sun it does not. |
| Shadow cones | `shadow-cones` | `sky.shadowCones` |
| Star card | `star-card` | Colour, temperature, distance, light-time, magnitude from here and from home (`packages/sky`) |
| Scale ladder | (a HUD part, not an overlay) | Rungs light up as their layers ship |

### 6.4 Modes

| Mode | World it uses | Time | Place | Can the user move bodies? |
|---|---|---|---|---|
| Explore | Real | Free | Free | No |
| Learn (lessons and Journeys) | Real, or the toy model when a step says so | Set by each step | Set by each step, free between steps where the step allows | Only where a step allows |
| Calculator | Real, pinned to the evening being calculated | **Locked** (section 3.1) | Free | No |
| Sandbox | Its own copy | Free | Free | Yes |
| Rambam | None. Its own diagrams, from `packages/calendar` and `packages/rambam-model`. No ephemeris and no modern data. | Its own whole number of days from the epoch (3 Nisan 4938). It neither reads nor moves the app clock. | Jerusalem, fixed (Kiddush HaChodesh 11:17) | No. Dragging a point chooses another evening; the figures are recomputed by `packages/calendar`. |

Sandbox has a permanent banner ("Mah Im — not the real sky") and a different background tint. Real data is never written to by any mode.

The Rambam mode draws in SVG and DOM under `apps/web/src/modes/rambam/`, is loaded on demand, and imports nothing from the 3D renderer except its own small scene for the spheres view. While it is open the universe's canvas is paused. Because it never touches the app clock, the Calculator's lock (section 3.1) is unaffected.

### 6.5 URL v2

A version 2 link is a version 1 link with more fields. **No version 1 field changes its name, its meaning or its default.**

| Field | Values | When absent | Since |
|---|---|---|---|
| `mode` | `explore`, `calculator`; later `sandbox`; `rambam` (Rambam section, 16 December 2026: its own fields `ru`, `rn`, `rs` below, specified in R2; they change no other field) | `explore` | v1 |
| `jd` | Julian Date, inside the clock's range | Now | v1 |
| `focus` | An object id (below). Version 1 knew ten. | `Earth` | v1 |
| `dist` | Metres from the focus | The default distance of that focus (`DEFAULT_DISTANCE`) | v1 |
| `lang` | `he`, `en` | As today | v1 |
| `hd` | Hebrew date `y-m-d` for the Calculator | None | v1 (Phase 2) |
| `v` | `2` | The link is version 1 | v2 |
| `ctl` | `orbit`, `stand`, `fly` | `orbit` | v2 |
| `az`, `el` | Orbit angles, radians | −1.2 and 0.35, the values version 1 always opened with | v2 |
| `site` | `lat,lon` in degrees, on the body named by `focus` | Required for `stand` | v2 |
| `look` | `azimuth,altitude` in degrees | `270,10` (west, just above the horizon) | v2 |
| `fov` | Field of view, degrees | 45 | v2 |
| `pos`, `q` | For `fly`: `frame:x,y,z` at full precision, and the orientation | Required for `fly` | v2 |
| `lt` | `1` for "as you would see it" | Off | v2 |
| `dy` | Deep time, years | 0 | v2 |
| `ov` | Overlay ids, comma-separated | The mode's defaults | v2 |
| `ru` | Rambam section only (`mode=rambam`): the unit, `a`–`g` (R2 builds `d`) | The section home | Rambam section, R2 |
| `rn` | Rambam section only: the section's day number N, whole days from the evening that begins 3 Nisan 4938, 0 to 2,000,000 | 100 (14 Tammuz 4938, the Rambam's example for the Sun) | Rambam section, R2 |
| `rs` | Rambam section only: the beat within the unit, 0 to 99 | 0 | Rambam section, R2 |

**Object ids** are stable names, never row numbers: the ten bodies of version 1 as they are (`Earth`, `Moon`, …); other Solar System bodies by name (`Phobos`, `Titan`, `Ceres`, `Voyager1`); stars by catalogue number (`HIP:71683`, `Gaia:<source id>`); galaxies by `PGC:<number>`; a free point as `@<frame>:<x>,<y>,<z>`.

**Rules.**

1. A link without `v` is parsed by today's `parseView`, unchanged. Then `observerFromV1(view)` builds the Observer: Orbit, body anchor `focus`, `dist`, azimuth −1.2, elevation 0.35, field of view 45°, light-time off.
2. A bad or out-of-range field falls back alone, as today. The rest of the link still works.
3. New fields of `View` are optional. The parser does not fill in defaults, so `parseView(serializeView(v))` still equals `v` and `url.test.ts` passes unchanged.
4. The writer always writes `mode`, `jd`, `focus`, `dist` and `lang` when the controller is Orbit, exactly as today, and adds `v=2` and the new fields after them.
5. In Calculator mode `jd`, `lt` and `dy` in a link are ignored, as `jd` already is: the lock decides.
6. **Rambam section (R2).** `ru`, `rn` and `rs` are read only when `mode=rambam` and written only in that mode, after every other field. Like the version 2 fields, each bad one falls back alone and none is filled in. They do not need `v=2`: they are the section's own and mean nothing to the universe. Every version 1 and version 2 test passes unchanged; `url.rambam.test.ts` adds the cases.

**Test: every version 1 link opens the same view.** A table of version 1 links (each of the ten bodies, with and without `dist`, in both modes, both languages, with and without `hd`, plus the malformed cases of `url.test.ts`) is run through the old rig and through the Observer. Position and orientation must be bit-identical. Before the old rig is deleted, its answers are saved to `apps/web/src/url.v1-golden.json`. From then on the Observer is tested against that file for good.

### 6.6 What the HUD needs, and the honesty tag

The HUD's design is in `docs/JOURNEYS.md`. The architecture owes it these values, published at most 10 times a second:

| Value | How it is computed |
|---|---|
| Where you are | From the anchor: the site's name, or "N km above X", or "N light-years from the Sun, toward <constellation>". Pure function `whereAmI(observer, jd)`. |
| Thread home | Section 6.3 |
| Scale | The power of ten of the distance to the anchor, in metres |
| What the eye is set for | Section 5.5 |
| Speed | For Fly: metres per second ÷ c |
| Honesty tag | Below |

**The honesty tag is computed, and the weakest thing on screen wins.** Each thing drawn carries its own tag. The HUD shows the lowest in this order: Real data, Real data (approximate), Model, Illustration. Tapping the tag lists what set it.

A surface map counts only once it has loaded and while its disc is at least `DISC_PX` wide; a map never drawn as a picture (the Earth's water mask, which only places the Sun's reflection) is not an item. The class of each map is in the data manifest (`tag`, `why`).

| Thing | Tag |
|---|---|
| Sun, Moon, planets, 1600–2200 | Real data |
| The same, elsewhere inside the clock's range | Real data, approximate |
| A star's place today; its brightness and colour from anywhere | Real data (no dust: SPEC-SKY decision S5) |
| A star's place under deep time, to ±100,000 years | Model |
| A moon from the fitted table, inside 1970–2050 | Model; five moons carry "place along the orbit is approximate" (SPEC-SKY 10.5) |
| A moon from the fitted table, outside 1970–2050 | Illustration |
| A brightness flagged `extrapolated` by `packages/sky` | Model |
| Light-time "as you would see it" | Same tag as the body |
| Atmosphere `scattering`; planetshine; eclipse shadows | Model |
| Atmosphere `gradient` or `rim`; ring transparency; how fast the eye adapts; anything enlarged | Illustration |
| A world's surface map (amendment, approved 16 December 2026, VISUAL-PLAN V-A2): a spacecraft mosaic | Real data |
| A surface map with gaps filled, a tint chosen by a person, or a real pattern of another date (Jupiter's clouds, Mercury) | Model |
| A surface or cloud deck made by an artist (Venus's clouds, Saturn, Uranus, Neptune, Saturn's ring strip); frozen Earth clouds | Illustration |
| The Milky Way model; the cosmic web between catalogued galaxies | Model |
| Flying faster than light | Illustration |
| The Rambam's computed positions | The Rambam's calculation (shown beside the others, never merged with them) |
| Rambam section: any figure from `packages/calendar`, and any arc drawn at exactly that figure | The Rambam's calculation; chip: chapter and halacha |
| Rambam section: a circle or point the Rambam names (the eccentric, the govah, the small sphere, the carrying circle, the inclined circle, head and tail), at sizes that reproduce his tables | Model; chip: the halacha that states it, the source of the size, and the tolerance of the fit |
| Rambam section: a mechanism he does not state (the moving centre and the far-side point behind the double elongation; the sphere's geometry behind chapter 17) | Model; chip: the Almagest or the commentary that states it, and "Not in the Rambam's text" |
| Rambam section: the Moon by the full classical construction on an evening outside the Rambam's window | Model; chip: "The Rambam gives no rule for this evening (15:2)" |
| Rambam section: any enlarged eccentricity, small sphere or tilt; shells with thickness; display radii; colours | Illustration; chip: "Drawn for clarity; not to scale" |

V2 (Q2): a lit surface's brightness (a sourced albedo, sunlight by distance, a published reflectance law, the phase gain) carries the tag of its body and its map; where `packages/sky` flags that brightness as extrapolated it is a Model (the row above, built in V2 for a world drawn as a point). The glare, bloom, the Sun's own drawing scale and the pointers are how a picture shows light too bright for the display, in the class of the tone curve, and are not items.

**The source chip (Rambam section).** The tag says how far a thing can be trusted. The chip says who states it. Every drawn item in the Rambam section carries both. A chip names a sefer only when `content/sources/` holds the passage, with its edition and page. Only authors who lived more than 100 years ago are named in the app (owner's rule, 16 December 2026). The weakest item on screen still sets the tag. The fits that back each Model chip, and their tolerances, are in SPEC-RAMBAM-MODEL section 10 and are tests.

## 7. Engine interfaces

### 7.1 `packages/time`

`jdFromCivil`, `civilFromJd`, `jdFromChalakim`, `chalakimFromJd`, `edayFromJd`, `formatHebrewNumber(5787) → תשפ"ז`, `formatMoladSign`. Pure functions. No change.

### 7.2 `packages/calendar`

Exactly the surface in SPEC-RAMBAM section 5. Its tests load `docs/reference/rambam-vectors.json` directly. Nobody may edit an expected value to make a test pass. **Frozen: no file in this package changes in U1–U4.**

### 7.3 `packages/ephemeris`

A thin wrapper over `astronomy-engine` so the rest of the app never calls the library directly. It answers **where things are and how they are turned**.

```ts
// version 1 — signatures unchanged, tests unchanged
bodyPosition(body, jd): Vec3                 // SOLAR frame, astronomical units
moonGeocentric(jd): Vec3                     // EARTH frame, kilometres
earthOrientation(jd): Quaternion             // Earth-fixed to J2000 ecliptic
observerPosition(jd, site): Vec3             // EARTH frame
eclipticOfDate(body, jd): { lon, lat }       // degrees; what the Rambam's numbers compare with
horizontal(body, jd, site): { alt, az }      // with standard refraction
sunset(jd, site): number;  moonset(jd, site): number
nextNewMoon(jd): number;   equinox(year, which): number
crescent(evening, site): CrescentReport      // elongation, altitude at sunset, lag, age, width, tilt of the horns, Yallop q
realFrameTree(site): FrameTree               // the spine; gains LOCAL

// version 2 — added
BODY_TABLE: Record<BodyId, { kind; parent: BodyId | null; radiusKm; source; accuracy }>
position(id: BodyId, jd): Position           // geometric; planets in SOLAR, moons in their planet's BODY frame
orientation(id: BodyId, jd): Quaternion      // body-fixed to J2000 ecliptic (section 4.6)
frameFor(target: BodyId | SiteRef): Frame    // the run-time frame to attach (section 4.1)
```

- `JERUSALEM = { lat: 31.778, lon: 35.2354, elevationM: 750 }`.
- Planets, the Sun, the Moon and Pluto come from `astronomy-engine`. Other moons come from `sky.moonPositionKm` (SPEC-SKY 10), except Jupiter's four large moons, which come from the library inside its range. Small bodies (U2) are two-body orbits from JPL elements at a stated epoch, tagged "Real data, approximate". Spacecraft are tables of positions from JPL Horizons, built by the data pipeline.
- Finding events (sunset, new moons, eclipses) stays here. Brightness, colour, light-time and shadow geometry are in `packages/sky`.

**Modern crescent test (Yallop, 1997).** At the "best time" (sunset plus four ninths of the gap to moonset): `q = (ARCV − (11.8371 − 6.3226 W + 0.7319 W² − 0.1018 W³)) / 10`, with ARCV the geocentric altitude difference in degrees and W the topocentric crescent width in arcminutes. Bands: A above +0.216 (easily seen), B above −0.014, C above −0.160, D above −0.232, E above −0.293, F below.

> The best-time rule was confirmed on 8 December 2026 in the paper's own words: T_b = (5 T_s + 4 T_m) / 9 = T_s + 4/9 of the lag. The polynomial's constants and the band limits are still from memory: the copy of the paper that could be read has garbled digits. Before coding, check every number against HM Nautical Almanac Office Technical Note 69 and record the check in STATUS.md. If any differ, the paper wins.

### 7.4 `packages/frames`

`Vec3` and `Quaternion` in 64-bit, the frame tree of section 4.1, `relative()`, and `toLayer(position, camera, layer) → Float32` for drawing. Version 2 adds `attach`, `detach`, `hold`, `has` and `version` (section 4.7). Nothing that exists is changed.

### 7.5 `packages/physics`

- **Toy model (ships in Phase 6).** A Sun–Earth–Moon system on simple orbits with editable parameters: axial tilt, year length, month length (or Moon distance, linked by Kepler's third law), tilt of the Moon's orbit. Deterministic and instant.
- **Calendar lab.** Pure functions: given a year length and a month length, return the drift per year, the continued-fraction leap cycles (2, 3, 8, 11, 19, 334 years for the real values) with the error of each, and the date of a spring festival over N years under a chosen leap pattern.
- **N-body (stretch).** Leapfrog integrator in a Web Worker, units of AU, days and solar masses, `G = 2.959122082855911e-4`. Up to about 20 bodies. An energy-drift test guards it. It has no link to the calendar engines.
- **"A calendar anywhere" uses the calendar lab.** `packages/sky` gives each world's month (`synodicPeriod`, SPEC-SKY 11) and the body table gives its year. The app hands the two numbers to the calendar lab. `packages/sky` does not import `packages/physics`: where SPEC-SKY section 11 says sky "calls" the continued-fraction code, read "the app passes sky's numbers to it". The calendar lab's answer for the Earth must equal vector CYC-02 of `sky-vectors.json`.

### 7.6 `packages/lessons`

```ts
type Lesson = { id: string; number: number; titleKey: string; minutes: number; steps: Step[]; kind?: "lesson" | "journey" };

type Step = {
  id: string;
  say: string;                    // i18n key; narration of at most 45 words per language
  sources?: SourceRef[];          // e.g. { work: "Rambam, Kiddush HaChodesh", ref: "6:3" }
  time?: TimeCue;                 // set a Hebrew or civil date, an instant such as "sunset+20m", a rate, a stop condition
  observer?: ObserverCue;         // where to be and how: anchor, controller, distance or look direction, field of view, light-time, duration
  camera?: CameraCue;             // version 1 form: focus, distance or layer, angles, duration. Still read; it means an Orbit cue.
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

- **A Journey is a lesson with `kind: "journey"`.** Same schema, same player, same checks. A Journey may use `deepTime` in its `TimeCue`; a lesson about the calendar may not.
- A `check` may call `calendar.*`, `ephemeris.*`, `sky.*`, `physics.*`, `time.*` and `catalog.*`. The table from names to functions lives in the check runner, outside `packages/lessons`, so the package's imports do not grow.
- A step that names a frame, a body or a star holds it for the whole lesson (section 4.7), so nothing a lesson needs can be unloaded under it.

### 7.7 `packages/sky`

The surface of SPEC-SKY section 12. Its tests load `docs/reference/sky-vectors.json` directly: 108 vectors, each with its own tolerance. The rule of the calendar applies here too: nobody may edit an expected value to make a test pass. Stop and flag it in STATUS.md.

### 7.8 `packages/catalog`

```ts
decodeTile(bytes: ArrayBuffer): StarTile                                  // typed arrays, no copying
wanted(index: TileIndex, observerPc: Vec3, limitMag: number): TileKey[]   // which tiles this view needs (section 9.2)
nearest(tiles: StarTile[], observerPc: Vec3, n: number): StarRef[]        // the stars to take out of the tiles (section 4.2)
find(index: NameIndex, text: string): ObjectId[]                          // search by name or catalogue number
```

No fetch, no cache, no DOM. Those are in `apps/web/src/data/`.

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

**What version 2 adds, and what it does not.**

- The Calculator is the Observer in Calculator mode with the clock locked (section 3.1). Its numbers, its steps and its end-to-end tests are unchanged.
- The geocentric view is now simply a body anchor on the Earth with trails on (section 6.3). "Same motion, other eyes" in UNIVERSE-PLAN is this switch, offered everywhere.
- Light-time and deep time are off whenever the Rambam's quantities are on screen.
- **Rambam section.** The Calculator and the Rambam section link to each other for the same evening and share no screen. The Calculator compares the Rambam's result with the measured sky; the Rambam section shows his calculation in his own frame, with no modern data. The Calculator's numbers, steps, lock and tests are unchanged.

## 9. Data and licences

Rows from version 1 were checked on 7 December 2026 unless marked. Rows marked "new" were added on 8 December 2026; what was and was not checked for them is stated.

| Asset | Source | Licence | What that requires |
|---|---|---|---|
| Sun, Moon, planets, Pluto, rotation of worlds | `astronomy-engine` 2.1.19 | MIT | Keep the notice |
| Stars | HYG database. Version 1 named v4.2, about 120,000 stars. The file read for this design was v4.1: 119,625 stars besides the Sun, of which 10,225 have no measured distance. | CC BY-SA 4.0 | Credit, and share our processed star files under the same licence. Pin one version at build time. |
| Stars within 100 parsecs (new) | Gaia Catalogue of Nearby Stars, 331,312 objects (count from UNIVERSE-PLAN, not re-checked) | **Open question.** UNIVERSE-PLAN section 7 found two different statements of the terms. | Decide before U3 (section 14) |
| Moons of other planets (new) | Fitted here to JPL Horizons (SPEC-SKY 10, `docs/reference/sky_fit_moons.py`) | Ours; Horizons data is from NASA/JPL | Credit JPL Horizons |
| Small bodies, spacecraft paths (new) | JPL Small-Body Database, JPL Horizons | NASA/JPL (terms to record at build) | Credit |
| Exoplanet systems (new) | NASA Exoplanet Archive | To record at build | Credit. Orbits are data; every picture of such a planet is Illustration. |
| Galaxies | Cosmicflows-4 (55,877 distances) and the 2MASS Redshift Survey (43,533 galaxies with redshifts). Counts from UNIVERSE-PLAN and version 1. | Public catalogs | Cite Tully et al. 2023 and Huchra et al. 2012 |
| Nearby galaxies | Hand-made table of about 80, with measured distances | Ours | Cite the sources in the file |
| Planet textures (V0, read 16 Dec 2026) | Solar System Scope: Mercury, Venus's clouds, Saturn and its rings, Uranus, Neptune, the Earth's water mask | CC BY 4.0 (stated on its texture page) | Credit, and say the files were resized and converted. Its own page marks some maps as fictional; none of those is used |
| Earth, Moon, Mars, Jupiter textures (V0, read 16 Dec 2026) | NASA Blue Marble Next Generation (July 2004) and Black Marble 2016; NASA SVS CGI Moon Kit (ID 4720); USGS Astrogeology Viking colour mosaic of Mars; Cassini map of Jupiter (PIA07782) | Public domain: the SVS help page and the USGS record say so; NASA images are not subject to copyright in the United States | Credit as each source asks. No NASA insignia; no endorsement implied |
| Milky Way glow on the sky | NASA SVS Deep Star Maps | Public domain (to confirm) | Credit |
| Constellation lines | `d3-celestial` 0.7.35 data | BSD-3-Clause | Keep the notice |
| Place names on other worlds (new) | IAU Gazetteer of Planetary Nomenclature | To record at build | Credit |
| Calendar cross-check | `@hebcal/core` 6.17.1 | GPL-2.0 | **Tests only. Never in the app bundle.** |
| Precession coefficients (new) | ERFA (`ltpecl.c`, `ltpequ.c`), copied by script into SPEC-SKY's reference | BSD-3-Clause (to confirm) | Keep the notice |
| Rambam, Hebrew | A public-domain Hebrew edition | Public domain | Record the edition |
| Rambam, Hebrew, as held in `content/sources/` (Rambam section, 16 December 2026) | The Hebrew Wikisource transcription, from the Sefaria export (its version field reads `CC-BY-SA`, no version given; Wikisource's current terms are CC BY-SA 4.0). The Rambam's words are public domain; the transcription is credited and shared alike | CC BY-SA | Credit Wikisource on the attribution page (manifest entry added with the mode, R2); proofread against the Warsaw–Vilna print before a passage ships |
| Rambam, English | Written for this project | Ours | Do not copy the Touger translation: it is CC BY-NC, with commercial use needing the publisher's permission |
| Fonts | Frank Ruhl Libre, Heebo | Open Font License | Self-host |

An attribution page in the app lists all of these. It is generated from one manifest file so it cannot go stale.

### 9.1 Pipeline

`data/build/*.ts` scripts download each source at a pinned version, check its hash, and write compact binary files plus `manifest.json` (counts, source, licence, hash) into `apps/web/public/data/`. Raw downloads are not committed. Built files are.

- **Galaxies:** distance from Cosmicflows-4 where it has one; otherwise from redshift with a Hubble constant of 70; except the nearby table. Four floats each. Loaded whole. The catalog has an empty band where the Milky Way blocks the view. Leave it empty and label it. That gap is a lesson in itself.
- **Milky Way:** a seeded procedural model (bar, bulge, four arms, Sun 8.2 kiloparsecs from the centre). Labelled "model".

### 9.2 Star tiles

- **One star is eight 32-bit floats**, as in version 1: position in parsecs, velocity in parsecs per year, absolute magnitude, colour index. Position is relative to the centre of the star's tile, in J2000 ecliptic axes.
- **The home file**, `stars/home.bin`: the stars of magnitude 6.5 or brighter as seen from the Sun, brightest first. In HYG v4.1 that is 8,920 stars, 285 KB. It is the first thing drawn and the only star file Phase 3 needs. This is version 1's "load only the first part".
- **The octree.** The root is a cube 2,048 parsecs wide, centred on the Sun. Each node keeps the stars of its cube that are **brightest in themselves** (smallest absolute magnitude), up to a set capacity, and passes the rest to its eight children. `stars/index.json` lists every node: its key, its count, its brightest and faintest absolute magnitude, its size and hash.
- **Which tiles a view needs.** A node is wanted if its brightest star could reach the limiting magnitude from the nearest point of its cube: `brightest + 5·log10(d / 10 pc) ≤ limit`. A node that contains the observer is always wanted. If a node is not wanted, none of its children is, because they hold fainter stars inside the same cube.
- **Measured on HYG v4.1** (109,400 stars with distances): with a capacity of 1,024 the tree has 328 tiles; the naked-eye sky from the Sun needs 73 of them (1.95 MB); from 100 parsecs away, 61. With a capacity of 4,096 it has 129 tiles and the same view needs 32 (3.47 MB). In all eighteen trial views the rule returned exactly the stars a brute-force search found. Capacity is a build setting; start at 1,024.
- **Stars with no measured distance** (10,225 in HYG v4.1; 206 of them brighter than 6.5) are kept as directions only. They are drawn while the observer is within 1 parsec of the Sun and fade out by 10 parsecs. The HUD then says how many stars are hidden because nobody knows where they are.
- **Names and catalogue numbers** are in separate files, loaded when a star is picked or searched for.
- **Loading** (`apps/web/src/data/`): at most 4 requests at once, most-needed tile first, decoded in a Web Worker, kept within the memory budget of section 11, least-recently-wanted tile dropped first. The home file shows until the tiles for the present place have arrived, so the sky is never empty.
- **Duplicates.** A star in both HYG and the Gaia catalogue must be kept once. The build matches them by catalogue number and reports how many it merged.

## 10. Language and text

- `i18next`. Hebrew and English ship together. Every string is a key. `dir="rtl"` on the root element in Hebrew, and CSS uses logical properties (`margin-inline-start`) throughout.
- Hebrew terms appear in Hebrew letters in both languages. English adds a transliteration the first time in each lesson.
- Numbers use Western digits in both languages. Hebrew dates and molad values can also be shown in Hebrew letters (5787 → תשפ"ז, 15 → ט"ו).
- Labels in the 3D scene are DOM elements positioned over the canvas, so Hebrew renders correctly and stays sharp.
- Divine names are not written out in interface text. Verses are quoted with ה׳.
- Every calendar number on screen has a source one tap away: the Rambam's chapter and halacha, the Gemara, or "modern ephemeris".

- **New in version 2.** Place descriptions ("N light-years from the Sun, toward Draco") are built from i18n templates with numbers passed in, never by joining strings. Names of worlds, moons, stars and constellations are i18n keys with a Hebrew and an English form. A star with no name shows its catalogue number in both languages.

## 11. Performance budgets

The app picks a tier in its first two seconds and lets the user override it. The first six rows are version 1's and are unchanged.

| | Low (older phone) | Mid (recent phone) | High (laptop) |
|---|---|---|---|
| Stars drawn at once | 20,000 | 60,000 | 120,000 |
| Milky Way particles | 30,000 | 100,000 | 250,000 |
| Galaxies | 10,000 | 43,533 | 43,533 (all of both catalogues once Cosmicflows-4 is in) |
| Texture size | 1k | 2k | 4k |
| Pixel ratio cap | 1.25 | 1.5 | 2 |
| Target frame rate | 30 | 45 | 60 |
| Scene buffer | 8-bit canvas | Half-float | Half-float, 4× multisampled |
| Bloom levels | 0 | 3 | 5 |
| Atmosphere | `gradient`, `rim` | `scattering`, coarse | `scattering`, fine |
| Star tiles in memory | 8 MB | 16 MB | 32 MB |
| Small bodies drawn | 0 | 2,000 | 20,000 |
| Faintest star, dark-adapted, 45° view | 6.5 | 6.5 | 6.5 (deeper only through the telescope) |

Also, for every tier:

| Budget | Limit |
|---|---|
| First view of the sky | Within 4 seconds on a mid phone on 4G (version 1). Star data for it: the home file only, 285 KB. |
| 3D code | Loads after the first paint (version 1) |
| Draw calls | At most 150 (version 1). All star tiles are one call. |
| Scene passes per frame (layers × depth bands) | At most 8 |
| Memory on a phone | Under 350 MB (version 1) |
| Engine work per frame on a mid phone | At most 4 ms |
| A tap, from touch to menu | At most 100 ms, of which picking at most 8 ms |
| A flight | At most 6 seconds (version 1) |
| Exposure settling after a change | At most 3 seconds, then drawing stops |
| Run-time frames | At most 64 |
| Tile requests in flight | At most 4 |
| Store updates | At most 10 a second, always |

## 12. Testing and gates

### 12.1 Tests

| Kind | What it proves | Runs |
|---|---|---|
| Golden vectors | `calendar` matches every value in `rambam-vectors.json` | Every commit |
| Cross-check | Rosh Hashanah and month lengths match `@hebcal/core` for years 1–6000 | Every commit |
| Ephemeris sanity | Known events: March equinox 2027 at 20:25 UT on the 20th, new moons, the 8 April 2024 eclipse | Every commit |
| Bridge | Rambam and modern positions stay within the bounds of section 8 | Every commit |
| Frames | Round trips are exact; the Moon's position relative to a camera on the ground is good to a metre | Every commit |
| Lesson facts | Every `check` in every lesson and every Journey | Every commit |
| Lesson shape | Schema, both languages complete, narration length | Every commit |
| End to end (Playwright) | Calculator shows 11°11′ for 2 Iyar 4938; language switch flips direction; Lesson 1 can be completed by taps alone | Every pull request |
| Pictures | Fixed-date screenshots match within tolerance | Every pull request |
| **Sky vectors (new)** | `sky` matches every value in `sky-vectors.json` | Every commit, from U2 |
| **Frames at run time (new)** | T-F2 to T-F7 of section 4.8 | Every commit, from U1 |
| **Observer parity (new)** | Section 12.3, rule 3 | Every commit, from U1 |
| **Version 1 links (new)** | Section 6.5 | Every commit, from U1 |
| **Clock lock (new)** | Section 3.1 | Every commit, from U1 |
| **Depth bands (new)** | Every item of a layer lies inside exactly one band; bands do not overlap; the Sun is inside a band with the observer 800 km above Mars | Every commit, from U1 |
| **Picking (new)** | The table of section 4.9 | Every commit, from U1 |
| **Tiles (new)** | Encode and decode round trip; for random views, `wanted()` loads every star a brute-force search finds | Every commit, from U3 |
| **Exposure (new)** | The three scenes of section 5.5; monotone; continuous | Every commit, from U2 |
| **Guard (new)** | Section 12.3, rules 1 and 2 | Every pull request, from U1 |

### 12.2 Working agreement

Opus builds each phase on a branch named `phase-N` or `uN` and opens a pull request. Vercel gives each pull request a preview link. The Fable audit reviews the pull request against the specs. The owner merges. `main` is always deployable.

### 12.3 Migration rules that protect Phases 1–2

These are binding from the first commit of U1.

1. **No test is deleted or loosened.** On every `u*` and `phase-*` branch a CI job compares the test suite with `main`: every test title on `main` must still exist, and no `expect` line inside an existing test may change or disappear. A test file may move with the code it tests. New tests are welcome.
2. **The calendar is frozen.** The same job fails if any file under `packages/calendar/`, `docs/SPEC-RAMBAM.md`, `docs/reference/rambam_ref.py` or `docs/reference/rambam-vectors.json` differs from `main`. A CODEOWNERS entry requires the owner's review for those paths.
3. **The Observer arrives behind a switch.** `settings.observer` is `"rig"` (the default until the U1 gate) or `"observer"`. Both run from the same inputs. A parity suite compares them: for each of the ten bodies, at three distances and three dates, with the default angles and after a fixed list of drags and zooms, the camera position and direction must be bit-identical. For flights, the end state must be identical; the path is allowed to differ, because the old path is the bug (M3).
4. **The whole end-to-end suite runs twice**, once with each switch value, on every pull request of U1. Both must pass. `app.spec.ts` may gain tests. Its existing tests are not edited.
5. **The Calculator is touched in one place.** `CalculatorPanel.tsx` changes only where it writes the clock: `pinClock` calls `lockClock`. `pin.ts`, `model.ts`, `format.ts` and their tests do not change. The tests "the Calculator shows 11°11′ for 2 Iyar 4938", "F1", and both "F3" tests pass unedited with both switch values.
6. **Pictures.** Any screenshot baselines that exist must match with the Observer on, before any HDR code is merged. When U2 turns HDR on, pictures change by design: the baselines are re-recorded in a commit that changes nothing else, and the owner looks at them.
7. **The old rig is removed last, in its own commit**, and only when all of these are true: the parity suite is green; both end-to-end runs are green in CI; `url.v1-golden.json` has been recorded from the old rig and committed; the Fable gate audit has read the branch. After removal, parity is tested against the golden file.
8. **Pure functions survive.** `cameraOffset`, `zoom`, `clampDistance`, `flyDuration`, `depthRange`, `earthMoonWeight`, `enlargement` and `sunEnlargement` stay, with `camera.test.ts`. "The old rig" means the `Rig` and `Flight` types, `cameraPosition()` and `flyTo()` in `world.ts`, and the direct writes to `world.rig` in `controls.ts` and `Sky.tsx`.
9. **Branch from the merged Phase 2.** U1 changes files the Calculator depends on (`url.ts`, `ClockPanel.tsx`, `CalculatorPanel.tsx`, `Sky.tsx`). It branches from `main` at or after `a3021a5`, where pull request 2 is merged.
10. **Stop at the gate.** Each U phase ends as each numbered phase does: a pull request, a report in STATUS.md, and an audit before the next begins.

### 12.4 How M2, M3 and M4 are resolved

| Flag | What is wrong today | What resolves it | The test that proves it |
|---|---|---|---|
| **M2** Bodies vanish beyond the far plane | `depthRange` sets far = near × 100,000, and a far plane clips even with depth testing off (`camera.ts`, `SolarLayer.ts`) | Depth bands (section 4.3). The far plane of a band always covers its farthest item, and a layer may have more than one band. | Unit: with the observer 800 km above Mars, the Sun, Saturn, Uranus and Neptune each lie inside a band. With the observer at Mercury's distance from the Sun, so do the outer planets. Picture: the Sun is on screen in a close view of Mars. |
| **M3** `flyTo` during a flight jumps back | A flight stores the body it left (`from: rig.focus`), and the focus only changes at the end (`world.ts`) | A flight starts from the current pose (section 4.4). There is no "body it left". | Unit: start A→B; at half-way start →C. The first position of the second flight equals the last of the first to within 10⁻⁹ of the distance to the nearest body. |
| **M4** The store is written every frame while paused | `Sky.tsx` publishes when `!world.clock.playing` | One publisher with one rule: at most 10 times a second, plus once when motion stops (sections 3 and 6.2) | Unit: 600 frames at 16 ms while paused and dragging give at most 97 store writes. With nothing changing, none. |

The three flags are fixed in U1 and nowhere else. No patch to the old rig is needed, and none should be made: it would be thrown away.

### 12.5 The order of work, and "U1 before Phase 3"

UNIVERSE-PLAN's order is kept: **U1, Phase 3, U2, U3, U4**, with Phase 4 beside U2–U4, then Phases 6 and 7.

**Why U1 comes before Phase 3.** Phase 3 needs a first-person camera on the ground. The old rig cannot do that: it only orbits. So Phase 3 must build a new camera whichever comes first. Building it inside the old rig and replacing it one phase later is paying twice. Phase 3 also needs the lesson player's camera cues, and the far-plane fix: from the ground the nearest thing is a metre away and the Moon is 384,000 km away.

**The condition.** U1 stays small (section 1.2, rows 1 and 2). It adds no new picture to the app. Its gate is "everything that worked still works, and M2–M4 are gone". If U1 is not at its gate after a span of work the owner sets in advance, the owner is told, and can choose to ship Phase 3 on a minimal Stand controller and finish U1 after it. That choice costs rework but protects the first public release.

**What each phase must hand over:**

| Phase | Done when |
|---|---|
| 1 Foundation | Monorepo, lint rules of section 2, `time`, `frames`, `ephemeris` wrapper, layers 2–3 drawing real positions, clock controls, a live link. **Done, merged.** |
| 2 Calendar core | `calendar` passes every vector and the cross-check; Calculator shows each step of the spec; Fable audit clean. **Done, merged (pull request 2), with flags F4–F9 open.** |
| **U1 Observer core** | List below |
| 3 Moon and sky | Layer 1 ground view built as "Stand in Jerusalem"; crescent drawn from real geometry; `gradient` sky with refraction; the home star file; bridge test; lesson player with `ObserverCue`; Prologue and Lessons 1–3 in both languages; Fable audit clean; **first public release** |
| 4 Lessons and Journeys | Lessons 4–10; Journeys as their phases ship; halachic review of lesson text done |
| **U2 The Solar System, alive** | List below |
| **U3 The stars** | List below |
| **U4 Galaxy and beyond** | List below |
| 5 Universe | Replaced by U3 and U4 |
| 6 Sandbox | Toy model, calendar lab, six presets, on the Observer; N-body if time allows |
| 7 Polish | Budgets of section 11 met on a real phone; accessibility pass; final audit |

**U1 hands over:**

1. `FrameTree.attach`, `detach`, `hold`; LOCAL in the spine; tests T-F1 to T-F7 green.
2. The Observer with the Orbit, Stand (Earth sites) and Flight controllers, as pure tested functions.
3. The parity suite green; the end-to-end suite green with both switch values; the golden file recorded; the old rig removed in the last commit.
4. Depth bands; the M2 tests.
5. Flights from the current pose, along an arc; the M3 test.
6. One store publisher; the M4 test.
7. The clock gate and lock; the Calculator calling `lockClock`; the lock's property test; the F3 tests unedited and green.
8. URL v2; the version 1 link test.
9. Picking for bodies and empty space; a first tap menu (Fly to, Orbit, Look from here).
10. HUD values of section 6.6 for what exists: where you are, the thread home, the computed honesty tag.
11. `ARROWS` rows for `sky` and `catalog`, with lint tests.
12. The CI guard of rules 1 and 2.
13. STATUS.md at the gate: what was built, the M2–M4 evidence, anything in this file that turned out wrong.

Not in U1: Fly, sites on other worlds, moons, HDR, tiles, light-time.

**U2 hands over:**

1. `packages/sky` with the vector groups `constants`, `bodies`, `planets`, `light_time`, `eclipses`, `moons` and `cycles` passing.
2. The body table: the moons of SPEC-SKY section 10 with their accuracy flags; dwarf planets; small bodies; at least one spacecraft path.
3. `orientation()` and `SITE` frames for every world that has a rotation model; Land and Stand on them; the globe inset; "follow the sunrise line".
4. The Fly controller with its speed readout.
5. The half-float scene buffer, bloom, tone mapping, computed adaptation; the three scenes of section 5.5; the low-tier path with the same shaders.
6. `scattering` for the Earth; `rim` elsewhere until parameters are sourced.
7. Eclipse shadows and planetshine; rings; the two eclipse picture tests.
8. Light-time mode.
9. The instruments of section 6.3.
10. "A calendar anywhere" (JOURNEYS section 5), every number a check.
11. The Journeys "Ride a beam of light", "The molad seen from the Moon" and "Grand tour of the planets".
12. Re-recorded picture baselines, in their own commit.

**U3 hands over:**

1. `packages/sky` complete: all 108 vectors passing.
2. `packages/catalog`; the build pipeline for HYG and the Gaia nearby catalogue; tiles, index, names; duplicates merged and counted; licences recorded in the manifest.
3. The tile loader, the 32 nearest stars placed on the CPU, `SYS` frames, tests T-F4 and T-F5 exercised with real stars.
4. The Stars layer from any point; picking stars; the star card.
5. Deep time: proper motion and precession; constellation lines that bend with their stars.
6. Exoplanet systems, with the tag rules of section 9.
7. The Journeys "The Sun as a star" and "Orion falls apart".
8. The star-radius rule added to SPEC-SKY with vectors (section 14, question 10) before any star is drawn as a sphere.

**U4 hands over:**

1. The Galaxy layer: the Milky Way model from inside and outside; the Sun's path round the Galaxy as a Model under deep time.
2. The Local Group table; both galaxy catalogues; the zone of avoidance left empty and labelled.
3. The cosmic layer; the scale ladder complete from a person to the observable universe.
4. One unbroken flight from the Jerusalem hilltop to the cosmic web and back, at the frame rate of section 11 (version 1's Phase 5 gate).
5. The Journeys "Inside the Milky Way" and "Where the galaxies hide".
6. The attribution page complete.

## 13. Repository layout

```
kiddush-hachodesh-universe/
  apps/web/
    src/world/           clock (with its gate), observer, controllers, frame manager, position cache
    src/render/          layers, depth bands, exposure, atmosphere, materials (the only GLSL)
    src/data/            tile loader, caches
    src/overlays/        one folder per overlay id (instruments included)
    src/modes/           explore, learn, calculator, sandbox, rambam (Rambam section)
    src/ui/              panels, HUD, tap menu, controls, i18n setup
    public/data/         built catalogs, star tiles, manifest.json
  packages/time/
  packages/calendar/     frozen
  packages/ephemeris/
  packages/frames/
  packages/sky/          new, U2
  packages/catalog/      new, U3
  packages/physics/
  packages/lessons/
  packages/rambam-model/ new, Rambam section (SPEC-RAMBAM-MODEL)
  content/lessons/NN-slug/     lesson.ts, he.json, en.json
  content/journeys/NN-slug/    journey.ts, he.json, en.json
  content/sources/       the Rambam's Hebrew and the commentary passages, with edition and licence (Rambam section)
  data/build/            catalog and tile build scripts
  docs/                  PLAN, UNIVERSE-PLAN, SPEC-RAMBAM, SPEC-SKY, ARCHITECTURE, STORYBOARDS, JOURNEYS, STATUS
  docs/reference/        rambam_ref.py, rambam-vectors.json, sky_ref.py, sky_fit_moons.py, sky-vectors.json, rambam_model_ref.py, rambam-model-vectors.json
  CLAUDE.md
```

Tooling: pnpm 10 workspaces, Node 22, Vitest, Playwright, ESLint with import-boundary rules, GitHub Actions, Vercel.

## 14. Open technical questions

From version 1:

1. Confirm the Yallop polynomial and band limits against the paper (section 7.3). The best-time rule is confirmed.
2. Confirm the two NASA image sources are public domain and record their credit lines.
3. *Chosen 16 December 2026, not yet closed.* The edition of record is to be the Warsaw–Vilna printed Mishneh Torah (decision R4 of RAMBAM-SECTION-PLAN). The volume and year are not yet identified and no scan has been compared; the working text is the Wikisource transcription (`docs/R0-SOURCES-REPORT.md`). Closed when the quoted passages are proofread against a named print.
4. The molad's meridian: keep the Jerusalem mean-time convention of section 3, or follow the reviewer's ruling.
5. Whether the public site should be closed on Shabbat and Yom Tov. This is the owner's decision, and it affects hosting.

New in version 2:

6. **The Gaia licence.** May the Gaia nearby-star catalogue be used if the project is ever sold or licensed to schools? UNIVERSE-PLAN section 7 found two statements of the terms. Decide before U3. If the answer is no, U3 ships on HYG alone and loses only the faint stars within 100 parsecs.
7. **Atmosphere parameters** for Mars, Venus and Titan need a source each. None was read for this file.
8. **Albedos of the moons** (SPEC-SKY section 15, item 10). Without them a moon's brightness from far away cannot be tagged better than Illustration.
9. **Which moons do not keep one face to their planet.** Section 4.6 assumes they all do. From memory, Hyperion tumbles and Phoebe, Nereid and Himalia do not. Confirm, and list them in the body table.
10. **How big a star is.** The star card and layer 3 at another star need a radius. It follows from luminosity and temperature, but that needs a correction from visual to total brightness that SPEC-SKY version 1 does not define. Add it to SPEC-SKY, with vectors, before U3 draws a star as a sphere.
11. **Float buffers on phones.** Whether half-float targets, with and without multisampling, work on the phones we care about must be measured on real devices in U2. The low tier exists so the answer cannot block a release.
12. **`postprocessing` and three.** Its version range stops below three 0.188. If three must be upgraded first, bloom and tone mapping are about 200 lines to write by hand.
13. **The wording of CLAUDE.md.** It says "one render pass per scale layer". Section 4.3 now allows a layer more than one depth band. It also lists the documents to read first without SPEC-SKY, JOURNEYS or UNIVERSE-PLAN. Both are the owner's to change; this session may not edit that file.
14. **The flight curve.** Section 4.4 fixes the rule (rise, travel, descend, from the current pose). The exact curve is left to U1. van Wijk and Nuij (2003) describe a well-known one; it was not read for this file.
15. **Catalogue counts** for Cosmicflows-4 and the Gaia nearby catalogue are quoted from UNIVERSE-PLAN and were not re-checked.
16. **Mimas.** Its fitted place is off by up to 83° (SPEC-SKY 10.4). One extra periodic term would fix it. Do that in U2 or keep the flag.

## Sources

- [three.js manual, WebGPURenderer](https://threejs.org/manual/en/webgpurenderer)
- [React Three Fiber 10 beta release notes](https://newreleases.io/project/npm/@react-three/fiber/release/10.0.0-beta.1)
- [three.js forum, renderer performance threads](https://discourse.threejs.org/tag/webgpu-renderer/1686)
- [Astronomy Engine](https://github.com/cosinekitty/astronomy) — `RotationAxis` read in the source for the list of bodies it supports
- [HYG database](https://www.astronexus.com/hyg/964) — v4.1 file read and counted on 8 December 2026
- [2MASS Redshift Survey catalog, HEASARC](https://heasarc.gsfc.nasa.gov/W3Browse/all/twomassrsc.html)
- [Solar System Scope textures, licence note](https://doc.qt.io/qt-6/qt3d-attribution-solar-system-scope.html)
- [@hebcal/core on npm](https://npmjs.com/package/@hebcal/core)
- [Sefaria export, Touger translation licence field](https://huggingface.co/Sefaria/database_export/commit/50f80705fa1e3a6c8c28f156b72b6b27f1bdb28c.diff)
- [Yallop, NAO Technical Note 69](https://webspace.science.uu.nl/%7Egent0113/islam/downloads/naotn_69.pdf)
- [NSSDC Mars fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) — radius and day length for the terminator speed in section 1.2
- Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique" (2020) — named as the method for section 5.6; not re-read for this file
- `docs/SPEC-SKY.md` and `docs/reference/sky-vectors.json` — every brightness, light-time and shadow number quoted here
- `docs/UNIVERSE-PLAN.md` — the plan this version makes binding
- Code read on 8 December 2026, on `main` at `a3021a5` (the same code as `phase-2` at `db300d7`, merged that day): `packages/frames`, `packages/ephemeris`, `apps/web/src/world`, `apps/web/src/render`, `apps/web/src/url.ts`, `apps/web/src/modes/calculator`, `apps/web/src/ui/ClockPanel.tsx`, `apps/web/e2e/app.spec.ts`, `docs/STATUS.md`
- Package versions and licences: npm registry, read 7 and 8 December 2026. Step sizes of 64-bit numbers, tile sizes and star counts: computed for this file.
