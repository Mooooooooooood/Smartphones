# Sprint 6 evidence: an iPhone app, not a website, and pictures that sell it honestly

Contract: `docs/council/sprints/06.md`. Measured on 30 December 2026 on the cloud machine, on commit `8272c18`. "Before" is the state at the end of Sprint 5.

## On iPhones and iPads

GitHub's Macs build the app with Xcode 27.1 and play it in Apple's Simulator on every pull request (`.github/workflows/iphone.yml`), one Mac at a time, and only when one is free within 15 minutes. What has been shown so far, and for which version:

| Device | The first visit: lesson one, first puzzle, a match, its review | Lesson, puzzle and match with every web address refused, and after a restart | Apple's accessibility audit |
|---|---|---|---|
| iPhone SE, the smallest | passed on `860f4b6`, the end of Sprint 4 | passed on `777d176`, during Sprint 4 | passed; it named seven digits that stood alone, repaired since |
| iPhone 18 Pro Max, the largest | **not seen yet** | passed on `860f4b6` | runs on the SE only |
| iPhone Duo, the folding one | **failed on `61f3bb8`**: a tap on "Skip" did nothing, on a Mac with a load of 300 on 3 processors | not planned | runs on the SE only |
| iPad Pro 13 | **not seen yet** | not planned | runs on the SE only |

**So nothing of Sprints 5 and 6 has been seen in the Simulator yet.** The Macs came, and hung before the first test. The cause was found today: GitHub's image of 16 December, the only one with Xcode 27, chokes on every simulator it starts ([report](https://github.com/actions/runner-images/issues/15553)). The remedy others measured there is built in since `c2a9002`; its first run is waiting for a Mac.

## An app, not a website

| Claim | Before | After | File |
|---|---|---|---|
| Music | an audio element: an iPhone ignores its loudness, plays it with the silent switch on and stops the player's own music | goes the way of the sounds. The slider changes what is heard, off is off, a hidden app is silent, no audio element is left | `moments.txt` |
| The backup | opens the phone's share sheet, which nobody had seen | the Swift test taps Export and looks for the sheet; in the browser the file reaches the sheet, and a sheet that is closed again is not reported as a backup | `data.txt`, `github.txt` |
| Licences | none in the app | a page, linked from About, with the terms of everything that ships. Names and versions are read from what is installed; the build stops when one has no text | `gate.txt` (`test:store`), `sizes-papers` |
| Long press, zoom, words | a long press selected the words of a button, the phone zoomed in on a typed name, the settings said "Refreshing" | none of it on any of 114 states; inside the app no text speaks of a browser or a home screen | `ui-audit.txt`, `data.txt` |
| Store pictures | four for the web's install prompt | 40: eight screens in use, in the five sizes Apple names. A script takes them from the running app, and a check compares names, order, words and sizes with `docs/store/LISTING.md` | `store-pictures`, `docs/store/pictures/`, `gate.txt` (`test:store`) |

## In its place on every screen

| Claim | Before | After | File |
|---|---|---|---|
| The folding iPhone | closed, buttons lay beside the clock and the camera; opened, an iPad's letters and a small board with frames beside their squares | nothing lies in that strip, letters and buttons keep a phone's size, the opened board has 576 points. **How wide the strip is, is a guess of mine: 84 points** | `folding`, `ui-audit.txt` |
| Plain letters, offered in the settings | no check had looked at them: 583 findings, lines that touched, titles under the clock | 0 at 100 and 200 %, here and with the wider letters of GitHub's machine | `ui-audit-plain-*.txt`, `plain-letters` |
| Whoever speaks above the board | on low phones and on the opened folding iPhone a hat without a face | a face on every view; the audit fails without one | `before-after`, `ui-audit.txt` |
| iPad | the Play page was a column with empty night beside it | fills the screen, upright and on its side | `ipads` |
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
| Text, taps, contrast, overlaps | 0 problems on 110 states at seven sizes, by the partly blind rules | 0 on 114 states at nine sizes, also with text at 150 and 200 % and with plain letters | `ui-audit*.txt` |
| Strongest rival, longest block of the screen, 30-move review, at a quarter of the speed | 0.9 s, 88 ms, 11.0 s, timed over five opening moves | 0.9 s, 117 ms, 11.2 s, timed over 24 moves (139 ms while the review opens) | `perf.txt` |
| A review on a phone seven times slower than this machine | 8 of 60 moves judged differently | 0 of 60, in 20 s | `gate.txt` (`test:engine`) |
| First start to a solved puzzle | about 153 s, estimated | about 161 s, from 391 words, 9 taps and 7 moves. **Still an estimate: nobody has been timed** | `journey.txt` |
| Every puzzle and taught move, judged by Stockfish 16 | 8,921 and 132, 0 faults | the same | `answers.txt` |
| Every wrong move gets a true reason | 425,363 and 1,120, 0 faults | the same | `reasons-all.txt` |
| Offline after one visit (limit 8 MB) | 191 files, 4.4 MB, 52 pages | 192 files, 4.5 MB, 53 pages | `offline.txt` |
| Saved progress, touches, moments, played by names alone | 61, 20, 33, 178 | 62, 20, 40, 173, none failed. The five fewer are about a window that lay over one state by mistake; the same window is still checked where it belongs | `data.txt`, `board.txt`, `moments.txt`, `voice.txt` |
| Whole days with the game | 12 journeys | 19, two of them the iPhone's own tests, walked line by line in the browser first | `journey.txt` |
| Full gate | 27 of 27 | 27 of 27 | `gate.txt` |
| On every pull request | two jobs | five jobs at the same time, all green on this commit | `github.txt` |

`all-01` to `all-10` show **all 114 states** at 390 px with the clock's strip and the home bar.

## Found and fixed on the way

- **A Game Review that depended on the phone.** Every move had the same time, and a slow phone ran out of it. Time that one move doesn't need goes to the next ones now. At ten times slower than this machine 10 of 60 moves are still judged differently.
- **A page that was never looked at.** A gift lay over the end of a puzzle set in the audit, and a covered page isn't measured.
- **A browser that stopped answering** left the audit waiting until GitHub ended it. Each state has three minutes now and is opened a second time; if that hangs too, the check fails and names it. The cause was not found.
- **Checks that judged by a passing moment,** four of them, wait for what they need now.

## Not proven here

- **The present version on any iPhone or iPad,** see the first table. Until it has been seen there, 6b (without a network), 7a and 7b stay open.
- **The share sheet of an iPhone, the music under its silent switch, and the real strip beside the folding iPhone's clock.** The tests that show the first and measure the last are written.
- **Vibration, the silent switch and VoiceOver on a real iPhone.** Nobody has held it. The stand-ins are the app's calls to the phone's motor and a listener that plays by names alone.
- **No newcomer has been timed, and no chess player has read the lessons.** Both need people (backlog 59, 60).
- **How the rivals feel to people.** They were measured between computers only.
- **The privacy policy is a draft.** The owner approves the wording and gives a name, an address for questions and a public web address.
- **Board squares are 40 points wide on a 320-point screen.** Eight can't be wider there; the owner is asked for a ruling (backlog 62).
