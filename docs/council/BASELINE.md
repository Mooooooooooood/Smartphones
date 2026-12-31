# Baseline: where the loop starts

Measured on 29 December 2026 on `claude/council-loop` after merging Sprint 30 (merge commit `cba5bca`), with Node 22.24.0 on a 4-core Linux container. Full output: `evidence/00/gate.txt`.

## The full gate

`node scripts/gate.mjs` runs all of it in one command. It reads the suite list from `package.json`, so a new suite cannot be left out.

| Command | Result | Time |
|---|---|---|
| `npx tsc --noEmit` | pass | 3.2 s |
| `npm run lint` | pass | 14.8 s |
| `npm run build` | pass, 52 pages | 19.0 s |
| `npm run build:static` | pass, 52 pages | 12.9 s |
| 13 `npm run test:*` suites | pass, 727 checks, 0 failed | longest: `test:bot`, 76.0 s |

**First run failed: 16 of 17.** `test:openings` stopped before its first check. Every suite calls `npx --yes tsx`, which was not a declared dependency, so three suites starting together on a cold cache raced to download it. `tsx` is now a pinned dev dependency, and the second run passed 17 of 17.

**One suite can still flake.** `test:bot` plays unseeded random games and failed once in about 250 runs on 26 December ("at least some games reached an end"). Sprint 1 seeds it.

## Starting numbers

"26 Dec" figures come from the same Sprint 30 code (`628e437`), measured in Chromium at 390 px. "Slowed" means the CPU was slowed to a quarter.

| Rubric | Measure | Start | Target |
|---|---|---|---|
| 1 | Longest freeze during a bot move, slowed (26 Dec) | 1.6 s | 200 ms |
| 1 | Longest freeze during a 30-move Game Review, slowed (26 Dec) | 1.9 s | 200 ms |
| 1 | Strongest bot's reply, slowed (26 Dec) | 2.0 to 2.5 s | 3 s |
| 1 | 30-move Game Review, slowed (26 Dec) | 25.8 s | 30 s |
| 3 | Puzzles, and their rating range | 60, rated 400 to 1270 | every tier reachable |
| 3 | Different puzzles of the day in a year (26 Dec) | 37 of 365 | 365 |
| 3 | Highest puzzle rating a player can reach (26 Dec) | 1356 | 1800 (Grandmaster) |
| 6 | Lessons, puzzles and matches offline after one visit to Home (26 Dec) | fail | work |
| 6 | Backup keeps openings progress, name and avatar (26 Dec) | no | yes |
| 6 | `npm audit`, all packages | 5 critical, 9 high, 10 moderate | 0 critical, 0 high |
| 6 | `npm audit`, shipped packages only | 1 critical, 4 high, 2 moderate | 0 critical, 0 high |
| 6 | Checks that run on a pull request | builds only | all |
| 7 | iOS project | none | builds with the Xcode Apple requires |

Dimensions 2, 4, 5 and most of 7 had no measurement at the start. Each sprint adds its own before and after numbers.
