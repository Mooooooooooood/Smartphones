# Sprint 6 evidence: an iPhone app, not a website, and pictures that sell it honestly

Contract: `docs/council/sprints/06.md`. Measured on 31 December 2026 on the cloud machine, everything on commit `3894418`, the last one that changed the app. "Before" is the state at the end of Sprint 5.

**After the judgement.** Council round 2 judged this folder as it was at `f5c8fc1`. The app has been repaired since, and everything here was measured again. What was repaired, and what holds each repair, stands in the contract under "Repairs after the council"; `repairs` shows it. No council has judged it.

## On iPhones and iPads

GitHub's Macs build the app with Xcode 27.1 and play it in Apple's Simulator on every pull request (`.github/workflows/iphone.yml`), one Mac at a time, and only when one is free within 15 minutes. What passed on 31 December, all of it on `3894418` (two of them only at the fourth call for a Mac):

| Device | The first visit: lesson one, first puzzle, a match, its review, shop, settings, a backup handed to the share sheet | Lesson, puzzle and match with every web address refused, and after a restart | Besides |
|---|---|---|---|
| iPhone SE (3rd generation), the smallest, 375 × 667 | passed, 153 s | passed, 173 s | the storage emptied and everything brought back; the file picker; Apple's accessibility audit on twelve screens, 0 findings; Home with the largest letters; **the website in Safari:** lesson one and the first puzzle, and after its server had stopped, the profile with that lesson and a match against Pip |
| iPhone 18 Pro Max, the largest, 440 × 956 | passed, 145 s | passed, 167 s | |
| iPhone Duo, the folding one, closed, 466 × 678 | passed, 165 s | not run | |
| iPad Pro 13-inch, 1,032 × 1,376 | passed, 181 s | not run | Home, the map and a match on its side, and upright again |

On all four the welcome was filled in with the phone's own keyboard: the name stays above the keys, and Return starts the first lesson. On the Mac of the iPhone SE the app was also built the way real iPhones get it, for arm64 and iOS 16 or later, 7.7 MB, without a signature, because that needs the owner's Apple account.

No crash in any of these runs. Every picture was looked at; `simulator-iphones` and `simulator-ipad` show them. `github.txt` holds the lines of the logs.

**What the devices showed that no browser had:**

- **Export failed on every one of them.** Apple's web view refuses to share a file from inside an app, so the player read "Couldn't create a backup." and had no way to save the progress. The app opens the share sheet itself now.
- **A white keyboard frame around whatever had just been tapped.** Safari draws it where a script moves the focus. It comes only with a keyboard now.
- **The strip beside the folding iPhone's clock** is 84 points wide, as the layout had assumed.
- **A small board on the 13-inch iPad.** It stopped at 648 points and left a third of the page empty. It has 768 now, 832 with the iPad on its side, and the audit looks at both.
- **Two dark stripes on that iPad, on its side.** The app stopped at 1,366 points, the iPad is 1,376 wide. The app fills it, and the audit has a rule for stripes.
- **A speaker at the edge of the iPad's screen,** whose bubble ran far past the board. Both stand on the board now and are as wide as it.
- **Safari's bars.** They leave 547 points of the smallest iPhone's height. Half of "Start" on Home lay under the tab bar, and after a move "Continue" lay behind Safari's own bar. Both are repaired. The app has no such bars and was never affected.

The Macs hung before the first test until 30 December: GitHub's image of 16 December, the only one with Xcode 27, chokes on every simulator it starts ([report](https://github.com/actions/runner-images/issues/15553)). The remedy others had measured there is built into `scripts/iphone.mjs`.

## An app, not a website

| Claim | Before | After | File |
|---|---|---|---|
| Music | an audio element: an iPhone ignores its loudness, plays it with the silent switch on and stops the player's own music | goes the way of the sounds. The slider changes what is heard, off is off, a hidden app is silent, no audio element is left | `moments.txt` |
| The backup | opened a share sheet that nobody had seen, and said "Backup saved" whatever became of the file | the app opens Apple's sheet itself (seen on all four devices), and asks the player to look whether the file has arrived. Import opens the phone's file picker (seen on the iPhone SE; it had no files to show there, because the test leaves out services of the Simulator, so nobody has picked a backup in it yet) | `data.txt`, `github.txt` |
| Progress when the phone runs out of space | iOS may empty the storage that a web view keeps, and everything lived there | the app keeps a copy of its own outside, two seconds after every change. On the iPhone SE the test deleted the storage, six files of the database, and the app started with everything back | `data.txt`, `github.txt` |
| Vibration | recorded in a browser only | the app on the Simulator asks the system for it: 84 times in the runs on the iPhone SE. Whether it feels right, only a hand can tell | `github.txt` |
| Licences | none in the app | a page, linked from About, with the terms of everything that ships. Names and versions are read from what is installed; the build stops when one has no text | `gate.txt` (`test:store`), `sizes-papers` |
| Long press, zoom, words | a long press selected the words of a button, the phone zoomed in on a typed name, the settings said "Refreshing" | none of it on any of 115 states; inside the app no text speaks of a browser or a home screen | `ui-audit.txt`, `data.txt` |
| Store pictures | four for the web's install prompt | 40: eight screens in use, in the five sizes Apple names. A script takes them from the running app, and a check compares names, order, words and sizes with `docs/store/LISTING.md` | `store-pictures`, `docs/store/pictures/`, `gate.txt` (`test:store`) |

## In its place on every screen

| Claim | Before | After | File |
|---|---|---|---|
| The folding iPhone | closed, buttons lay beside the clock and the camera; opened, an iPad's letters and a small board with frames beside their squares | nothing lies in that strip, letters and buttons keep a phone's size, the opened board has 576 points. The strip is 84 points wide, measured in the Simulator. **The edges of the opened display are still a guess:** the Simulator starts closed | `folding`, `ui-audit.txt` |
| Plain letters, offered in the settings | no check had looked at them: 583 findings, lines that touched, titles under the clock. Between 100 and 200 % names on the map still lay on the next stone, and the list of prizes was wider than the phone | 0 at 100, 131, 150, 175 and 200 %, here and with the wider letters of GitHub's machine | `ui-audit-plain-*.txt`, `ui-audit-between.txt`, `plain-letters` |
| What a finger finds with VoiceOver | the lamps that say "Step 2 of 5" were 6 points high | a box of a line's height, unseen; the picture is the same, dot for dot | read in the browser's list of names and boxes |
| Prize windows with large text | at 200 % on an iPhone SE the last button lay up to 49 points below the screen, at 320 points up to 199, and the window didn't scroll. The audit had missed it | they scroll, and the audit has a rule for it | `ui-audit*.txt` |
| Whoever speaks above the board | on low phones and on the opened folding iPhone a hat without a face | a face on every view; the audit fails without one | `before-after`, `ui-audit.txt` |
| iPad | the Play page was a column with empty night beside it, and with the iPad on its side a dark corner stayed above the choice of rivals; the meadow of Home ended in a flat band; on 13 inches the board left a third of the page empty | all fill the screen, upright and on its side; one landscape runs across the whole Play page | `ipads`, `before-after` |
| Pages longer than their landscape | the land stopped in a hard edge, 67 places at the usual size | it dissolves into the night, dot by dot | `ui-audit.txt`, `sizes-papers` |
| Crowns and words | on low phones and the closed folding iPhone the king's crown stood in front of the words above the board, 69 places, and 35 more with plain letters | in front of the bubble, never of its words | `ui-audit*.txt`, `store-pictures` |
| What has just been won | in the windows for a prize, a chest and a title the rays lay over the picture as soon as it had landed, four states at every width | it stands in front of its light. The audit has a rule for it, which found all four before the repair | `before-after`, `ui-audit.txt` |
| Matches older than the last five | listed nowhere | open under "Older matches" | `sizes-profile`, `journey.txt` |

**The audit had been blind for words in buttons.** It took a text for covered when something else lay over its middle, and inside a button the button itself always does. So "0 overlaps" in the summaries of Sprints 3 to 5 was proven for free text only. Two sharper rules found 2 places at the usual size, 11 with plain letters at 200 % and 7 with GitHub's wider letters. All are repaired, and the rules stay (`before-after` shows the worst one).

## The rivals

| Claim | Before | After | File |
|---|---|---|---|
| Strength | labels nobody had measured: 300, 400, 600, 900, 1200, 1600. The steps between them were uneven | 1,080 games between computers. Pip 100, Bramble 400, Gallop 700, Vex 1000, Sable 1300, Onyx 1800; every step measured fits its number. Sable played level with Stockfish set to 1320 | `strength.txt` |
| A style of their own | three spoke of a favourite piece and played like the others | they move it 1.7 times as often as a rival of the same strength | `gate.txt` (`test:bot`) |
| Titles | "Grandmaster" after eight lessons, and at a puzzle strength of 1800 | no title ends in "master" | `gate.txt` (`test:economy`, `test:ladder`) |

The 105 faults that the council of round 1 asked to see are in `../../rounds/02-faults.md`, each with what became of it and the check that holds it. 104 are repaired; one, an address for questions, waits for the owner.

## As before

| | Sprint 5 | Now | File |
|---|---|---|---|
| Text, taps, contrast, overlaps | 0 problems on 110 states at seven sizes, by the partly blind rules | 0 on 115 states at eleven sizes, also with text at 133, 150 and 200 % and with plain letters; Home and the welcome also at the height that Safari leaves on the smallest iPhone | `ui-audit*.txt` |
| Strongest rival, longest block of the screen, 30-move review, at a quarter of the speed | 0.9 s, 88 ms, 11.0 s, timed over five opening moves | 0.9 s, 107 ms, 11.4 s, timed over 24 moves (139 ms while the review opens) | `perf.txt` |
| A review on a phone seven times slower than this machine | 8 of 60 moves judged differently | 0 of 60, in 20 s | `gate.txt` (`test:engine`) |
| First start to a solved puzzle | about 153 s, estimated | about 158 s, from 393 words, 9 taps and 7 moves. **Still an estimate: nobody has been timed** | `journey.txt` |
| Every puzzle and taught move, judged by Stockfish 16 | 8,921 and 132, 0 faults | the same | `answers.txt` |
| Every wrong move gets a true reason | 425,363 and 1,120, 0 faults | the same | `reasons-all.txt` |
| Offline after one visit (limit 8 MB) | 191 files, 4.4 MB, 52 pages | 194 files, 4.6 MB, 53 pages | `offline.txt` |
| Saved progress, touches, moments, played by names alone | 61, 20, 33, 178 | 70, 22, 40, 173, none failed. The five fewer are about a window that lay over one state by mistake; the same window is still checked where it belongs | `data.txt`, `board.txt`, `moments.txt`, `voice.txt` |
| Whole days with the game | 12 journeys | 22, five of them the iPhone's own tests, walked line by line in the browser first | `journey.txt` |
| Full gate | 27 of 27 | 27 of 27 | `gate.txt` |
| On every pull request | two jobs, the longest checks shortened | seven jobs at the same time, done after 11 minutes, every check in full, and the four devices one after the other | `github.txt` |

`all-01` to `all-10` show **all 115 states** at 390 px with the clock's strip and the home bar.

## Found and fixed on the way

- **A Game Review that depended on the phone.** Every move had the same time, and a slow phone ran out of it. Time that one move doesn't need goes to the next ones now. At ten times slower than this machine 10 of 60 moves are still judged differently.
- **A page that was never looked at.** A gift lay over the end of a puzzle set in the audit, and a covered page isn't measured.
- **A browser that stopped answering** left the audit waiting until GitHub ended it. Each state has three minutes now and is opened a second time; if that hangs too, the check fails and names it. The cause was not found.
- **Checks that judged by a passing moment,** four of them, wait for what they need now.
- **Chance and a race in the checks themselves.** Pip played a different match in every run, and once the match ended before the coach had a slip to warn of: the check of names failed, 1 of 172, though nothing was wrong. Pip rolls the same dice in every check now (`ddf046e`, `5c9105c`). And sample players were written while the page still read the empty one. On GitHub's slower machine a window for "A run of 12 days" lay over the end of a lesson then; with the two reads pulled apart it happened 8 times out of 8, now never (`054301d`).
- **One of the fourteen audits ran twice.** On the busy machine one picture of the capsule window took the browser more than eight seconds. The same state then passed six times out of six, and a second full run found nothing.

## What the review found, and what became of it

A fresh reviewer scored the version `8272c18` from this folder: 9, 5, 9, 8, 5, 5, 4. It named thirteen faults and seven wrong entries in the list of 105. All were true. Each repair that a check can hold got a check that failed before.

| Found | Now | Held by |
|---|---|---|
| This version had never run on an iPhone or iPad | see the first table | `check:iphone`, on every pull request |
| No public address for the privacy policy, no contact | **waits for the owner** | `test:store` prints it |
| The iPhone test forgave a dead "Skip" and looked for a heading that always stands there | one tap must do, and it looks for the lost match itself | `PlayTests.swift`; the browser walks it line by line first |
| "Four trials that open the next world": the fourth opens nothing. "See where the game turned" stood over the first of three marked moves | corrected; the picture shows the move that lost the game | `store-pictures` |
| "Backup saved" after a share sheet that never says what became of the file | "Backup handed over. Check that it has arrived." | `check:data` |
| A lesson played again counted for nothing | it lights the flame and closes the day's quest, without a second XP | `test:economy` |
| An earned badge went dark again, and its rule puzzled beginners | what was earned stays; the rule is "Solve 25 puzzles at the first try" | `test:content`, `check:journey` |
| The first miss lowered the puzzle strength without a word | the note says what it has cost | `check:journey` |
| The king's crown stood in front of words | see above | `check:ui`, a new rule |
| "Saved on this device and nowhere else", though a backup of the whole phone can hold it | "and we never see them" | read |
| "At least 4.5 to 1" in the answers for Apple, though large text may have 3 to 1 | both numbers | read |
| "Ten more" when one puzzle was left | the button names the number | `check:journey` |
| Landscapes that stopped before the page did | see above | `check:ui`, a new rule |
| Nobody had compared the advice of the Game Review with a strong engine | Stockfish judged it at 187 moments of 48 games. 95 % of the advice is the best move or at most 10 points of winning chance behind it. One piece of advice was worse than the move played (`advice.txt`) | `check:advice`, on every pull request |
| Seven entries in `rounds/02-faults.md` that promised more than was true, or named a check that looked past the fault | repaired and corrected | the checks named there |

The three new rules of the audit (a piece in front of words, words that touch, a landscape that stops) also found the odds on the capsule machine, two headings and the days of the gifts touching each other with large letters. And the checks themselves had two weak spots: the numbers beside the board changed a frame before the mating piece had landed when the machine was busy (7 of 72, now 0 of 72), and the iPhone test didn't know that Pip sometimes opens with a check.

## Not proven here

- **The opened display of the folding iPhone.** The Simulator starts it closed, and its inner display stays black.
- **Vibration, the silent switch and VoiceOver on a real iPhone.** Nobody has held it. The stand-ins are the app's calls to the phone's motor and a listener that plays by names alone.
- **No newcomer has been timed, and no chess player has read the lessons.** Both need people (backlog 59, 60).
- **How the rivals feel to people.** They were measured between computers only.
- **The privacy policy is a draft.** The owner approves the wording and gives a name, an address for questions and a public web address.
- **Board squares are 40 points wide on a 320-point screen.** Eight can't be wider there; the owner is asked for a ruling (backlog 62).
