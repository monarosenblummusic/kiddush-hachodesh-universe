# Audit of R1: `packages/rambam-model`, the geometry behind the Rambam's tables

Auditor: Claude Fable 5.2, 16 December 2026. Pull request 18 at `aceef0d` (20 files; base `main` at `af5f7e8`). I did not write any of it. This audit changes no other file.

## Verdict: GO. No blocker. Three should-fixes, none of which has to hold the merge.

The package does what SPEC-RAMBAM-MODEL says. Every number in `rambam-model-vectors.json` came out of the TypeScript within 1e-6, in my own comparator and in both directions (nothing in the JSON is missing from the results, and the results carry no field the JSON lacks). The fits, the closures and the worst evenings came out of my own formulas, not the package's. On all 80,000 evenings of the sweep, not only the eleven, every arc of kind `calendar` carries the calendar's own integer and turns by it to 1e-9°, and no returned value is named like a field of `VisibilityResult`. The tests were written first and fail without the code. Nothing frozen was touched and no test was deleted or loosened.

One condition, which is not a finding: when this was written GitHub's `e2e` and `e2e-pictures` were still running on `aceef0d`. The pull request changes no UI. Merge on a finished green run.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `aceef0d` | `guard`, `check` and Vercel green. `e2e` and `e2e-pictures` in progress |
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0; `packages/rambam-model` is in the run, source and test configurations |
| `pnpm test` | exit 0; 2,394 tests in 137 files (2,227 on `main`; 167 new), as STATUS says |
| `pnpm -s guard` | exit 0; 168 test files on `main`, 173 here; no test deleted or loosened; frozen paths unchanged |
| `python3 -I docs/reference/rambam_model_ref.py --check` | "ok: rambam-model-vectors.json matches" |
| `pnpm build` | exit 0 |
| Frozen and reference files | `git diff origin/main...HEAD` touches nothing under `packages/calendar`, `docs/reference/`, `SPEC-RAMBAM.md`, `SPEC-RAMBAM-MODEL.md` or `CLAUDE.md` |
| Tests first | `e473ccc` holds the tests, the guard record and the package's manifest, and no `index.ts`, no `modelChecks.ts`, no `ARROWS` row. Checked out on its own: the three package test files and `modelChecks.test.ts` fail to load, `arrows-rambam.test.ts` fails two tests and `arrows-u1.test.ts` fails its table test. `7cd9bdc` adds five source files and changes no test file; no test file changes between `e473ccc` and `aceef0d` |
| Imports | `index.ts` has one import, `@khu/calendar`. No three, React, DOM, clock read or random number. `evening(29)` twice gives the same bytes. The new lint tests refuse every other package, three, React, `window`, `document`, astronomy-engine and Hebcal from inside the package, and refuse the package from `calendar` and every other package |
| The vectors, my own comparator | 2,553 leaves over the eleven evenings, the two enlarged examples, `constants` and `tolerances`: all agree. The `calendar` block of every evening equals `visibilityForN(N)` field for field, and `meanNode` equals `meanPositions(N).meanNode`. The 50 spot values under `functions` agree |
| The four fits, my own code from the calendar's tables | Sun 0.5426′ at 20°; latitude 0.4423′ at 80°; added degrees 0.7335° at 5° (p(d) built from the triangle, not from the package's formula; ρ(d) and p(d) agree with the package to 1e-10 for every whole d to 63); Moon 2.1692′ at 90° |
| The sweep, 80,000 evenings | 7,059 `OK` (32,947 elongation too large, 39,994 Moon behind the Sun). Sun 1.8603′ at N 311,843; Moon 3.6111′ at 39,274; latitude 3.0858′ at 20,611; the full construction against the rule 31.574′ at 10,484. All as the vectors |
| Geometry on every evening of the sweep | The full construction: the small circle's centre is 49;41 from the moving centre, the Moon 5;15 from the small circle's centre, the far-side point opposite the moving centre, the mean far point on the line from the far-side point through the small circle's centre, the mean Sun on the bisector of the double elongation's arc; `twiceElongArcsec` is `(2 × elong) mod 360°` and equals `dblElong` wherever the calendar returns it. The 3D Moon lies in the tilted plane (its dot product with the normal is under 1e-9) at exactly the calendar's true longitude. Evenings that are not `OK` return no table construction, no inclined circle and no horizon |
| The horizon layer, by unit vectors and rotations, every seventh `OK` evening | The Sun stands on the horizon in the west at `sunsetTurn`; the three altitudes and azimuths agree to 1e-8°; the Moon as seen stands on the horizon at `sunsetTurn + arcSpherical`; the turn is 5° past sunset |
| The naming rule, every evening of the sweep | No key of any result (`sun`, `moonTable`, `moonFull`, `inclined`, `horizon`, `spheres3d`) is one of the calendar's 42 field names. An arc's `field` and a ladder bar's `id` name a field only where `value` is that field's integer. Model arcs carry `value: null` and `field: null`. The package exports no name that is a calendar field |
| The guard record | With `REPLACED_R1` the guard accepts `arrows-u1.test.ts` as it stands; without it the guard reports that one test; with it, a different change to the same line (a row dropped) is still refused. The file's diff is one added line, `"rambam-model": ["calendar"],` |
| The sweep test's cost | 0.35 s here for the 80,000 evenings; the package's three test files run in 0.7 s. My fuller pass, `evening(n)` on every N with the checks above, took 1.9 s, of which the calendar is 0.2 s |

## Blockers

None.

## Should fix

### S1. R0-4 is narrowed, not closed, and SPEC 13 item 1 says "before R1 closes"

What I could open from this session (allowed hosts only):

| Size | What I read | Where |
| --- | --- | --- |
| 5;15, the small circle | "Ptolemy established a ratio of 60 : 5+1⁄4", footnoted to Toomer 1968 | English Wikipedia, "Hipparchus", section on the Moon's orbit |
| 5;15, 10;19, 49;41 together | Ptolemy's distances in Earth radii, Almagest V 13: mean distance at the new and full moon 59, at the half-moons 38 43/60, radius of the small circle 5 10/60; greatest distance 64.17, least 33.55. Cited there to Toomer, *Ptolemy's Almagest* (1984), pp. 251 and 259 | K. Krisciunas, "Determining the Eccentricity of the Moon's Orbit without a Telescope", arXiv:1001.1432, note 8 |
| 2;04,45, the Sun | "His almost exactly correct value obtained for the Sun's eccentricity is better than the values determined by both Copernicus and Brahe", cited to van Dalen 2007. The number itself is not on the page | English Wikipedia, "Al-Battani" |

The second row is the same three sizes on the scale where 60 parts are 59 Earth radii. 5;15 × 59/60 = 5;09,45, printed 5;10. 39;22 × 59/60 = 38;42,38, printed 38;43; and 39;22 is 60 − 2 × 10;19, so the offset is 10;19 and the carrying circle 49;41. That is a read source for the Moon's sizes, at one remove and to the nearest minute.

For the Sun, a web search returned the wording "2;4,45 parts out of 60" from Benno van Dalen's entry "Battānī" in *The Biographical Encyclopedia of Astronomers* (ed. Hockey and others, Springer 2007, pp. 101–103). I could not open the entry: `islamsci.mcgill.ca` is outside this session's network settings (so is `farside.ph.utexas.edu`). A search summary is not a reading.

Still to be read directly: 2;04,45 in the van Dalen entry or in Nallino's edition of al-Battani; 10;19 and 49;41 in Almagest V 4 (Toomer). Until then the spec's own condition is unmet. This pull request shows no number to anyone, and the fits hold the sizes to the Rambam's tables whatever their source, so I do not hold the merge on it. Either the readings are made, or the owner moves the condition to "before any chip cites a size" (R2) and STATUS says so. Record the table above under R0-4 in either case.

### S2. Nothing in CI ties the vectors file to its generator (with R1-3)

R1-3 is right that `FROZEN` is the wrong tool: it would block the regeneration that S1 may still require. But today the only thing that proves the JSON is the script's output is `rambam_model_ref.py --check`, and CI does not run it. A hand edit of the JSON with a matching edit of the TypeScript would pass `guard`, `check` and every test. One step in the `check` job, `python3 -I docs/reference/rambam_model_ref.py --check`, closes that without freezing anything: a changed size then has to go through the script, the spec and the JSON together. The line in CLAUDE.md naming the file beside `rambam-vectors.json` and `sky-vectors.json` is the owner's, with R0-5.

### S3. Three loose ends of the enlarged view, before R2 draws it

None affects a true-scale result or a vector. All are outside what the Python reference exercises (R1-4).

- `moonFullModel(…, enlarge).latitude` uses 5° whatever `enlarge.tilt` is, while `inclinedModel` and `spheres3d` use the enlarged tilt. One evening, two tilts.
- In an enlarged result `closureArcsec`, `missParts` and `minusCalendarArcsec` are still returned, measured to the enlarged body. For N = 29 at the default factors the Sun's "closure" is about 6.6°. They are not closures there and must not reach a chip. Omit them when a factor is not 1, or say so in the type.
- `enlarge.tilt` has no upper bound. A factor of 20 is accepted and gives a tilt of 100°. SPEC 8 rule 6 bounds the other two factors only; it wants a third bound (the tilt under 90°, or a smaller limit the owner picks), with a test.

## The flags in STATUS

- **R1-1, the one changed pinned line.** Correct and correctly recorded. The change is exactly the new row. The record names the file, the test, the old line, the new line and the amendment; ARCHITECTURE 2 on `main` does say "New row for `ARROWS`: `"rambam-model": ["calendar"]`". The expectation is not loosened: it pins a larger table, and the new row has its own lint test file. It awaits the owner's confirmation, as STATUS says.
- **R1-2, no `web` row.** Reasonable. `ARROWS` never had a row for the app, and the new test proves the app may import the package. ARCHITECTURE 2's sentence "the row for `web` gains `rambam-model`" describes a row that does not exist; correct the sentence at the next amendment.
- **R1-3, the vectors are not guard-protected.** Reasonable as far as it goes; see S2.
- **R1-4, the enlarged arcs and the enlarged 3D Moon.** Done as SPEC 8 rule 3 reads: the five arcs at the Earth go to the enlarged body with `toScale: false` and keep the calendar's `value`; arcs at a circle's centre are unchanged; a factor of 1 changes nothing; with only the Sun enlarged, only the Sun's two arcs are marked. The enlarged 3D Moon still lies in the tilted plane. See S3 for what is left.

## Remarks

- **The rule that numbers shown as the Rambam's come only from the calendar holds.** The only integers the package passes on are arc `value`s, ladder `value`s and ladder `step`s. Two steps are differences formed here from two calendar integers, as SPEC 6.2 defines them: `long2 − long1` and `long3 − long2`. On all 7,059 `OK` evenings `long3 − long2` equals the calendar's own `circuit` in size, and `adj4` and `geo` are passed through. If the app labels the third bar's step, it can read `circuit` from the calendar.
- **In the spec, outside section 14's surface, and not built.** Section 7.1's carrying of the small circle and the carrying circle into the tilted plane (`spheres3d` returns the Moon, the Sun, the normal and the head only); section 7.2's shell radii (34;07 to 65;15, and the Sun's shell); section 9.3's "the package returns only the item's id and its tag" (results carry no item ids and no tags; an arc has `kind` only). None is asked of R1 by section 14 or by the vectors. R2 and R7 need to say where each lives, and the honesty tag must still be computed from what is on screen.
- **Beyond section 14.** `equatorial`, `settingTurn`, `altAz`, `latitudeCircleFormFit`, `wrap360`, `wrap180`, `CONSTANTS` and `TOLERANCES` are exported as well. All are used by the vectors or the tests, and STATUS lists the first four.
- **The naming test covers eleven evenings.** It reads its list of field names from `visibilityForN(29)`, which has all 42. I ran the same rule over the whole sweep and it holds.
- **One test proves nothing.** `fits.test.ts`, "a fit fails when the tolerance is not met", asserts `f.ok === (f.max <= f.tolerance)` on a passing fit. The real negative case is in `modelChecks.test.ts` (a claim of 2′ for the Moon's fit fails). Harmless.
- **A test title is now stale.** The U1 table test is still called "has the three new rows and leaves the others as they were" and now pins four. Renaming it would need its own guard record; leave it.
- **The package enters the app's main bundle now.** `checks.ts` is imported by the lesson panels, so the five `model.*` checks and what they call ship with the app before any Rambam screen exists. A few kilobytes. ARCHITECTURE 6.4's "loaded on demand" speaks of the mode, not the package.
- **The margin at 5°.** The added-degrees fit passes 0.75° by 0.016°, as the spec warns. The test pins both the tolerance and the measured value.
- **STATUS.** Its counts (2,394 tests, 167 new, 173 test files), its fit and closure figures and "about a second" for the sweep are all as I measured.
- **Text.** No user-facing string is added. The two `RangeError` messages are for developers. No exclamation mark, no Touger text.

## To reach merge

A finished green GitHub run on the head. The owner's confirmation of R1-1. S1 to S3 may follow in R2's first commits; S1's table belongs in STATUS under R0-4 now.
