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
