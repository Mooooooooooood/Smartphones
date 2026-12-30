# Progress

Read this first in a new session. Newest sprint on top. Scores come from the quick review or the council, never from the builder.

## Where we are

| | |
|---|---|
| Branch, pull request | `claude/council-loop`, [pull request 2](https://github.com/Mooooooooooood/Smartphones/pull/2) |
| Finished | Set up, Step 1 (`REFERENCES.md`, `BACKLOG.md`), Sprints 1 to 3 |
| Next | Council round 1. Then Sprint 4, learning: 5,000 checked puzzles, a reason for every wrong move, skills that grow. Sprint 5: rewards, first five minutes, privacy, store texts. Sprint 6: the iPhone app |
| Council rounds held | 0. The first one comes now, after Sprint 3 |
| Pending on the Mac | iOS project build, Simulator runs, playing with the network off on an iPhone, haptics, everything in rubric lines 7a and 7b. Capacitor 9 needs Xcode 27 and Node 24 there |

## Scores

| Dimension | Quick review after Sprint 1 | After Sprint 2 | After Sprint 3 |
|---|---|---|---|
| 1 Chess and responsiveness | 8 | 9 | 9 |
| 2 First five minutes | 3 | 3 | 4 |
| 3 Learning value and depth | 3 | 3 | 2 |
| 4 Delight and feel | 3 | 3 | 5 |
| 5 Polish and accessibility | 2 | 2 | 4 |
| 6 Reliability, offline and data | 3 | 5 | 5 |
| 7 App Store readiness | 1 | 1 | 1 |
| 8 Player proof | not yet scored | not yet scored | not yet scored |

What the review after Sprint 3 still misses: timings beyond the first moves of a match (1); a timed first run (2, at most 5 without it); every item of 3, and it found wrong chess in lessons, trials and puzzles; vibration on an iPhone (4, at most 5 without it); VoiceOver in use (5, at most 5 without it); the iPhone app without a network (6, at most 5 without it); everything in 7. Its findings on the look were fixed before the council met (`evidence/03/SUMMARY.md`).

## Sprint 3: a pixel world worth looking at

Evidence: `evidence/03/SUMMARY.md`, with a picture of every screen. Rules of the look: `../ART_DIRECTION.md`.

| | Before | After |
|---|---|---|
| Problems in the screen audit | 8,281 on 41 screens | 0 on 72 screens and states, also with text at 150 and 200 %, after the audit was made stricter |
| Art | four drawing systems, 34 emoji, a library's stock pieces | one art engine, 0.46 MB, no emoji, no library |
| Board | a library: tap and drag, pawns always became queens | our own: tap, drag, keyboard, names for VoiceOver, a choice of piece |
| Capture, check, checkmate, level, streak | four of them shared one animation | each with its own animation, sound and vibration, still with Reduce Motion |
| Rivals and guides | one picture each | seven faces each, six rivals answer what happens |
| Strongest rival's slowest reply, longest block of the screen, 30-move review | 1.3 s, 181 ms, 12.7 s | 0.8 s, 63 ms, 9.4 s |
| Offline after one visit | 106 files, 4.5 MB | 151 files, 3.4 MB |

## Sprint 2: progress is never lost, and the whole app works offline

Evidence: `evidence/02/SUMMARY.md`.

| | Before | After |
|---|---|---|
| Finishing an opening from its own address | wiped XP, streak, coins and purchases | adds the reward |
| Export, reset, import | lost openings progress, name and avatar | restores all tables and all 20 settings |
| Databases of versions 1 to 6 | not checked | all open with every row |
| Offline after one visit to Home | 13 files, nothing playable | 106 files (4.5 MB), every page and game mode |
| A failed save, a second tab, an update while an old tab is open | progress lost, overwritten, update missed | tried again, each action starts from what is stored, the new release takes over and the old tab can finish its match |
| Known security holes | 24, 14 of them high or critical | 0 |
| Next.js, Capacitor | 16.2.7, 8.4.1 | 16.5.3, 9.2.1 |
| Checks on every pull request | gate, screens, timings | also saved progress, offline, touches, security audit |

## Sprint 1: engine off the screen's thread, checks on every pull request

Evidence: `evidence/01/SUMMARY.md`. "After" includes the fixes made after the quick review.

| | Before | After |
|---|---|---|
| Screen blocked per bot move, at a quarter of the speed | 1,762 ms | 181 ms |
| Strongest bot's slowest reply | 2.6 s | 1.3 s |
| 30-move Game Review | 29.4 s, no progress shown | 12.7 s, 50 steps shown |
| Bot suite | failed now and then | same games on every run |
| Checks on a pull request | none | all, in two jobs |

## How to run things

- `node scripts/gate.mjs <folder>`: types, lint, both builds, every suite (about 1 minute).
- `npm run build:static && npm run build`, in this order, then `check:ui` (72 screens at seven sizes), `check:text` (the same with larger text), `check:data`, `check:offline`, `check:board`, `check:moments` and, alone, `check:perf` (timings at a quarter of the speed).
- `npx tsx scripts/uiAudit.mts --only home,puzzle --shots <folder>`: screenshots, all widths of a screen in one image.
- `npm run art`: paints every picture again (about 80 seconds) after a change in `scripts/art/`.
