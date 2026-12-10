# CLAUDE.md — Kiddush HaChodesh Universe

## What this is
A web 3D universe that teaches astronomy with a focus on Kiddush HaChodesh,
shnat hachamah and shnat halevanah. The observer can stand anywhere, look anywhere,
at any time, and always has a thread back to Jerusalem.

## Read first, every session
1. docs/STATUS.md            where the project stands and what is next

Then, in order of authority (if two disagree, the higher one wins; say so in STATUS.md):
2. docs/SPEC-RAMBAM.md       calendar and visibility algorithms (frozen)
3. docs/SPEC-SKY.md          astronomy formulas and test vectors
4. docs/ARCHITECTURE.md      how the code is built (v2)
5. docs/STORYBOARDS.md       what the lessons do
6. docs/JOURNEYS.md          the guided tours, tap menu, HUD, "a calendar anywhere"
7. docs/PLAN.md              the original plan
8. docs/UNIVERSE-PLAN.md     the upgrade proposal (ARCHITECTURE v2 overrules it)

## Non-negotiables
- Frozen: packages/calendar, docs/SPEC-RAMBAM.md, docs/reference/rambam_ref.py and
  docs/reference/rambam-vectors.json. Integer arithmetic only in packages/calendar.
- Never change an expected value in rambam-vectors.json or sky-vectors.json to make a
  test pass. Stop and flag it in STATUS.md.
- No test is deleted or loosened (ARCHITECTURE 12.3). New tests are welcome.
- Nothing under packages/ imports three, react or the DOM. Only apps/web draws.
- Positions are float64 in the frame tree, drawn relative to the observer. Each layer
  is its own pass and splits into depth bands when its contents span more than
  100,000 : 1 (ARCHITECTURE 4.3). No logarithmic depth buffer.
- The Calculator's sky stays locked to 20 minutes after sunset in Jerusalem
  (ARCHITECTURE 3.1). Its tests pass unedited.
- The honesty tag is computed from what is on screen; the weakest item wins.
- Every user-facing string goes through i18n (Hebrew RTL + English).
- Every factual claim in a lesson or Journey has a `check` that CI runs.
- Real data is never editable. Only Sandbox moves objects, in its own copy.
- Licences: @hebcal/core is GPL, so import it in *.test.ts files only. Do not copy
  the Touger English translation of the Rambam; write English fresh.
- Build one phase at a time on its own branch (phase-N or uN). Open a pull request.
  Stop at the gate and report in STATUS.md.

## Writing (owner's rule, 10 December 2026)
All text and messaging in the app, English and Hebrew, is written for adults, not
children: lessons, Journeys, HUD, menus, panels, cards, credits and errors.
- Plain, factual sentences. No cute or playful asides, no talking down, no praise
  for the reader ("Well done!", "Great job"), no exclamation marks except inside
  a quotation (the Mishnah's "Mekudash!").
- Do not give things feelings or wishes ("the months do not want to"). Say what
  happens and why.
- A question to the reader is fine where the beat asks for a guess or a search.
- Tone edits never change a fact, a number or an honesty tag. Changed Hebrew goes
  in a docs/HEBREW-REVIEW-*.md list for the owner.

## Stack (ARCHITECTURE 5.1 has versions and reasons)
Vite 8, React 19, TypeScript 7 for type checking (6.0.3 only for ESLint parsing),
three 0.187 with the classic WebGLRenderer, @react-three/fiber 9.x (not the 10 beta,
not three/webgpu), drei 10, postprocessing 6.39 (bloom and tone mapping only),
Zustand 5, i18next, zod, astronomy-engine 2.1.19, Vitest, Playwright,
pnpm 10 workspaces, Node 22. Deploy: Vercel.

## Commands
pnpm install | pnpm dev | pnpm test | pnpm build | pnpm lint | pnpm typecheck | pnpm e2e
