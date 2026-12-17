# V2 audit: the Sun, far worlds as points, city lights and earthshine (PR 27)

17 December 2026. Independent audit standing in for Fable. Audited `claude/project-thread-jcgpi2` at `0aada0f` against `main` at `10722b5` (`git diff 10722b5..HEAD`, 25 files, +1,401 / −60). Nothing in the repository was edited, committed or pushed. Two throwaway probe test files were run inside `apps/web/src` and then deleted.

Run by me: `pnpm -s test` (169 files, 2,816 tests, all pass), `pnpm -s typecheck` (clean), `pnpm -s lint` (clean), `node tools/guard.js` ("no test deleted or loosened; frozen paths unchanged", 215 test files on main against 218 here). `git diff --stat 10722b5..HEAD -- packages` is empty.
Not run, as instructed: Playwright/e2e, `pnpm build`, preview. So no picture was taken. Every finding about the picture below comes from reading the code and doing arithmetic.

## Verdict

**NO-GO as the gate stands. It becomes GO with should-fixes once B1 is done and the e2e run is green.** The code is sound where it matters most. D7, D8 (with the V2-1 blend), D9, D6 and RS4 are built correctly. Their unit tests would fail on `main`'s logic. No test was loosened, and nothing frozen or under `packages/` was touched. B1 is a gate-report problem, not a code problem. S1 to S4 are small code fixes and should go in the same pass.

## Blockers

**B1. The gate report is a draft. It contradicts the code and records no end-to-end or frame-time result.**
`docs/STATUS.md:233,236` against `apps/web/src/render/hdr.ts:14-18`.
- STATUS V2-6 says "ECL-06 and ECL-01 pass under AgX on the low tier (Fable predicted a fail). RESULT_AGX".
- The constant's comment says the opposite: "AgX was tried in V2 and not kept … it lifts the darks, so the eclipse test's dark ocean (ECL-06) no longer reads dark".
- `**Checks.** CHECKS_V2` is a placeholder.
- The design's step 7 asked for three things, and none is in the report: before-and-after sheets on low, mid and high; draw calls and median frame time in the Solar System view and at the far rung, on desktop and phone (D12, as V1b-9 did); and the named e2e runs per step. Those runs matter: ECL-06 first, Mercury's night side (Q1), `smallBodyPictures` S4 and `smallWorldJourney` near the Sun's glare (predicted "at risk"), and the ground pictures now that planets are points.
- Q1–Q3 are recorded as "built as recommended while the owner's card was open". The gate must say that the owner still has to answer them.

Why it matters: CLAUDE.md says "Stop at the gate and report in STATUS.md". This PR cannot be judged GO without the e2e result, and the AgX statement is one of two contradictory facts.

Fix:
- Fill in RESULT_AGX with which tests passed and failed under AgX, and why ACES was kept. Make hdr.ts's comment agree with it.
- Fill in CHECKS_V2 with the full e2e run on both projects and the `ladderFar` numbers.
- Attach the sheets.
- Mark Q1–Q3 as owner-pending.

## Should fix

**S1. Past 15,000 AU the Sun is drawn twice, and the far sky pays for the small bodies' pass.**
`SolarLayer.ts:633` (`placePoint` for every placed body, the Sun included) and `world/starSky.ts:71-74`.

What happens:
- `solarPlacements` always places the Sun with alpha 1.
- With `ctx.points` set, the layer draws the Sun's point whenever it is above the limit. That holds out to about 30 pc: −2.6 mag at 10¹⁶ m, −0.2 at 1 pc.
- Past `SUN_AS_STAR_PC` (15,000 AU) the star sky also draws `SUN_STAR` in the same direction.
- Both are additive star sprites, so the Sun shows about 0.75 mag too bright, and near 15,000 AU its point also gets a boost of 1.4.
- D4 and F5 say past 15,000 AU "the star sky draws it as now".

It also breaks D12's claim that "the far sky pays nothing":
- `points.visible` is true whenever any point is shown, on screen or not.
- So `Sky.tsx:605` now runs an extra `gl.render` of `smallScene` every frame for `ladderFar`'s far band from 10¹⁵ m to about 10¹⁷·⁸ m.
- On the low tier near 10¹⁵ m (6,700 AU, Sun about −7.6 mag, d about 14) the glare is also drawn when the Sun is on screen (R about 13 px).

Fix: in `placePoint`, skip the Sun when its distance from the eye is over 15,000 AU (`SUN_AS_STAR_PC`). Optionally set `points.visible` only when at least one point is on screen. Add a unit or e2e check that `data-points` holds no `Sun` at `dist` of 10¹⁶ m.

**S2. The Calculator's planets are now hollow reticles with no light inside.**
`Sky.tsx:517` (no `points` in the Calculator), `SolarLayer.ts:280-281,631`, `EarthMoonLayer.ts:168-169`.
- The comment at `SolarLayer.ts:132` says "Absent (the Calculator …): discs and dots as before". That is no longer true.
- The 6 px coloured dot was replaced everywhere by `pointerMaterial`, four ticks with an empty centre, at 0.6 opacity.
- With no `points`, a planet's sub-pixel disc is all that sits inside the reticle. In a ground sky that disc is 0.03–0.2 px, so nothing shows.
- The Calculator's tests are DOM tests, so nothing catches this. It changes the picture of the Calculator, whose sky CLAUDE.md says stays locked.

Fix, either of:
- pass `points: { limitMag, sunSeen: 1 }` in the Calculator branch, using its own locked `limitMag`, which is deterministic; or
- keep the old dot material when `ctx.points` is absent.

Say which in STATUS.

**S3. D11 is half built, yet ARCHITECTURE 6.6 now says it is whole.**
`SolarLayer.ts:582-583`, `EarthMoonLayer.ts:447-449`, and the ARCHITECTURE 6.6 sentence added at `docs/ARCHITECTURE.md:649`.
- `phaseGain` returns `extrapolated`, but no caller reads it. Only points push to `brightnessExtrapolated`.
- The design's item also covers "a disc [that] carries a gain on an extrapolated formula".
- Cases: Mars past 120° of phase (any close view of its crescent), Mercury outside 2.1–169.5°, the Moon past 170° (the new-Moon earthshine view). Each is drawn with an extrapolated gain and tagged Real.
- The effect is narrower than it looks. When that disc alone sets the floor, its gain cancels (Q1). The tag matters when another disc sets the floor.
- But the new 6.6 text says "where packages/sky flags that brightness as extrapolated it is a Model". So the docs and the code disagree on a non-negotiable.

Fix: in both layers, push the body to `brightnessExtrapolated` when `gain !== 1 && phaseGain(...).extrapolated` and the disc is drawn. Merge the Earth–Moon layer's list in `Sky.tsx:523`. Add a `hud.test` case or an e2e case with Mars at about 140° of phase.

**S4. The step the owner will notice (D4, D5) has no end-to-end test, and D3's test reads a self-reported number instead of the picture.**
`e2e/bodyLight.spec.ts:345-363` is the only V2 picture test of steps 4 and 5. Missing from the design's section 3:
- "The far Sun is one bright point with glare" (pixel counts within 60 and beyond 120 px).
- "A far planet is a point of its own colour, not a dot" (Shade your eyes, Jupiter).
- "Disc into point without a jump".
- "The half Moon beside the Earth is darker than alone" (the only test of Q1 in the picture).

The D3 test asserts `data-glare > 20`, which `updateGlare` writes about itself. The ground half (`data-glare` "0") is guaranteed by `Sky.tsx:518`'s `standingOn === null`, so it cannot fail. Points, the disc's fade and the reticle have unit tests of the pure functions only, nothing on how they are wired: attribute names, pixel ratio, the pass, blending.

Why it matters: the V1b audit's S4 found that new picture tests passed on the old picture. Here, for step 5, none exist.

Fix: add the four design tests above (additions, allowed by 12.3), and a pixel check for the glare, such as "over 150 px above 200 within 60 px of the far Sun; under 20 beyond 120 px".

**S5. Two V2 tests are looser than the design asked. Not loosened from an existing test, so the guard does not see it.**
- `world/phaseGain.test.ts:45`: every table entry within 0.075. The design asked ±0.02 at the Moon's 60° and 90° and Mercury's 120°. Measured: Moon 0.468 and 0.367, Mercury 0.260, so ±0.02 already passes. At 0.075 a 20 % regression of the half Moon's gain would still pass.
- The design's "for the Moon every 10° to 150°, `lawDisc × gain` equals `skyPhase` within 2 %" is missing. Measured: 1.000 at every 30°.
- `bodyLight.spec.ts:318`: D7 asserts `data-limit > 5`. The design said at least 6.

Fix: tighten to ±0.02 for 0–120° and keep 0.075 at 150° (the design's own 150° column is off by 0.02–0.07 from what the code computes). Add the `lawDisc × gain` check. Assert `data-limit` ≥ 6 if the run shows it holds.

## The builder's deviations (V2-1 to V2-4)

- **V2-1 (the 300-fold step fixed by a geometric blend; the e2e bound is 10 per 0.01 rad, not 3): accept.** The cause is real: `litInView` comes in grid cells, and the floor's linear `wLit` stepped. `worldsTarget` is continuous in `w`, and the unit test "one grid cell … under 2 times" fails on the linear form. The remaining ratio is a change in the target, which `stepAdaptation` follows over real seconds, so the picture does not step in one frame. Keep the flag for Fable. Do not widen the band.
- **V2-2 (the HUD line says "the light of Earth" while the lights are drawn): accept.** This is the design's own F4.
- **V2-3 (D7 on true sizes; points without the eclipse factor): accept the first, follow up on the second.**
  - True sizes are right for the eye, and `eye.ts` has no drawn sizes. The cost: an enlarged planet drawn over the Sun leaves its low-tier glare ring visible round the planet.
  - Points without the eclipse factor: a Moon in the Earth's umbra, seen from afar, is a full-bright point. Its disc is dark, so the disc-to-point blend jumps by up to about 10⁴. The fix is small: multiply `br.lux` by the eye's `eclipseFactor`. Do it with S1.
- **V2-4 (pointers stay in the banded scene): accept.** The cost is unchanged from the dots. Note that the 0.6 opacity compounds once per band: about 0.84 over 2 bands and 0.94 over 3. The design's reason for the small bodies' pass still stands for V3.

## Notes

**N1. Correctness checks that passed.**
- Units: `placePoint` and `updateGlare` convert AU to km correctly (`KM_PER_AU_POINTS`, `sunMagnitude(dAu)`).
- Axes: `sunDir` in the Earth–Moon disc is unchanged from V1b, and `discInRect` uses the view basis three's camera builds.
- No stale state:
  - `baseScene` and `sunSeenNow` live inside the frame.
  - The point buffers, `pointsShown`, `brightnessExtrapolated`, `sunDrawn` and the glare are reset each `update`.
  - The Moon's `khuE` is reset at `EarthMoonLayer.ts:427` before the gain is applied.
  - RS4's glow is corrected after `dress`.
- NaN guards: `bodyPoint(0)`, `discInRect` at zero length, and `worldsTarget`'s 1e-9 floors.
- The Calculator branch keeps `targetFor` equal to `max(L_DARK, floor)`, as before.
- In-space only: D7 (`standingOn === null`) and the glare.
- From the ground: the Sun keeps `bodyColor` and `sunDisplay`, and the Moon gets no gain (`physical` is false on the Earth).

**N2. Tests checked to fail without their fix:**
- `v2Exposure.test.ts`: D7 `eyeScene` behind the Earth, the `worldsTarget` grid-cell test, and `discInRect` 0 where `discInView` gives 1.
- `phaseGain.test.ts`: the floor scales with the gain.
- `hud.test.ts`: the D11 item.
- e2e, by reading: the city lights (old exposure 28 cd/m² or more), D7 `data-by` not Sun, the no-step test (300×), and D2's centre over 220 (the old flat `#ffd36b` reads about 212 grey and has no limb).
- RS4's reorder has no test of its own. The existing extra `invalidate` would hide a regression in e2e.

**N3. `discInRect` (as designed) underestimates large discs.** Measured, 60° vertical view at 16:9, the horizon across the middle of the view:
- at 400 km altitude it gives 0.17 (`wView` 0.70) where the cone gave 1;
- at 2,000 km it gives 0.29 (`wView` 1).

It is fine for the tested views. In low-orbit views looking along the horizon, the floor's weight on the Earth falls by about 30 %. Look at one such view in the gate's sheets.

**N4. Frame cost (`ladderFar`), by reading.**
- The Solar System band gains one `smallScene` pass: about 30 points, the glare quad up to 384 × 384 px additive, and the 17 px pointer sprites with `discard`.
- The far band gains the same pass between 10¹⁵ and about 10¹⁷·⁸ m (S1). So both sides of the ratio grow by about one small pass. The bound (twice the solar median plus 16.7 ms) should not get tighter, but the phone project has sat on its bound before (V1b-9).
- On the CPU: `sunSeenFrom` walks every body once a frame when the Sun is in view; `brightnessAt` and `phaseGain` (cached) run per body; `worldsTarget` makes 3 floor passes, twice a frame. All small.
- Record draw calls and the median per band at the gate (B1).

**N5. The glare is written linear to an sRGB canvas.** `materials/glare.ts` sets `toneMapped: false` and has no `colorspace_fragment`. Its falloff reads darker and slightly pinker than the disc's colour. Cosmetic: add `#include <colorspace_fragment>`.

**N6. Points are drawn before the bodies with no depth.** A moon's point in front of its planet's disc is hidden by that disc (for example, a Galilean moon as a point transiting Jupiter). This follows from the design ("a planet in front covers it"). Record it as a known limit.

**N7.** `render/exposure.ts:174-180`: the inserted functions sit between `highlightFloor`'s JSDoc and its body, so that doc now attaches to `highlightFloorBy`. Move it back down.

**N8. i18n and tone.**
- One new key, `hud.why.brightnessExtrapolated`, in en and he.
- `docs/HEBREW-REVIEW-V2.md` lists it with the right path.
- The English is plain and adult. No other user-facing string changed.
- Nothing under `packages/` changed. `world/points.ts` imports only `@khu/sky`, `render/exposure.ts` (pure) and `world/sky.ts`; no three, no DOM.

**N9. Design items left out without a flag.**
- `brightnessAt` returns `extrapolated`, but `eye.ts` never applies it to the HUD.
- The design's `eye.test.ts` "without `hides` the scene equals today's, value for value" was not written. `hides` was not built: `eyeScene` computes D7 itself. The existing eye unit and e2e tests cover the unchanged path only where the Sun is not covered.
- The Sun from the ground on the low tier stays `#ffd36b` yellow, where D2 said white. The conservative choice; say so in STATUS.
