# STATUS

Last updated: 8 December 2026

## Where things stand

**Phase 1 (Foundation) is built on branch `phase-1` and waiting at its gate.** The Phase 0 documents still wait for the owner's approval (below). Phase 1 was built against them as written.

| Document | State |
|---|---|
| docs/PLAN.md | Approved by use |
| docs/SPEC-RAMBAM.md v1.0 | Draft. Awaiting human review (its section 9) |
| docs/ARCHITECTURE.md v1.0 | Draft. Awaiting owner's approval |
| docs/STORYBOARDS.md v1.0 | Draft. Awaiting halachic review (its section 5) |

## Next step

1. Fable audits the Phase 1 pull request against ARCHITECTURE and PLAN, without fixing anything.
2. Owner connects Vercel (see "Live link" below), reviews the preview and merges.
3. Then Phase 2, Calendar core, on branch `phase-2`.

## Phase 1 gate (ARCHITECTURE 12)

| Hand-over item | State | Where |
|---|---|---|
| Monorepo | Done. pnpm 10 workspaces, Node 22 | `package.json`, `pnpm-workspace.yaml` |
| Lint rules of section 2 | Done. Each rule has a test proving it fires | `eslint.config.js`, `tests/lint/boundaries.test.ts` |
| `packages/time` | Done | `packages/time/src/` |
| `packages/frames` | Done | `packages/frames/src/` |
| `ephemeris` wrapper | Done, except `crescent()` (Phase 3, see below) | `packages/ephemeris/src/` |
| Layers 2–3 drawing real positions | Done. Earth–Moon (km, true scale) and Solar System (AU, enlarged), one pass each, depth cleared between | `apps/web/src/render/` |
| Clock controls | Done. Play, pause, reverse, 8 speeds from real time to a century per second, typed date, Now | `apps/web/src/ui/ClockPanel.tsx` |
| A live link | **Not done: needs the owner.** No Vercel project exists for this repo yet. `vercel.json` is ready | see "Live link" |

### Checks, as run on 8 Dec 2026

- `pnpm lint`: clean.
- `pnpm typecheck` (TypeScript 7.0.2): clean in all four workspaces.
- `pnpm test`: 163 tests in 10 files pass. They are: time against the golden vectors (JDNs, proleptic Gregorian dates, molad parts, tekufot), Julian/Gregorian conversion, frames precision, ephemeris known events, the lint boundaries, app logic, and i18n completeness.
- `pnpm e2e` (Playwright, desktop and Pixel 7): 19 pass, 1 skipped (wheel zoom on the phone). They cover: both layers draw pixels and labels, the language switch flips `dir`, a shared link reopens the view, the clock jumps, plays, pauses and runs backwards, an impossible date is refused, the data-quality tag, fly-to, and wheel zoom.
- CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and build on every push, and Playwright after that.

### Test evidence for ARCHITECTURE 12

- **Ephemeris sanity:** the March equinox 2027 comes out at 20:24:43 UT on the 20th, inside the one-minute tolerance around the 20:25 in section 12. The new moons of 6 Jan 2000, 21 Aug 2017 and 8 Apr 2024 are within 2 minutes. On 8 April 2024 at 18:42 UT, seen from Dallas, the Sun and Moon are less than 0.05° apart. Jerusalem's sunset on 8 Dec 2026 is 14:35 UT.
- **Frames:** with the tree rooted in megaparsecs and the Sun 8 kpc from the root, `relative()` puts the Moon to within 1 m of an independent kilometre-scale calculation, seen from a camera on the ground. A second test shows that naive subtraction at the root would be off by more than 1 km, so the first test has teeth. Point round trips TOPO↔SOLAR are exact to 1 mm, which is the float64 spacing at 1 AU. Calendar time round-trips to the exact chelek for every molad and tekufah in the vectors.
- **Real frame tree vs. the sky:** the Moon, Sun and Jupiter seen from Jerusalem through the frame tree match `horizontal()` to within 0.02°.

### Live link

The owner needs to do this once, because it creates an outside account resource:

1. In Vercel, use *Add New → Project* and import `monarosenblummusic/kiddush-hachodesh-universe`.
2. Leave the settings alone: `vercel.json` sets the install command, the build command and `apps/web/dist`.
3. Every pull request then gets a preview link, and `main` deploys to production.

## To verify before coding the affected part

- [ ] Yallop crescent constants against NAO Technical Note 69 (ARCHITECTURE 7.3). Needed in Phase 3. Until then, `ephemeris.crescent()` is deliberately left out.
- [x] **TypeScript 7 with every tool in the stack (checked 8 Dec 2026).** TypeScript 7.0.2 (the native compiler) has no JavaScript compiler API. typescript-eslint 8.75 needs `typescript >=4.8.4 <6.1.0` and uses that API to parse. Resolution:
  - Type checking runs on TypeScript 7.0.2, installed as `typescript7` (`npm:typescript@7.0.2`) and called by each workspace's `typecheck` script.
  - The `typescript` package itself is pinned to **6.0.3**, the newest version typescript-eslint supports, and is used only by ESLint to parse.
  - Vite 8 and Vitest 5 do not use the TypeScript compiler, so they are unaffected.
  - Revisit when typescript-eslint supports TypeScript 7.

## Notes from Phase 1 (no spec conflict, recorded for the audit)

- **Hebrew numerals** use ASCII `'` and `"`, as in ARCHITECTURE 7.1's example (`תשפ"ז`), not the Hebrew geresh and gershayim (׳ ״). This is a one-line change if the reviewer prefers the Hebrew marks.
- **`formatMoladSign`** is read as the molad's siman, "weekday-hours-chalakim" (BaHaRaD = `2-5-204`), following STORYBOARDS 1.2 item 4. `moladParts` gives the same split as numbers.
- **Calendar time on the real timeline** follows ARCHITECTURE 3: Jerusalem mean time, UT + 35.2354°/360. SPEC-RAMBAM 1.2's `JD = 347996.25 + t/25920` is the same formula read as *local* JD. They agree. The molad's meridian is still an open question (ARCHITECTURE 14.4).
- **Default language** follows the browser (Hebrew if it is set to Hebrew, otherwise English) until the owner decides "Hebrew-first or English-first". A link's `lang=` overrides it.
- **The Earth** is a schematic latitude–longitude grid with Jerusalem marked. Real imagery waits for the NASA licence check. The Moon is plain grey.
- **The Sun's place in the galaxy** is fixed, 8,200 pc from the centre toward Sgr A* (a model, ARCHITECTURE 9). Its galactic orbit is ignored until Phase 5.
- **Depth ranges:** when a layer's contents span more than 100,000 : 1, the nearest object keeps its depth precision. Farther bodies still show as markers, which are drawn without depth testing (`apps/web/src/world/camera.ts`, `depthRange`).
- **Solar System enlargement** grows with camera distance, up to ×60 for planets and ×15 for the Sun. The Moon's distance from the Earth is scaled with it as the Earth–Moon layer fades out (ARCHITECTURE 4.5). A "Planets ×N" tag shows whenever bodies are enlarged, and the "True scale" switch turns it off.
- **Real-data range:** the clock is limited to 3000 BCE – 3000 CE. The tag reads "Real data" for 1600–2200 and "Real data, approximate" outside that range (ARCHITECTURE 3).
- **Not in Phase 1** (later phases per ARCHITECTURE 12): ground view (layer 1), crescent, tap-for-info cards, packages `calendar`, `physics` and `lessons`, self-hosted fonts, loading the 3D code after first paint, and the performance tiers. The lint rules for `calendar`, `physics` and `lessons` already exist and are tested against virtual files at their future paths.
- The JS bundle is 1.3 MB, 377 kB gzipped. Splitting it for the 4-second first view is Phase 7 work (ARCHITECTURE 11).

## Phase 0 gate

- [ ] Owner approves SPEC-RAMBAM, ARCHITECTURE and STORYBOARDS
- [ ] Reviewer named for SPEC-RAMBAM section 9 and STORYBOARDS section 5
- [x] Licences checked for code libraries, star catalog, galaxy catalog, planet textures, Rambam translation
- [ ] Licences to confirm: NASA Blue Marble, NASA Moon kit, NASA SVS Deep Star Maps
- [ ] Public-domain Hebrew edition of the Rambam chosen and recorded

## Open decisions for the owner

- [ ] Project name
- [ ] Main audience
- [ ] Hebrew-first or English-first (interim: follow the browser)
- [ ] Free and public, or a paid or school version later (affects which texts and data may be used)
- [ ] Whether the site closes on Shabbat and Yom Tov
- [ ] Domain
- [ ] Connect the repo to Vercel (needed for the Phase 1 live link)

## Flags

Nothing flagged. No golden-vector expected value was changed, and no code disagrees with a spec. Any mismatch between code and a spec goes here, with file and line, before any fix.

## Log

- 7 Dec 2026: PLAN, SPEC-RAMBAM, reference code and vectors committed. ARCHITECTURE, STORYBOARDS, this file and an updated CLAUDE.md written.
- 8 Dec 2026: Phase 1 built on `phase-1`, tests first: time, frames, ephemeris, lint boundaries, then apps/web with layers 2–3, clock controls, fly-to, labels, Hebrew/English and URL views. The TypeScript 7 check is resolved (above). Stopped at the Phase 1 gate. The live link waits on the owner connecting Vercel.
