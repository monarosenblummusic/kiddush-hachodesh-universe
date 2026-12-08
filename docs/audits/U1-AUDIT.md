# U1 audit — pull request 4, "U1: Observer core"

Auditor: Claude Fable 5.2 (independent of the build session) · 8 December 2026
Read: branch `u1` at `53e5db6`, against `main` at `2547982` (42 commits, 65 files).
Measured against: CLAUDE.md, ARCHITECTURE v2 (most of all 3.1, 4.3, 4.4, 4.7, 4.9, 6.5, 6.6, 12.3–12.5), JOURNEYS 2–3, and the gate report in `docs/STATUS.md`.

This audit changes no code, no test and no Hebrew string. It adds this file only.

## Verdict: NO-GO for merge as the branch stands

One blocker (B1): three ordinary taps leave the sky dead until the page is reloaded.

Everything else the gate report claims was reproduced. With B1 fixed and covered by a test, the verdict becomes GO. S1 to S3 below should be fixed in the same pass, because each one is visible to a first-time visitor.

Migration rule 7's last condition ("the Fable gate audit has read the branch") is now met. The old rig may be removed, in its own commit, after the fixes.

## What I reproduced

| Claim in the gate report | Result | How I checked |
|---|---|---|
| Lint and typecheck clean | Confirmed | `pnpm lint`, `pnpm typecheck` at `53e5db6` |
| 592 unit tests pass | Confirmed | `pnpm test`: 34 files, 592 passed |
| Guard passes | Confirmed | `node tools/guard.js origin/main`: 17 test files on `main`, 39 on the branch, no violation |
| Frozen paths unchanged | Confirmed | No path under `packages/calendar/`, and none of the three frozen documents, appears in the diff against `main` |
| `app.spec.ts`, `camera.test.ts`, `clock.test.ts`, `url.test.ts`, `pin.ts`, `model.ts`, Calculator `format.ts` not edited | Confirmed | Not in the diff |
| `CalculatorPanel.tsx` changed only where it writes the clock | Confirmed | One import, `pinClock` now calls `lockClock`, one unmount effect that unlocks |
| End to end, default (switch unset) | Confirmed: 58 passed, 4 skipped | Run locally |
| End to end, `rig` | Confirmed: 50 passed, 12 skipped | Run locally |
| End to end, `observer` | Confirmed by CI | `e2e (observer)` succeeded on `53e5db6` |
| CI on the final commits | Green | On `53e5db6`: `check`, `guard`, `e2e (rig)`, `e2e (observer)` all succeeded, for the push and for the pull request |
| The M2 picture test has teeth | Confirmed | With depth bands replaced by one `depthRange` pass in `Sky.tsx`, "M2: the Sun is on screen in a close view of Mars" fails. Restored afterwards |
| Parity is bit-identical | Confirmed by reading | `parity.test.ts` uses `toStrictEqual` on position and on the quaternion three.js receives: 10 bodies × 3 distances × 3 dates × 7 inputs |
| Golden file has 106 links, recorded before camera code changed | Confirmed | 106 answers; commit `7c1411d` (step 2) precedes step 4 |
| No package imports three, react or the DOM; `@hebcal/core` in tests only | Confirmed | Lint passes; no non-test file imports Hebcal |
| Depth-band pass budget | Confirmed, with a margin | Over 4,000 random views the Solar layer never wanted more than 2 bands |

Not re-measured by me: the T-F7 error figures behind flag U1-A1 (1.00–1.08 m at 15,000 AU). They agree with ARCHITECTURE's own table (one step is 0.27 m at 15,000 AU, and `relative()` rounds several times).

## Blocker

### B1. "Fly here" while standing breaks the sky about ten seconds later

**Steps.** Open `/?jd=2461383.5&focus=Earth&lang=en&v=2&ctl=stand&site=40,-74&look=250,20` (or tap the Earth and press "Look from here"). Tap the sky. Press "Fly here". Wait ten seconds and drag.

**What happens.** Every frame throws `Error: unknown frame SITE:Earth:40,-74`. I counted 164 uncaught errors in a few seconds in a headless browser. The sky is black and stays black. The address bar reads `focus=Earth&dist=0`, so a reload does not bring the view back either.

**Why.**
- `apps/web/src/world/menu.ts:44` stores the point in `eye.frame`, the frame the eye happens to be in. While standing, that is the `SITE` frame.
- Nothing holds that frame. `FrameManager.sweep` (`apps/web/src/world/frames.ts:56-67`) detaches it after 10 seconds, and `observerPose` then asks the tree for a frame that is gone.
- ARCHITECTURE 4.7 says "the observer holds its anchor's frame". No app code calls `FrameManager.site()`, `FrameManager.hold()` or `tree.hold()`. Site anchors survive only because `ensureSite` refreshes a timestamp each frame.
- ARCHITECTURE 4.4's home-frame rule says a free point is stored in the frame of the nearest thing (a `BODY` frame or SOLAR), not in a turning site frame. Stored in a site frame, the point also turns with the Earth. That second effect happens in TOPO as well (standing exactly in Jerusalem), where there is no crash.

**The same path is open** when "Fly here" is pressed during the first half of a flight that left a site, because the flight's pose is then in the site frame too.

**What a fix needs.** A point anchor expressed in an inertial frame (EARTH or SOLAR by the home-frame rule), the observer truly holding the frames its anchor and its flight use, and a test that stands at a tapped site, flies to a point, sweeps past the 10 seconds and asks for the pose.

## Should fix

### S1. Orbit lines are cut by the band planes (a picture that differs from `main`)

Orbit lines have no depth item, so a band's planes follow the bodies only.

- **Far side.** In the default Mars view (`/?jd=2461383.5&focus=Mars&lang=en`), `main` draws one pass out to 18.4 AU. The branch draws one band out to 10.88 AU, the depth of the farthest body in front of the eye. One orbit line that `main` shows near the top of the screen is missing on the branch (509 differing pixels in that strip; the rest of the sky is identical).
- **Between bands.** 800 km above Mars the bands are 7,200 m–7,660 km and 2.70–10.88 AU. Nothing between 7,660 km and 2.70 AU of depth is drawn, so orbit lines vanish there. `main` drew them out to 0.48 AU.

Places: `apps/web/src/render/Sky.tsx:117-147`, `apps/web/src/world/camera.ts:91-134`, the orbit lines in `SolarLayer.ts`. The Earth–Moon layer already gives its orbit line a depth item of its own (`EarthMoonLayer.ts:199`); the Solar layer does not. ARCHITECTURE 12.5's condition for U1 is "everything that worked still works".

### S2. On the opening view the HUD does not name the Earth

At the default view (Earth, 1.6 million km) the HUD reads "1.33 million km from Moon" on some dates and "0.9743 AU from the Sun" on others. It never says "from the Earth".

Cause: `SYSTEM_SHARE = 0.01` (`apps/web/src/world/hud.ts:20`, used at `:47`) gives 1.496 million km for the Earth, and the default distance is 1.6 million km. The anchor then fails its own test and the nearest other world, or the Sun, is named. This is one of the display thresholds of flag U1-A8. The body you are orbiting should win at least out to its default distance.

### S3. After "Fly here" the link and the "Fly to" bar say you are at the Earth

`worldViewAt` falls back to `"Earth"` when the anchor is a point (`apps/web/src/state/publisher.ts:59`), and `linkFields` writes no position for it. The address bar becomes `focus=Earth&dist=0&v=2&ctl=orbit&az=…&el=…`. `dist=0` is below the parser's minimum, so the link reopens as the default Earth view, and the "Fly to" bar shows Earth pressed.

ARCHITECTURE 6.5 gives a free point the id `@<frame>:<x>,<y>,<z>`. If that waits for U2, flag U1-A4 should say that a view reached by "Fly here" cannot be shared yet, and the writer should not emit `dist=0`.

### S4. The guard can be walked around

Checked with `compareSuites` directly:

- `describe.skip("…")` round an existing test is not reported (`tools/guard-lib.js:76-79` treats any `describe.<x>` as a plain suite). `it.skip` and an inner `test.skip()` are caught.
- `.only` is accepted without comment (`:80`). Vitest refuses `.only` in CI by default. Playwright does not unless `forbidOnly` is set, and `apps/web/playwright.config.ts` does not set it. One `test.only` in a spec would silently skip the rest in CI.
- Tests made with `it.each` are not tracked by title. Their `expect` lines are still tracked per file.

Nothing on the branch uses any of these. The guard is meant to hold for U2 to U4, so it should close them.

### S5. The clock gate is tight in practice and loose in principle

- `bindClock` is exported and resets the lock (`apps/web/src/world/clock.ts:57-60`). Any later call would unlock the Calculator's clock.
- The lint rule `khu/clock-gate` sees `world.clock = …` and `world.clock.jd = …`. It does not see an alias (`const c = world.clock; c.jd = 1`) or `Object.assign(world.clock, …)`.

No code does either. Freezing each clock object inside the gate, and letting `bindClock` run once, would make the lock hold by construction.

## Observations (no action needed before merge)

- **O1. Passes.** `Sky.tsx:122-123` can give the Earth–Moon layer up to 8 bands and then one more to the Solar layer, 9 in all against the budget of 8. I could not make it happen.
- **O2. `Observer.orientation` while standing** is in east-north-up axes (`observer.ts:111`, `:306`), against the type's own comment and ARCHITECTURE 4.4 ("always in J2000 ecliptic axes"). The pose that is drawn is right; only the stored field misleads.
- **O3. "Look from here" on an enlarged Earth.** From far away the Earth is drawn about 3 pixels wide. `tapTarget` intersects the true-size globe (`pick.ts:151-155`), so every tap but the exact centre lands on one point of the limb. Harmless at that size, but "it stands you where you tapped" is only true close up.
- **O4. HUD work every frame.** The store is written at most 10 times a second (M4 holds), but `worldViewAt` computes `whereAmI`, `honestyItems` and two `JSON.stringify` calls on every frame to find out whether anything changed. Not measured against the 4 ms budget of ARCHITECTURE 11.
- **O5. Tapped sites are at height 0.** `SITE` frames use `elevationM: 0`. Jerusalem is TOPO (750 m) only for exactly `31.778, 35.2354`. The tests and STATUS use `31.7781`, which is a separate frame 750 m lower. The HUD still says "Home" because that is within its 1 km.
- **O6. `startFlight`** multiplies by 1000 for EARTH's unit (`observer.ts:322`) where `flightPose` reads the unit from the tree.
- **O7. The M4 test** exercises the `Publisher` class with its own loop. The rule that feeds it `moving` lives in `Sky.tsx:161-164` and has no test of its own.
- **O8. English wording, for the owner's text review.** The HUD writes "18,630 km above Earth" and "from Moon"; JOURNEYS 3.2's examples read "above the Earth". The Hebrew strings were not reviewed here.
- **O9. STATUS.** "Where things stand" still carries the Phase 2 paragraph and a document table that calls ARCHITECTURE "v1.0, draft".

## The three flags for the owner

### U1-A1: the 1 m guarantee holds to about 5,000 AU, not 15,000 AU

**Recommendation: keep the 15,000 AU radius and state the guarantee as two bounds: 1 m within 5,000 AU, 2 m within 15,000 AU.** Add a second T-F7 case at 15,000 AU with the 2 m bound, beside the present one.

- 15,000 AU is also the homing radius: U3 gives a star its `SYS` frame at that distance (ARCHITECTURE 4.2, 4.4, 4.8). Shrinking it to 5,000 AU would change that design for no visible gain.
- Nothing needs a metre at 15,000 AU. Whatever the eye is close to lives in a `BODY` or `SITE` frame, where the step is millimetres.
- The measured worst case is 1.08 m, so 2 m leaves room.

### U1-A9: version 1's tags beside the computed tag

**Recommendation: accept both for this merge, and retire version 1's `quality-tag` no later than the Phase 3 gate (the first public release).**

- Today the Sun view shows "Illustration" and "Real data" side by side. That contradicts the rule that one tag is computed and the weakest wins (CLAUDE.md, ARCHITECTURE 6.6).
- They cannot go in U1: `e2e/app.spec.ts:33`, `:96` and `:99` require them, and rules 1 and 4 forbid editing those tests.
- Retiring them needs the owner's explicit approval to move those three assertions to `honesty-tag`, in a commit that does nothing else, with a one-time exception in the guard.
- Nothing is lost: "Real data, approximate" is already a level of the computed tag. "Planets ×N" is consistent with "Illustration" and could stay, or become the factor in the tag's list.

### U1-A10: the default of `settings.observer`

**Recommendation: accept the default `"observer"`.**

- It is what the owner's prompt asked for, it was switched only after CI was green with both values, and both values still run in CI.
- The unset default is not a CI job of its own. By `observerSwitch` it is the same code path as `observer`, and I ran it locally: 58 passed, 4 skipped.
- The question disappears when rule 7 removes the rig. ARCHITECTURE 12.3 rule 3 should gain the words "until the U1 gate" so the document and the code agree.
- One condition: B1 is on the Observer path only, so the default should not reach `main` before B1 is fixed.

## Evidence kept out of the repository

The probes were scratch files and are not committed: a unit probe (HUD at the default view, band planes, the swept frame, the far tap, the link after "Fly here", 4,000 random views), a headless-browser run of the B1 steps, screenshots of `main` and `u1` at the default Mars view, and a direct call of `compareSuites` for S4. Each can be rebuilt from the steps given above.
