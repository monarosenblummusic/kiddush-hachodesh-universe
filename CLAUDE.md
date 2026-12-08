# CLAUDE.md — Kiddush HaChodesh Universe

## What this is
A web 3D universe that teaches astronomy with a focus on Kiddush HaChodesh,
shnat hachamah and shnat halevanah.

## Read first, every session
1. docs/STATUS.md            where the project stands and what is next
2. docs/SPEC-RAMBAM.md       calendar and visibility algorithms (source of truth)
3. docs/ARCHITECTURE.md      how the code is built
4. docs/STORYBOARDS.md       what the lessons do
5. docs/PLAN.md              the overall plan and phases

If two documents disagree, the one higher in this list wins. Say so in STATUS.md.

## Non-negotiables
- packages/calendar is pure TypeScript with integer arithmetic only. No floats, no rendering code.
- Calendar tests load docs/reference/rambam-vectors.json. Never change an expected
  value to make a test pass; stop and flag it in STATUS.md.
- Nothing under packages/ imports three, react or the DOM. Only apps/web draws.
- Positions are float64 in the frame tree. Everything is drawn relative to the camera,
  one render pass per scale layer (ARCHITECTURE section 4). No logarithmic depth buffer.
- Every user-facing string goes through i18n (Hebrew RTL + English).
- Every factual claim in a lesson has a `check` that CI runs.
- Real data is never editable. Only Sandbox moves objects, in its own copy.
- Licences: @hebcal/core is GPL, so import it in *.test.ts files only. Do not copy
  the Touger English translation of the Rambam; write English fresh.
- Build one phase at a time on a branch named phase-N. Open a pull request.
  Stop at the gate and report in STATUS.md.

## Stack (versions checked 7 Dec 2026)
Vite 8, React 19, TypeScript 7, three 0.187 with the classic WebGLRenderer,
@react-three/fiber 9.x (not the 10 beta, not three/webgpu), drei 10, Zustand 5,
i18next, zod, astronomy-engine 2.1.19, Vitest, Playwright, pnpm 10 workspaces,
Node 22. Deploy: Vercel.

## Commands
pnpm install | pnpm dev | pnpm test | pnpm build
