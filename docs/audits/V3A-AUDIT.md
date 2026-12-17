# V3a audit: Saturn's rings, the Earth's clouds, V2's leftovers (PR 29)

17 December 2026. Independent audit standing in for Fable (owner's instruction). Audited `claude/project-thread-jcgpi2` at `0917cf1` ("V3a: STATUS section and flags V3-1..V3-5") against `main` at `e9fb442` (`git diff e9fb442...HEAD`, 32 files, +1,315 / −55). Nothing was committed or pushed. App code was changed once, temporarily, for the shadow experiment below, and restored with `git checkout`. `git status` is clean apart from this file.

What I ran:
- `pnpm typecheck` and `pnpm lint`: clean.
- `pnpm test`: 173 files, 2,886 tests, all pass.
- `node tools/guard.js`: "no test deleted or loosened; frozen paths unchanged" (222 test files on `e9fb442`, 225 here). Nothing under `packages/` changed.
- E2e, both projects (`--trace off`): `v3.spec.ts` (3 pass on desktop; skipped on the phone by design), `bodyLight.spec.ts -g S5` (fails on desktop: 6.33 against > 10, as STATUS says), and `ladderFar.spec.ts` "held at the top" (passes on both):
  - desktop: Solar System 16.7 ms, far up 33.4, far down 33.3, bound 34.3;
  - phone: Solar System 16.7 ms, far up 33.2, far down 16.7, bound 34.3.
- Shadow experiment: I made `khuRingPass` return 1.0, rebuilt, and ran the shadow test. It fails: 0 of 3 columns find a band. Then I reverted.
- Throwaway vitest probes (deleted): the Sun's height above the ring plane, the ring-face terms, and the cost of `pointSunSeen`.
- Pictures, in `/mnt/project-files/audits/visual/`: `v3a-saturn-lit-{low,mid,high}.png`, `v3a-saturn-unlit-{low,mid,high}.png`, `v3a-earth-clouds-{low,mid,high}.png`.

## Verdict

**NO-GO as it stands. It becomes GO once B1 is fixed, S5 is measured again, S1–S3 are done, and CI is green.**

Most of the work is sound:
- The profile build, the encoding and the app's decode agree.
- The single-scattering faces, the cover, and "L over cover" under normal blending are right.
- The shadow on the globe is right: crossing radius, |s·n|, the side test, and no shadow with the Sun in the plane.
- The clouds' honesty path is right: an Illustration item via `surfacesShown`, off by default, Explore only.
- The low tier's glare sRGB step is right.
- No test was loosened. The shadow test is meaningful: it fails with the shadow off.

One new physics term is wrong in a way the owner will see near every ring-plane crossing. The owner's card V3-1 is being decided on a number that this term sets.

## Blockers

**B1. The multiple-scattering term on the unlit face has no μ₀. It glows when the Sun is in the ring plane, and there it outshines the lit face.**
`apps/web/src/render/rings.ts:79-80` (`ringDiffuse`) and `apps/web/src/render/materials/rings.ts:97-102`.

What is wrong:
- The term is (1 − e^(−τ/μ₀))·ϖ·(T(τ/2) − e^(−τ)). That is a share of the intercepted beam.
- The flux reaching a unit area of the ring is E·μ₀. That cosine is missing.
- So as μ₀ → 0 the term tends to a constant (0.042 for τ = 2.5), while both single-scattering faces tend to 0, as they should.

Probe (μ = 0.3):

| μ₀ | lit B | unlit B | lit A | unlit A |
|---|---|---|---|---|
| 0.01 | 0.065 | 0.042 | 0.065 | 0.057 |
| 0.003 | 0.020 | 0.042 | 0.020 | 0.050 |

So within about half a degree of the plane the unlit face is brighter than the lit one, and at the crossing both glow. The app's own test vector puts a crossing at 23 March 2025 (`rings.test.ts`). The next ones are in 2038–39.

The constant is also not tied to the single-scattering normalisation:
- The code writes radiance as (E/π)·colour·F.
- Chandrasekhar's single-scattering layer with an isotropic phase function is (E/π)(ϖ/4)·μ₀/(μ₀+μ)(…). So the code's colour stands for ϖ/8.
- An isotropic diffuse flux fraction f leaving the unlit face has radiance (E/π)·μ₀·f, so F = 8μ₀f/ϖ.
- At the e2e date (Sun 8.76° south of the ring plane, μ₀ = 0.152), that is about 1.2 to 2.4 times today's term for the B ring. The factor depends on whether the downward half (½) is counted.

Why it blocks: this term is the only thing that lights a thick ring's unlit face. V3-1 asks the owner to replace a test because that face reads 6.3. That reading is set by this term.

Fix:
1. Write the term as F_d = 8μ₀·(1 − e^(−τ/μ₀))·(½·T(τ/2) − …). Use the same expression in `ringDiffuse` and in the shader, and state the derivation in the comment.
2. Add unit tests:
   - `ringDiffuse(τ, μ₀) / μ₀` stays bounded as μ₀ → 0;
   - the unlit face ≤ the lit face for τ ≥ 1 and μ₀ ≤ 0.02.
3. Measure S5 again on the corrected term before the owner answers V3-1.

## Should fix

**S1. The clouds e2e test cannot fail on "make it an Illustration".**
`apps/web/e2e/v3.spec.ts:133`.
- On the low tier the Earth's view is already Illustration before the clouds are switched on. I read the tag at `EARTH_DAY`, clouds off: "✎ Illustration", list "Illustration: Earth: the blue haze of the air is drawn by eye | Real data: …". The haze item makes it so.
- So `expect(tag).toContainText("Illustration")` passes either way. Only the list's "frozen" text checks the new item, and it does not check which class that item is listed under.

Fix: assert that the list row carrying "the clouds are one moment's, frozen" is the Illustration row. Also run the test once on the mid tier: there the scattering shell replaces the haze, so the tag before is not Illustration and can be asserted.

**S2. The Cassini Division picture test passes without the profile.**
`apps/web/e2e/v3.spec.ts:44` with `materials/rings.ts:32-53`.
- The stand-in profile also leaves the Cassini Division clear, so the test passes even if `ringProfileFiles` never loads.
- `textures === "ready"` waits for the files but does not show that they reached the shader.

Fix, either:
- write `data-ring-profile="1"` on the canvas when `ringProfileLoaded` is set, and assert it; or
- assert structure the stand-in does not have, for example that the brightness along a radial line through the B ring varies (a standard deviation above a bound; the stand-in's B ring is flat).

**S3. The stand-in is not "the pre-V3 look". Its B ring is about 3.6 times brighter than the profile's.**
`apps/web/src/render/materials/rings.ts:26-53` (comment at :28) and `docs/STATUS.md:273`.
- The stand-in keeps the old colours (#d9c9a8 for B, linear luminance 0.5935) but multiplies them by `RING_PROFILE_GAIN`. That gain was fitted for the strip's B luminance of 0.1629, so the stand-in B ring is 0.5935 / 0.1629 = 3.6 times the profile's.
- It also now goes through the new angle law and cover, not the old opacity.
- It is drawn whenever the rings are under 8 px (`MAP_MIN_PX`) until the files load once, so a small Saturn's rings change brightness when you first fly to it.

Fix: scale the stand-in colour by `RING_STRIP_B_LUM / RING_OLD_B_LUM`, or build it from the strip's per-ring mean colours. Then correct the comment and STATUS: "a stand-in with the profile's ring means", not "the pre-V3 look".

**S4. `pointSunSeen` takes the centre only, so a point darkens too early and too fast during a partial eclipse.**
`apps/web/src/render/shade.ts:22-29`.
- For a sub-pixel point, its brightness is the sum of its disc's light, not the light at its centre.
- In the partial umbral phase of a lunar eclipse (about an hour each side), the centre value goes to 0 while about half the disc is still in the penumbra. The design's sentence "the eclipse factor its disc would draw" is then off by up to about 50 %.

Fix: average `sunVisible` over the centre and four points at ±0.7 R on two axes square to the Sun's direction (5 calls). Keep the 3 March 2026 test, and add one at the start of the umbral phase: the point should read near 0.5, not near 0.

**S5. The gate report leaves out the run the design named as at risk, and the design no longer matches the code.**
`docs/STATUS.md:286`; `docs/V3-DESIGN.md:35,37`.
- V3-DESIGN §5 lists `ladderFar`'s phone frame time as a risk, but STATUS has no frame-time result. I ran it and it passes on both projects (numbers above). The desktop "far" medians sit one display step under the bound, as before.
- D1 still says 2,048 samples and gives the unlit face as e^(−τ/μ₀)(1 − e^(−τ/μ₀)) with a Lambert law. The build uses 4,096 samples, Chandrasekhar's layer and a two-stream term.

Fix: add the `ladderFar` numbers and the full e2e/CI result to the checks line. Update D1, or add a line saying STATUS §V3a supersedes it.

## Nits

- **N1.** `SolarLayer.ts:490-491`: the comment "a point keeps the eclipse factor" sits above the `behindParent` line. Put a comment for each line above that line.
- **N2.** `SolarLayer.ts:87,289`: `RING_BACK` and `ru.khuRing.value` no longer affect the rings, because the face replaces the line that read them. Drop them, or comment why they stay (if a test pins `RING_BACK`, leave it and say so).
- **N3.** `data/build/rings-lib.ts:39`: the Huygens Gap (centre 117,680, width 340) starts at 117,510 km, 70 km inside the B ring's edge (117,580). That zeroes about 5 samples of the B ring. Start the gap at the B ring's edge, or clip gaps to the region they belong to.
- **N4.** `materials/rings.ts:17-21` and `surfaces.ts:250`: τ is filtered and mipmapped in its √-encoded form.
  - Decoding an averaged code gives less than the averaged τ, so the far rings read a little too clear.
  - The globe's shadow lookup (`khuRingPass`) uses implicit LOD from a computed coordinate, so near the band's edges it picks coarse mips and lightens the shadow.
  - Fix: use `textureLod(khuTau, …, 0.0)` in `khuRingPass`. Accept the face's averaging, or store τ linearly in a half-float texture.
- **N5.** Low tier only: the face writes L/cover through the in-shader tone curve before blending, so tonemap(L/c)·c ≠ tonemap(L). Thin rings come out a little dimmer than on mid and high (the low and high pictures differ only slightly). Premultiplied blending (src ONE, dst ONE_MINUS_SRC_ALPHA, writing L) would remove it.
- **N6.** `behindParent` tests only the globe. A Saturnian moon's point behind the B ring (cover about 1) still shows through.
- **N7.** Performance: `placePoint` calls `pointSunSeen` for every placed body before the `a > 0.01` test, including hidden moons. My probe: 0.28–0.46 ms a frame for 40 bodies in Node on this machine, perhaps 1–2 ms on a phone. `ladderFar` passes, so this is not a blocker. Memoise per (id, jd), and call it after the alpha test.
  - The other per-frame costs are small: the ring shadow is one texture read per Saturn pixel; the cloud shell is one draw call when switched on, and it is off by default.
- **N8.** The clouds' alpha comes from an sRGB texture, so the GPU decodes it to linear and thin cloud hides less ground than the map's code value would suggest. Over black space this reproduces the map's encoded brightness, which is defensible. Say so in `EarthMoonLayer.ts`'s cloud comment.
- **N9.** `v3.spec.ts` was added to `PICTURE_SPECS`, the mid and high picture shard, though it runs only the low tier. That is harmless; it belongs in the main shard unless S1 adds a mid-tier run.
- **N10.** `docs/HEBREW-REVIEW-V2.md:3` now says "Approved by the owner as drafted, 17 December 2026, 19:08 UTC". STATUS records only "continue" at 19:08. Quote the owner's approval, or leave the file as a draft.

## Items checked and found right

- **Profile build.**
  - The region means hold to 1e-9 in the function and 4 % in the file (test).
  - The gaps are zero, and each is wider than two samples.
  - Encoding is round(255√(τ/8)). The app decodes 8·v² (`ringTauDecode`, `PROFILE_GLSL`), and a test holds the app's constants equal to the build's.
  - The strip-to-radius fit uses two sharp edges and is checked against the Encke and Keeler dips and the first light.
  - The chosen means are inside the published ranges: C 0.1, B 2.5, Cassini Division 0.1, A 0.6.
- **Faces.**
  - The lit face is 2μ₀/(μ₀+μ)(1 − e^(−τ(1/μ₀+1/μ))) and the unlit face is 2μ₀/(μ₀−μ)(e^(−τ/μ₀) − e^(−τ/μ)), with the right limit at μ₀ = μ. Both are Chandrasekhar's single-scattering layer, normalised so that an opaque ring follows the worlds' Lommel–Seeliger law.
  - `normal` is flipped for back faces under DoubleSide, so `khuNS > 0` is "Sun on the eye's side".
  - alpha = cover·fade, and the colour is L/cover, so normal blending gives L·fade + behind·(1 − cover·fade).
  - The shader's two-stream term matches `twoStreamT` (γ₁ = 2 − ϖ, k = 2√(1 − ϖ)).
- **Shadow on the globe.**
  - p = (vKhuWorld − khuCentre)/khuDrawScale is in true km whatever Saturn's enlargement, and both are now set every frame.
  - The crossing is at t = −p·n/(s·n), with t ≤ 0 meaning no crossing, and the pass is e^(−τ/|s·n|).
  - With |s·n| < 1e-5 it returns 1. The true band there is a few km wide, under a pixel, so that is right.
  - The experiment above shows the e2e band is the shadow, not the rings in front: the near arc lies between 0.42 R and 0.78 R and looks light where it crosses the globe.
- **Honesty.**
  - The `rings` item stays Illustration.
  - Clouds on push `{Earth, earth-clouds}`, whose row is Illustration, and `surfaceItems` keeps one item per world and reason, so the weakest item wins.
  - Clouds are off by default, drawn only in Explore and only when not standing on the Earth.
  - The new strings go through i18n in English and Hebrew, are listed in `HEBREW-REVIEW-V3.md`, and read as plain adult sentences.
  - The CC BY credit is extended in the manifest.
- **V2-9.**
  - *Centre for a sub-pixel point.* Acceptable outside partial phases (S4).
  - *`behindParent`.* It uses the placed, enlarged `rel` and `radius`, which is where the mesh is drawn (`mesh.position = lift(rel)`, `scale = radius`) and where the point's direction comes from. Only the ground's refraction `lift` differs, and by arcseconds.
  - *Glare.* The low tier has no `Hdr` (`Sky.tsx:190`) and renders the small scene straight to the canvas, so `colorspace_fragment` applies once. The glare is drawn only on low (`Sky.tsx:518`).

## V3-1 (bodyLight S5): judgement

The physics claim is right in kind. At τ = 2.5 with the Sun 8.8° off the plane, direct transmission is e^(−16.6), essentially none. Cassini's unlit-side images show the dense B ring dark against brighter C ring, Cassini Division and A ring. My picture of the S5 view (patch on the outer B ring, A ring visibly brighter) agrees.

The recommendation is sound with three conditions:
1. Decide it only after B1, since the corrected multiple-scattering term changes the patch's value (my estimate is still under 10, but it must be measured).
2. The replacement must keep the "drawn" half of S5: the B ring must still hide what is behind it, for example the globe seen through the B ring is darker than the globe beside it. It must add the pattern "A or C brighter than B".
3. It needs the owner's approval in so many words, recorded as `REPLACED_V3` in `tools/guard-lib.js`, as with the earlier replacements.

## Re-check (ef66a95)

17 December 2026. Re-checked `claude/project-thread-jcgpi2` at `ef66a95` ("V3a: audit fixes …"). Nothing committed or pushed; no app code changed. Throwaway probes (a vitest file and a copy of the old `shade.ts`) were deleted; the ring build was run once and reproduced the committed files byte for byte (`git status` clean after).

What I ran:
- `node tools/guard.js`: "no test deleted or loosened; frozen paths unchanged" (222 test files at `e9fb442`, 225 here).
- `pnpm typecheck`, `pnpm lint`: clean.
- `pnpm test`: 173 files, 2,889 tests, all pass.
- `node data/build/rings.ts`: writes `saturn-rings-tau.png` of 2,627 bytes, sha256 `7b391f78…60f2d5`, identical to the committed file and its manifest row; `git diff` empty afterwards.
- E2e, desktop, `--trace off`: `v3.spec.ts` 3 pass; `bodyLight.spec.ts` 19 pass, S5 fails at 8.33 against > 10 (V3-1). Port 4173 was free before and after.
- CI on `ef66a95` (REST check-runs): `guard` and `check` pass; `e2e` and `e2e-pictures` were still running. `e2e` will fail on S5 until V3-1 is decided.

### Verdict

**GO for the fixes.** B1 is fixed and S1–S5 are done. The merge still waits on V3-1, because CI's `e2e` stays red on `bodyLight` S5 until the owner decides. The findings below are nits.

### Each claimed fix

- **B1: fixed.**
  - `rings.ts:83-86` (`ringDiffuse`) and the shader line `materials/rings.ts:110` compute the same thing: 4μ₀(1 − e^(−τ/μ₀))·max(0, T(τ/2) − e^(−τ)). In both, μ₀ is clamped at 1e-4, ϖ = 0.5, and T has the same closed form.
  - The derivation comment is right. Colour = ϖ/8 follows from Chandrasekhar's (E/π)(ϖ/4)μ₀/(μ₀+μ). A diffuse exitance of E·μ₀·f gives radiance (E/π)μ₀f, so F = 8μ₀f/ϖ. With f = (1 − e^(−τ/μ₀))·ϖ·½·(T − e^(−τ)), that is F = 4μ₀(…)(…).
  - Probe at μ = 0.3: with μ₀ = 0.003 and τ = 2.5, the lit face is 0.0198 and the unlit face 0.0010 (before the fix: 0.020 and 0.042). Both faces go to 0 in the plane.
  - At the e2e date (μ₀ = 0.152) the term is 1.22 times the old one, which fits S5 moving from 6.3 to 8.3.
  - The new tests hold. Note that the ratio test (`ringDiffuse/μ₀ < 4`) is true by construction for any μ₀, so the inequality test carries the weight.
- **S1: fixed.** `Hud.tsx:216-219` renders one `<li>` per (tag, reason), opening with the class name. So the `<li>` holding "frozen" contains "Illustration" only if the clouds' item is classed Illustration. The optional mid-tier run was not added. That is acceptable.
- **S2: fixed.**
  - `ringProfileFiles` (`surfaces.ts:234-261`) returns textures only after both PNGs are fetched and decoded into `Texture`s. Until then it returns `null`.
  - `ringProfileShown` is set in the same branch that writes them into every ring's `khuTau`/`khuRingCol` (`SolarLayer.ts:669-675`).
  - `Sky.tsx:545` writes the attribute after the layers' update in the same frame.
  - So "1" cannot appear before the real profile is bound. Only the GPU upload is still pending, and it happens at that frame's render, before the 500 ms wait.
- **S3: fixed.**
  - The stand-in colour is scaled in linear by `RING_STRIP_B_LUM / RING_OLD_B_LUM` (0.274) before the sRGB encode (`materials/rings.ts:47`).
  - The comment and STATUS:273 are corrected.
- **S4: fixed.**
  - The five points lie at 0 and ±0.7R along u and w, both square to the Sun direction, in the receiver-centred frame that `occultersFor` and `sunVisible` use. The receiver is not among its own occulters. That is the disc as the Sun sees it, which is the right weighting for intercepted light.
  - The memo key is `${id}@${jd}`, and the map is cleared past 512 entries, so its growth is bounded.
  - Probe of 3 March 2026 (hours UT → share): 9.5 → 0.82, 9.8 → 0.57, 9.9 → 0.47, 10.2 → 0.20, 10.8 → 0. The new test holds.
- **S5: done in STATUS and V3-DESIGN.** The `ladderFar` numbers quoted are from my run before the fixes. Probe: `pointSunSeen` for 40 bodies with a new jd each frame costs 0.44–0.63 ms now, against 0.45–0.50 ms before (Node), so the numbers should still hold.
- **N2: done.** `SolarLayer.ts:291` has the comment.
- **N3: done.** `inGap` keeps a gap to its centre's region. Huygens no longer cuts the B ring, and the Encke and Keeler gaps are unaffected.
- **N4: done.** `textureLod(khuTau, …, 0.0)` is core GLSL ES 3.00. three 0.187 is WebGL2-only and compiles built-in materials as `#version 300 es`, and the shadow e2e test compiles and passes with it.
- **N8: done.** `EarthMoonLayer.ts:311` has the comment.

### New findings (nits; none blocks)

- **R1. N1 was not done, though STATUS:286 lists it as taken.** At `SolarLayer.ts:493-494`, the comment "a point keeps the eclipse factor its disc would draw" still sits above `behindParent`. Fix: move it above line 495 (`bodyPoint(… pointSunSeen …)`), and put "a moon's point behind its planet's drawn disc is hidden" above line 494.
- **R2. N7 is only half done, though STATUS:286 says "memoised, after the alpha test".**
  - `pointSunSeen` is still called at `SolarLayer.ts:495`, before the `a > 0.01` test, for hidden and faded bodies alike.
  - The memo key carries jd, so it helps only while the clock is stopped. With time running, every frame misses (probe: 0.022 ms a frame paused, about 0.5 ms running).
  - Fix: put `if (!em && !(alpha > 0.01)) return;` before the `brightnessAt` call (line 491). This is safe because `bodyPoint`'s alpha is at most 1, so a ≤ alpha. Alternatively, correct STATUS to "memoised".
- **R3 (information, the Model).** The B1 inequality test covers only τ ≥ 1 and μ₀ ≤ 0.02. Over Saturn's reachable μ₀ ≤ 0.47, the unlit face can exceed the lit face by up to 10 % for τ ≈ 0.6 (A ring) seen almost face-on (μ ≈ 0.95, μ₀ ≈ 0.45). Most of that comes from isotropic single scattering itself (0.87 of the lit face), not from the new term. Real ring particles backscatter, so the lit side would be brighter. This is a consequence of the isotropic phase function (V3-3), not a bug. Mention it if V3-3 is revisited.

### V3-1 on 8.3

My judgement is unchanged.
- At μ₀ = 0.152 the corrected unlit B face is 0.051 against 0.67 lit, about 8 % of the lit face. A grey of 8.3 is clearly drawn (not black) and still under the old bound of 10.
- The bound of 10 pinned a drawing choice made before the data. Lowering it would be loosening a test.
- So the recommendation stands: replace S5 under the owner's words, as `REPLACED_V3` in `tools/guard-lib.js`, with a test that:
  - keeps the "drawn" half: the B-ring patch is above the empty sky's median by a margin, for example 3 grey levels, and the globe seen through the B ring is darker than the globe beside it;
  - adds the pattern: the median of the A ring (or the C ring) is above the B ring's from the unlit side.
