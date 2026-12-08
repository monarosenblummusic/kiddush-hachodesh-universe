# STATUS

Last updated: 7 December 2026

## Where things stand

Phase 0 (spec, architecture, storyboards) is written and waiting for the owner's approval. No application code exists yet.

| Document | State |
|---|---|
| docs/PLAN.md | Approved by use |
| docs/SPEC-RAMBAM.md v1.0 | Draft. Awaiting human review (its section 9) |
| docs/ARCHITECTURE.md v1.0 | Draft. Awaiting owner's approval |
| docs/STORYBOARDS.md v1.0 | Draft. Awaiting halachic review (its section 5) |

## Next step

Phase 1, Foundation, built by Opus in Claude Code on branch `phase-1`. Its hand-over list is in ARCHITECTURE section 12.

## Phase 0 gate

- [ ] Owner approves SPEC-RAMBAM, ARCHITECTURE and STORYBOARDS
- [ ] Reviewer named for SPEC-RAMBAM section 9 and STORYBOARDS section 5
- [x] Licences checked for code libraries, star catalog, galaxy catalog, planet textures, Rambam translation
- [ ] Licences to confirm: NASA Blue Marble, NASA Moon kit, NASA SVS Deep Star Maps
- [ ] Public-domain Hebrew edition of the Rambam chosen and recorded

## To verify before coding the affected part

- [ ] Yallop crescent constants against NAO Technical Note 69 (ARCHITECTURE 7.3). Needed in Phase 3.
- [ ] TypeScript 7 works with every tool in the stack. If not, pin the newest supported version and note it here. Needed in Phase 1.

## Open decisions for the owner

- [ ] Project name
- [ ] Main audience
- [ ] Hebrew-first or English-first
- [ ] Free and public, or a paid or school version later (affects which texts and data may be used)
- [ ] Whether the site closes on Shabbat and Yom Tov
- [ ] Domain

## Flags

Nothing flagged yet. Any mismatch between code and a spec goes here, with file and line, before any fix.

## Log

- 7 Dec 2026: PLAN, SPEC-RAMBAM, reference code and vectors committed. ARCHITECTURE, STORYBOARDS, this file and an updated CLAUDE.md written.
