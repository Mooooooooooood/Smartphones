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

## First: what council round 2 found missing

| Rubric line | Missing | Items |
|---|---|---|
| 2a, fails | First lesson and first puzzle in under three minutes: never timed, only estimated | 60 |
| 5b, fails until the owner says yes | Board squares of 40 points on a screen 320 points wide | 62 |
| 5e, fails | VoiceOver, never tried on a real iPhone | 61 |
| 7d, fails | The privacy policy at a public address, its wording approved, a name and a contact | 70 |
| 8, not yet scored | 50 testers for a week | 71 |
| 1a, a gap | 9 of 187 tips of the Game Review are weak | 83 |
| 3a, a gap | No chess player has read the lessons: programs check moves, not sentences | 59 |
| 4a, a gap | Nobody has felt the vibration or seen the big moments move on an iPhone | 61, 84 |
| 6c, a gap | Nobody has brought a backup back on an iPhone | 61, 85 |

What fails needs a person, a phone or an account. The council's advice for the next run: people first, nothing new until they have played.
What the builder could repair at once is under "Done", marked "council 2". It was repaired after the judgement and has not been judged.

## The whole list

| # | Opportunity | Rubric | Gain | Effort | Gain per effort | Check that proves it | Sprint |
|---|---|---|---|---|---|---|---|
| 59 | A chess player reads all 30 lessons, the four trials and the opening notes: programs check moves, not sentences (council 2, change 5) | 3a | 5 | S | 5.0 | Their list of errors, ending at 0 | owner |
| 70 | One public web address for the privacy policy (wording approved, the maker's name, a contact) and for today's game, after pull request 2 is merged (council 2, change 2) | 7d | 5 | S | 5.0 | `test:store` stops naming what is missing | owner |
| 60 | Time five people who can't play chess, one at a time, without help, from the first start to the first solved puzzle (council 2, change 3) | 2a | 4 | S | 4.0 | Stopwatch: at least four of five within 180 seconds | owner |
| 61 | Go through all 14 boxes of `docs/QA_CHECKLIST.md` on a real iPhone, above all vibration, the silent switch, VoiceOver, and a backup saved to Files and brought back (council 2, change 4) | 4a | 4 | S | 4.0 | The filled-in checklist | owner |
| 81 | Proof that the game teaches, the council's strongest objection: on day eight each tester plays a whole game on a real board, without lit squares | 8 | 4 | S | 4.0 | No illegal move in at least 40 of 50 games | owner |
| 62 | Yes or no to board squares of 40 points on screens 320 points wide: eight of 44 don't fit there. The council advises yes | 5b | 3 | S | 3.0 | The owner's answer | owner |
| 80 | Decide before the first public release: does it ask for the one payment, and what does the website keep free (council 2, V8) | 7e | 3 | S | 3.0 | The owner's answer. Both sides are in `docs/store/MONEY.md` | owner |
| 82 | A trial whose board doesn't light the allowed squares, so that passing it shows the player knows them (council 2) | 3b | 3 | S | 3.0 | `check:journey` passes and fails it | later |
| 84 | Film the five moments on the simulated iPhone (council 2) | 4a | 2 | S | 2.0 | A film beside the pictures of `check:iphone` | later |
| 86 | Words a newcomer may stumble over: "Hut, dark", "Not in a row yet", "The e-file runs up", "Stop here" beside a prize, a move written "Kd1??" (council 2) | 2c | 2 | S | 2.0 | A newcomer reads them aloud and says what they mean | later |
| 71 | 50 beginners play on TestFlight for a week | 8 | 5 | L | 1.7 | At least 8 still play on day 7, no crash reported | owner |
| 63 | Costly moments of the player's own matches come back as tasks (council, V5). Its condition is met: Stockfish has confirmed the review's advice on a sample, see 69 | 3b | 3 | M | 1.5 | `test:review`, `check:journey` | later |
| 64 | Six more worlds with about 90 lessons: the way from today's 30 lessons to strong club play | 3e | 4 | L | 1.3 | `test:content`, `test:lessons`, `check:answers` | later |
| 38 | Longer lessons: every lesson has two to six tasks on the board and an endless small game since Sprint 4 | 3e | 3 | L | 1.0 | `test:lessons`: at least three board tasks in every lesson | later |
| 58 | "Guess the move" in a great game, with reasons (won endings to bring home are in the lessons since Sprint 4) | 3e | 3 | L | 1.0 | `test:content`, `check:journey` | later |
| 83 | Fewer weak tips in the Game Review: 9 of 187 lie more than 10 points behind the best move. A second, deeper look was measured and would break the limit of 30 seconds (council 2) | 1a | 2 | M | 1.0 | `check:advice` | later |
| 85 | Choose a backup file in the simulated iPhone's file picker. On GitHub's Macs the picker opens and shows no files (council 2) | 6c | 2 | M | 1.0 | `check:iphone`: the level is back | later |
| 87 | A second language: what the game says about moves comes from 68 patterns, which makes it nearer than it looks (council 2) | 7e | 2 | L | 0.7 | `test:content` in both languages | later |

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
| 20 | Whole app offline after one visit: precache every page, script, sound and puzzle file | 6b | 2 | `evidence/02/offline-after.txt`: 26 of 26; before, 22 of 25 failed. iPhone: `evidence/06/github.txt` |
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
| 8 | Puzzle of the Day on a fixed schedule instead of a hash | 3c | 4 | `evidence/04/gate.txt` (test:content) |
| 9 | Simulated beginner, 10 minutes a day for 30 days | 3e | 4 | `evidence/04/gate.txt` (test:day30) |
| 15 | Count misses: a missed opening move or puzzle comes back tomorrow, and the screen says when | 3b | 4 | `evidence/04/journey.txt` |
| 21 | A reason for every wrong move, from board facts: undefended piece, mate allowed, fork, better capture missed. The same words in puzzles, lessons, hints and review | 3b | 4 | `evidence/04/gate.txt` (test:reasons) |
| 34 | Matches won with hints don't raise the rating | 3d | 4 | `evidence/04/journey.txt` |
| 35 | About 5,000 rated puzzles from 400 to 2000 out of Lichess's public-domain file, with multi-move answers; correct the "original puzzles" wording | 3d | 4 | `evidence/04/answers.txt` |
| 40 | Engine check over every puzzle, lesson, trial and opening, and repair what fails: three puzzles where the king can be taken, a puzzle and a lesson that teach losing moves, a trial question with two right answers | 3a | 4 | `evidence/04/answers.txt`, `gate.txt` (test:lessons) |
| 43 | "How Pieces Move" shows only the knight: one board step for each piece | 2a | 4 | `evidence/04/lesson-show.webp` |
| 45 | Puzzle flow without dead ends: the explanation stays, help after two misses, the end of a set, nothing to review | 2c | 4 | `evidence/04/journey.txt` |
| 46 | Openings show each move the first time, then ask; a slip or a hint and the line comes back | 2a | 4 | `evidence/04/journey.txt` |
| 50 | Show which of your pieces can be taken. Built as a coach who speaks up in matches against the three weaker rivals and offers to take the move back | 2c | 4 | `evidence/04/gate.txt` (test:match), `coach.webp` |
| 52 | Skills that grow like buildings: a lesson sets up a camp, three right answers in a row a hut, reviews after 1 and 3 days a house, after 7 and 21 more days a tower. One button, "Today's training" | 3e | 4 | `evidence/04/journey.txt`, `building-later.webp` |
| 53 | Short exercises on the board that a script can check: collect the stars, take only what is free, find every way out of check, spot the threat, undo the blunder | 3b | 4 | `evidence/04/gate.txt` (test:drills) |
| 54 | Trials on the board: mixed positions without a label, then a part of a game against the rival of that world | 3b | 4 | `evidence/04/journey.txt`, `trial-end.webp` |
| 66 | A tap on a square that the rules forbid does nothing and says nothing (review of Sprint 4). The board names the piece that forbids it | 3b | 4 | `evidence/04/board.txt`, `coach.webp` |
| 67 | A switch for the coach's warnings in a match (review of Sprint 4) | 4b | 4 | `evidence/04/gate.txt` (test:match) |
| 2 | A script that checks every promise in the app's texts (gems nobody got, "Next world coming soon!", "real players" and web-only tips in the iPhone app went in Sprint 3) | 2b | 5 | `evidence/05/gate.txt` (test:store): 26 numbers compared |
| 3 | Privacy policy: draft for approval, page in the app, no data collected | 7d | 5 | `evidence/05/sizes-papers.webp`, `ui-audit.txt`: 0 requests elsewhere. The wording waits for the owner |
| 11 | `docs/store/`: name, subtitle, keywords, description, reviewer notes, App Privacy, age rating, accessibility labels | 7e | 5 | `evidence/05/gate.txt` (test:store), `docs/store/` |
| 22 | The rest of VoiceOver: after a right answer in a lesson the board keeps the place, a lesson, a puzzle and a match can be finished by names alone (squares named and moves announced since Sprint 3) | 5e | 5 | `evidence/05/voice.txt`: 178 of 178. VoiceOver on a phone waits for one |
| 23 | Welcome that ends in a first move and leads into lesson 1, then a first puzzle | 2a | 5 | `evidence/05/journey.txt`: about 153 seconds, an estimate |
| 28 | Pop-ups that hold focus, screens with their own titles, switches that say on or off | 5e | 5 | `evidence/05/voice.txt`: every window holds the focus and gives it back |
| 30 | A clear next step on every screen (the end of a match says why since Sprint 3) | 2c | 5 | `evidence/05/ui-audit.txt`: 110 states |
| 31 | A match goes on after the app was closed: rival, colour and help are stored with the moves. A lesson goes on at its step | 2a | 5 | `evidence/05/journey.txt` |
| 44 | Streak, quests and badges count what happened: replays count, days follow the calendar (not 24 hours), two rest days a week cost nothing, a lost streak shows 0, an earned badge stays | 2b | 5 | `evidence/05/gate.txt` (test:economy) |
| 55 | Capsule machine (asked for by the owner): opened only with tokens from play, never sold and never swapped for coins. Contents and chances printed on it, nothing twice, no timer, a last capsule. An album shows what is still missing | 4b | 5 | `evidence/05/gate.txt` (test:capsules), `sizes-machine.webp` |
| 56 | Every source of coins has a daily limit, and prices fit somebody who plays ten minutes a day | 2b | 5 | `evidence/05/gate.txt` (test:economy) |
| 57 | One page on how the app could earn money, for the owner's decision | 7e | 5 | `docs/store/MONEY.md` |
| 65 | Puzzles easier than 400, and the way from lesson one straight to them: the weakest simulated beginner solves only a third of what the set offers (review of Sprint 4) | 3e | 5 | `evidence/05/gate.txt` (test:day30): 58 % or more in every week |
| 12 | Store screenshots from the current build at Apple's current sizes, iPad included | 7g | 6 | `docs/store/pictures/`, `evidence/06/store-pictures.webp`: 40 pictures, eight in each of Apple's five sizes, all of the running app |
| 25 | iOS project in the repo with current Capacitor: page routing, safe areas counted once, status bar, splash, native haptics, backup through the share sheet, zoom, no link previews | 7c | 6 | `evidence/06/github.txt`, `simulator-iphones.webp`: built with Xcode 27.1, played on four devices |
| 32 | Build and run on the smallest and largest iPhone and an iPad, network off | 7b | 6 | `evidence/06/github.txt`: first visit on all four devices, without a network on the smallest and the largest iPhone |
| 33 | Run every command of `docs/PACKAGING.md` once (versions corrected in Sprint 2) | 7a | 6 | GitHub's Macs run its commands on every pull request; opening Xcode by hand and signing wait for the owner |
| 51 | Measure the six bots against each other so that their ratings are true | 2b | 6 | `evidence/06/strength.txt`: 1,080 games |
| 68 | A copy of the progress outside the web view: iOS may empty the storage of a web view when the phone runs out of space | 6c | 6 | `evidence/06/data.txt`, `github.txt` |
| 69 | Stockfish judges what the Game Review advises (review of Sprint 6) | 1a | 6 | `evidence/06/advice.txt`: 187 marked moments, 95 % of the advice at or near the best move |
| 72 | On an iPad on its side the Play page keeps a dark corner above the panel: let the landscape fill the whole page | 4c | 6 | `evidence/06/ipads.webp`: one landscape across the page, on both iPads |
| 73 | The keyboard's white frame shows on a phone when the app starts straight into a window for a level, a gift or a run, until the first tap | 4c | council 2 | `evidence/06/ui-audit.txt`: 0 places, 11 before |
| 74 | The first lesson lights every piece it names (council 2) | 2a | council 2 | `evidence/06/gate.txt` (test:lessons), `repairs.webp` |
| 75 | A hint in a match says what its move is for (council 2) | 3b | council 2 | `evidence/06/gate.txt` (test:reasons): 89 % of 219 hints, 60 % before |
| 76 | The store text says when the board shows the opponent's answer: when something is lost, not after every miss (council 2) | 7e | council 2 | `docs/store/LISTING.md` |
| 77 | The website in the iPhone's own browser: the first lesson and the first puzzle, and once more without its server (council 2) | 6b | council 2 | `evidence/06/github.txt`, `simulator-iphones.webp` |
| 78 | A build for real iPhones, unsigned, on every pull request (council 2) | 7a | council 2 | `evidence/06/github.txt`: for arm64, iOS 16 and later, 7.7 MB |
| 79 | The longest checks in full on every pull request: a reason for every possible wrong move, timings over 24 moves (council 2) | 6f | council 2 | `evidence/06/github.txt`, a seventh job; `reasons-all.txt`, `perf.txt` |
| 88 | Home's first button in full on the smallest iPhone in Safari: half of it lay under the tab bar (the first run of 77 found it) | 2c | council 2 | `evidence/06/ui-audit.txt`, `repairs.webp` |
| 89 | What a move leads to comes into view in Safari on a small iPhone: "Continue" stayed behind Safari's own bar (the second run of 77 found it) | 2c | council 2 | `evidence/06/journey.txt`: 75 points below the window before |

## Where the known issues went

README issues 1 to 7 are items 19; 20; 35, 8 and 9; 2; 6; 5 and 4; and, for the dead web address, 3 (a public address is needed for the policy anyway).

Sources: `REFERENCES.md`, `BASELINE.md`, the screen audit (`npm run check:ui`) and three read-only sweeps of the code on 29 December 2026 (copy and dead ends, accessibility and layout, feel and native), which reported 301 single findings.
