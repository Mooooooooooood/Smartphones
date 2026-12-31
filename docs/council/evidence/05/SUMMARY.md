# Sprint 5 evidence: the first five minutes, nothing lost, honest papers, a reward worth playing for

Contract: `docs/council/sprints/05.md`. Measured on 30 December 2026 on the cloud machine, on commit `562e774`; two checks that judged wrongly or too little were repaired after it (`78f4a19` and the one that files this) and run again. "Before" is the state at the end of Sprint 4.

## First minutes

| Claim | Before | After | File |
|---|---|---|---|
| First start to a solved puzzle | no way from lesson one to a puzzle | 383 words, 9 taps, 7 moves: **about 153 seconds** at 200 words a minute, 1 s a tap, 3 s a move, at 320 and at 390 px. **An estimate: nobody has been timed** | `journey.txt`, pictures `welcome`, `lesson-talk`, `camp-built`, `puzzle-climb` |
| The first puzzle | rated 400 or more, on a full board | a bishop that nobody protects, 15 pieces on the board | `gate.txt` (`test:ladder`) |
| Puzzles that are too hard for the weakest | a simulated slow starter solved 33 % | 68 %. Six simulated beginners solve 58 to 99 % in every week of a month. 1,200 easy puzzles rated 100 to 399 are new | `gate.txt` (`test:ladder`, `test:day30`) |
| Whoever knows the rules | had to finish every lesson of a world | takes the world's trial at once; it leads on to the next one | `gate.txt` (`test:content`), `trial-early` |
| Closing the app in a match | lost the match | same position, rival and colour. The rival answers if it owed a move, Bea repeats a warning that was open, help stays counted | `journey.txt` |
| Closing the app in a lesson | began the lesson again | goes on at its step | `journey.txt` |
| What to do next | gold buttons on most screens | on each of 110 states exactly one gold button, a board to play on, or a way on that the check names. A set of puzzles and a training end with "Stop here" beside "one more"; a capsule has "Stop here", but no "one more"; a finished lesson leads to the next step and back to the map | `ui-audit.txt`, all pictures |

## Honest papers

| Claim | Proof | File |
|---|---|---|
| A privacy policy in the app, linked from Settings and About | page `/privacy`; `docs/store/PRIVACY.md` lists what the owner still has to approve and give (an address for questions) | `privacy`, `settings-erase`, `about` |
| Nothing leaves the device | every request on 110 states at seven sizes and on 12 whole journeys was recorded: 0 to another address | `ui-audit.txt`, `journey.txt` |
| Store texts fit, and their numbers are true. **Two steps of the review notes were wrong**, see the review below | 185 checks: Apple's limits, 26 numbers compared with content and code, no word that promises a title or a rating elsewhere | `gate.txt` (`test:store`), `docs/store/` |
| How it could earn money | one page for the owner, with a recommendation. No purchase is built | `docs/store/MONEY.md` |

## Rewards

| Claim | Proof | File |
|---|---|---|
| Days follow the calendar, two days off cost nothing | clock changes, two and three days off, the first day back; and played through in the browser | `gate.txt` (`test:economy`), `journey.txt` |
| Days played never go backwards and bring gifts | gifts after 3, 7, 14, 30, 50, 75, 100 and 150 days | `gift`, `profile`, `journey.txt` |
| 70 tokens can be earned, 70 capsules are there | 30 lessons, 30 skills that last a week, 4 trials, 6 rivals. The last token opens the last capsule | `gate.txt` (`test:capsules`) |
| The printed chances are true | 100,000 draws for every filling: off by at most 0.28 points | `gate.txt` (`test:capsules`) |
| No money and no coin can reach it | no price, coin or purchase in the code of tokens; without a token the button leads to the next lesson | `gate.txt`, `capsules-no-token`, `journey.txt` |
| Nothing comes twice, nothing expires, the prize is stored before the show | closing the app in the middle of the show keeps the prize | `journey.txt` |
| From token to prize | 2.2 to 2.8 s; 0.6 s under Reduce Motion; a tap shows it after 0.4 s | `journey.txt` |
| What is won survives export, reset and import, and the oldest backup opens | 61 of 61 | `data.txt` |
| Farming coins | the first two real matches and ten puzzles of a day pay | `gate.txt` (`test:economy`) |

## VoiceOver

`check:voice` is a listener. It knows only what the browser's accessibility tree says, finds buttons by name, and builds each position from the names of the squares and, separately, from one sentence before the board. Both must equal the real position.

| Claim | Before | After | File |
|---|---|---|---|
| Lessons with every kind of task, a first puzzle and a whole match, to checkmate | never tried | 178 of 178 | `voice.txt` |
| From an answer to the button that goes on | 68 swipes | at most 8 in a lesson, 6 after a puzzle or a match | `voice.txt` |
| From Bea's warning to its two answers | 24 swipes | at most 4 | `voice.txt` |
| Windows | focus lost after some of them; the choice of a new piece wasn't closed off | every window of the app: the reading starts inside, stays inside, Escape closes it, and it goes on where it was | `voice.txt` |
| Titles | the same on every screen | every page's title ended with the app's name; that all differ was checked only after the review | `ui-audit.txt` |

The end of `voice.txt` is the transcript of what was read out. Announcements in it come from the page's own live regions, not from the accessibility tree.

## As before

| | Sprint 4 | Now | File |
|---|---|---|---|
| Text, taps, contrast, overlaps at seven sizes | 0 problems on 93 states | 0 on 110, also with text at 150 and 200 %. The capsule screens were measured in a window as tall as the page; at their true height only after the review, 0 problems | `ui-audit*.txt` |
| Strongest rival, longest block of the screen, 30-move review, at a quarter of the speed | 0.9 s, 97 ms, 9.7 s | 0.9 s, 88 ms, 11.0 s (116 ms while its screen opens) | `perf.txt` |
| Every puzzle and taught move, judged by Stockfish 16 | 7,453 and 132, 0 faults | 8,921 and 132, 0 faults | `answers.txt` |
| Every wrong move gets a true reason | 396,515 and 1,120 | 425,363 and 1,120, 0 faults | `reasons-all.txt` |
| Offline after one visit (limit 8 MB) | 161 files, 4.1 MB | 191 files, 4.4 MB, all 52 pages | `offline.txt` |
| Touches, five moments | 20 and 33 | 20 and 33 | `board.txt`, `moments.txt` |
| Full gate | 25 of 25 | 27 of 27 | `gate.txt` |

`all-01` to `all-10` show **all 110 states** at 390 px with the clock's strip and the home bar. The ten `sizes-*` pictures show the new screens at 320, 390, 430, iPad 820 and iPad 1180.

## Found and fixed on the way

- **The capsule machine on Home couldn't be tapped on any phone.** It lay under an invisible margin. The journey found it. The audit now taps every control in its middle.
- **The warning "Your saved progress can't be read right now" lay under the phone's clock.** Found by looking at every state for this folder. The audit now reports words that stand there.
- **The sun stood half behind the title, the moon too,** and a castled white king melted into the pawn in front of him (the council's finding). Both repainted: `home`, `home-dusk`, `match-over`.
- **A lost match ended under a light bulb,** the sign for help. Now it is a flag.
- **Four checks judged wrongly,** each repaired in its own commit with the reason: a button whose middle is scrolled away can't be tapped (`9a8fb39`); the sentence for screen readers isn't read by a sighted newcomer (`45144b4`); a page was closed before the browser had stored (`a2ce285`); a reply came faster than a busy machine looked (`78f4a19`).

## Not proven here

- **No real newcomer has been timed,** and no chess player has read the lessons. Both need people (backlog 59, 60).
- **VoiceOver itself.** The listener reads Chromium's tree. On a simulated iPhone SE Apple's audit named seven lone numbers as "Hit area is too small" (`../04/github.txt`). They are read with their word now, and the audit has not run again since. Nobody has listened to a phone. Some sentences may be read twice there, because they are announced and get the focus.
- **iPhone.** Runs on the smallest and the largest iPhone are in `../04/github.txt`. Since then GitHub had no free Mac with Xcode 27: today's jobs were dropped after waiting 15 minutes each (runs 52756948051, 52765054127 and 52766564429 of the workflow "iPhone"). So nothing of Sprint 5 has been seen in the Simulator yet.
- **The privacy policy is a draft.** The owner approves the wording and gives an address for questions. A public address exists only when the site is published.
- **Whether the rewards keep anybody playing.** Only testers can show that (dimension 8).
- **Board squares are 40 points wide on a 320-point screen.** Eight squares can't be wider there; the owner is asked for a ruling (backlog 62).
- **The rivals' strengths are labels,** not measured against people (backlog 51).

## What the review found, and what became of it

One fresh reviewer scored this folder **9, 6, 8, 8, 5, 5 and 3** for dimensions 1 to 7 and named eleven faults in the version above. All eleven were true. All are repaired. For the first five and the puzzle of the day a check failed first and passes now. The checks for the shop's names and the run of days were written together with their repair, and the other three are held by pictures only. The pictures and outputs in this folder still show the version before the repairs.

| Found | Repaired | Held by |
|---|---|---|
| The privacy policy says a reset deletes everything, but the switches for sound, music, vibration, letters and time of day stay | the policy names them | `test:store` compares the kept keys with the policy |
| "It can only take the piece that pins it": a pinned rook or queen may also move along the line. And a knight in front of its queen was called pinned as if it were stuck | both texts | `test:lessons`, `test:openings` |
| Review notes: openings are not on the Puzzles page, and the first puzzles are not "nearly empty boards" | both notes | `check:journey` walks all eight steps and compares the words |
| Skipped puzzles "come back tomorrow", but nothing stores them | the text, and their lamps stay dark | `check:journey` |
| An opening with two lines was "learned" after one of them | every line is shown, then asked; coins come with the last one | `check:journey` |
| "Hint Tokens" for coins, while tokens are never sold | "Hints" and "Skips" | `test:capsules` |
| The profile's "strength" was the one in puzzles, matches use another | both, each with its name | picture |
| "5 days in a row" above a week with a gap | "A run of 5 days", and its window says what a day off costs | `check:moments` |
| A steady beginner solved 80 % in the first week and 58 % in the last | the puzzle of the day turned too hard at a rating of 600; now at 720, where the odds are even. 83 to 92 % in every week, with the climb printed on its own | `test:puzzles`, `test:day30` |
| After the first lesson the text asked for the small game, the gold button for a puzzle | both ask for the puzzle | picture |
| A kite behind the title on the narrowest screen | below it, on every low phone | picture |

Its weakest screen, the capsule with petals, showed three specks. It now shows them as they fly.
