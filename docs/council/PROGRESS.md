# Progress

Read this first in a new session. Newest sprint on top. Scores come from the quick review or the council, never from the builder.

## Where we are

| | |
|---|---|
| Branch, pull request | `claude/council-loop`, [pull request 2](https://github.com/Mooooooooooood/Smartphones/pull/2) |
| Finished | Set up, Step 1 (`REFERENCES.md`, `BACKLOG.md`), Sprint 1 |
| Next | Sprint 2: progress is never lost and the whole app works offline (items 1, 5, 6, 7, 14, 20, 48) |
| Council rounds held | 0. The first one comes after Sprint 3 |
| Pending on the Mac | iOS project build, Simulator runs, haptics, everything in rubric lines 7a and 7b |

## Sprint 1: engine off the screen's thread, checks on every pull request

Evidence: `evidence/01/SUMMARY.md`.

| | Before | After |
|---|---|---|
| Screen blocked per bot move, at a quarter of the speed | 1,762 ms | 130 ms |
| Strongest bot's slowest reply | 2.6 s | 1.8 s |
| 30-move Game Review | 29.4 s, no progress shown | 20.1 s, 58 steps shown |
| Bot suite | failed now and then | same games on every run |
| Checks on a pull request | none | all, in two jobs |

## How to run things

- `node scripts/gate.mjs <folder>`: types, lint, both builds, every suite (about 1 minute).
- `npm run build:static`, then `npm run check:ui` (screens at five sizes) and `npm run check:perf` (timings at a quarter of the speed).
- `npx tsx scripts/uiAudit.mts --only home,puzzle --shots <folder>`: screenshots, all widths of a screen in one image.
