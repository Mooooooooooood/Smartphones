# Sprint 3 evidence: a pixel world worth looking at

Contract: `docs/council/sprints/03.md`. Rules of the new look: `docs/ART_DIRECTION.md`. Measured on 30 December 2026 on the cloud machine, after the fixes that the quick review asked for. "Before" is the end of Sprint 2 (`../02/ui-audit.txt`); for the timings it is the last filed run (`../01/perf-after.txt`). GitHub runs the same checks on every push; `github.txt` is its run on commit `78aa62c`, before those fixes, and later runs are on the pull request.

| Claim | Before | After | File |
|---|---|---|---|
| Nothing cut off, overlapping, too small, too pale or too hard to tap | 8,281 problems on 41 screens at five sizes | 0 on 72 screens and states at 320, 375, 390, 430, iPad upright and lying, day and night, with the strips for clock and home indicator | `ui-audit.txt`, all pictures |
| A board, its words and its buttons fit on one screen | not checked | all of them, from 375 × 667 points up; at 320 × 568 the page scrolls by up to 82 points | `ui-audit.txt` |
| Text follows a larger text size | nothing followed it | 0 problems with text at 150 % and at 200 % | `ui-audit-text-150.txt`, `ui-audit-text-200.txt` |
| One art system | four drawing systems, 34 emoji, the board library's stock pieces | one: scripts paint every picture, 0.46 MB together; no emoji, no icon or board library left | `art.txt` |
| Pieces and marks can be told apart | not checked | 7 piece sets on 7 boards, faintest contrast 3.4 to 1; nine marks, no two with the same shape | `art.txt` |
| Capture, check, checkmate, level and streak each have their own animation, sound and vibration | check, capture, checkmate and streak shared one animation | 5 of 5 differ in all three, frame by frame in the picture | `moments.txt`, `moments.webp` |
| Reduce Motion | part of the motion stopped | nothing moves on any of the 72 screens; picture, sound, vibration and words stay | `moments.txt`, `ui-audit.txt` |
| Rivals and guides react | same picture throughout | nine characters with seven faces; six rivals answer captures and checks on either side in their own words | `gate.txt` (`test:bot`), `match.webp`, `result.webp` |
| Tap, drag, mouse, keyboard, names for VoiceOver | tap and drag only | 15 of 15: every square named, moves announced, a choice of piece on the last rank | `board.txt` |
| Strongest rival's slowest reply over five moves, at a quarter of the speed (limit 3 s) | 1.3 s | 0.8 s | `perf.txt` |
| Longest block of the screen in a match (limit 200 ms) | 181 ms | 63 ms | `perf.txt` |
| Review of 30 moves (limit 30 s) | 12.7 s | 9.4 s, 44 progress steps | `perf.txt` |
| Offline after one visit (limit 8 MB) | 106 files, 4.5 MB | 151 files, 3.4 MB, 27 of 27 pass | `offline.txt` |
| Saved progress survives everything tried in Sprint 2 | 61 of 61 | 61 of 61 | `data.txt` |
| Full gate | 19 of 19 | 21 of 21, two new suites | `gate.txt` |

## The pictures

Each shows two states of a screen at 320, 390, 430, iPad 820 and iPad 1180: `home` (day, dusk), `welcome`, `academy` (map, openings), `lesson-move`, `lesson-end`, `lesson-question`, `trial`, `puzzles`, `puzzle`, `opening`, `play`, `match`, `match-choice`, `result`, `review`, `profile`, `settings`, `shop`, `pages`. `moments` is the film strip.

## What the quick review found

It scored dimensions 1 to 7 with 9, 4, 2, 5, 4, 5 and 1, and it was right about most of what it saw in the pictures:

- **Fixed:** the window for a new piece had no words, and on an iPad its pieces overlapped. The end of an opening didn't fit on the screen. Cream letters lay on snow at 320 points and on the lying iPad. A black queen in front of her king merged with him; dark pieces now have a thin rim of light where they rise above their square. Rooks hid the digits 1 and 8. At 320 points the review's graph was an empty bar. The loudness sliders looked active while the sound was off. The board darkened before the mating piece had landed.
- **The checks had missed all of it,** so they changed first: contrast at every width and not only at 390, boards that don't fit, pictures that stick out of their buttons, the strips for clock and home indicator, the size of the smallest iPhone, darkening and digits in the film check. The stricter audit then reported 287 problems on the version that had passed (`ui-audit-stricter-before.txt`). Most were its own mistakes and were repaired as well: it counted hidden or empty parts of pictures, and the space above a digit. Real were the name on snow (17), the window for a new piece on iPads (8) and 27 boards that didn't fit.
- **Wrong or thin chess content,** which this sprint didn't touch: two puzzles refuse a second checkmate, one ends in a draw, a trial has two right answers, one lesson's move loses, a stalemate question has no board, wrong moves get no reason, the daily puzzle comes back after 19 days on average, "Ten more" after "Your mistakes" leads nowhere. All of it is in the contract of Sprint 4 (`../../sprints/04.md`). Two were corrected at once: the skewer puzzle that ended in a draw, and the pin in the Ruy Lopez that is none.
- **Sprints 5 and 6:** the privacy policy; vibration on iPhones, where the web view has none.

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
