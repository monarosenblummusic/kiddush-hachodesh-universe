# Audit of U4: Galaxy and beyond

Auditor: Claude Fable 5.2, 9 December 2026. Pull request 12 at `3f67a93` (1,168 files, of which 1,074 are rebuilt star tiles and the new galaxy files; base `f6d919b`, no conflicts). This audit changes no code, no test and no Hebrew string.

## Verdict: NO-GO as it stands. Three blockers.

The numbers and the data are sound. The Galaxy's frame matches its vectors, the galaxy catalogue rebuilds byte for byte from pinned downloads, the ladder reaches the edge of the observable universe and comes home, and Journey 6 works on every tier. No probe of mine raised a page error.

What blocks is one red check and two pictures. GitHub's `e2e` job failed on the head, on the frame test U4 itself added, and the slowdown it found is real. Journey 7 asks why a stripe is empty in a picture where no stripe can be seen. And in Explore, with the settings as they ship, the constellation lines shoot out of the Sun across every far view, the Milky Way from outside among them.

Not merged. The owner's review of the 55 Hebrew strings is still open; that would not have held a GO.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `3f67a93` (run 48390419416) | `guard`, `check`, `e2e-pictures` and Vercel green. **`e2e` failed**: 1 failed, 1 flaky, 293 passed, 23.6 minutes (B1) |
| `tools/guard.js` here | passes: no test deleted or loosened, frozen paths unchanged (130 test files on main, 147 here) |
| lint, typecheck, build | clean |
| unit tests | 1,844 pass in 117 files |
| e2e here | 373 pass, 51 skipped, 0 failed, 27.3 minutes |
| Frozen and pinned files | `packages/calendar`, SPEC-RAMBAM, `rambam_ref.py`, `rambam-vectors.json` and `sky-vectors.json` untouched. `journeys-numbers.json` only gains entries; SPEC-SKY gains section 17 and rewords one sentence about where vectors live |
| Limits | nothing under `packages/` imports three, react or the DOM; `@hebcal/core` stays in tests |
| The old test lines that changed | exactly the eight recorded: U4-A1 (three, my own race note from U3), U4-A5 (three, owner), U4-A6 (two, owner). Each list has its guard test |
| The galaxy build | `node data/build/galaxies.ts` here: the three downloads from the CfA mirror match their pinned hashes, the merge reports the same counts, and the built files come out identical (git sees no change) |
| The built galaxy file | 87,581 rows, no bad number; 101 from the Local Group table, 55,820 with a Cosmicflows-4 distance, 31,660 placed by redshift; nearest 7 kpc, farthest 804 Mpc. About a hundred pairs from different sources lie within an arcminute of each other, and the ones I looked at are real neighbours or galaxies seen behind one another |
| Sourced numbers, by hand | the Hipparcos pole; R0 8.2 kpc and 30.24 km/s per kpc giving a lap of 203 million years and 0.35° in 200,000 years; Andromeda at 2.55 million light-years; the particle horizon for Planck 2018 at 46 billion light-years; 9 Tevet 5787 for 19 December 2026 |
| Journeys 6 and 7, beat by beat, a picture of each | high and mid on a desktop; Journey 6 on high and Journey 7 on low on an upright phone in Hebrew. No page error, no failed request |
| Explore, tier forced to high and to mid | the climb from the hilltop held to the top and back down; each far rung; the wheel out past the edge; Andromeda's card, Fly to, and the link reopened in a new page; a galaxy placed by redshift; the Galaxy from above at 0, +100,000 and ±200,000 years. No page error |

## Blockers

### B1. GitHub's e2e job is red, and the far climb is as slow as it says

`ladderFar.spec.ts` "held at the top from the hilltop…" failed twice on the desktop and once on the phone (it passed there on the retry). It compares the frame time of the climb with a baseline and allows twice the baseline plus 5 ms. On GitHub the baseline was 16.7 ms and the climb's median was 100 ms on the desktop and 83 ms on the phone.

The builder's runs and mine pass only because of where the baseline is taken. It is the first three seconds of a climb from the hilltop, which are spent in the ground's sky. Here that sky takes 50 ms a frame, so a slow climb still fits under twice the baseline. GitHub's runner draws the ground at 17 ms, and the test then sees the truth.

I measured it here on the low tier, frame by frame through one climb:

| Where the eye is | Median frame |
| --- | --- |
| The ground and the first 1,000 km | 50 ms |
| The Solar System (10⁶ to 10¹² m) | 17 ms |
| Leaving it (10¹² to 10¹⁵ m) | 33 ms |
| Among the stars and across the Galaxy (10¹⁵ to 10²⁴ m) | 67 ms |
| Among the galaxies (10²⁴ to 10²⁷ m) | 83 ms |

So the far half of the flight runs at four to five times the frame time of the near half, at 12 to 15 frames a second on the tier whose target is 30. STATUS says "every frame takes about 50 ms, near the Earth as well". That holds on the ground only.

A profile of the same climb names the work. Among the galaxies, each frame the eye moves the app sorts all 87,581 brightnesses to find the tier's cut (`brightestCut`, 12% of the time), works out every galaxy's direction and brightness again (`galaxySky`, 10%) and refills the Milky Way's buffers (`update`, 7%). Among the stars it is the star tiles (`tileSky`, `nearestStars`), which is U3's code that no frame test had looked at. ARCHITECTURE 11 allows 4 ms of engine work a frame.

Hand-over item 4 asks for the flight "at the frame rate of section 11". It is not met, and U4-A8 cannot stand as "cannot be measured here".

What a fix has to do: take the per-frame work off the processor while the eye moves (the eye's place can go to the vertex shader as a uniform, with the true places as attributes; the tier's cut does not need a full sort every frame, and from far outside the map it does not change at all). Take the test's baseline from the Solar System part of the climb, or hold it to the tier's own target, so it cannot pass on a slow ground sky. Change no bound to get green. Then one finished green run on GitHub.

### B2. Journey 7 asks about a stripe that the picture does not show

Beat 2: "Galaxies in every direction, except one stripe. Why is the stripe empty?" On high and mid the canvas says 87,581 and 43,533 galaxies are drawn. The screen shows a few hundred faint dots, more of them low than high, and nothing that reads as a stripe. I compared the frame with one where the galaxy file was blocked: the galaxies light about 3,800 of the picture's million pixels, 1,400 of them brightly. Three things hide it. Most galaxies are drawn at 2 pixels and a third of full strength. The view is 45° tall and the empty band takes nearly half of that, so there is little sky either side of it. And the lesson panel covers the upper right, where half of the far side lies. On a low-tier phone the beat shows about forty dots.

Beat 3: "Home again, with the Milky Way back on. It lies exactly on the stripe." The galaxies are drawn here too, as small white dots among several thousand stars and the Milky Way's own particles. Nobody can tell which dots are galaxies, so nobody can see that the band lies where they are missing. This is the turn of the whole Journey.

Beat 4, the two wedges, is clear and striking on every tier, phone included. Beat 7 shows the empty band well enough with its label on it. So the Journey lands late, after asking its question of a picture that cannot answer it.

The tests check that the count of galaxies drawn is above 5,000 and that the reveal holds "2,927". None looks at the picture. This is the third time: Journey 3 in U2, Journey 5 in U3.

What a fix has to do: in beats 2 and 3 make the galaxies the subject. Draw them bright enough to read as a field (they are the only thing on screen in beat 2), widen or turn the view so sky shows on both sides of the stripe and clear of the panel, and in beat 3 give the galaxies a look of their own against the stars, or show the band laid over the map from outside. Then test the picture: the lit galaxy pixels in the stripe against those beside it, on low, mid and high.

Pictures: `audits/u4-journey7-beat2-high.png`, `u4-journey7-beat2-phone-low.png`, `u4-journey7-beat3-high.png` in the project files.

### B3. In Explore, constellation lines shoot out of the Sun across every far view

Constellation lines are on by default in Explore. Seen from 2.5 million light-years, from above the Galaxy, from the cosmic web or from past the edge of the universe, several straight lines run from the Sun to the edges of the screen. They cross the picture of the Milky Way from outside, which is the first thing U4 has to show.

The cause is in U3's `constellationSegments`. A star with no known distance is kept as a fixed direction. From far away every measured star of a figure falls on the Sun, and a line from one of them to an unmeasured star runs from the Sun off toward that direction. U3 stopped at 486 parsecs, where this was hard to see. U4 opened the far views, so it shows now. Journeys do not have it, because they draw only the figures they ask for.

What a fix has to do: stop drawing the figures once the eye is so far out that they have shrunk to nothing (fade them out over some distance from the Sun), and never draw a line to a star whose distance is not known except from home. Test it: from above the Galaxy with the default settings, no figure line on screen.

Pictures: `audits/u4-explore-rays-from-above.png`, `u4-explore-rays-universe-edge.png`.

## Should fix

- **S1. The Milky Way goes out during the climb.** Standing on the hilltop the band is drawn. At 100 km the climb becomes an Orbit and the band vanishes while the stars stay. It comes back past 15,000 AU. At 668 AU from the Sun in Explore there are stars and no Milky Way. This is U4-A4's rule at work; see my view below.
- **S2. Things in the honesty list that are not on screen.** On the desktop on mid and high, "Earth: the air is worked out…" is listed from 26,700 light-years, from above the Galaxy and from past the edge of the universe. Once, after scrolling out to the edge, the tag itself read Illustration for "your eyes adjusting". Under deep time the list says "Real data: Sun, placed by the ephemeris" while the Sun's mark on its lap is a Model.
- **S3. No U4 picture is tested on mid or high.** `pictureSpecs.ts` holds five specs and none is U4's. Add Journey 6's centre and above beats and Journey 7's beats 2 to 4 on mid and high to `e2e-pictures`, with the picture test B2 asks for.
- **S4. One claim without a check.** Journey 6 opens on "the night after the new Moon". It is true (the new Moon was on 14 July 2026), and nothing checks it. Add a check or drop the clause.
- **S5. "Of the galaxies drawn."** Journey 7's reveal says 2,927 "of the galaxies drawn" lie in the stripe, 3.3% of them. That is true of the map's 87,581. The low tier draws 10,000 and the mid tier 43,533. Say "of the galaxies in the map", as beats 5 and 6 already do.

## What holds

- **Item 1, the Galaxy.** `packages/sky/galaxy.ts` passes GAL-01 to 13. The pole typed from memory in JOURNEYS is confirmed against the Hipparcos definition, so the `J7-` numbers stand. The lap is sourced and quoted as "about 200 million years", tagged Model.
- **Item 2, the catalogue.** Three tables, each pinned by hash, credited on the Credits page with VizieR's terms. The merge is deterministic and tested on the built files. The Local Group table replaces catalogue rows of the same galaxy and keeps background galaxies.
- **Item 3, the two layers.** The Milky Way is a seeded model, tagged Model everywhere I looked, with "nobody has seen it from outside" in the list. Galaxies placed by redshift make the tag Model once the eye is away from home, and a galaxy's card says how its distance is known. The stripe is left empty and labelled.
- **Item 4, the ladder.** Every rung is lit. The climb from the hilltop reaches 1.5 × 10²⁷ m and the fall lands standing in Jerusalem, with no jump and no error on high and mid. The far rungs are computed, not typed. A link written beside Andromeda reopens at the same place.
- **Item 5, the Journeys' numbers.** Every number in the words of Journeys 6 and 7 is a check against `journeys-numbers.json`, computed by a second implementation in Python.
- **Journey 6.** All eight beats show what they say on high, mid and an upright phone: the band, the bubble round home, the centre with the bubble as a dot, the Sun passing above the mark on 19 December, the disc from above with home on it.
- **Owed from U3.** R1 and R4 went into one rebuild with tests on the built files. R2 frames the view below the panel on a phone, and Journey 7's wedges show it working. R5, the star link and the Journey 5 race are done.
- **Item 6.** Credits list the two published models. The mid and high picture tests run in their own job, and it finished in 23 minutes.

## The three flags

- **U4-A4, where the Milky Way's glow is drawn.** Half agreed. Keep it out of the Calculator and out of the Phase 3 lessons; both reasons are good. In Explore the rule should be simpler: draw it wherever the stars are drawn, in Orbit and Fly as well as standing, dimmed by the eye's limit as it already is. The rule as built makes the band blink off for most of the climb (S1), and the tests it protects are not Explore's.
- **U4-A7, Journey 6 beat 6 tagged Illustration.** Agreed, as built. The tag is the engine's and the weakest item wins; that rule is not the script's to bend. The beat's point is how little the Sun moves in the dial's whole reach, and 200,000 years is that reach. Stopping at 100,000 to keep the word Model would shape the lesson round the tag. JOURNEYS now records the change. No new wording is needed: the list says why.
- **U4-A8, frame rate.** Not agreed as written. It can be measured, GitHub measured it, and it failed (B1). After B1 is fixed, the owner's check on a real phone in the Vercel preview is still worth doing before public release, and does not hold the merge.

## Recommendations

- **R1.** The HUD reads "0.003 light-years below the plane of the Milky Way" for a place that is in the plane. Say "in the plane" below some small height.
- **R2.** On mid the canvas reports 43,560 galaxies at one place and 43,533 at another: ties at the cut. The e2e test that asks for the exact cap would fail if it ran on mid.
- **R3.** Journey 6 beat 4 on a desktop starts with the Sun behind the lesson panel. Turn the view a little.
- **R4.** The "Planets ×60" badge still shows from thousands of light-years, where the honesty list rightly no longer calls them larger than life.
- **R5.** The Thread's length is given in AU at every scale: "10,030,000,000,000,000 AU". Past a light-year, light-years alone would read better.
- **R6.** The far-climb e2e test should fail on a slow far half wherever it runs. Hold it to the tier's target frame time when the Solar System part of the same climb meets that target.

## Re-audit

Send it back when B1 to B3 are fixed. I will look at Journey 7's beats 2 and 3 on low, mid and high, the far views in Explore with default settings, the climb's frame times here, and the GitHub run on the final head. On GO and one finished green run, I merge under the owner's standing instruction.

---

# Re-audit of U4 at a49b6e5

Fable, 10 December 2026 (UTC). PR 12, branch `claude/project-thread-m67olf`, head a49b6e5. The builder handed back d757ce9; a49b6e5 came while I was working and changes only time limits in the new picture test (see "CI" below). The app's code is the same in both.

## Verdict: GO for the merge to main.

B1, B2 and B3 are fixed. S1 to S5 are done. Nothing new blocks.

## What I ran

| Check | Result |
|---|---|
| lint, typecheck, build | clean |
| unit tests | 1,861 pass in 122 files (was 1,844) |
| guard | passes; frozen paths untouched against main |
| e2e here, whole suite, quiet machine | 397 pass, 57 skipped, none failed, 40.6 min (the new stripe picture test takes 24 minutes of worker time) |
| GitHub on a49b6e5 (run 48430314214) | guard, check green; e2e green, 301 passed, 23 skipped, 25 min; e2e-pictures green, 96 passed, 34 skipped, 42 min |
| Journey 7, all 8 beats | high and mid desktop, low desktop, low phone in Hebrew: no page error |
| Journey 6, all 8 beats | high desktop: no page error |
| Explore | climb from the hilltop to the top and back home, Andromeda card, fly, link reopened, four far rungs, Galaxy from above in Hebrew, phone: no page error |

## The blockers

### B1. Frame times in the far climb: fixed

The galaxies and the Milky Way are now placed by the graphics card (the eye is one uniform), the CPU's picture for picking and names is remade at most every 250 ms and 8 frames while the eye moves, the star sky every 100 ms and 4 frames, and points are sized for the canvas's own pixel ratio.

Measured here on the low tier, quiet machine, the same climb as the first audit:

| Part of the climb | First audit | Now, desktop | Now, phone |
|---|---|---|---|
| Solar System (10⁶ to 10¹⁵ m) | 17 ms | 16.7 ms | 16.7 ms |
| Stars and the Galaxy (10¹⁵ to 10²¹ m) | 67 ms | 33.3 ms | 16.7 ms |
| Galaxies (10²¹ to 10²⁷ m) | 83 ms | 33.3 ms | 33.3 ms |

33.3 ms is the low tier's target in ARCHITECTURE 11 (30 frames a second). The test now does what R6 asked: its baseline is the Solar System part of the same climb, and the far part is held to 34.3 ms where the Solar System part meets the target, else to twice the Solar System part. In the whole suite here it reads "Solar System 16.7 ms, far up 33.4 ms, far down 33.4 ms, bound 34.3 ms" and passes.

Two things to know, neither blocks:

- **The margin is one frame step.** With other work on the machine the far part reads 50 ms and the test fails. It did so once here while my own probes were running beside the suite. It is right that it fails then, but it will flake on a busy machine. See R7.
- **On GitHub the test proves "far is no slower than near", not 30 frames a second.** Its runners draw the whole climb slowly: "Solar System 149.9 ms, far up 150.1 ms, far down 166.6 ms" on the desktop, "83.3, 116.7, 150.0 ms" on the phone, so the bound there is twice the Solar System part. The absolute figure is shown only by a machine like this one. Why GitHub's Solar System part is ten times slower than here I could not find out from here. See R8.

### B2. Journey 7's stripe: fixed

In beats 2 and 3 the galaxies are now the subject: warm blots, sized for the screen, in a wider view (60° and 70°). On high and mid the empty stripe across the middle of beat 2 is plain at a glance, on both sides of the panel, and in beat 3 the Milky Way lies along the gap in the galaxies. On the phone the stripe sits clear of the panel with the Sun in it.

The new picture test measures what the lesson says: lit galaxy pixels by galactic latitude, the frame with the galaxy file less the frame without it. GitHub's figures on d757ce9 (same app code): in the stripe 0.0 to 0.4% of sampled pixels lit, beside it 2 to 16%, on low, mid and high, desktop and phone.

Pictures: `audits/u4-reaudit-journey7-beat2-high.png`, `u4-reaudit-journey7-beat3-high.png`, `u4-reaudit-journey7-beat2-phone-low.png` in the project files.

One remark, not a blocker: on the low tier (10,000 galaxies) beat 2 is a thin field, and the stripe reads as "somewhat emptier", not as a clean gap. The test's bound (under a third of the density beside it) holds, but this is the weakest of the pictures. See R9.

### B3. Constellation lines in the far views: fixed

The figures fade between 200 and 1,000 parsecs from home and are gone beyond. Away from home no line is drawn to a star whose distance is unknown. From above the Galaxy, at the four far rungs and at the edge, with default settings (lines on), no ray is on screen; from the hilltop the figures are drawn as before. Picture: `audits/u4-reaudit-explore-from-above.png`. New unit tests and `e2e/figuresFar.spec.ts` hold it.

## Should-fixes

- **S1** done: in Explore the Milky Way is drawn wherever the stars are, dimmed by the eye's limit as they are (it goes out beside a bright Sun or Earth, as the stars do). The Calculator and the Phase 3 lessons are unchanged.
- **S2** done: "Earth: the air" is listed only when the Earth is large enough to show a rim. The list at the Galaxy's centre and beyond no longer has it.
- **S3** done: `galaxyStripe.spec.ts` is in the pictures job, low, mid and high.
- **S4** done: "the night after the new Moon" is gone from Journey 6.
- **S5** done: Journey 7 says "of the galaxies in the map".

## U4-A9, the owner's decision

Because of S1 the opening view now shows the Milky Way, so its honesty tag reads Model at any date (the weakest item wins). That changed two expect lines of `app.spec.ts` "labels data far from today as approximate". The owner chose this on two cards (9 December, 22:24 and 22:28 UTC; I read the second in the build thread). The two lines are recorded as `REPLACED_U4_OPENING` in the guard, the guard's own test pins them, and the test keeps its point by reading "Real data, approximate" for the bodies from the honesty list. No other existing test line changed in the fix pass.

A consequence worth saying plainly: in Explore the tag will now say Model almost everywhere the stars show, since the Milky Way is nearly always on screen. The list under the tag still tells the items apart.

## CI

- d757ce9: guard, check and e2e green; **e2e-pictures failed** (run 48421667856). Three high-tier picture tests ran out of time on desktop and phone; every measurement that finished passed. GitHub draws the forced high tier in software at a frame every few seconds.
- a49b6e5: the Journey 7 picture tests get up to 10 minutes, the three other U4 pictures run as one test each. No bound changed, and the file is new in this PR, so no existing test is loosened.
- e2e-pictures on a49b6e5: green, 96 passed, all seven high-tier U4 pictures among them (the slowest 5.8 minutes).

## New recommendations (none blocks)

- **R7.** The far-climb test passes at 33.4 ms under a bound of 34.3 ms. Take the median of two climbs, or run it alone, so that a busy machine does not turn it red. Do not widen the bound.
- **R8.** Find out why GitHub's runner draws the Solar System part of the climb at 150 ms when the ground took 16.7 ms there at the first audit and this machine draws it in 16.7 ms. One candidate to rule out: the Milky Way's points, now drawn through that part in Explore (S1).
- **R9.** On the low tier, give Journey 7 beat 2 more to show: larger blots, or keep more of the nearby bright galaxies.
- **R10.** The picture job now takes about 50 minutes on GitHub, most of it the forced high tier in software. If it grows further, run the high-tier pictures only on main or nightly.
- R1 to R5 of the first audit are still open. The real-phone check on the Vercel preview before public release stands.

The owner still owes the review of the 56 U4 Hebrew strings (`docs/HEBREW-REVIEW-U4.md`; three changed in this pass and are listed first). That does not block the merge.
