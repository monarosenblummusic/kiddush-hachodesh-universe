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
