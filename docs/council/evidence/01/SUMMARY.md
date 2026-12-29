# Sprint 1 evidence: engine off the screen's thread, checks on every pull request

Contract: `docs/council/sprints/01.md`. Measured on 29 December 2026 on the cloud machine (4 cores, Node 22), with the whole browser slowed to a quarter. The same checks then ran on GitHub's machine.

| Claim | Limit | Before | After, here | After, GitHub | File |
|---|---|---|---|---|---|
| Screen blocked during a bot move, worst | 200 ms | 1,762 ms | 130 ms | 148 ms | `perf-before.txt`, `perf-after.txt` |
| Strongest bot's reply, worst | 3 s | 2.6 s | 1.8 s | 1.8 s | same |
| Screen blocked during Game Review, worst | 200 ms | 1,970 ms | 94 ms | 56 ms | same |
| 30-move Game Review | 30 s | 29.4 s | 20.1 s | 23.2 s | same |
| Review shows progress | 3 steps | 0 | 58 | 59 | same, `review-working.jpg` |
| Bot suite gives the same games every time | 5 of 5 | failed now and then | 5 of 5 identical | see below | `bot-five-runs.txt` |
| Late engine answers are dropped after leaving, resigning, restarting or moving on | all pass | no check existed | 21 of 21 | 21 of 21 | `gate.txt`, `test:match` |
| Full gate: types, lint, both builds, 14 suites | all pass | 17 of 17 | 18 of 18 | 18 of 18 | `gate.txt` |
| Every check runs on every pull request | green run | no workflow | – | [both jobs green](https://github.com/Mooooooooooood/Smartphones/actions/runs/52560902013) | – |

## Found and fixed on the way

- Game Review called a knight promotion "best" when a queen was best, because it compared only the first four letters of a move. The new check fails on the old code.
- The old bot suite tested a bot that no opponent in the game uses. It now plays the six real ones and also checks that strength rises: hanging pieces taken, out of 80: 34, 39, 54, 73, 80, 80.

## Not proven here

- Nothing ran on an iPhone. The build starts the engine from a normal `.js` file inside the app's bundle, which the iOS shell should allow; to be confirmed in the Simulator ("pending on the Mac").
- The limits were measured with a slowed desktop processor, not on a real phone.

## Known faults visible in the screenshots, planned for later sprints

`review-working.jpg`, `review-done.jpg` and `match-hint.jpg` show 320, 390, 430 and iPad 820 px. They still have small text, a cut-off tab bar at 320 px, coordinates under the pieces, the chess library's own pieces on the review board, a hint ring that is hard to see and a narrow column on iPad. `ui-audit.txt` counts 7,838 such problems over 39 screen states; the check fails if the number grows (Sprint 4 brings it down).
