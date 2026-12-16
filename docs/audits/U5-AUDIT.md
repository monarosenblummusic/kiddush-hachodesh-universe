# U5 audit: small worlds and cards (PR 17)

Auditor: Fable. Date: 16 December 2026. Head audited: `ddb35bd` on `claude/project-thread-q9gezk`, against `origin/main`.
The audit changed no code, test, string or data file. Probe scripts and pictures are in `/tmp/probe` (not in the repository).

## Verdict: NO-GO as it stands. Three blockers.

The data work is sound. Every NSSDC number on the planet card matches the fact sheets as they read today, the fourteen
comets' elements match JPL, the comet solver holds through e = 1 for every comet in the table, and every number Journey 8
states came out the same in my own calculations. Nothing frozen was touched and no test was loosened.

What holds the merge is on the screen, not in the numbers: small bodies vanish outside the planets' depth range, the
comet card states a wrong month for three comets' next return, and Journey 8's Trojan beat describes two swarms and
Jupiter that the picture does not show. Each has a small fix.

## Blockers

**B1. Small bodies are cut off by the Solar layer's depth bands: part of the Kuiper belt vanishes with the viewing angle, labels point at nothing, and "Fly to" an asteroid arrives at empty sky.**

- `apps/web/src/render/layers/belt.ts:59-62` and `render/layers/comets.ts:150-160` turn the depth test off, but the
  points and comet lines are still drawn inside each band's near and far planes (`render/Sky.tsx:501-515`). The bands
  cover the bodies and `orbitSpan`, which reaches 30.4 AU round the Sun (`world/solar.ts:100-111`). The file holds
  bodies to 96 AU (Eris) and beyond; comet orbit lines reach 40 AU (`world/comets.ts:62`).
- Seen, high tier, 1280 × 800, belt on, 16 December 2026. I sampled the picture at each label's anchor:
  - from 200 AU nearly in the plane (`focus=Sun&dist=3e13&el=0.08`): at `az=3.14` Makemake, Haumea and Sedna have a
    label and no dot (pixels 0,0,0); at `az=0` Makemake and Gonggong; at `az=4.2` Haumea. From above, all have dots.
  - from 40 AU (`dist=6e12&el=0.2`): Quaoar, Gonggong and Eris have no dot at some bearings.
  - the edge-on view shows the Kuiper belt as two lobes with an empty middle, where a ring seen edge-on is a band.
- Fly to: tap Pallas, Fly to. The eye stops 1,000 km from it (`world/menu.ts:91-99`), the label sits mid-screen, and no
  point is drawn there (the point is nearer than the nearest band). Pallas is 513 km across and would fill a third of
  the view from there; the plan's "near points are promoted to meshes" was not built and is not among the flags.
- To fix: since these points and lines do not use depth, draw them in a pass of their own with a near and far plane
  that cannot cut them (or widen the span while they are on). For Fly to, stop at a distance where a point is honest,
  or draw the named bodies as discs. Add a picture test: a dot under each label from an in-plane view, and after Fly to.

**B2. The comet card's "Next time closest to the Sun" is the wrong month for three of the seven comets that show one.**

- `packages/ephemeris/src/comets.ts:89-95` adds whole periods to the perihelion time in the elements. The approved
  plan (section 2) says the opposite: "from sourced per-return dates, not from two-body sums". The deviation is not flagged
  (U5-A9 speaks of "a day off").
- On 16 December 2026 the card shows, against JPL Horizons' osculating Tp at that return:

  | Comet | Card | Horizons |
  |---|---|---|
  | 9P/Tempel 1 | October 2027 | 12 February 2028 |
  | 67P/Churyumov–Gerasimenko | July 2028 | 9 April 2028 |
  | 21P/Giacobini–Zinner | October 2031 | 30 August 2031 |
  | 2P/Encke | February 2027 | 10 February 2027 |
  | 55P/Tempel–Tuttle | May 2031 | 20 May 2031 |
  | 81P/Wild 2 | May 2029 | 14 May 2029 |
  | 103P/Hartley 2 | April 2030 | 5 April 2030 |

  Tempel 1 and 67P passed Jupiter after their elements' epochs (2016, 2015). The tag "Real data, approximate" does not
  cover a month that is wrong by three to four and a half months.
- To fix: a small table of sourced return dates per comet (as planned), with a check against it; or show the year only
  and drop the line when the elements are older than one lap. `e2e/comets.spec.ts:57` pins Encke, which stays right.

**B3. Journey 8, beat 4 (the Trojans) describes two swarms and Jupiter; the picture shows one swarm or none, and no Jupiter.**

- `content/journeys/j8-rocks-ice/lesson.ts:67-80`: the view is 1.6 × 10¹² m above the Sun.
- Desktop, high tier: Jupiter's label is at y = −34 (off the top); the swarm behind Jupiter (Patroclus at 939, 42) is
  under the lesson panel; one swarm shows, at the left. Jupiter is not in the honesty list, which agrees.
- Phone (Pixel 7, low tier, Hebrew): the picture shows the main belt and a few blue points at the right edge. Neither
  swarm, no Jupiter. Pictures: `/tmp/probe/shots/j8-desk-trojans.png`, `j8-phone-trojans.png`.
- This is the fault U2-B3 and U4-B2 were: the words are about things not on screen. To fix: a higher or shifted view
  that holds Jupiter and both swarms clear of the panel on both screens, and a test that Jupiter's, Hektor's and
  Patroclus's labels are on screen and clear of the panel.

## Should fix

- **S1. The gap chart shows a comb that is not in the data.** `data/build/asteroids.ts:63-68` queries JPL without
  `full-prec=true`, so every element comes with about four figures (a to 0.001 AU; I confirmed both forms against the
  API). Values on a bin's edge then fall to one side, and neighbouring 0.01 AU bins alternate by about ±12%: the file
  has 8232, 10597, 8869, 11098, 9516, 11830 where full-precision data gives 9178, 9648, 9850, 10122, 10514, 10720
  (all 870,924 rows downloaded again and binned by me). The stripes show plainly in the chart on desktop and phone.
  The stated numbers survive: 3:1 gap 1.9% (file 2.3%), median spacing 2.72 million km (file 2.69). Rebuild with full
  precision; the Trojan counts may move by a few, so re-run `journeys_numbers.py`.
- **S2. Journey 8, beat 1: "streaks of light cross the sky, and all of them seem to start from one point".** The
  picture is a still star field; no streak is drawn (`j8-desk-hill.png`). Draw a few (an Illustration, with its item) or
  word it as what happens on this night without pointing at the picture.
- **S3. Journey 8, beat 7: the stream cannot be seen where the Earth crosses it.** Near the Earth the 3,000 points
  (`render/layers/comets.ts:22, 71-82`) are a handful of faint dots among the stars; the orbit line through the Earth is
  the only sign. The dense part shows only far off at the picture's edge. Put more of the band's points near the Sun.
- **S4. Halley's tails are two rows of separate dots** at the Journey's own distance (0.4 AU, beat 6) and closer:
  48 points per tail over up to 0.43 AU (`world/comets.ts:27, 54-60`). Draw a line or ribbon, or many more points.
- **S5. On the desktop the open belt panel covers the switches that open it.** At 1280 × 800 the panel is at
  y 102–510 and the "Asteroids" and "Comets" switches at y 500; Playwright could not click the Comets switch until the
  panel was closed (the specs close it first). `styles.css` `.belt-panel` max-block-size leaves no room for the row.
- **S6. Honesty items not computed from the screen.**
  (a) With the comets on in 2106 no head is in its window, fourteen orbit lines are drawn, and the list has no comet
  item at all (`SolarLayer.updateComets`: `cometsShown` is null without heads, tails or stream).
  (b) "Comet tails" is listed whenever any comet anywhere has a tail: beside Halley at 35 AU today it sets the whole
  tag to Illustration for tails 34 AU away and off screen (the fault of U4-S2).
- **S7. Halley's card contradicts itself outside 1918–2018 (flag U5-A8).** Today it reads "From the Sun 35 AU (Real
  data, approximate)" and, lower down, "Now: more than 50 years from the date of its orbit; its place is not drawn",
  while the dot is drawn. Give the body table the epoch rule now, or leave the "Now" row off a body-table comet. In
  1986 "From you" and "From the Sun" appear twice on the same card.
- **S8. 50,000 Kepler solutions run on the main thread every frame the clock moves** (`SolarLayer.updateBelt` →
  `BeltPlaces.at`; the plan said a Web Worker). Measured in Node here: 14.4 ms per call for 50,000, about 5.7 ms for
  20,000; then two buffers are uploaded. The belt panel asks again at its own `jd` up to ten times a second
  (`ui/BeltPanel.tsx:78`), which defeats the one-entry cache. On the high tier this takes most of a 16.7 ms frame.
- **S9. No picture test for U5.** No spec looks at the belt, a tail, the stream or a label's dot; B1, B3, S2, S3 and
  S4 all passed the suite. Add the Journey's beats to the pictures job, as U3-S3 and U4-S3 did.
- **S10. I could not confirm a green GitHub run on `ddb35bd`.** The only check run the API lists on the head is
  "Vercel Preview Comments". The gate needs guard, check, e2e and e2e-pictures green on the final head.

## Remarks

- **R1. Claims in Journey 8 without a check:** "most of them smaller than a grain of sand" (beat 1), "beyond
  Neptune" (beat 5; true, 35.3 > 30.1 AU), "Each streak tonight is a grain of Comet Swift–Tuttle" (beat 8; a few
  meteors on any night are not Perseids: "most" is safer). Add checks or soften.
- **R2. The Kuiper belt looks lopsided** from above (one dense lobe). That is where surveys have looked. One sentence
  in the panel would stop a learner reading it as the belt's shape.
- **R3. Asteroids are drawn as bright as stars** from any distance while the HUD says "stars to magnitude 5.9". The
  item says only "orbits from JPL's elements". Say in the item that they are drawn bright enough to see.
- **R4. The solver loses digits only for |1 − e| below about 10⁻⁶** (error 10⁻⁵ AU at e = 0.9999999, 10⁻² AU at
  1 − 10⁻⁹; at dt = 0.001 d it returns the perihelion itself). No comet in the table is nearer than 9.5 × 10⁻⁵, so
  nothing shown is affected; a Barker branch near e = 1 would close it.
- **R5. Planet card:** the giants' "Gravity at the surface" is NSSDC's equatorial value from the overview table
  (23.1, 9.0, 8.7, 11.0) beside the Earth's mean 9.82; the per-planet sheets' mean values are 25.92, 11.19, 9.01, 11.27.
  Pluto's 24–38 K carries the note "from night to day"; NSSDC gives it as a surface range, not a daily one.
- **R6. Hebrew, for the owner:** Halley is "היילי" in `body.Halley` and "האלי" in `cometName.Halley` and in Journey 8;
  "הילדות" for the Hildas reads as "the girls"; the gap chart's "2.0" is clipped to ".0" at the left edge.
- **R7. Unused strings:** `pcard.note.sunlight`, `pcard.times`.
- **R8. `CometLayer.dispose`** does not dispose the fourteen line materials or take its objects out of the scene.
- **R9. The comet panel says most short-period comets "began in the Kuiper belt"**; the plan's corrected wording is the
  scattered disc for Jupiter-family comets and the Oort cloud for Halley-type. Halley's card calls it short-period
  beside that sentence.
- **R10. STATUS drift:** it says 2,300 unit tests and 178 test files; I got 2,334 and 179.
- **R11. Tempel 1's "One lap 5.6 years (Real data)"** is the 2016 orbit; since its 2024 pass of Jupiter it is 6.0.

## The flags

- **U5-A6 (internal heat): correct as written.** Jupiter 1.67, Saturn 1.78, Uranus 1.06, Neptune 2.61 are the energy
  balances of Pearl and Conrath 1991 (with ±0.09, ±0.09, ±0.08, ±0.28), from my knowledge of the paper; I did not have
  its text here. Confidence high. They agree with the NSSDC Bond albedos the card uses. Cassini-era work gives higher
  values (Jupiter about 2.1, Li et al. 2018), with a different albedo; keep the set consistent and say "Voyager".
- **U5-A7 (Journey 8 in the list): in order.** The four replaced lines in `tools/guard-lib.js` each widen a list to
  include Journey 8 or find Journeys 6 and 7 by place; none weakens what was tested. Guard passes.
- **U5-A8 (Halley's head and the 50-year rule): the rule is right; do not leave it to Phase 7** (S7).
- **U5-A9 (tails and stream an Illustration; month only): the tags are right.** The month-only reason is understated:
  the next return can be months off (B2).
- **U5-A10 (one panel at a time): acceptable.** S5 matters more.
- **U5-A11 ("stand on Ceres" not built): fine to defer.** Also unbuilt and unflagged: the nearby meshes (B1), the Web
  Worker (S8), per-return dates (B2).
- **U5-A12 (radiant): agreed.** I get RA 46°, Dec +58°, bearing 35°, height 24° at 21:00 UT; "low in the north-east"
  is right, and naming no constellation is the honest choice.

## What holds

- Local on `ddb35bd`: unit tests 2,334 passed in 139 files; typecheck clean (exit 0); lint clean; guard "168 test
  files at 0a89ea4 with 179 on this branch; no test deleted or loosened; frozen paths unchanged";
  `journeys_numbers.py` "195 numbers; identical to the JSON". The four U5 specs: 32 passed, desktop and phone.
- Frozen paths: no change under `packages/calendar`, SPEC-RAMBAM, `rambam_ref.py` or either vectors file.
  `packages/ephemeris` additions import only `@khu/frames`. `@hebcal` appears in no non-test file.
- i18n: `en.json` and `he.json` have the same keys; no exclamation mark in a U5 string; the tone is plain.
- Planet card: every value in `planetFacts.data.ts` matches NSSDC's sheets fetched today, including the newer
  Saturn (10,755.699 d), Pluto (119.51°, 24–38 K) and Mars (214 K) values; moons match JPL's page (460 in all:
  2, 115, 293, 29, 16, 5). The energy lines are L/4πd², × πR², × (1 − A): correct.
- Comets: all fourteen rows match JPL's SBDB. `inPlane` agrees with my universal-variable solver to 10⁻⁸ for Halley,
  Hyakutake (e = 0.99989) and Tsuchinshan–ATLAS (e = 1.000095) over ±40,000 days. Against Horizons: Halley
  9 February 1986 off 0.035 AU, February 1948 off 0.05 AU of 35; Swift–Tuttle August 2026 off 0.06 AU of 43;
  Tsuchinshan–ATLAS and Encke to four figures; 67P in 2026 off 0.27 AU. "Approximate" is the right tag.
- Tails: the gas tail is along the Sun–comet line; the dust tail is displaced against the transverse velocity, so it
  trails the motion. Both right.
- Asteroids: 870,924 numbered main-belt asteroids (17,196 + 825,292 + 28,436, counted again); resonances 2.502, 2.825,
  2.958, 3.278 AU; belt mass 3.25% of the Moon, Ceres 39% of the belt; no non-finite place and none outside its
  orbit's range at three dates.
- Journey 8: aphelion 35.28 AU, tp − P/2 = 24 February 1948, q 0.575, 75.9 years; Swift–Tuttle December 1992,
  133.3 years; node 139.4° gives the crossing on 12 August 2026; 59 km/s.
- Honesty: asteroids "approximate" within 50 years, "illustration" beyond with Trojans and Hildas hidden; comet heads
  only in their windows; tails and stream Illustration. Weakest wins in every list I read.

## Re-audit at f84d308

Auditor: Fable. Date: 16 December 2026. Head: `f84d308` (fixes in `dc30fdd` and `4dd92d8`; `f84d308` merges main's
Rambam R0 documents and STATUS only). The re-audit changed no code, test, string or data file. Probes ran against a
build of this head served on another port; scripts and pictures are in `/tmp/reaudit` (not in the repository).

### Verdict: GO, once the GitHub run on `f84d308` is green.

The three blockers are fixed, and I saw each one fixed on screen, not only in the tests. No fix loosened a test or
touched a frozen path. Two small should-fixes are new (N1, N2); neither holds the merge. At the time of writing the
run on `f84d308` shows guard, check and e2e-pictures green and e2e still in progress: the merge waits for it.

### Blockers

- **B1 fixed.** The asteroids and comets draw in `SolarLayer.smallScene`, one pass before the bands, planes 10⁻⁶ to
  10⁵ AU (`render/Sky.tsx:499-511`). Seen on the high tier, 1280 × 800, belt and comets on: a dot under every
  asteroid and comet label on screen from 40 AU (three bearings), 200 AU (in the plane and at 0.08), 1,000 AU (three
  views) and 6,700 AU; none dark. After Fly to, Pallas's dot (peak 187) and Encke's (219) are under their labels.
  The repository's own picture tests pass on desktop and phone (low tier).
  The far side: in float32 the projection's z row equals its w row once the Sun is more than about 33 AU along the
  line of sight (2 × near is below half a unit in the last place), so those points sit exactly at z = w, the edge
  of the clip volume, which is inside. No distance can push them past it, so the far plane cannot cut. On the
  software renderer here every such point drew. See N3 for real hardware.
- **B2 fixed.** Thirteen dates queried again from JPL Horizons today agree with `cometReturns.data.ts` to 0.01 day:
  9P 12 February 2028, 67P 9 April 2028, 21P 30 August 2031, 2P 10 February 2027, 55P 20 May 2031, 12P 21 April 2024,
  1P 9 February 1986 and 28 July 2061, 81P 20 July 2067, 103P 17 March 2062 and 6 July 2074, 9P 19 January 2072.
  `perihelia()` takes the first listed date after the clock and gives none outside 1985–2076. See N2.
- **B3 fixed.** Desktop and phone (Hebrew and English): Jupiter at the foot, Hektor's swarm on one side and
  Patroclus's on the other, all clear of the lesson panel. The new browser test checks the three labels and that
  Jupiter is in the honesty list.

### Should-fix items

- **S1 fixed.** `full-prec=true`; files rebuilt; `journeys_numbers.py`: 195 numbers identical.
- **S2 fixed.** Beat 1 says the streaks are not drawn here.
- **S3 fixed, faintly.** A band of grains now runs through the Earth in beat 7. It is dim; no test looks at it.
- **S4 fixed.** Each tail is one thin joined line in beat 6; the picture test passes on both screens.
- **S5 fixed.** The panel ends above the switch row; the test clicks the Comets switch with the panel open.
- **S6 fixed.** 2106: "Comets: only their orbit lines are drawn…" as an Illustration, English and Hebrew. Beside
  Halley today: no "Comet tails" item; the tag is no longer pulled down by tails off screen.
- **S7 fixed.** Halley's comet card carries no place rows and no "Now" row.
- **S8 fixed.** With the clock at a month a second for six seconds: 303 requests to the worker, 303 answers, no
  error; the last answer is for the clock's final date, and the stopped picture is the same as a fresh load of
  that address (no pixel differs by more than 40). The buffers swap correctly: only the spare is handed over, never
  the one being drawn or read by the panel. Labels use the same places as the dots, so they stay together while
  the places lag a frame.
- **S9 fixed.** `smallBodyPictures.spec.ts` forces no tier, so the main job is its right place and
  `tests/ci/pictures.test.ts` holds. The Fly to Pallas test skips on the phone with its reason stated. The spec
  draws the low tier only; my high-tier probe above covers what it does not.
- **S10 open until the run ends** (see the verdict).

### New

- **N1 (should fix, documents). The small bodies' pass is a ninth scene pass and spans 10¹¹ : 1; ARCHITECTURE 4.3
  and STATUS do not say so.** 4.3 sets a budget of eight scene passes and bands of at most 100,000 : 1. The pass
  uses no depth, so the rule's purpose (depth precision) is not touched, and this is the fix I proposed. But the
  bands can still use all eight (`MAX_PASSES`), and CLAUDE.md asks that a difference from a higher document be
  stated in STATUS. Record the exception in ARCHITECTURE 4.3, and either count the pass in the budget or say nine.
- **N2 (should fix, small). Swift–Tuttle's card is wrong between 1985 and December 1992.** It is a short-period
  comet with no entry in `COMET_RETURNS`, so the card reads "Only returns from 1985 to 2076 are listed here" while
  its next return, December 1992, lies inside that span (seen at JD 2448000.5; the same card gives December 1992 as
  the passage in JPL's orbit). Add its 1992 return (Horizons: JD 2448968.82) or reword. The sentence also carries
  the tag "Real data, approximate", though it states no value.
- **N3 (remark). Points at exactly z = w.** Inside by the specification and on the software renderer; I could not
  try a real graphics card here. Since nothing in this pass uses depth, setting `gl_Position.z = 0.0` in the point
  shaders would take the question away. Worth one look on a phone before U6.
- **N4 (remark).** The worker has no error handler: if it fails to load, `asked` is never cleared and the belt
  stays at its first date without a word.
- **N5 (remark).** `asteroidPlace` and the tap still solve all 50,000 on the main thread (a tap is rare; an open
  asteroid card or Ride along with the clock running is not). The comets' "heads" item is still set by any head
  anywhere, not by one on screen; its tag is the milder one.
- **N6 (remark).** STATUS's U5 gate section still says 2,300 unit tests and 178 test files; now 2,340 and 180.

### Rules

- Guard on `f84d308`: "168 test files at af5f7e8 with 180 on this branch; no test deleted or loosened; frozen paths
  unchanged". No change under `packages/calendar`, SPEC-RAMBAM, `rambam_ref.py` or either vectors file. The one
  changed assertion in an old test (`comets.spec.ts`, "February 2027" now with "(Real data)") is stricter; the
  removed unit line (Halley's next return null) is replaced by tests of the Horizons dates, which is what B2 asked.
- Local: unit 2,340 passed in 139 files; typecheck exit 0; lint clean; `journeys_numbers.py` identical. The belt,
  comets, Journey 8 and picture specs: 39 passed, 1 skipped (Pallas on the phone), desktop and phone.
- Writing: the changed strings are plain and factual, no exclamation mark, nothing given wishes. The nine changed
  or new Hebrew strings are listed at the end of `docs/HEBREW-REVIEW-U5.md` with the question on Halley's spelling;
  Hebrew and English say the same thing. `beltWorker.ts` imports only `@khu/ephemeris`; nothing under `packages/`
  imports three, react or the DOM.
