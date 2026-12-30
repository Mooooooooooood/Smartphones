# Backlog

Ranked by expected gain per effort. Gain runs from 1 to 5: how far the item moves its rubric line, 5 meaning a player or an App Store reviewer would stop there today. Effort: S = 1, M = 2, L = 3 points. The estimates are mine. An item keeps its number for life, so other files can point to it, and new items get the next free one; "Sprint" is the plan, and it differs from the ranking only where items share files or depend on each other.

Rubric lines are lettered in the order of `RUBRIC.md`:

| | a | b | c | d | e | f | g |
|---|---|---|---|---|---|---|---|
| **1 Chess** | suites pass, seeded | engine off the screen's thread | no block over 200 ms | strongest bot within 3 s | 30-move review within 30 s | | |
| **2 First minutes** | lesson and puzzle in 3 min | no false promises | next step clear everywhere | | | | |
| **3 Learning** | all content verified | reasons for wrong moves | daily puzzle, 365 days | every tier reachable | new content on day 30 | | |
| **4 Delight** | five moments | characters react | one pixel-art system | Reduce Motion | | | |
| **5 Polish** | nothing clipped | 44 pt targets | minimum and 200% text | contrast | VoiceOver | not only colour | |
| **6 Reliability** | no console errors | offline | export and import | database upgrade | `npm audit` | checks on every PR | |
| **7 App Store** | iOS project and Xcode | phones and iPad | feels like an app | privacy policy | listing texts | privacy, age, accessibility answers | screenshots |

| # | Opportunity | Rubric | Gain | Effort | Gain per effort | Check that proves it | Sprint |
|---|---|---|---|---|---|---|---|
| 3 | Privacy policy: draft for approval, page in the app, no data collected | 7d | 5 | S | 5.0 | Page reachable from Settings and About; network audit shows 0 outside requests | 5 |
| 8 | Puzzle of the Day on a fixed schedule instead of a hash | 3c | 4 | S | 4.0 | `test:content`: 365 days in a row, 365 different puzzles | 4 |
| 9 | Simulated beginner, 10 minutes a day for 30 days | 3e | 4 | S | 4.0 | `test:day30`: still unseen lessons, puzzles or openings on day 30 | 4 |
| 11 | `docs/store/`: name, subtitle, keywords, description, reviewer notes, App Privacy, age rating, accessibility labels | 7e | 4 | S | 4.0 | `test:store`: lengths within Apple's limits, every claim linked to a check | 5 |
| 12 | Store screenshots from the current build at Apple's current sizes, iPad included | 7g | 4 | S | 4.0 | `npm run shots`: five per size, more than half show play | 6 |
| 43 | "How Pieces Move" shows only the knight: one board step for each piece | 2a | 4 | S | 4.0 | `test:lessons`: a step for all six pieces | 4 |
| 2 | A script that checks every promise in the app's texts (gems nobody got, "Next world coming soon!", "real players" and web-only tips in the iPhone app went in Sprint 3) | 2b | 3 | S | 3.0 | `test:honest`: no listed phrase left, every reward shown is the reward paid | 5 |
| 15 | Count misses: a missed opening move or puzzle comes back tomorrow, and the screen says when | 3b | 3 | S | 3.0 | `test:review`: a miss is due next day, a hit moves on | 4 |
| 44 | Streak, quests and badges count what happened: replays count, days follow the calendar (not 24 hours), two rest days a week cost nothing, a lost streak shows 0, an earned badge stays | 2b | 3 | S | 3.0 | `test:economy`: one case for each | 5 |
| 21 | A reason for every wrong move, from board facts: undefended piece, mate allowed, fork, better capture missed. The same words in puzzles, lessons, hints and review | 3b | 5 | M | 2.5 | `test:reasons`: every legal wrong move in every puzzle gets a true, specific reason | 4 |
| 22 | The rest of VoiceOver: after a right answer in a lesson the board keeps the place, a lesson, a puzzle and a match can be finished by names alone (squares named and moves announced since Sprint 3) | 5e | 5 | M | 2.5 | `check:voice`: finish a lesson, a puzzle and a match move by keyboard and names only | 5 |
| 23 | Welcome that ends in a first move and leads into lesson 1, then a first puzzle | 2a | 5 | M | 2.5 | `check:journey`: first launch to first solved puzzle under 3 minutes at 320 and 390 px | 5 |
| 25 | iOS project in the repo with current Capacitor: page routing, safe areas counted once, status bar, splash, native haptics, backup through the share sheet, zoom, no link previews | 7c | 5 | M | 2.5 | `cap sync ios` passes; `check:shell` runs the bundle at a custom address with the network off | 6 |
| 40 | Engine check over every puzzle, lesson, trial and opening, and repair what fails: three puzzles where the king can be taken, a puzzle and a lesson that teach losing moves, a trial question with two right answers | 3a | 5 | M | 2.5 | `test:content` and `test:lessons`: no impossible position, no answer the engine refutes, no second right answer refused | 4 |
| 28 | Pop-ups that hold focus, screens with their own titles, switches that say on or off | 5e | 4 | M | 2.0 | axe: 0 findings; focus check on every pop-up | 5 |
| 30 | A clear next step on every screen (the end of a match says why since Sprint 3) | 2c | 4 | M | 2.0 | The Outsider names the next step from screenshots alone | 5 |
| 31 | Offer to resume a match after a reload (Leave and Resign ask since Sprint 3) | 2a | 4 | M | 2.0 | `test:match`: reload mid-match, resume the same position | 5 |
| 32 | Build and run on the smallest and largest iPhone and an iPad, network off | 7b | 4 | M | 2.0 | Simulator screenshots from a Mac | 6 |
| 45 | Prove the puzzle flow: the explanation stays, a paid hint survives a miss, the daily puzzle ends with its bonus, "Show me" after two misses (built in Sprint 3) | 2c | 4 | M | 2.0 | `check:journey` walks each case | 4 |
| 46 | Prove the opening trainer with somebody who doesn't know the line (built in Sprint 3: lit squares first, then from memory; Hint) | 2a | 4 | M | 2.0 | `check:journey`: a new player finishes a line without knowing it | 5 |
| 54 | Trials on the board: mixed positions without a label, then a part of a game against the rival of that world | 3b | 4 | M | 2.0 | `check:journey` passes and fails a trial | 4 |
| 55 | Capsule machine (asked for by the owner): paid with coins earned by playing, never for money. Contents and chances printed on it, nothing twice, no timer. An album shows what is still missing, and everything can also be bought directly | 4b | 4 | M | 2.0 | `test:capsules`: 100,000 draws match the printed chances; no way to pay with money in the code | 5 |
| 33 | Run every command of `docs/PACKAGING.md` once (versions corrected in Sprint 2) | 7a | 2 | S | 2.0 | Every command in it was run, or is marked for the Mac | 6 |
| 34 | Matches won with hints don't raise the rating | 3d | 2 | S | 2.0 | `test:match`: hinted win pays XP, rating stays | 5 |
| 57 | One page on how the app could earn money, for the owner's decision | 7e | 2 | S | 2.0 | Read by the owner | 5 |
| 35 | About 5,000 rated puzzles from 400 to 2000 out of Lichess's public-domain file, with multi-move answers; correct the "original puzzles" wording | 3d | 5 | L | 1.7 | `test:content`: every line legal and confirmed by the engine, count per rating band, a perfect solver reaches 1800 | 4 |
| 52 | Skills that grow like buildings: a lesson sets up a camp, three right answers in a row a hut, reviews after 1 and 3 days a house, after 21 days a tower. One button, "Today", mixes what is due with something new | 3e | 5 | L | 1.7 | `test:day30`: something new and something due on each of 30 days; staying away costs no level | 4 |
| 53 | Short exercises on the board that a script can check: collect the stars, take only what is free, find every way out of check, spot the threat, undo the blunder | 3b | 5 | L | 1.7 | `test:content`: every exercise solved by a script, wrong answers get a reason | 4 |
| 50 | Show which of your pieces can be taken, on for the first opponents, with a switch | 2c | 3 | M | 1.5 | Screenshot, `test:match` | later |
| 56 | Every source of coins has a daily limit, and prices fit somebody who plays ten minutes a day | 2b | 3 | M | 1.5 | `test:economy`: 90 simulated days | 5 |
| 38 | More board tasks per lesson: today 29 of 30 lessons have one | 3e | 3 | L | 1.0 | `test:lessons`: at least three board tasks in every lesson | later |
| 58 | Won endings to bring home against the computer, and "guess the move" with reasons | 3e | 3 | L | 1.0 | `test:content`, `check:journey` | later |
| 51 | Measure the six bots against each other so that their ratings are true | 2b | 2 | M | 1.0 | Tournament output | later |

## Done

| # | Opportunity | Rubric | Sprint | Evidence |
|---|---|---|---|---|
| 4 | Every check on every pull request | 6f | 1 | [Run on pull request 2](https://github.com/Mooooooooooood/Smartphones/actions/runs/52560902013), both jobs green |
| 13 | Bot checks with seeded dice that play the six real opponents | 1a | 1 | `evidence/01/bot-five-runs.txt`: five identical runs |
| 19 | Engine in a Web Worker for bot moves, hints and Game Review, with visible review progress | 1c | 1 | `evidence/01/SUMMARY.md`: blocked 181 ms at worst (1,762 before), reply 1.3 s (2.6), review 12.7 s (29.4) with progress |
| 1 | Load the profile before anything is saved. Today, finishing an opening on a page opened directly overwrites all progress with an empty profile | 6c | 2 | `evidence/02/data-after.txt`: 54 of 54; before, 11 of 35 failed |
| 5 | Update Next.js, Capacitor and the rest until `npm audit` is clean | 6e | 2 | `evidence/02/npm-audit.txt`: 0 (24 before), checked by the gate |
| 6 | Backup, reset and import cover openings progress, name, avatar and settings | 6c | 2 | `evidence/02/data-after.txt`: every table and all 20 settings restored |
| 7 | Home and Profile crash and redraw once the player has a name (React error 418) | 6a | 2 | `evidence/02/ui-audit.txt`: 0 console errors with a named player |
| 14 | Database upgrade from version 1 keeps progress | 6d | 2 | `evidence/02/data-after.txt`: versions 1 to 6 open with every row |
| 20 | Whole app offline after one visit: precache every page, script, sound and puzzle file | 6b | 2 | `evidence/02/offline-after.txt`: 26 of 26; before, 22 of 25 failed. iPhone: pending on the Mac |
| 48 | An error page in the game's own style instead of the white default | 6a | 2 | `evidence/02/error.jpg` |
| 10 | Shape as well as colour for right, wrong, last move, check and capture | 5f | 3 | `evidence/03/art.txt`: no two marks with the same shape |
| 16 | Reduce Motion also stops sliding pieces, the Academy map and frozen confetti | 4d | 3 | `evidence/03/ui-audit.txt`: nothing moves on 72 screens with Reduce Motion |
| 17 | Bots and guides react in character during play, at most every third move, with an off switch | 4b | 3 | `evidence/03/gate.txt`, `test:bot`: six rivals, six kinds of reaction. They speak in their bubble, so no off switch is needed |
| 18 | One pixel-art system: lesson cards, the review board's library pieces, pop-ups | 4c | 3 | `evidence/03/art.txt`: one art system, no library |
| 24 | Capture, check, checkmate, level-up and streak: own animation, sound and haptic, off with Reduce Motion | 4a | 3 | `evidence/03/moments.txt`, `moments.webp` |
| 26 | Text, buttons and board marks meet WCAG AA in both themes | 5d | 3 | `evidence/03/ui-audit.txt`: 0 (944 before) |
| 27 | Every control at least 44 by 44 points, board as wide as the phone | 5b | 3 | `evidence/03/ui-audit.txt`: 0 (738 before) |
| 29 | Zoom allowed, and lesson, hint and feedback text follows the system text size to 200% | 5c | 3 | `evidence/03/ui-audit-text-200.txt`: 0 problems |
| 36 | Nothing below 11 px and layouts that hold at 320, 390, 430 and iPad width, with the lower third of Play in use | 5a | 3 | `evidence/03/ui-audit.txt`: 0 (5,886 before) |
| 37 | Game Review leads to the three moments that mattered and says the score in words | 3b | 3 | `evidence/03/review.webp`; `test:engine` finds the three slips of a lost game |
| 39 | Delete the nine component files nothing uses | 4c | 3 | Deleted with 61 more in `23ac5ea` |
| 41 | A tap that drifts 2 px counts as an illegal drop. Start a drag at 10 px | 2a | 3 | `evidence/03/board.txt`: a tap drifting 8 px still counts |
| 42 | Pixel queen and rook that can't be confused, king's cross visible | 4c | 3 | `evidence/03/match.webp` |
| 47 | One set of pixel icons instead of 34 emoji in 16 files | 4c | 3 | `evidence/03/art.txt`: no emoji |
| 49 | Choose the piece when promoting | 1a | 3 | `evidence/03/board.txt`: a pawn becomes a knight |

## Where the known issues went

README issues 1 to 7 are items 19; 20; 35, 8 and 9; 2; 6; 5 and 4; and, for the dead web address, 3 (a public address is needed for the policy anyway).

Sources: `REFERENCES.md`, `BASELINE.md`, the screen audit (`npm run check:ui`) and three read-only sweeps of the code on 29 December 2026 (copy and dead ends, accessibility and layout, feel and native), which reported 301 single findings.
