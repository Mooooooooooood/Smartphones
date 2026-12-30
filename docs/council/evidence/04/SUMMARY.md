# Sprint 4 evidence: true content that lasts, a reason for every wrong move, skills that grow

Contract: `docs/council/sprints/04.md`. Measured on 30 December 2026 on the cloud machine, on commit `a8de250`. "Before" is the version of 26 to 29 December. GitHub runs the same checks on every push (`github.txt`).

| Claim | Before | After | File |
|---|---|---|---|
| Rated puzzles | 60, rated 400 to 1270 | 6,895, rated 400 to 2000, and 400 more that only the Puzzle of the Day uses | `gate.txt` (`test:puzzles`) |
| Answers that a strong engine wouldn't choose, or where a second answer is as good | at least 14 of the 60 puzzles, several lessons and trials | 0 of 7,453: every puzzle, every single answer and all 132 moves the lessons and openings teach | `answers.txt` |
| A wrong move gets its reason | "… isn't the solution. Try again." | one sentence that is replayed on the board. All of them once: 396,515 wrong moves in puzzles, 1,120 in lessons, 1,485 in openings, 0 without a reason, 0 false. A pull request takes every 25th imported puzzle | `reasons-all.txt`, `gate.txt` (`test:reasons`, `test:openings`), `lesson-answer`, `puzzle-wrong` |
| Nobody gets stuck | a wrong move could be repeated for ever | the second miss lights the right piece, the third shows the way | `journey.txt`, `puzzle-way` |
| The Puzzle of the Day repeats | after 19 days (median) | after 400 | `gate.txt` (`test:content`) |
| Highest puzzle rating anybody could reach | 1356 | every tier; Grandmaster (1800) after 239 puzzles without a mistake | `gate.txt` (`test:ladder`) |
| Day 30, ten minutes a day | nothing new after 60 puzzles | six simulated beginners (three strengths, two paces) all get a new lesson, a trial or five new puzzles on every single day; the quickest finds new puzzles until day 100 | `gate.txt` (`test:day30`) |
| Lessons on the board | one task each, the rest text questions | 30 lessons with 136 steps, 2 to 6 questions each that are answered on or about a board, and a small game at the end that builds new ones every time | `gate.txt` (`test:lessons`, `test:drills`), `lesson-*`, `game` |
| Lesson one | assumed that the reader knew the game | says how you win, who begins and that the sides take turns; all six pieces move, five of them capture (the pawn's capture is lesson three) | `lesson-show` |
| Trials | text questions with a pass mark | ten tasks on the board, one try each, eight right to pass; whoever misses is told which lessons to repeat | `trial`, `trial-end`, `journey.txt` |
| Skills and missed puzzles come back | never | after 1, 3, 7, 21 and 60 days. The lesson's building grows from camp to tower and never falls | `building`, `building-later`, `training`, `journey.txt` |
| Openings | counted as learned after any run | count after a clean run; a slip brings them back tomorrow | `journey.txt`, `opening` |
| Help in a match | hints only | against the three weaker rivals Bea says in one sentence what a bad move allows and offers to take it back; a match with help raises no strength. A switch in the settings turns the warnings off | `gate.txt` (`test:match`), `coach`, `journey.txt` |
| A move the rules forbid | the piece went back without a word | a sign on the board says why: "First your king: the bishop on b4 attacks him." | `board.txt`, `coach` |
| Game Review | an accuracy percentage and the better move | leads to the moments that mattered, says what the better move does, and lets the player find it | `review`, `review-try` |
| Text, taps, contrast, overlaps | 0 problems on 72 states | 0 on 93 states at seven sizes, also with text at 150 and 200 % | `ui-audit.txt`, `ui-audit-text-150.txt`, `ui-audit-text-200.txt` |
| Strongest rival's slowest reply, longest block of the screen, 30-move review, at a quarter of the speed | 0.8 s and 63 ms over 5 moves, 9.4 s | 0.9 s and 97 ms over 24 moves, 9.7 s (108 ms while its screen opens) | `perf.txt` |
| Offline after one visit (limit 8 MB) | 151 files, 3.4 MB | 161 files, 4.1 MB | `offline.txt` |
| Saved progress, touches, five moments | 61 of 61, 15 of 15, 33 of 33 | 61 of 61, 20 of 20, 33 of 33 | `data.txt`, `board.txt`, `moments.txt` |
| Whole days in the browser | not checked | five players, 32 of 32: every step is compared with the stored data | `journey.txt` |
| Full gate | 21 of 21 | 25 of 25 | `gate.txt` |

The 20 pictures show two or three states of a screen each, at 320, 390, 430, iPad 820 and iPad 1180.

## What council round 1 asked for

| Asked | Now |
|---|---|
| Repair the wrong chess, 0 of about 15 faults left | All known faults are repaired. The content was then replaced or rewritten and is checked by machine on every pull request |
| Lesson one says who begins, that players take turns and how you win; all six pieces move | Done |
| Every wrong move gets a reason | Done in puzzles, lessons, trials, openings and the review |
| 365 daily puzzles | 400 |
| A chess player reads every lesson and trial and reports 0 errors | **Open.** It needs a person |

## What the quick review found, and what became of it

Scores: 9, 5, 7, 7, 4, 5, 2. Every finding was right. Each repair has a check that failed before it.

| Found | Now |
|---|---|
| "Man" and "men" in player texts, a word a newcomer doesn't know for a piece | "Piece" everywhere; four checks refuse the old word |
| Seven sentences in lessons were false or half true ("pawns protect each other", "nobody can take back", what a pinned piece may do …) | Corrected. Eight general rules are now replayed on boards (`test:lessons`) |
| "The rule of the square" had no task of its own | It has one on the board |
| The opening trainer could praise a trade that lost a pawn, and sent a piece home that was attacked | Its reasons are rewritten; a check with rules of its own judges all 1,485 of them |
| The review called a lost pawn "not bad" | From one pawn on it names the price |
| A forbidden move was refused without a word | The sign on the board, above |
| The coach couldn't be switched off | A switch in the settings |
| Later, by looking at every puzzle: a pawn that takes and becomes a knight was called a queen | Fixed at its root; the full run is in `reasons-all.txt` |

## Found and fixed on the way

- **The simulated month failed first.** The quickest beginner had used up the easy puzzles after three weeks and then got puzzles far above them. There are now twice as many between 400 and 800, and when nothing new suits the player, what suits comes back, longest unseen first.
- **Two versions of Stockfish disagree about 14 puzzles.** They are left out: an answer shouldn't be a matter of opinion.
- **Reasons that were nearly true.** A pinned piece counted as a protector, and a "free" piece wasn't always free. The check now replays every sentence on the board with code of its own, and praise is checked the same way as blame.
- **The accuracy percentage in Game Review is gone.** Nothing showed that it measured what it seemed to measure. "Good moves: you 14 of 18" can be counted.
- **A check judged wrongly:** the time for building a task was measured by the clock of a busy machine. It is now the best of five tries, and the one slow task (a star hunt with the king) was made seven times faster. Own commit, `9ca1754`.

## Not proven here

- **No chess player has read the lessons, trials, notes and reasons.** Programs check that every move is right, every reason true on its board, and eight general rules. The other explanations in the lessons were only read by their writer and one reviewer. Whether it all teaches well, only people can say.
- **The beginners are simulated.** Their solving rates follow the usual rating formula. No real beginner has played for a month, or for five minutes under a stopwatch.
- **The weakest beginner gets puzzles that are too hard.** The simulated one with a slow start stands at 267 on day 30, the easiest puzzle is rated 400, and only 33 % come out right (`gate.txt`, `test:ladder`). Easier ones are in Sprint 5 (backlog item 65).
- **Stockfish 16 is the judge,** at 15,000 positions for a clear puzzle and 400,000 for a doubtful one or a taught move.
- **The iPhone, so far.** The app and its test build with Xcode 27 on GitHub's Macs. On a simulated iPhone SE, freshly installed and with every web address refused, lesson one, the first puzzle and a match can be played, and after a restart all of it is still there (`iphone-se.txt`). The longer visit with settings and review stopped half way: the Simulator gave the test program no answer for ten minutes, at a place the offline visit had passed in two seconds. So no complete visit has passed yet, and no result for larger phones and the iPad is filed.
- **The first minutes are only half done.** Lesson one ends at its camp and leads to its small game, then to lesson two. Nothing leads to a first puzzle yet, and closing the app still loses a match and the step of a lesson (both Sprint 5).
- **A shortcut:** a stored match doesn't say whether help was used.
- **How far it reaches.** 30 lessons bring a beginner to the point where tactics and simple endings decide games. The plan for the way to strong club play is backlog item 64.
