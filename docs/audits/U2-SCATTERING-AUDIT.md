# Audit of U2 step 12: the Earth's air (`scattering`)

Auditor: Claude Fable 5.2, 9 December 2026. Pull request 10 at `70867a3` (21 files, base `ef9ef68`, no conflicts). This audit changes no code, no test and no Hebrew string.

## Verdict: NO-GO as it stands. One blocker.

The model of the air is sound and matches its source. What blocks is how the new sky is drawn beside the Moon and the Sun: on the mid and high tiers the young crescent of Lesson 3 can no longer be seen. Those are the tiers every computer and phone with a real graphics chip picks, and before this pull request they drew the crescent.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `70867a3` | `check`, `guard`, `e2e` and Vercel all green |
| `tools/guard.js` here | passes: no test deleted or loosened, frozen paths unchanged (97 test files on main, 99 here) |
| lint, typecheck | clean |
| unit tests | 1,300 pass in 81 files |
| e2e here | 227 pass, 13 skipped, 9.0 minutes |
| The source's numbers | `EARTH_AIR` agrees with Hillaire's reference set (ground and top radii, Rayleigh, Mie, ozone layer, phase g) |
| The arithmetic | Read line by line, CPU and GLSL: transmittance, the Ψ = L₂ / (1 − f_ms) series, the phase functions and the per-lux units are right, and the two agree |
| A hand check | Zenith, Sun 45° up, green, single scattering: about 980 cd/m². The code gives 1,230 with haze and multiple scattering. Consistent |
| My own probes | Headless browser, tiers forced to low, mid and high: noon, low Sun, sunset, 20 minutes after sunset (west and east), night, the Earth from space by day and at a lunar eclipse, Mars, the Calculator, Lesson 3 step by step, Journey 3's Phobos beat. No page or shader error |

## Blocker

### B1. The sky and the bodies in it are drawn on two different scales, and the sky wins

The ground sky is drawn by `skyDisplayScale` (the eye adapts three quarters of the way to the zenith). The Moon and the Sun keep their fixed colours, now also multiplied by `horizonTint`. Nothing ties the two together. Toward the sunset the sky comes out at two to six times full white before tone mapping (my table from `skyRadiance`: Sun 4.5° down, 5° above the horizon toward it, display 1.95, 0.89, 0.69; Sun 5° up, 6.2, 3.8, 1.8), while the Moon at 5° is cut to 0.58, 0.29, 0.08 of a mid grey.

What that does on the mid and high tiers:

- **Lesson 3, "Seeing the crescent".** I opened the steps `spring`, `autumn`, `stations` and `compare` on low and on high and cut out the 200 pixels round the Moon with the labels hidden. On low the crescent and its dotted outline are plain in all four. On high both are gone in all four; only the small marker square is left. `stations` and `compare` are 20 minutes after sunset, the evening the Rambam's calculation says the Moon is seen.
- **The Sun is darker than the sky round it.** At noon and near sunset the Sun's disc is a beige dot inside a halo brighter than itself.

Before this pull request the mid and high tiers drew `gradient`, so this is a step back for nearly every real visitor, in the lesson the whole project is for. No test saw it because every lesson test runs on the low tier, and `tiers.spec.ts` reads sky colours only.

What a fix has to do (the builder chooses how): in the ground view, the sky, the Moon and the Sun go through one scale, so the Moon's lit part and the Sun's disc are never drawn fainter than the sky behind them when the model says they are brighter. Then pin it with tests on mid and high: in Lesson 3's `stations` and `compare` steps the crescent's pixels are brighter than the sky beside them, and the Sun's disc is not darker than its surroundings.

## Should fix

- **S1. The lessons are not drawn on the tiers people get.** R1's new tests cover the sky. Add at least Lesson 3 and the Prologue's "find the Moon" on mid and high, so the next change to the sky cannot hide the Moon unseen.
- **S2. Twilight comes out violet.** With the Sun 4.5° down the zenith is 8.8, 7.0, 20 cd/m² (red above green), and at sunset the sky 30° up is pink (554, 477, 694). This is the three-colour model's ozone taking green; a real twilight zenith is blue. It is the source as written, so keep it, but say so in STATUS as a known limit, and do not tune it by eye.
- **S3. The ground at sunset glows orange on mid and high** where the low tier keeps it dark. Check it is meant.
- **S4. The red ring round a night-side Earth is still unpinned**, as the builder says. I did not see it at the lunar eclipse of 14 March 2025 from 33,630 km. Journey 2's beat 7 names it; either a test shows it or the Journey's words should not promise it.

## What holds

- **R1.** `tiers.spec.ts` draws mid and high and fails on shader errors.
- **R2.** The Phobos beat lands with Phobos in the middle of the view; the unit test failed first, and the old `expect` line is untouched.
- **Honesty.** The sky and the Earth's air are listed as Model on mid and high, Illustration on low. The weakest item still wins.
- **Limits kept.** No logarithmic depth buffer; nothing under `packages/` draws; the Calculator's tests pass unedited; the low tier keeps `gradient`.
- **From space** the lit limb glows blue and the night limb stays dark.

## Recommendations on the two flags

### U2-A22: the eye still adapts to Phase 3's twilight number

**Recommendation: split it.**

- Now, in this step: the part that B1 needs. The sky and the bodies in the ground view share one drawing scale.
- Phase 4, as the builder proposes: feeding the computed sky into the eye, with the exposure constants of ARCHITECTURE 5.5 set again against the three scenes.
- Throughout: which stars show, and everything the Calculator and the Rambam's verdict say, stay on SPEC-SKY's rule. The computed sky may change how the picture looks, never what is counted as visible.

### U2-A23: clean air, black ground, a day zenith near 1,000 cd/m²

**Recommendation: accept it as sourced.** The figure is on the low side of a clear sky, not wrong, and while the sky is drawn relative to its own zenith it changes nothing on screen. A hazier or brighter air needs its own source and belongs with A22's Phase 4 work. Do not adjust the numbers by eye.

## Evidence kept out of the repository

Scratch files, not committed: a browser script that opens each scene per tier and saves a picture, a second that walks Lesson 3 and cuts out the Moon, and a scratch unit test that prints `skyRadiance`, `skyDisplayScale` and `horizonTint` for ten Sun heights. Each can be rebuilt from the steps above.

---

# Re-audit after the fix pass (9 December 2026)

Auditor: Claude Fable 5.2. Pull request 10 at `b7167ea`. This addendum changes no code, no test and no Hebrew string.

## Verdict: NO-GO. B1 is fixed; the fix brought one new blocker.

## What I ran

| Check | Result |
| --- | --- |
| `tools/guard.js`, lint, typecheck | clean; no test deleted or loosened |
| unit tests | 1,306 pass in 81 files |
| e2e here | 244 of 245 pass, 23 skipped. The one failure, `lighttime.spec.ts` line 6 (a file this pull request does not touch), passed 3 of 3 when run alone: a flake under load |
| My own probes | Lesson 3's four steps on low, mid and high, and on mid at `ef9ef68` (main) for comparison; noon, low Sun, sunset, twilight, the Prologue; the Moon in a dark sky on three evenings |

## B1 (the sky outshone the Moon and the Sun): fixed

- On the high tier the crescent and its dotted outline show in all four Lesson 3 steps, as on low.
- The Sun's disc is the brightest thing in its sky at noon, low in the west and at sunset.
- The ground at sunset is dark again (S3). S2 is recorded as a known limit. A22 is split and A23 accepted, as recommended.

## New blocker

### B2. In a dark sky the Moon is not drawn on the mid and high tiers

Standing in Jerusalem, 24 December 2026, 20:00 UT, a nearly full Moon 45° up: the low tier draws the disc; mid and high draw nothing where the label stands. On 16 December 2026 (a half Moon) on high:

| Time (UT) | Sky | Low tier | High tier |
| --- | --- | --- | --- |
| 15:50 | late twilight | the half Moon | a white flood round the Moon, more than 100 pixels across |
| 16:48 | dark | the half Moon | nothing: no Moon, and no stars near it |
| 18:00 | dark | the half Moon | nothing: no Moon, and no stars near it |

Cause, as I read it: the Moon is now drawn at `MOON_CD_M2` times the ground view's scale, and that scale has no upper limit. At night the sky is close to zero, so the scale and the Moon's colour run to hundreds of millions, past what the half-float buffer holds. The Sun is held to `SUN_DRAWN_MAX`; the Moon has no such limit. The new tests look at the Moon only at dusk, so none saw it.

A fix has to hold the Moon's drawn value (and the scale itself) to a sane ceiling, and pin it with tests on mid and high: with the Moon up in a dark sky its disc is drawn, it does not flood the view in late twilight, and the stars beside it still show.

## Notes (not blockers)

- **R3. On the mid tier Lesson 3's crescent is a marker and a few dots.** The mid tier has no anti-aliasing, so the one-pixel crescent and its dotted outline mostly drop out. This is the same on `main`, so it is old and not from this pull request, but mid is the tier a phone gets. It also means `lessonTiers.spec.ts` can pass on the marker square alone: its "brightest 12 pixels" are the marker's. Draw the crescent and outline at least a pixel wide on mid, and make the test measure something the marker cannot satisfy (hide the marker, or count bright pixels along the limb).
- **`lighttime.spec.ts` flaked once here** ("echo.Jupiter" stayed hidden for 5 seconds on a loaded machine). Worth a look, separately.

## Recommendation on U2-A24 (the red ring), accepted by the owner on 9 December 2026

Leave Journey 2's beat 7 and its words as they are. In `docs/JOURNEYS.md`, change the builder note to beat 7, and the matching row of the table of honest limits, to say: the ring of red light round the eclipsed Earth comes out of the `scattering` air only in a view close to the Earth; from the Moon's distance it is under a pixel and is not seen, and the eclipsed Moon's red stays decision S11's numbers. Do not add a close view now. If one is added later, it comes with a test that shows the ring.

---

# Second re-audit (9 December 2026)

Auditor: Claude Fable 5.2. Pull request 10 at `89f38b8`. This addendum changes no code, no test and no Hebrew string.

## Verdict: GO

B2 is fixed, B1 stays fixed, and nothing new blocks.

## What I ran

| Check | Result |
| --- | --- |
| GitHub CI on `89f38b8` | `check`, `guard`, `e2e` and Vercel all green |
| `tools/guard.js`, lint, typecheck | clean; no test deleted or loosened |
| unit tests | 1,308 pass in 81 files |
| e2e here | 269 pass, 23 skipped, 14.7 minutes; the light-time test that flaked last time passed |
| My own probes, low, mid and high | The Moon on 16 December 2026 at 15:50, 16:48, 18:00 and 20:53 UT (the last one 8° above the horizon) and on 24 December at 20:00 UT; Lesson 3's four steps; on high: noon, low Sun, sunset, twilight, night, a half Moon at dusk and by day, the Prologue, the Earth from space. No page or shader error |

## Findings

- **B2 fixed.** In all five Moon scenes the disc is drawn on every tier, with a modest glow on mid and high, no flood, and the stars beside it show. The scale has a ceiling (`SCALE_MAX`) and the Moon's drawn value is held to `MOON_DRAWN_MAX`. `moonNight.spec.ts` pins my scenes on all three tiers, desktop and phone.
- **B1 still fixed.** Lesson 3's crescent and outline show on high as on low; the Sun is the brightest thing in its sky.
- **U2-A24** is applied in `docs/JOURNEYS.md` as recommended.

## Notes (not blockers)

- **R3, carried over.** On the mid tier Lesson 3's crescent is still a marker and a few dots, as on `main`. STATUS defers it. It is the tier a phone gets, so do it before public release, with a test the marker cannot satisfy.
- **R4. A capped Moon loses its reddening.** `moonDisplay` applies the ceiling to each colour after the air's tint, so at night a Moon 8° up is drawn white, where the tint would make it amber. Apply the ceiling to the brightness and keep the colour.
- **The time box is used up.** Scattering took its two sessions. R3 and R4 are small drawing fixes and can ride with later work; they do not reopen the air.
