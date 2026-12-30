# Sprint 4: true content that lasts, a reason for every wrong move, skills that grow

Contract, written before the code. Backlog items 8, 9, 15, 21, 34, 35, 40, 43, 45, 50, 52, 53, 54.
Extended on 30 December with parts 8 to 11, after the research on the Academy that the owner asked for.

## What will change

1. **About 5,000 rated puzzles (400 to 2000) from the Lichess open database (CC0), plus 400 kept apart for the Puzzle of the Day.** They may take several moves: the opponent answers on the board and the player goes on. The 26 puzzles generated from random computer games are removed (in 10 of them a better move was refused). The hand-made ones stay, repaired, because their nearly empty boards suit a newcomer. The wording "original puzzles" is corrected.
2. **Every answer is checked by a second engine** (Stockfish, used as a tool only, not shipped): puzzles, lesson moves and opening moves. A puzzle stays only if its answer is clearly the best move and the app can say why it works. Any move that gives checkmate counts as right.
3. **A wrong move gets its reason.** The app plays the opponent's punishing answer on the board and says it in one sentence ("Your rook isn't safe on e5: Black's pawn takes it."), or says what the move missed. The second miss lights up the piece, the third shows the way, so nobody gets stuck. The same reasons serve puzzles, lessons, openings and Game Review. Wrong quiz answers get a reason too.
4. **Mistakes come back.** A puzzle missed at the first try returns the next day, then after 3, 7, 21 and 60 days while it is solved cleanly. An opening drilled with slips returns the next day instead of counting as learned.
5. **Puzzle of the Day** follows a fixed calendar of 400 puzzles that appear nowhere else.
6. **Puzzle sessions have an end:** sets of ten near the player's rating, unsolved ones first, then a summary (built in Sprint 3).
7. **Lessons:** "How Pieces Move" gets a move for each of the six pieces; en passant is taught; the wrong or unfair positions found in the audit are repaired; lesson text that no screen ever shows is deleted.
8. **Every lesson ends in a small game** that code builds anew each time: collect stars with a knight, find the free piece, name the square, step out of check, spot the open file, bring a pawn home against the computer. Three right answers in a row without help finish it.
9. **Every lesson is a building on the map.** A finished lesson is a camp, its game won makes it a hut, reviews after 1 and 3 days a house, after 7 and 21 days a tower. When a review is due, the windows go dark, and "Today's training" lights them again with two tasks for each skill, ten tasks at most. A building never falls.
10. **Trials are played on the board:** ten tasks from the whole world, one try each, eight right to pass. The text quizzes go.
11. **A coach in matches against the three weaker rivals.** When a move gives a piece away or allows checkmate, Bea says so in one sentence and offers to take it back. A match with hints or take-backs no longer raises the rating.

## Rubric items it moves

- 3 Learning value and depth: all five items.
- 2 First five minutes: the first puzzle and the ends of the puzzle flow.
- 4 Delight: guides react in character. 1 stays as it is: no new work on the screen's thread above the limit.

## How it will be proven

| Claim | Proof | Limit |
|---|---|---|
| Every puzzle is legal, possible and does what its text says | `npm run test:content`, every puzzle on every pull request | 0 faults |
| Every answer is the best one | `npm run check:answers` with Stockfish, every puzzle, lesson move and opening move, on every pull request | 0 faults |
| Every wrong move gets a true, specific reason | `npm run test:reasons`: every legal wrong move in every hand-made puzzle and lesson, plus a fixed sample of the imported ones; each sentence is replayed on the board | 0 false, 0 without a reason |
| Every built task is right | `npm run test:drills`: hundreds of tasks for each of the 30 skills, solved again by other code | 0 faults |
| The daily puzzle doesn't repeat | `test:content`: any 365 days in a row | 365 different puzzles |
| Every tier can be reached | `test:ladder`: a perfect solver, using the app's own selection and rating | 1800 |
| Day 30 still has something new | `npm run test:day30`: three kinds of beginner, 10 minutes a day | at least one full set of unseen puzzles near the player's rating |
| Misses and skills come back on their day | `test:review`, and `check:data` in the browser | due the next day; a clean solve moves on |
| The flow has no dead end | `npm run check:journey` in the browser: solve, miss three times, hint, end of a set, nothing to review, daily done, opening with a slip, lesson game, today's training, trial, coach | every case leads on |
| Still fast and offline | `check:perf`, `check:offline`, `check:ui` | same limits as before; one visit downloads less than 8 MB |

"Before", measured on 26 and 29 December: 60 puzzles rated 400 to 1270; highest rating a perfect solver reaches 1356; the Puzzle of the Day repeats after 19 days (median); wrong move: "… is legal, but it isn't the solution. Try again."; three impossible positions; at least 14 puzzles that refuse an equal or better move; a missed puzzle solved seconds later never returns; openings always count as correct; one task on the board per lesson; trials without a board.

## Not in this sprint

The welcome that leads a newcomer into a first move, honest wording on Home, privacy, rewards (Sprint 5). More worlds with more lessons: the plan for 124 lessons in ten worlds stays in the backlog (item 52), because each needs its own painted map.
