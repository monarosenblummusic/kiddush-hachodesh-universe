# U2 audit — pull request 9, "U2: The Solar System, alive"

Auditor: Claude Fable 5.2 (independent of the build session) · 8 December 2026
Read: branch `claude/project-thread-2x96gc` at `68f51b9`, against `main` at `7dfc5ed` (37 commits, 133 files, 10,764 lines added).
Measured against: CLAUDE.md, ARCHITECTURE v2 (most of all 3.1, 3.3, 4.4, 4.6, 4.7, 5.3 to 5.7, 6.3, 6.5, 6.6, 12.1, 12.3, 12.5), SPEC-SKY (the seven U2 vector groups), JOURNEYS 1 to 3, 5 and 6, UNIVERSE-PLAN, and the gate report in `docs/STATUS.md` ("U2 gate", flags U2-A1 to A21).

This audit changes no code, no test and no Hebrew string. It adds this file only. The Hebrew strings were not reviewed (the owner's review is pending); I only checked that every number in the Hebrew Journey text is the number in the English.

## Verdict: NO-GO for merge as the branch stands

Three blockers. None is deep, and none touches the calendar, the vectors or the frame tree.

- **B1.** The end-to-end job on GitHub failed on the pull request's head: 6 tests failed and 12 more passed only on a retry. It is the only CI run U2 has had.
- **B2.** The honesty tag can read "Real data" while an Illustration or a Model is on screen. Three taps reach it.
- **B3.** In Journey 3 the beats on Mercury and Mars describe the Sun, the Earth and Phobos while the screen shows an empty sky.

Everything else the gate report claims was reproduced here. The engines are sound: the sky vectors pass untouched, the eclipse pictures have teeth, nothing crashed in an hour of using the app by script. With B1 to B3 fixed, and B2 and B3 each covered by a test, the verdict becomes GO.

## What I reproduced

| Claim in the gate report | Result | How I checked |
|---|---|---|
| Lint and typecheck clean | Confirmed | `pnpm lint`, `pnpm typecheck` at `68f51b9` |
| 1,240 unit tests in 76 files | Confirmed | `pnpm test`: 76 files, 1,240 passed |
| Guard passes | Confirmed | `node tools/guard.js origin/main`: 63 test files on `main`, 92 on the branch, no violation |
| Frozen paths unchanged | Confirmed | `packages/calendar`, SPEC-RAMBAM, `rambam_ref.py`, `rambam-vectors.json`, `sky-vectors.json` and `journeys-numbers.json` do not differ from `main` |
| Build | Confirmed | `pnpm build` (one chunk of 1.92 MB, 589 kB gzipped) |
| End to end: 193 pass, 5 skipped | Confirmed locally, in 8.2 minutes | `pnpm e2e`, desktop and phone |
| **CI on the head commit** | **Red** | `check` and `guard` succeeded on `68f51b9`; **`e2e` failed** (B1) |
| Three U1 tests updated under U2-A9 | Confirmed, and no more than that | `menu.test.ts`: the rows and two `expect` lines. `url.v2.test.ts`: two cases leave the list and get tests of their own. `tapmenu.spec.ts`: one line. `REPLACED_U2` names exactly the three changed `expect` lines. `hud.test.ts` and `learn.spec.ts` only gained tests |
| The sky vectors: all seven U2 groups | Confirmed | `vectors.test.ts` runs every vector of the groups, with the counts of SPEC-SKY 14 pinned (5, 7, 25, 5, 12, 12, 2); CYC-02 is checked in `packages/physics` |
| The two eclipse picture tests have teeth | Confirmed | With the occulter loop in `materials/eclipse.ts` cut short, both tests fail. Restored afterwards |
| Every Journey number is the JSON's number | Confirmed, by a second route | A scratch script listed every number in every beat's English and Hebrew text beside the values its checks pin: all agree, in all three Journeys |
| Voyager 1 at 24.03 light-hours on 8 December 2026 | Confirmed | The app's own Horizons table gives 24.0335 h at 00:00 UT; vector LT-04 gives 24.0321 h |
| No package imports three, react or the DOM; Hebcal in tests only | Confirmed | Lint passes; no such import under `packages/`; no non-test file imports `@hebcal/core` |
| No logarithmic depth buffer; postprocessing 6.39.6 | Confirmed | Search of `apps/web/src`; `apps/web/package.json` |
| The Calculator stays locked | Confirmed | A link with `mode=calculator&lt=1` opens on the pinned evening with light-time dropped; the F1 and F3 tests pass unedited; the Thread and the ladder are hidden there |
| Frames survive the 10 second sweep on other worlds | Confirmed | By script: land on Mars, "Fly here", wait 13 s, drag; stand on Io, "Take me home", wait 14 s; Fly from a Mars site, wait 12 s, reload the link. No error in any |

Not re-measured by me: the accuracy figures of U2-A4 and U2-A5 against JPL Horizons (no route to Horizons from this session), frame times on a real phone or a real graphics card (everything here ran on software WebGL), and the 202 Hebrew strings.

## Blockers

### B1. The end-to-end job is red on GitHub

**What happened.** On `68f51b9` the `e2e` job ran for 21.1 minutes and ended with 6 failed, 12 flaky (passed on the retry), 175 passed. On `main` (`7dfc5ed`) the same job takes about 6 minutes and passes. The pull request body reports the local run only; no earlier commit of the branch was run in CI.

**Failed:** `eye.spec.ts:18` (standing on the Moon by day), `v2.spec.ts:38` (the address bar), and on the phone `instruments.spec.ts:35`, `:49`, `:65` and `tapmenu.spec.ts:53`.
**Flaky:** among others `app.spec.ts:58` and `:110`, which are Phase 1 tests, all four Fly tests, and `lighttime.spec.ts:6`.

**What the failures have in common.** Each waits a few seconds for the frame loop to publish something (the link in the address bar, the speed, the star limit) and it does not arrive in time. So the app is drawing far more slowly on the CI machine than on `main`.

**Likely cause, not proven.** Step 8 added the half-float buffer, bloom and 4× multisampling, and `chooseTier` gives every computer without a touch screen the high tier. The CI browser draws in software. I could not make it fail here, even held to two processor cores, so the cause is an inference from the timings.

**What a fix needs.** A green `e2e` job on the head commit, without loosened waits. If the cause is the tier, the better fix is in the app: let "auto" step down when the renderer is software or when frames are slow. That also helps a real visitor on a weak computer, who today gets the high tier too.

### B2. The honesty tag says "Real data" over an Illustration or a Model

CLAUDE.md: "The honesty tag is computed from what is on screen; the weakest item wins."

**Case 1: flying low over a world.** Open Mars, tap it, "Land here"; tap the sky, "Fly here". The screen is filled by Mars with its orange air glow, and the tag reads "Real data".

Why: `onScreen` in `apps/web/src/world/hud.ts:124-136` tests the body's centre against the edges of the view, with the tangent of the disc's radius added as slack, and clamps the centre's depth to 10⁻⁹ when it is behind the eye. Both shortcuts fail for a disc that is large and off-centre. A scratch unit test of `honestyItems` gave: from 400 km above Mars, looking 20° below level, the limb is 6.6° below the centre of a view 45° high, so Mars fills the lower third of the screen, and Mars is absent from the list; from 100 km, looking 5° below level, absent; from 2 m, looking 5° above level, absent. The item for the world, its air glow, and the Model tag of a fitted moon you are skimming are all lost. Standing on a world is not affected (it has its own items), and neither is Orbit about a world (its centre is in the middle of the view).

**Case 2: eclipse shadows and planetshine never reach the tag.** ARCHITECTURE 6.6 tags both Model. `honestyItems` has no item for either. Seen from 10,000 km, the Moon inside the Earth's umbra on 14 March 2025 reads "Real data", though the shadow drawn is the enlarged one of decision S11.

**What a fix needs.** A world counts as on screen whenever any part of its drawn disc is; an item tagged Model while an occulter is shading a drawn body or planetshine is lit; a test for each case.

### B3. Journey 3 talks about things that are not on screen

JOURNEYS 1.2 rule 3: "See, do, name. The thing first."

Every Stand beat of Journey 3 uses one place and one direction (`STAND` in `content/journeys/j3-grand-tour/lesson.ts`: 10° N 0° E, looking east, 15° up), whatever the beat is about. At 1280 × 800, in English:

| Beat | The text says | The screen shows |
|---|---|---|
| 2 Mercury | "The Sun is 82.6′ wide." | Black sky and grey ground. No Sun, no stars |
| 3 Mars | "Find home with the telescope: the Earth and the Moon, 4.6′ apart" | The eastern night sky. The Earth is not in view and nothing points to it |
| 4 Phobos | "it rises in the west every 11.11 hours" | The eastern sky with Saturn and Neptune named. No Phobos |

U2-A21 says a `look: {body}` cue still aims from Jerusalem, so Journeys off the Earth use fixed directions. That is the cause, and it is the thing to fix: a cue that faces a named body from where the observer stands. The numbers in these beats are all correct and checked.

**What a fix needs.** In each of the three beats the thing named is in view when the beat lands, with an end-to-end test that says so (its label visible and clear of the panel, as PHASE3-AUDIT N1 did for Lesson 3).

## Should fix

### S1. The Thread is not drawn in any Journey

`Sky.tsx` draws the Thread when the mode is neither Calculator nor Learn, and a Journey runs in Learn. U2-A14 gives the reason for lessons (a lesson draws its own thread). Journeys are different: JOURNEYS 1.2 rule 1 says the gold Thread is on screen at every scale, and the scripts say "Up the Thread to the Moon", "Out along the Thread to Voyager 1", "Down the Thread to the hilltop". Draw it when the lesson's kind is `journey`. This would also give Journey 3's Mars beat its pointer home.

### S2. The eye is set for a Moon that is in shadow

At totality on 14 March 2025, from 10,000 km, the HUD reads "Your eyes are set for: the light of Moon. Stars fainter than magnitude −4.7 are hidden", and the screen is a near-black disc on a black sky. `eye.ts` counts a body's full sunlit brightness whether or not the eclipse factor has darkened it. The adaptation should use the same factor the shader does (`sunVisible`). U2-A19 lists occlusion as not counted; it does not list this.

### S3. The trail of a fast moon is a smear

A trail is 361 points across one year for every body (`TRAIL_DAYS`, `TRAIL_POINTS`). Io laps Jupiter in 1.77 days, so its trail is sampled about once per lap and draws as a filled disc of crossing chords. The comment above `TRAIL_DAYS` promises "two laps for a body that circles faster"; the code does not do it.

### S4. The air glow floods the disc from close up

The `rim` shell is drawn with its back faces and a power of the grazing angle (`materials/rim.ts`). From 850 km above Mars the whole screen is orange; from 2 m it is a broad orange band lying across the ground. It should stay at the limb, or fade out as the world fills the view.

### S5. On the sunrise line the HUD shows where you started

With "Follow the sunrise line" on, the HUD keeps the starting place ("On Mars, 0.00° N 0.00° E") while the frame is elsewhere. U2-A8 records that the link holds the starting place; the HUD should show where you are.

### S6. Nothing ties a Journey's words to its checks

The test compares each check's value with `journeys-numbers.json`. No test compares the numbers typed in `en.json` and `he.json` with the checks (JOURNEYS 8.4: "Do not type a number into a Journey file"). They agree today; my scratch comparison could become the test. Two smaller things in the same place:
- `J1-Voyager` checks arithmetic on a typed distance, not the app's table at the stated date. `ephemeris.lightHoursToEarth` exists in `journeyChecks.ts` and no Journey uses it.
- JOURNEYS asserts the tag Illustration for Journey 1's beats 2 to 4. No beat asserts a tag, and beat 4 reads "Real data".

### S7. A compiled Python file is committed

`docs/reference/__pycache__/sky_ref.cpython-313.pyc`. Remove it and add `__pycache__/` to `.gitignore`.

## Observations (no action needed before merge)

- **O1. The Journeys are simpler than JOURNEYS 6.** U2-A21 says so for Journey 1 (no beam, no stopwatch, no light meter). Also absent: the clock does not run during the ride (beats 2 to 4 hold one instant); Journey 2 has no second picture of the Moon as the hill sees it, no light meter, and no shadow cones in beat 7 (the instruments draw in Explore only); Journey 3 has no lap counter and no Pluto. What is there is correct. I would list these in STATUS as owed to Phase 4 (Lessons and Journeys) rather than call item 11 fully done.
- **O2. Fly from the ground is a crawl.** The throttle law halves the gap to the nearest surface each second, so from 2 m above Mars full throttle is about 1 m/s. Leaving takes holding "back" for some 20 seconds or looking straight up. The law is as designed; a note in the HUD, or a floor on the speed, would help.
- **O3. A Fly link carries `focus=Earth&dist=0`** beside its `pos` and `q`. It reopens correctly. It is the pattern of U1-AUDIT S3.
- **O4. The guard does not see data.** The rows of `menu.test.ts` and the list in `url.v2.test.ts` changed under an unchanged `expect` line, so the guard passed without needing `REPLACED_U2` for them. They are listed in STATUS, as the owner asked. A later phase could change such a table unnoticed.
- **O5. Close to a planet its orbit line bends sharply into the planet** (seen at Saturn and Jupiter). Not compared with `main`.
- **O6. English wording:** "the light of Moon", "above Moon", "On Moon" (U1-AUDIT O8, U2-A21).
- **O7. On a phone** the "Shadow cones" row lies over the last visible line of the calendar panel; the panel scrolls. With light-time on, the "seen … late" lines of neighbouring moons overlap.
- **O8. The calendar panel's three dots** turn by the date divided by each period. They are not the world's real phase or season. Harmless, since nothing claims otherwise.
- **O9. The rings' shadow on Saturn** is not drawn (in the gate table).

## The questions put to the audit

### (a) U2-A20, the Earth's air (`scattering`): now, or its own step?

**Recommendation: its own step, on its own branch, with its own audit, after this pull request merges.**

- It is the hardest shader in the plan, and it replaces the twilight sky that Phase 3's crescent lessons and the Calculator's view are drawn on. That deserves a review that looks at nothing else.
- This pull request is already 10,764 lines. Nothing else in U2 depends on scattering; Journey 2's red ring in beat 7 is the only script that names it.
- Conditions: hand-over item 6 stays open in STATUS and U2 is not called done until it lands; the Earth keeps no `rim` meanwhile (the builder's reason holds: it would turn the opening view's tag to Illustration); the low tier keeps `gradient`, as ARCHITECTURE 5.6 says.

### (b) Should U2 have a time box?

**Recommendation: yes, for what is left of it.** U2's eleven steps are built, so a box on the whole phase would be after the fact.

- The fix pass for this audit: one working session.
- The scattering step: two working sessions. If it is not at its gate by then, the owner is told and can choose to ship the mid and high tiers on `gradient` with a simple limb glow tagged Illustration, and move scattering to Phase 7 (Polish). That is the shape of the condition ARCHITECTURE 12.5 set for U1.

### (c) "Measure from here" on a tap in empty space (U2-A16)

**Recommendation: approve it.**

- JOURNEYS 2.5 lists it for a point, and the ruler already accepts a point (`rulerPosition`).
- The one line it changes (`tapmenu.spec.ts`, "a tap on empty space offers Fly here": `["Fly here"]`) pinned what U1 had not built. It is the same kind of change the owner allowed under U2-A9.
- Conditions: that one `expect` line only, recorded as a fourth entry of `REPLACED_U2` with its reason, and the guard's own test updated to expect four. Build it in the fix pass.

## Evidence kept out of the repository

The probes were scratch files and are not committed: three headless-browser scripts (the sweep, Fly, links, the tag near Mars, each Journey beat by beat with a screenshot, the trail of Io, the calendar panel on a phone), a scratch test listing each Journey beat's numbers beside its checks, and the one-line change that switched the eclipse factor off. Each can be rebuilt from the steps given above. The CI result is on GitHub: run 48179323238.

---

# Re-audit after the fix pass (9 December 2026)

Auditor: Claude Fable 5.2. Pull request 9 at `1f2548b` (144 files, base `7dfc5ed`, no conflicts). This addendum changes no code, no test and no Hebrew string.

## Verdict: GO

All three blockers are fixed. Six of the seven should-fixes are fixed; the seventh has one weak spot left (R2 below). Two new notes, neither a blocker.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `1f2548b` | `check`, `guard`, `e2e` and Vercel all green; e2e took about 10.7 minutes |
| `tools/guard.js` here | passes; no `expect` line loosened; `REPLACED_U2` holds four entries, as recommended |
| lint, typecheck | clean |
| unit tests | 1,273 pass in 80 files |
| e2e here | 208 pass, 12 skipped, 8.4 minutes |
| My own probes | headless browser with the picture tier forced to high; no page error in any of them |

## The blockers

| Item | Finding now |
| --- | --- |
| B1 CI e2e red | Fixed. CI is green on the head. A software renderer now gets the low tier, and the three causes found on GitHub (ladder names catching taps, wrapped clock rows on a phone, the ladder climbing per frame) are fixed in the app, each with a test. No wait was loosened. |
| B2 honesty tag | Fixed. With the Moon in the umbra (JD 2460748.79) the tag reads Model and lists the eclipse shadow and planetshine. After Mars, Land here, tap the sky, Fly here, the tag lists Mars; it reads Real data there, and that is right, because nothing but the plain globe is drawn that close (no glow, see S4). |
| B3 Journey 3 | Fixed for Mercury (the Sun is in view, labelled) and Mars (the Earth is in view, labelled). Phobos is seen, but only in passing: see R2. |

## The should-fixes

| Item | Finding now |
| --- | --- |
| S1 Thread in Journeys | Fixed. The Thread's end shows in all three Journey 3 beats I opened. |
| S2 eye and eclipses | Fixed. In totality the eye line reads "dark sky: stars to magnitude 6.5". |
| S3 trail of a fast moon | Fixed. Io's trail is a smooth closed ellipse. |
| S4 rim glow | Fixed. At 847 km above Mars the disc is plain surface and the tag is Real data; from 16,610 km the glow is drawn and the tag is Illustration. |
| S5 sunrise line | Fixed. The HUD longitude follows the line (0° became 148.66° W). |
| S6 Journey words and checks | Fixed. `journeyWords.test.ts` ties the numbers in the text to the checks; Journey 1's ride is tagged Illustration. |
| S7 committed .pyc | Fixed. Removed and ignored. |

## New notes (not blockers)

- **R1. Nothing in CI draws the mid or high tier any more.** Every CI and local e2e run uses a software renderer, which now gets the low tier. The half-float buffer, bloom and anti-aliasing path is therefore untested by machine. I ran it by hand on high and found no error. Add one e2e that sets `khu.tier` to `high` and opens the default view, an eclipse and one Journey beat.
- **R2. Journey 3's Phobos beat shows Phobos for about a second and a half at a time.** The clock runs at 1.2 hours a second during the 6-second move, so the step arrives facing the place where Phobos was: empty sky and Jupiter. Phobos then rises through the view once every 9 to 13 seconds. The fact is shown (it rises in the west, again and again), but the first sight is an empty sky, and the test passes only because it waits up to 10 seconds for a label; on a slow machine the gap was 13.4 seconds here. Hold the clock until the move ends, slow this beat's rate so a pass lasts several seconds, and let the test look at the moment the step arrives.
- **Hebrew.** 207 strings in `docs/HEBREW-REVIEW-U2.md` await the owner's review. The audit did not touch them.
- **Still open by plan.** Hand-over item 6 (Earth `scattering`, U2-A20) is its own step with its own audit after this merge; U2 is not called done until it lands.
