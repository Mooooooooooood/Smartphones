# Progress

Read this first in a new session. Newest sprint on top. Scores come from the quick review or the council, never from the builder.

## Where we are

| | |
|---|---|
| Branch, pull request | `claude/council-loop`, [pull request 2](https://github.com/Mooooooooooood/Smartphones/pull/2) |
| Finished | Set up, Step 1 (`REFERENCES.md`, `BACKLOG.md`), Sprints 1 to 6, council rounds 1 and 2 (`COUNCIL_LOG.md`). That was this run's limit |
| Next | The owner's list below, in the council's order. Then a run that repairs what people found. The council's advice: nothing new until five to ten people have played |
| Council rounds held | 2. Round 2 (31 December, on `f5c8fc1`): 9, 5, 9, 8, 5, 8, 5, not ready to submit. Its five changes, in order: repair what it found (done the same day, not judged yet), one public web address, newcomers with a stopwatch, a real iPhone, a chess player who reads the lessons. The last four need the owner. Round 1: 9, 4, 2, 5, 4, 5, 1 |
| The iPhone app | builds on GitHub's Macs with Xcode 27 (`.github/workflows/iphone.yml`). In the Simulator the first visit (lesson, puzzle, match, review, shop, settings, backup) passes on the smallest iPhone (SE), the largest (18 Pro Max), the folding one (closed) and the 13-inch iPad; lesson, puzzle and match also with every web address refused on the first two. On the SE the storage was emptied and brought back, Apple's accessibility audit found nothing on twelve screens, the website plays in Safari with and without its server, and the app is built for real iPhones, unsigned. What only a phone in the hand can show: vibration, the silent switch and VoiceOver |
| Waiting for the owner | backlog items marked "owner", first of all one message: the privacy policy approved, the maker's name, a contact (both become public), yes or no to 40-point squares on the narrowest screens |

## Scores

| Dimension | Review after Sprint 1 | After Sprint 2 | After Sprint 3 | **Council round 1** | Review after Sprint 4 | After Sprint 5 | After Sprint 6 | **Council round 2** |
|---|---|---|---|---|---|---|---|---|
| 1 Chess and responsiveness | 8 | 9 | 9 | **9** | 9 | 9 | 9 | **9** |
| 2 First five minutes | 3 | 3 | 4 | **4** | 5 | 6 | 5 | **5** |
| 3 Learning value and depth | 3 | 3 | 2 | **2** | 7 | 8 | 9 | **9** |
| 4 Delight and feel | 3 | 3 | 5 | **5** | 7 | 8 | 8 | **8** |
| 5 Polish and accessibility | 2 | 2 | 4 | **4** | 4 | 5 | 5 | **5** |
| 6 Reliability, offline and data | 3 | 5 | 5 | **5** | 5 | 5 | 5 | **8** |
| 7 App Store readiness | 1 | 1 | 1 | **1** | 2 | 3 | 4 | **5** |
| 8 Player proof | not yet scored | not yet scored | not yet scored | not yet scored | not yet scored | not yet scored | not yet scored | not yet scored |

Council round 2 scored the version before its last repairs too. What it found and the builder could mend is mended: `sprints/06.md`, "Repairs after the council". What is left of its list needs people, a phone or the owner.

The review after Sprint 6 scored the version before its repairs, and before any iPhone had shown it. It named thirteen faults and seven wrong entries in the list of 105, all true and all repaired but one: the public address and the contact, which only the owner can give. `evidence/06/SUMMARY.md` says what holds each repair. Its reasons for the low scores: nobody has timed a newcomer (2), board squares of 40 points at 320 px and VoiceOver played only by a script (5), no iPhone job on file (6, 7), and no public address for the privacy policy (7).

The review after Sprint 5 also scored the version before its repairs. It named eleven faults, all true and all repaired. The last section of `evidence/05/SUMMARY.md` says what holds each of them: a check for eight, a picture for three. Dimensions 5, 6 and 7 are held down by what has not been shown yet: VoiceOver on an iPhone, the present version offline in the Simulator, a public address for the privacy policy and the store pictures.

The review after Sprint 4 scored the version before the repairs below. It found false sentences where the checks had not looked, and all of them were true findings. Repaired since, each with a check that was red first:

- seven sentences in lessons that were false or half true, and "men" for pieces, which a beginner reads as people
- advice in the opening trainer that left an attacked queen standing, and "Nothing is lost" where a pawn was
- the review of a game calls a lost pawn a lost pawn
- a tap on a square that the rules forbid did nothing. Now the board says which piece forbids it
- the coach in matches can be switched off

Then every wrong move in every puzzle was judged once, 396,515 of them. One fault more came out and was repaired: a pawn that becomes a knight was called a queen.

Two findings belong to Sprint 5: a run that breaks when the clock changes, and puzzles that are too hard for the weakest beginners.

## After council round 2: what it found and the builder could mend

Not judged yet. The whole list, with what holds each repair, is the last section of `sprints/06.md`; the numbers of `evidence/06/` were measured again afterwards.

| | Before | After |
|---|---|---|
| Tasks of the first lesson that name a piece without showing it | five of six | none |
| Hints in a match that say what the move is for | 60 % | 89 % |
| The welcome with the phone's own keyboard | never seen | typed on all four devices; the name stays above the keys |
| The website in the iPhone's own browser | never opened there | lesson and puzzle played there, and a match after the website's server had stopped |
| A build for real iPhones | never tried | unsigned, on every pull request |
| Home's first button on the smallest iPhone in Safari | half of it under the tab bar | whole; the audit looks for this on every screen |
| What a move leads to, in the same place | behind Safari's own bar | in view, also with letters at 200 % |
| Checks that ran shortened on pull requests | two | none |

## Sprint 6: an iPhone app, not a website, and pictures that sell it honestly

Evidence: `evidence/06/SUMMARY.md`, with a picture of all 115 states and the store pictures.

| | Before | After |
|---|---|---|
| Music on an iPhone | ignored its slider and the silent switch, stopped the player's own music | goes the way of the sounds and obeys all three; the switch itself needs a real phone |
| Store pictures | none | 40 in the five sizes Apple names, taken from the running app by a script |
| Licences of what ships | none in the app | 12 texts on a page of their own; the build stops when one is missing |
| The folding iPhone | buttons beside the clock, an iPad's letters, a small board | a layout of its own, closed and opened; the strip beside its clock is measured in the Simulator |
| Progress when an iPhone runs out of space | could be deleted with the web view's storage | a copy of its own outside, brought back in the Simulator |
| Plain letters | never looked at, 583 findings | 0 at 100, 131, 150, 175 and 200 % |
| Prize windows with large text | on an iPhone SE at 200 % the last button lay below the screen, out of reach | they scroll |
| Export on an iPhone | refused by Apple's web view on every device | the app opens Apple's share sheet itself |
| The board on a 13-inch iPad | 648 of 1,032 points wide | 768, and 832 with the iPad on its side |
| The advice of the Game Review | nobody had compared it with a strong engine | Stockfish judges 187 stops on every pull request: 95 % are the best move or close to it |
| The screen audit | blind for words in buttons, crowns in front of words, words that touch, rays in front of a prize, windows whose end is out of reach and landscapes that stop | ten sharper rules, eleven sizes instead of seven, 0 problems |
| The rivals' strength | labels nobody had measured, uneven steps | 1,080 games; every step of 300 to 550 points holds between computers |
| Game Review on a slow phone | 8 of 60 moves judged differently | 0 of 60, in 20 s |
| The 105 faults of council round 1 | no list | `rounds/02-faults.md`: 104 repaired, one waits for the owner |
| Checks | 27 commands, 110 screen states, two jobs in a row | 27 commands, 115 states, 22 journeys, seven jobs at the same time |

## Sprint 5: the first five minutes, nothing lost, honest papers, a reward worth playing for

Evidence: `evidence/05/SUMMARY.md`, with a picture of all 110 states.

| | Before | After |
|---|---|---|
| First start to a solved puzzle | no way from lesson one to a puzzle | about 153 seconds, estimated from 383 words, 9 taps and 7 moves |
| Closing the app | lost the match, and the step of a lesson | both go on where they were |
| Whoever knows the rules | had to finish every lesson of a world | takes its trial at once |
| The weakest simulated beginner | solved 33 % of the puzzles | 68 %, with 1,200 easy puzzles |
| Privacy policy, store texts | none | a page in the app and four papers in `docs/store/`, 26 numbers compared with the code. Drafts until the owner approves |
| A day off | ended the run unless a freeze was bought | two in a row are free, and days played are never lost |
| Reward for learning | coins | 70 tokens for 70 capsules in seven machines. Printed odds, nothing twice, no money |
| Played by names alone, as a screen reader does | never tried | lessons, a first puzzle, a whole match and every window |
| Checks | 25 commands, 93 screen states | 27 commands, 110 screen states, a listener (`check:voice`) |

## Sprint 4: true content that lasts, a reason for every wrong move, skills that grow

Evidence: `evidence/04/SUMMARY.md`.

| | Before | After |
|---|---|---|
| Rated puzzles | 60, up to 1270 | 8,095, from 100 to 2000 |
| Answers a strong engine wouldn't choose | at least 14 of 60 puzzles, several lessons and trials | 0 of 9,053, checked on every pull request |
| A wrong move | "Try again" | one true sentence, the opponent's answer on the board, help after the second and third miss |
| The Puzzle of the Day repeats | after 19 days (median) | after 400 |
| Ten minutes a day | nothing new after 60 puzzles | something new every day, for the quickest beginner until day 100 |
| Lessons | one task on the board, text questions | two to six tasks on the board and a small game with new tasks every time |
| Trials | text questions | ten tasks on the board, eight right to pass |
| What was learned | never came back | returns after 1, 3, 7, 21 and 60 days; each lesson is a building that grows and never falls |
| Matches against the three weaker rivals | silent | a coach says what a bad move allows and offers to take it back |
| A move the rules forbid | nothing happened | a sign on the board says which piece forbids it |
| Checks | 21 commands, 72 screen states | 25 commands, 93 screen states, whole days with the game (`check:journey`) |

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

- `node scripts/gate.mjs <folder>`: types, lint, both builds, every suite (about 2 minutes).
- `npm run build:static && npm run build`, in this order, then `check:ui` (115 screen states at eleven sizes), `check:text` (the same with larger text), `check:plain` (the same with plain letters), `check:between` (the phone's text sizes in between), `check:data`, `check:journey`, `check:offline`, `check:board`, `check:voice`, `check:moments` and, alone, `check:perf` (timings at a quarter of the speed).
- `npm run check:answers`: Stockfish 16 looks at every puzzle and every taught move (3 minutes, needs `apt-get install stockfish`). `npm run check:advice`: the same for the Game Review's advice (3 minutes), after a change in the engine or the review. `npx tsx scripts/importPuzzles.mts <file>` builds the puzzle file again (20 minutes).
- A device's check on a pull request that says "cancelled" never got a Mac: GitHub has few with Xcode 27 and gives up after 15 minutes. "Re-run failed jobs" on its page asks again.
- `npx tsx scripts/uiAudit.mts --only home,puzzle --shots <folder>`: screenshots, all widths of a screen in one image.
- `npm run art`: paints every picture again (about 80 seconds) after a change in `scripts/art/`.
- `npm run strength`: how strong the rivals are, in games against each other and against Stockfish (half an hour, by hand, after a change in the engine or in `opponents.ts`).
- `npm run shots`: takes the store pictures again in all five sizes (2 minutes), after a change that shows on one of them.
