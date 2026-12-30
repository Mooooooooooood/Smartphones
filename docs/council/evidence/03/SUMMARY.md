# Sprint 3 evidence: a pixel world worth looking at

Contract: `docs/council/sprints/03.md`. Rules of the new look: `docs/ART_DIRECTION.md`. Measured on 30 December 2026 on the cloud machine. "Before" is the end of Sprint 2 (`../02/ui-audit.txt`). GitHub runs the same checks on every push (`github.txt`).

| Claim | Before | After | File |
|---|---|---|---|
| Nothing cut off, overlapping, too small, too pale or too hard to tap | 8,281 problems on 41 screens at five sizes | 0 on 72 screens and states at 320, 390, 430, iPad upright and lying, day and night | `ui-audit.txt`, all pictures |
| Text follows a larger text size | nothing followed it | 0 problems with text at 150 % and at 200 % | `ui-audit-text-150.txt`, `ui-audit-text-200.txt` |
| One art system | four drawing systems, 34 emoji, the board library's stock pieces | one: scripts paint every picture, 0.46 MB together; no emoji, no icon or board library left | `art.txt` |
| Pieces and marks can be told apart | not checked | 7 piece sets on 7 boards, faintest contrast 3.4 to 1; nine marks, no two with the same shape | `art.txt` |
| Capture, check, checkmate, level and streak each have their own animation, sound and vibration | check, capture, checkmate and streak shared one animation | 5 of 5 differ in all three, frame by frame in the picture | `moments.txt`, `moments.webp` |
| Reduce Motion | part of the motion stopped | nothing moves on any of the 72 screens; picture, sound, vibration and words stay | `moments.txt`, `ui-audit.txt` |
| Rivals and guides react | same picture throughout | nine characters with seven faces; six rivals answer captures and checks on either side in their own words | `gate.txt` (`test:bot`), `match.webp`, `result.webp` |
| Tap, drag, mouse, keyboard, names for VoiceOver | tap and drag only | 15 of 15: every square named, moves announced, a choice of piece on the last rank | `board.txt` |
| Strongest rival's slowest reply, at a quarter of the speed (limit 3 s) | 1.1 s | 0.8 s | `perf.txt` |
| Longest block of the screen in a match (limit 200 ms) | 149 ms | 66 ms | `perf.txt` |
| Review of 30 moves (limit 30 s) | 13.4 s | 10.9 s, 48 progress steps | `perf.txt` |
| Offline after one visit (limit 8 MB) | 106 files, 4.5 MB | 151 files, 3.4 MB, 27 of 27 pass | `offline.txt` |
| Saved progress survives everything tried in Sprint 2 | 61 of 61 | 61 of 61 | `data.txt` |
| Full gate | 19 of 19 | 21 of 21, two new suites | `gate.txt` |

## The pictures

Each shows two states of a screen at 320, 390, 430, iPad 820 and iPad 1180: `home` (day, dusk), `welcome`, `academy` (map, openings), `lesson-move`, `lesson-end`, `lesson-question`, `trial`, `puzzles`, `puzzle`, `opening`, `play`, `match`, `match-choice`, `result`, `review`, `profile`, `settings`, `shop`, `pages`. `moments` is the film strip.

## Found and fixed on the way

- **Looking at single frames** showed what no check did: a taken piece jumped by 16 px, the king's square turned red and the king tilted before the attacker had landed. `check:moments` now watches for it.
- **The profile threw a page error** on every day after the build, because the exported page carried the build's date.
- **The Academy map** opened with the next lesson hidden behind the tab bar.
- **The screen audit judged wrongly in four places** (iPads on their side, pages drawn a moment late, navigation bars, controls at the screen's edge). Repaired in a commit of its own, `6030703`, with the reasons.
- Beyond the contract, because the screens were rebuilt anyway: Game Review leads to the moments that mattered, puzzles come in sets of ten, openings are first played along the lights and then from memory.

## Not proven here

- Nothing ran on an iPhone or in Safari. Vibration was recorded through a stand-in.
- VoiceOver itself was not used; the check reads the names and announcements it would read. After a right answer in a lesson the keyboard loses its place on the board, screens have no titles of their own yet (both Sprint 5).
- On a phone of 320 points a square of the board is 40 points wide. Eight columns can't be wider there; all other touch targets have 44.
- Whether it is beautiful. The owner has been sent three pictures and has not commented yet.
