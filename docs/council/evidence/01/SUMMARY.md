# Sprint 1 evidence: engine off the screen's thread, checks on every pull request

Contract: `docs/council/sprints/01.md`. Measured on 29 December 2026 on the cloud machine (4 cores, Node 22), with page and engine slowed to about a quarter; each file prints the factor it measured. "After" is the code after the quick review: its six findings are fixed and the search is faster. GitHub runs the same checks on every push, with 5 timed moves instead of 8 (`../02/github.txt`).

| Claim | Limit | Before | After, here | After, GitHub | File |
|---|---|---|---|---|---|
| Screen blocked during a bot move, worst of 8 | 200 ms | 1,762 ms | 181 ms | 106 ms | `perf-before.txt`, `perf-after.txt` |
| The same over one whole game, 23 moves | 200 ms | not measured | 159 ms | not run | `perf-long-game.txt` |
| Strongest bot's reply, worst | 3 s | 2.6 s | 1.3 s | 0.8 s | `perf-before.txt`, `perf-after.txt` |
| Screen blocked during Game Review, worst | 200 ms | 1,970 ms | 45 ms, 116 ms while its screen opens | 24 ms, 72 ms | same |
| 30-move Game Review | 30 s | 29.4 s | 12.7 s | 8.1 s | same |
| Review shows progress | 3 steps | 0 | 50 | 41 | same, `review-working.jpg` |
| Bot suite plays the same games every time | 5 of 5 | failed now and then | 5 of 5 identical | same fingerprint, `a2a72b372a46` | `bot-five-runs.txt` |
| Engine answers that come late, fail or never come | all pass | no check | 38 of 38 | 38 of 38 | `../02/gate.txt`, `test:match` |
| Full gate: types, lint, both builds, security audit, 14 suites | all pass | 17 of 17 | 19 of 19 | 19 of 19 | `../02/gate.txt` |
| Every check runs on every pull request | green run | no workflow | – | both jobs | `../02/github.txt` |

## How to read these numbers

- **The first move of a match comes closest to the 200 ms limit.** In the runs on file it blocked the screen for 144 to 181 ms, and a later move for up to 159 ms. The margin is thin; the redrawn board of Sprint 3 should widen it.
- **Every search of a review stops after 450 ms at the latest,** so a review of up to about 33 moves ends within 30 seconds on any phone; a longer game takes longer. A slow phone therefore looks less deep. `test:engine` stops the search after 7,500 positions, what a phone seven times slower than this machine manages: 1 of 60 verdicts flips between "fine" and "mistake".
- **Bot strength** is measured as hanging pieces taken, out of 80: Pip 34, Bramble 39, Gallop 54, Vex 73, Sable 80, Onyx 80. That test limits Sable and Onyx to two half-moves of look-ahead; in the game they use three and four. It shows the order of the first four, not how much stronger the last two are.
- **The screen audit's limit rose** from 7,121 to 7,838 during this sprint. The check became stricter (+68) and two screens were added (+649). The app itself did not get worse.

## Found and fixed on the way

- Game Review called a knight promotion "best" when a queen was best, because it compared only the first four letters of a move. The new check fails on the old code.
- The old bot suite tested a bot that no opponent in the game uses. It now plays the six real ones.
- After the quick review: a stalled or missing engine worker no longer leaves the match hanging, the review's buttons stay in place when the check ends, and the hint ring has an outline on every board (`match-hint.jpg`).

## Not proven here

- Nothing ran on an iPhone. The build starts the engine from a normal `.js` file inside the app's bundle, which the iOS shell should allow; to be confirmed in the Simulator ("pending on the Mac").
- The limits were measured with a slowed desktop processor, not on a real phone.

## Known faults visible in the screenshots, planned for later sprints

`review-working.jpg`, `review-done.jpg` and `match-hint.jpg` show 320, 390, 430 and iPad 820 px. They still have small text, a cut-off tab bar at 320 px, coordinates under the pieces, the chess library's own pieces on the review board and a narrow column on iPad. `../02/ui-audit.txt` counts such problems; the check fails if the number grows, and Sprint 3 brings it down.
