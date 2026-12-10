# Kiddush HaChodesh Universe — 3D Astronomy Simulator Plan

Dec 7, 2026 · @Moshe Golderson

## Vision and scope

A browser-based 3D universe where every zoom level leads back to one question: how do the Sun and Moon set the Jewish calendar? You can fly from a Jerusalem hilltop at sunset, where the witnesses looked for the crescent, out to the Solar System, the Milky Way and the cosmic web, then back again.

**Core promise:** every number the app shows about the calendar can be traced to a source. That means the Rambam (Hilchot Kiddush HaChodesh), the Gemara, or a modern ephemeris, with the gap between them shown honestly.

**Four modes**

- **Explore:** free flight across all scales, with real positions for any date, past or future.
- **Learn:** guided lessons (Hebrew and English) that move the camera, the clock and the overlays for you.
- **Sandbox ("Mah Im"):** a what-if lab. Move the Moon, tilt the Earth, change the month length and watch the calendar break or hold.
- **Calculator:** enter any Hebrew or civil date and see the molad, the Rambam's visibility calculation step by step, and the full year structure.

**What "the whole universe" means here.** Real data where it exists and matters: about 120,000 named stars and tens of thousands of real galaxies. Procedural rendering fills the rest, such as the Milky Way's arms and distant galaxy fields, and it is labeled as illustrative. Planets are shown enlarged by default, and a "true scale" toggle shows how empty space really is.

**Audience (to confirm):** yeshiva and day-school students, adults learning Kiddush HaChodesh, and curious general users. **Tone (owner, 10 December 2026):** every text and message in the app is written for adults, not children; see CLAUDE.md, "Writing". Usable on a phone, and best on a laptop or tablet.

## Where to use Fable vs Opus

Fable handles about 15% of the work: the jobs where one wrong number or one weak idea would spread through everything built later. Opus writes nearly all the code.

| Task | Model | Why |
| --- | --- | --- |
| Rambam algorithm spec: turn chs. 6–10 (fixed calendar) and 11–17 (moon visibility) into exact pseudo-code, every table, unit and rounding rule, plus 40+ golden test vectors | **Fable** | Highest-risk correctness work. Every lesson and the calculator rest on it. |
| Architecture: precision at universe scale, scale transitions, engine boundaries | **Fable** | Hard to change later. A wrong choice here means a rewrite. |
| Creative director: lesson storyboards, the "aha" moment in each, the what-if experiments | **Fable** | This is where creativity pays off most. |
| Gate audits: an independent review of each phase against the spec, without seeing how the code was written | **Fable** | A reviewer that didn't write the code catches what the author can't. |
| Stuck bugs: anything Opus fails to fix in 2 tries | **Fable** | Escalation only. |
| All implementation: engines, 3D scenes, UI, data pipelines, tests, deployment | **Opus** | Fast, strong coder. Most of the volume. |
| Lesson text drafts, Hebrew/English copy, small features, refactors | **Opus** | Routine work. Fable reviews the final lessons. |

**How to run it.** Do Fable sessions in Claude Code with the model switched to Fable if your plan offers it there. If not, run them in a claude.ai chat with Fable and commit the output (spec files, storyboards, audit reports) into `docs/` in the repo. Opus in Claude Code then builds against those files. Either way, Fable's work lives in the repo as documents, so every later session can read it.

## Experience map

One continuous zoom across six scale levels. Each level shows real objects and explains one role they play.

| Level | Span | What you see and learn | Data |
| --- | --- | --- | --- |
| 1. Jerusalem sky | Horizon view | Sunset, the thin crescent, the mazalot on the ecliptic: what the witnesses saw | Ephemeris + star catalog |
| 2. Earth–Moon | \~400,000 km | Phases, conjunction (molad), the Moon's 5° tilt, why eclipses are rare | Ephemeris |
| 3. Solar System | \~50 AU | Orbits, seasons, retrograde motion, the 8 planets and major moons | Ephemeris + orbital elements |
| 4. Stellar neighborhood | \~100 light-years | Nearby stars in 3D; constellations fall apart when seen from the side | Star catalog |
| 5. Milky Way | \~100,000 light-years | Spiral arms, the Sun's place, a \~230-million-year galactic orbit | Procedural model |
| 6. Local Group to cosmic web | Millions to billions of light-years | Andromeda, clusters, filaments | Galaxy catalog + procedural |

**Core interactions**

- **Time machine:** play, pause, reverse, speed from real time up to a century per second; jump to any Hebrew or civil date.
- **Tap any object:** an info card shows what it is, its size and distance, and its role ("the Moon sets the month", "the Sun's tekufot set the seasons").
- **Two models, one sky:** switch between the heliocentric view and the Rambam's geocentric calculation model. Both predict the same crescent in the Jerusalem sky. This is one of the strongest teaching moments in the app.
- **Fly-to:** smooth camera trips between levels, such as "from the Beit Din to Andromeda".
- **Move things (Sandbox only):** drag planets and moons, change masses, tilt and month length, and physics recalculates. In Explore, real data stays locked so it is never wrong.
- **Stars move too:** run time forward 50,000 years and watch the Big Dipper change shape from the stars' own motion.
- **Language:** Hebrew (right-to-left) and English, switchable anywhere.

## Kiddush HaChodesh curriculum

Ten lessons, in order, take a learner from "why does the Moon change?" to computing Rosh Hashanah and seeing where the fixed calendar drifts. Each lesson has one interactive moment where the learner does the thing instead of reading about it.

| # | Lesson | Key idea | Interactive moment | Source |
| --- | --- | --- | --- | --- |
| 1 | The month is the Moon | The synodic month (29.53 days) is longer than the Moon's orbit (27.32 days) because the Earth moves | Watch the Moon finish its orbit, then chase the Sun two more days | Modern astronomy |
| 2 | The molad | A mean conjunction every 29d 12h 793 chalakim; the true conjunction can differ by many hours | Two markers race: molad vs true conjunction | Rambam ch. 6 |
| 3 | Seeing the crescent | Visibility depends on the Moon's distance from the Sun, its latitude and the season | Pick any evening: the Jerusalem sky beside the Rambam's calculation, step by step | Rambam chs. 11–17 |
| 4 | Beit Din and the witnesses | Testimony, questioning, and the signal fires that carried the news | The beacon chain lights up hilltop by hilltop on a map | Mishnah Rosh Hashanah ch. 2; Rambam chs. 1–3 |
| 5 | Shnat HaChamah | The tekufot and seasons come from the Earth's tilt; Shmuel's 365¼ days vs Rav Ada's year | Tilt the Earth to 0° and the seasons vanish | Rambam chs. 9–10 |
| 6 | Shnat HaLevanah | 12 months = 354d 8h 876 chalakim, about 11 days short of the solar year | Watch Pesach slide toward winter with no fix | Rambam ch. 6 |
| 7 | Ibbur: the 19-year cycle | 7 leap years (3, 6, 8, 11, 14, 17, 19) keep Pesach in the spring | Side-by-side ribbons: pure lunar, pure solar, and the Hebrew calendar over 100 years | Rambam ch. 6 |
| 8 | The fixed calendar | Hillel II's calendar: molad BaHaRaD, the four dechiyot, the 14 keviyot | A "Rosh Hashanah machine" that computes any year one rule at a time | Rambam chs. 6–8 |
| 9 | Birkat HaChamah | Every 28 years the Sun returns to its creation position (by Shmuel's count); next on April 8, 2037 | Fast-forward 28 years and watch the alignment repeat | Berachot 59b |
| 10 | The long view | Rav Ada's year is \~6.6 minutes too long, so Pesach drifts about 1 day per 216 years; Shmuel's tekufah also sets the diaspora start of tal u'matar (Dec 4/5) | Run the calendar 3,000 years forward and see the drift | Modern comparison |

**Lesson format.** Each lesson is a script file: camera keyframes, the date and time speed, overlays, and narration text in Hebrew and English. New lessons can then be added without new code.

**Halachic review.** Before launch, someone fluent in Kiddush HaChodesh (a rav or teacher) reviews the text of lessons 2–8.

## Technical architecture

A static web app (no server needed) built from four pure-TypeScript engines under one 3D scene. The calendar math never touches rendering code, so it can be tested on its own and reused anywhere.

&#91;embedded content: architecture · 4 layers, 4 engines\]

Each layer only calls the one below it. The highlighted calendar engine is the part that must be exactly right, and the golden tests in the data layer guard it.

**Stack:** Vite, React, TypeScript, Three.js via React Three Fiber and drei, Zustand for state, i18next for Hebrew and English, Vitest and Playwright for tests, pnpm workspaces, deployed on Vercel.

**Rendering at universe scale.** The universe spans about 10²⁶ meters, far beyond what a graphics card's 32-bit numbers can hold. The app keeps true positions in 64-bit numbers on the CPU and draws everything relative to the camera. It uses a logarithmic depth buffer and swaps detail per scale level, so Jerusalem's horizon and the cosmic web both render without jitter.

```
kiddush-hachodesh-universe/
  apps/web/              React app, scenes, UI, lesson player
  packages/time/         dates, Hebrew/civil conversion
  packages/ephemeris/    real positions (astronomy-engine wrapper)
  packages/calendar/     molad, fixed calendar, Rambam visibility
  packages/physics/      N-body sandbox (Web Worker)
  content/lessons/       lesson scripts, he + en
  data/                  catalog download + build scripts
  docs/                  PLAN, SPEC-RAMBAM, ARCHITECTURE, STORYBOARDS, STATUS
  CLAUDE.md
```

## Data sources and accuracy

All data is free and open. Licenses are confirmed in Phase 0 before anything ships. The sources below are from general knowledge and still need that check.

| Data | Source | Used for |
| --- | --- | --- |
| Sun, Moon, planet positions | astronomy-engine (open-source JS library) | All real positions, any date |
| Hebrew calendar cross-check | @hebcal/core | Verifying the calendar engine, not running it |
| Stars (\~120,000) | HYG star database | Levels 1 and 4, constellations, star motion |
| Galaxies (\~44,000 nearby) | 2MASS Redshift Survey | Level 6 |
| Planet and moon textures | NASA / USGS imagery | Level 2–3 visuals |
| Rambam text, Hebrew and English | Sefaria | Lesson quotes and the calculator's step labels |

**Accuracy targets (tested automatically)**

- **Fixed calendar:** molad and Rosh Hashanah match @hebcal/core for every year from 1 to 6000.
- **Rambam engine:** reproduces the Rambam's own worked examples exactly, including his rounding (the epoch is 3 Nisan 4938 / 1178 CE).
- **Modern positions:** within 1 arcminute of the ephemeris for 1800–2200.
- **Crescent comparison:** for each date, the app shows the Rambam's verdict next to a modern visibility criterion and says when they disagree.

**Text editions.** Printed editions of the Rambam's astronomy tables contain copyist errors in some numbers. Fable's Phase 0 spec names the edition used and flags every number where editions differ.

## Build phases

Eight phases, each ending at a gate. The first public release comes after Phase 3. Durations depend on how many Claude Code sessions you run a week, so the plan tracks gates, not dates.

&#91;embedded content: roadmap · 8 phases, 8 gates\]

Read top to bottom: a phase starts only after the gate before it passes. Phases 5 and 6 don't depend on each other and can swap order if the sandbox matters more to you.

## Claude Code kickoff

Create one GitHub repo, put this plan and a CLAUDE.md in it, and run the sessions below in order. Each session ends with a commit and a short status note in `docs/STATUS.md`.

1. **Create the repo** (suggested name `kiddush-hachodesh-universe`), export this doc as Markdown, and commit it as `docs/PLAN.md`.
2. **Add CLAUDE.md** at the repo root (below). Every Claude Code session reads it automatically.
3. **Session 1 (Fable): the Rambam spec.** Prompt: *"Read docs/PLAN.md. Write docs/SPEC-RAMBAM.md: the full algorithm of Hilchot Kiddush HaChodesh chs. 6–10 and 11–17 as exact pseudo-code, with every table, unit and rounding rule, the text edition used, numbers where editions differ, and at least 40 test vectors with expected values, including the Rambam's own worked examples. Do not write app code."*
4. **Session 2 (Fable): architecture and storyboards.** Prompt: *"Write docs/ARCHITECTURE.md (engines, precision at universe scale, repo layout) and docs/STORYBOARDS.md (all 10 lessons: the aha moment, camera path, interaction, narration outline). Challenge the plan where you see a better way."*
5. **Session 3 onward (Opus): build phase by phase** (see Build phases). Prompt pattern: *"Read CLAUDE.md, PLAN.md and STATUS.md. Build Phase N. Write tests first for every engine function. Stop at the gate and report."*
6. **At each gate (Fable): audit.** Prompt: *"Audit Phase N against PLAN.md and the specs. Run the tests. List every mismatch with file and line. Do not fix anything."* Opus then fixes the findings.

```markdown
# CLAUDE.md — Kiddush HaChodesh Universe

## What this is
A web 3D universe that teaches astronomy with a focus on Kiddush HaChodesh,
shnat hachamah and shnat halevanah. Plan: docs/PLAN.md. Status: docs/STATUS.md.

## Non-negotiables
- Calendar and Rambam math lives in packages/calendar, pure TypeScript, no rendering code.
- Every calendar function has golden tests from docs/SPEC-RAMBAM.md. Never change
  an expected value to make a test pass; flag it in STATUS.md instead.
- Positions are float64 on the CPU; render relative to the camera (floating origin).
- Every user-facing string goes through i18n (Hebrew RTL + English).
- Real data is never editable in Explore mode; only Sandbox moves objects.
- Build one phase at a time. Stop at each gate and report.

## Stack
Vite, React, TypeScript, Three.js (React Three Fiber + drei), Zustand,
Vitest, Playwright, pnpm workspaces. Deploy: Vercel.

## Commands
pnpm install | pnpm dev | pnpm test | pnpm build
```

## Risks and open decisions

The biggest risk is scope. "The whole universe" can swallow the project. The fix is to ship a first public version after Phase 3 (Solar System, calculator, Jerusalem sky, lessons 1–3) and grow from there.

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Scope creep | Never ships | First release after Phase 3; levels 4–6 come later |
| Wrong number in the Rambam engine | Teaches something false | Fable spec + golden tests + Fable audit + human review |
| Phone performance | Laggy on mid-range phones | Level-of-detail, star count caps, a "lite" mode; test on a real phone each phase |
| Data or texture licenses | Takedown or rework | License check in Phase 0; attribution page |
| Fable cost or availability | Slower planning | Fable only for the jobs listed above; Opus covers everything else |

**Decisions for you**

- [ ] Project name (working title: "Kiddush HaChodesh Universe")
- [ ] Main audience: students, adult learners, or general public first
- [ ] Hebrew-first or English-first interface
- [ ] Who does the halachic review of lessons 2–8
- [ ] Free and public, or a paid or school-licensed version later
- [ ] Domain name (Vercel can host on a free subdomain at first)
