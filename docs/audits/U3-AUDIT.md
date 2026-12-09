# Audit of U3: The stars

Auditor: Claude Fable 5.2, 9 December 2026. Pull request 11 at `bff7c5d` (2,172 files, of which 1,744 are star tiles and names; base `8b020a9`, no conflicts). This audit changes no code, no test and no Hebrew string.

## Verdict: NO-GO as it stands. Two blockers.

The engine work is strong: the star arithmetic matches its vectors, the catalogue is built reproducibly with its licences in order, and stars, deep time and exoplanets work on every tier. What blocks is the data's own claim and one Journey. The catalogue shows several hundred stars twice, and Journey 5 never draws the figures it is about.

The owner's decision card (U3-A5) and the Hebrew review are still open, so this would not merge today in any case.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `bff7c5d` | `check`, `guard` and Vercel green; `e2e` still running when I finished |
| `tools/guard.js` here | passes: no test deleted or loosened, frozen paths unchanged (101 test files on main, 126 here) |
| lint, typecheck | clean |
| unit tests | 1,558 pass in 101 files |
| e2e here | 302 pass, 28 skipped, 24.3 minutes (the machine was shared with my probes) |
| Frozen and pinned files | `packages/calendar`, SPEC-RAMBAM, `rambam-vectors.json`, `sky-vectors.json` and `journeys-numbers.json` are untouched; SPEC-SKY gains section 3.7 and changes nothing that was there |
| Limits | nothing under `packages/` imports three, react or the DOM; `@hebcal/core` stays in tests |
| The built catalogue | I decoded every tile of both trees with a scratch test: 109,400 HYG and 308,711 Gaia stars, no bad numbers; Sirius, Alpha Centauri, Barnard's Star and their motions are where they should be |
| My own probes, tier forced to high | Journey 4 and Journey 5 beat by beat with a picture each; Orion and the pole under deep time at −20,000, −4,800, +12,000 and +150,000 years; the Credits page; Lesson 3's crescent on mid. No page error |

## Blockers

### B1. About 650 stars are in the catalogue twice

A star found in both catalogues is meant to be kept once, from HYG. The match is by Hipparcos number, then by place within 3″ and 20% in distance. Two groups slip through.

- **Nearby dwarfs.** HYG's rows without a Hipparcos number carry rougher places, so 3″ misses them. Within 25 parsecs 509 Gaia stars sit within 30″, 10% in distance and 0.4 magnitude of an HYG star: 68 of the 142 Gaia stars inside 10 parsecs. They include Wolf 359 (HYG 118720 at 2.391 pc, Gaia 3864972938605115520 at 2.408 pc), Sirius B, Ross 248 and both stars of UV Ceti. Each pair stands a few thousand AU apart, so near the Sun the app shows two stars where there is one, and the list of the 32 nearest stars holds the same star twice.
- **Naked-eye stars.** 79 Gaia-only stars are brighter than magnitude 6.5 from home, 30 of them brighter than 5. Every one I looked at (the 25 brightest) lies within 0.5″ of an HYG star of the same magnitude; the two catalogues disagree on its distance by more than 20%, so the match fails. From home the two dots fall on each other and the star is drawn too bright; from anywhere else it splits into two stars tens of parsecs apart. Hipparcos is complete well past 6.5, so there should be none.

The honesty tag calls these stars Real data, and the manifest reports the merge counts as fact. Journey 4 flies straight through the neighbourhood where the doubles are thickest.

What a fix has to do: widen the match where it is safe (the same place within an arcsecond or two with the same brightness, whatever the distance; a wider place for HYG rows with no Hipparcos number when brightness and distance agree), rebuild, and pin it with tests on the built files: no Gaia-only star brighter than 6.5 from the Sun, and no Gaia star within 30″, 10% and 0.4 magnitude of an HYG star inside 25 parsecs.

### B2. Journey 5, "Orion falls apart", never draws Orion

In all seven beats the view is the bare star field: no lines, no markers, no names (I waited 12 seconds on each for the tiles). The constellation lines exist and work in Explore; the Journey does not switch them on.

- Beat 1 says "seven bright stars that we join into one figure". Nothing is joined.
- Beats 2 and 3 say the figure is 2.2°, then 40.8° out and "Orion is gone". With no figure and no ghost of where it stood, there is nothing to see change.
- Beat 4 asks for a tap on Alnilam from 1,500 light-years to the side, among thousands of unmarked stars. Only "Show me Alnilam" can pass it.
- Beat 6 says the Dipper breaks; the Dipper is not marked. Beat 7's mazalot are not drawn, though STATUS (U3-A7) says they are "the ecliptic line through the constellation figures".

JOURNEYS asks for the figure, its ghost, seven markers and the Dipper's bending lines. The e2e tests check the HUD text and the honesty tag, never the picture. This is the same failure as Journey 3 in U2 (B3 there): the words are right and checked, and the screen does not show them.

What a fix has to do: draw Orion's lines (and the Dipper's, and the mazalot figures with the Sun's road) in the beats that speak of them, keep the home figure as a ghost when stepping sideways, mark the seven stars in the side view, and test that the lines are on screen in each beat.

## Should fix

- **S1. "Find the Sun" with the Sun labelled.** In Journey 4's beats at 1.82 and 4.32 light-years the words say "Nothing marks it as special. Can you find it?" while a gold marker and ten piled labels (Sun, eight planets, Pluto, all on one pixel) sit on it. Hide the Solar System's labels once they fall within a few pixels of the Sun, and hide the Sun's during a find step, as the Prologue does for the Moon. The Thread still points home; that is by rule and is fine.
- **S2. The opening view fetches 111 data files, 57 of them Gaia tiles.** From home nothing in Gaia's tiles should be bright enough to draw. The false bright doubles of B1 are what make those tiles "wanted". Check the count again after B1; it should fall close to zero.
- **S3. No test looks at a star Journey's picture.** After B2, add the tiers too: Journey 4 and 5 on mid and high, as `lessonTiers.spec.ts` does for Lesson 3.
- **S4. Journey 4 says 4.32 light-years, the HUD says 4.31** at the same beat (the stopping point is a little short of the star). Stop where the words say, or let the HUD name the star as it does a moment later.

## What holds

- **Items 1, 2 and 8.** `packages/sky` passes all 108 vectors plus RAD-01 to 11; the radius rule is sourced and tags red dwarfs and supergiants Illustration.
- **Licences.** HYG (CC BY-SA) and Gaia (CC BY-NC 3.0 IGO) are in separate files, each hashed in the manifest; Gaia is marked non-commercial. The Credits page shows HYG, Gaia, the NASA Exoplanet Archive, d3-celestial and astronomy-engine in their own words.
- **Deep time.** Orion and the northern sky change as they should; the tag is Model inside 100,000 years and Illustration beyond; planets hide; the Calculator holds it at zero.
- **Journey 4's facts** agree with `journeys-numbers.json` and with what I know independently (the Sun at +0.44 in Cassiopeia from Alpha Centauri, Sirius beside Betelgeuse, the Sun in Hercules from Sirius).
- **R3 and R4 from the scattering audit are fixed.** On the mid tier Lesson 3's crescent is now a clean arc a pixel wide, and its test cannot pass on the marker.

## Views on the builder's flags

| Flag | View |
| --- | --- |
| U3-A1 Gaia licence | Done as the owner decided. |
| U3-A2 HYG moved to Codeberg | Keep the pin; the hash still matches. |
| U3-A3 COL-14's rounded input | The test obeys the rule: no expected value changed. Recommend the spec's author regenerate that vector's input with full decimals and leave the expected value and tolerance alone. Owner's call; not blocking. |
| U3-A4, A8 a link made beside a star opens the default view | Accept for this gate. Build the star focus id in U4, before public release: a shared link that silently opens somewhere else is a trap. |
| U3-A5 two U2 tests pin U2's state | Recommend approving, as with U2-A9: those two lines only, recorded as `REPLACED_U3`, then light the rungs and join the Journey lists. The card is the owner's. |
| U3-A6 the seen date | Fine as built: the Hebrew date is checked and the words name only the month. |
| U3-A7 Journeys 4 and 5 simplified | The missing slider, meter and switches are acceptable. The missing figures are not (B2). |

## A note on size

The pull request adds 28 MB of binary tiles to the repository in 1,744 files. That is workable, but every rebuild (B1 needs one) adds its full weight to history again. Worth deciding before U4 whether built tiles stay in git or move to a build step or release asset.

## Evidence kept out of the repository

Scratch files, not committed: three scratch unit tests that decode the tiles (nearest stars, pairs within 30″, Gaia-only stars brighter than 6.5 with their nearest HYG star) and two browser scripts (each Journey beat with a picture; the Credits page, the opening view's requests and the mid-tier crescent). Each can be rebuilt from the steps above.

---

# Re-audit after the fix pass (9 December 2026, head bde47a3)

**Verdict: NO-GO, one blocker, and it is small.** Both first blockers are fixed and I checked each myself. The new blocker (B3) is an error that fires on every frame while the view rests beside a star on the mid and high picture tiers, which is every real phone and computer. It is one line to fix. It was already there at the first audit and I missed it: I read its symptom (the HUD saying 4.31 light-years beside Alpha Centauri) as a rounding mismatch and filed it as S4. Not merged.

The owner approved the U3 Hebrew strings on 9 December 2026 (07:06 UTC), so nothing of the owner's is open; only B3 holds the merge.

## Checks rerun here at bde47a3

Guard, lint and typecheck clean. 1,649 unit tests in 103 files pass. End to end, desktop and phone: 327 passed, 39 skipped, 0 failed, in 24.8 minutes (slow because my probes shared the machine). The guard's new `REPLACED_U3` holds exactly the one approved line in `journeys.test.ts`; the `thread.spec.ts` change keeps its expect lines and only moves `acen` and `eye` to the lit loop, as approved under U3-A5.

On GitHub, no end-to-end job has finished on any commit of the fix pass: each run was cancelled by the next push (the workflow cancels a run in progress). Guard and check were green on bde47a3. The head has since moved to f2d321f, which changes two documents only (the Hebrew approval); its run was in progress when I wrote this. A merge needs one full green run on the final head.

## Blocker

### B3. Beside a star, the frame loop throws on every frame and the HUD freezes (mid and high tiers)

- **What happens.** Journey 4, beats "acen", "turn" and "sirius2" (the stops beside Alpha Centauri and Sirius), with `khu.tier` set to `high` or `mid`: once the flight lands, the page throws `TypeError: Do not know how to serialize a BigInt` about twelve times a second for as long as the view rests there (over 200 errors in half a minute). The HUD stays on its last line from the flight, "4.32 light-years from the Sun, toward Centaurus", and never says "115 AU from Rigil Kentaurus". The honesty tag and the link are published by the same call, so they freeze with it. I expect the same in Explore for any star reached by the ladder or "Fly here"; I did not test that path.
- **Why.** `whereAmI` (`world/hud.ts`, the `hud.where.fromStar` branch) puts the star's `id`, a `bigint`, into the HUD view. `sameView` (`state/publisher.ts`) compares HUD views with `JSON.stringify`, which cannot write a `bigint`. `sameView` checks the plain fields first, so while anything is moving it never reaches the `stringify`. At rest it does, and throws. The low tier stops asking for frames once the view is still, so it almost never gets there (it did throw 90 times on the low tier on the way out of the Sirius stop). The mid and high tiers keep drawing, so they throw without end.
- **Why no test saw it.** All end-to-end tests run on a software renderer, which gets the low tier; `starJourneys.spec.ts` reads "AU from Rigil Kentaurus" there. The new `starTiers.spec.ts` covers the two "find" steps and three Journey 5 beats on mid and high, none of them beside a star. No test fails on a page error.
- **Why it blocks.** Visiting a star is what U3 is for, and on every real device the visit throws on every frame and shows a stale HUD and a frozen honesty tag (CLAUDE.md: the tag is computed from what is on screen).
- **To pass.** Keep the `bigint` out of the published view (the id as a string) or compare without `stringify`. A unit test of `sameView` with a `fromStar` place. An end-to-end test on mid and high at Journey 4 "acen" and "sirius2" that the HUD reads "AU from …" and that no page error was thrown. Better still, make every end-to-end test fail on an uncaught page error.

## The first audit's items

| Item | Result | What I checked |
| --- | --- | --- |
| **B1** stars twice | Fixed, with a remainder (R1) | Decoded every tile of both trees in a scratch test. Gaia stars brighter than 6.5 from the Sun: 0 (was 79). My first net (30″, 10% in distance, 0.4 magnitude, inside 25 pc): 2, the two real pairs the new test names (was 509). The Gaia row of Wolf 359 is gone. 1,239 Gaia stars were removed and none added; of those, 983 lie within 10″ of an HYG star, 254 lie 10″ to 60″ from one with matching brightness and distance, and 2 have no HYG star within 60″ (one is brighter than 6.5; both acceptable). I found no sign of real companions lost in number. |
| **B2** Journey 5 drew nothing | Fixed on a computer | Walked all seven beats on high and mid: Orion's lines, the violet ghost of the home shape, the green rings, the Dipper, and the stick figures with the Sun's road are drawn and move as the words say. Picture attached to the thread. |
| **S1** labels in the "find" steps | Fixed, one thing left (R3) | No names are drawn in beats "sirius" and "acen". |
| **S2** 57 Gaia tiles from home | Fixed | The opening view now asks for 53 data files, 1 of them Gaia (was 111 and 57). The bound in `nodeNeed` is sound: a star no nearer the Sun than `sunR` can look at most `5·log10(1 − o/sunR)` brighter from a point `o` away. |
| **S3** no picture test for the star Journeys | Done in part | `starTiers.spec.ts` and `starFigures.spec.ts` are real picture tests. They miss the stops beside a star (B3). |
| **S4** 4.32 against 4.31 | Wrong diagnosis, mine | The HUD at that stop should read "115 AU from Rigil Kentaurus" and does on the low tier. The 4.31 I reported was B3's frozen HUD. Moving the stop to 4.316 light-years is harmless and can stay. |

## Not blocking

- **R1. About 130 faint stars are still in twice.** A wider net finds them: 92 Gaia stars lie within 5″ of an HYG star of the same brightness (most within 0.1 magnitude) but at a distance that differs by 15% or more, in a few cases several times over, and about 40 more inside 25 pc lie 5″ to 115″ from an HYG star with the same brightness and a distance 15% to 20% off. Nearly all are HYG rows with no Hipparcos number, whose distances are rough. All are fainter than magnitude 7.2 and most fainter than 11, so none shows from home, and the two copies sit parsecs apart, so no one sees a pair. It makes the manifest's "not already in HYG" slightly untrue (0.04%). The new test's net (30″, 10%, 0.4 magnitude) is the one the fix was tuned to; add the wider net when this is fixed. Do it with the next catalogue rebuild, not as a rebuild of its own (see the star files, below).
- **R2. Journey 5 on an upright phone.** The builder's stated limit is real and a little worse than stated: in beat 1 the whole of Orion is behind the lesson panel, and in beats 3 to 7 about half of each figure is. The phone test counts a line as shown when it is inside the canvas, even under the panel. Fix with the phone layout in U4, and make the test count only what is clear of the panel.
- **R3. The gold Thread gives the "find the Sun" answer away.** In Journey 4's two "find" steps the Thread runs straight to the Sun and ends in a ring on it. Hide the Thread until the hint, as the names are.
- **R4. HYG 82472** sits 3.70 pc from the Sun in HYG and 62.8 pc in Gaia (same place, same brightness). HYG's distance looks wrong, and the star would count among the nearest. Worth a look when R1 is done.

## The 28 MB of star files: recommendation

**Keep the built tiles in git.** The owner has said this recommendation is taken, so for the builder:

1. The tiles stay committed under `apps/web/public/data/stars`, hash-pinned in the manifest and tested as built files. Deploys stay a plain build, with no download from ESA or GitHub at deploy time and no Git LFS.
2. Rebuild only when the catalogue rule changes, and at most once in a phase. Collect catalogue changes (R1, R4) and make them in one rebuild at the start of U4's data work. B3 needs no rebuild.
3. Keep the build deterministic, so a rebuild that changes nothing changes no file.
4. Look again if the data folder passes 100 MB or the repository passes 500 MB (U4's galaxies may do it). At that point move the tiles to a release asset fetched at build time against the pinned hashes.

## For the owner

Nothing needs a decision before the merge. Later, and already known: U3-A3 (the spec's author regenerates COL-14's input; no expected value changes); the star link (U3-A4, A8) and the phone layout of Journey 5 are owed in U4 before public release; Gaia's tiles are non-commercial, so a paid or school version must be built without them (`KHU_NO_GAIA=1`).

---

# Second re-audit (9 December 2026, head 2dc4352)

**Verdict: GO.** B3 is fixed and nothing else blocks. Merge once GitHub's end-to-end run on 2dc4352 finishes green.

- **B3 fixed.** `sameView` now writes a `bigint` as text before it compares. I walked Journey 4's stops beside Alpha Centauri ("acen", "turn") and Sirius ("sirius2") on the high and mid tiers and on low: no page error in any, the HUD reads "115.2 AU from Rigil Kentaurus" and "630 AU from Sirius", and after Next it moves on to "70.4 light-years from the Sun". The new unit test reproduces the error on the old code path, and `starTiers.spec.ts` now stands beside both stars on mid and high and fails on a page error.
- **R3 fixed.** In the two "find the Sun" steps the gold Thread is not drawn until the hint; after it the Thread and the Sun's name show.
- **Checks here at 2dc4352.** Guard, lint and typecheck clean; 1,651 unit tests pass; the changed end-to-end files (`starTiers`, `starJourneys`, `thread`) pass, 37 passed and 15 skipped. I did not rerun the whole end-to-end suite: the change since my full run at bde47a3 (327 passed) is six lines of app code, and GitHub runs the suite on this head.
- **One new note, not blocking (R5).** Going from "acen" to "turn" in Journey 4, two beats at the same spot, the view swings out about five light-years and back over some eight seconds (the HUD passes 9.3 light-years from the Sun) before it settles where it started. It ends right and nothing is wrong on screen at rest. Make a move between two beats at one place a turn in place.

R1 (about 130 faint stars still in twice), R2 (Journey 5 on an upright phone), R4 (HYG 82472) and the rule for the star files are recorded in STATUS for U4, as recommended.

## Note on 32533cb (the CI time limits), 9 December 2026

The GO stands at 32533cb, to merge on a finished green run on that head. The change is time only: the per-test limit on GitHub goes from 60 to 150 seconds, and the new `starTiers` tests wait longer. No assertion changes, and none of these tests measures speed. I read the failed run's log on 2dc4352 (325 passed, 3 failed, 3 flaky, 41 minutes): eight time-outs at 60 seconds in older high-tier picture tests (`moonNight`, `tiers`, `lessonTiers`), as the builder says.

One correction to the builder's account: one assertion did fail, in the new mid-tier test "Journey 5, dipper" (`expect(c.ghosts)`, line 93). The test polls until the lines are counted and then reads the ghosts once, so it can read them while the flight is still landing. A longer wait for the lines does not close that gap. It is a race in the test, not a fault in the picture (on the mid tier at rest I saw the Dipper, its ghost and its rings complete). Poll for lines, ghosts and rings together. Not blocking, but it can flake.

For U4: the end-to-end job now takes about 40 minutes on GitHub, most of it the high tier drawn in software. Give the mid and high picture tests their own job, and watch the high tier's frame rate with 120,000 stars on a modest real device.
