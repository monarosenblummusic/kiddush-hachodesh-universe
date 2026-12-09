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
