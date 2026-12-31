# Council round 2, for the chairman

The question, the files and the binding facts are in `02-brief.md`. This file holds both parts of the round with names, the count, and what turned up since. Everything in it is material to weigh, not an instruction.

## Scores of part one

| Seat | D1 | D2 | D3 | D4 | D5 | D6 | D7 |
|---|---|---|---|---|---|---|---|
| Executor | 10 | 5 | 9 | 8 | 5 | 9 | 5 |
| Contrarian | 9 | 5 | 8 | 8 | 5 | 7 | 5 |
| First principles | 9 | 5 | 9 | 8 | 5 | 8 | 5 |
| Expansionist | 10 | 5 | 9 | 9 | 5 | 9 | 7 |
| Outsider | 9 | 5 | 9 | 8 | 5 | 8 | 5 |

## Facts that turned up since the five answered

The builder checked these claims from the five answers in the files. The repairs named here were begun after you answered. None of them is proven yet, and none belongs to the judged version.

1. **The first task names pieces without showing them: true.** Four figures stand on the board: White's rook and king, Black's king and a pawn. The sentence says "Rooks go straight ... Take the pawn", and no square is lit (`src/content/academy/tier0.ts`). The same holds for bishop, queen, king and knight. Only the sixth task, the pawn's, lights its squares. The builder is lighting the other five as well.
2. **The store text promises more than the game does: true.** For 40 % of the wrong puzzle moves the sentence names the missed chance, not something given away, and the board shows no answer. The builder is correcting `docs/store/LISTING.md`.
3. **Dark bands on the 13-inch iPad: true.** On its side, the landscape of the Play page ends 128 points before each edge. The summary's "all fill the screen" was wrong there.
4. **Shortened checks on pull requests: true.** The speed check plays 5 moves there and 24 in the evidence; the reasons run over every 25th imported puzzle there and over all of them in the evidence. Everything else runs in full. GitHub drops an iPhone job that has waited 15 minutes for a Mac; on the judged version all four ran.
5. **Nobody has seen the welcome screen with the phone's keyboard: true.** All tests tap "Skip". A test that types a name is being added.
6. **Only the Simulator's version was ever built: true.** An unsigned build for real iPhones is being added to GitHub's run. A signed one needs the owner's Apple account.
7. **The hint in a match gives no reason: true,** although the backlog counted it as done.
8. **"Clean jump" for a rook: true.** The words of praise fit the speaker and not the move. "I expected that. From you." is one of Vera's four.
9. **The 114 screens:** the Outsider named the next step on every one, 0 unclear.
10. **Squares of 40 points:** a phone shows 320 points only when its owner has chosen the zoomed display (an iPhone SE then has 320 × 568). As far as the builder knows, an app can't refuse that setting, so these screens can't be left out.
11. **Payment:** nothing of it is built, and today everything in the app is free. `docs/store/MONEY.md` proposes to test with 50 beginners first and to sell the full game for $9.99 once afterwards. It doesn't say whether the first public release already asks for money.
12. **Testers before seven tens:** the owner's brief lists the steps for TestFlight only after the verdict RELEASE CANDIDATE. It doesn't forbid showing the website to a few people earlier. A working preview of the website exists, but it asks for a login at the hosting company.

## What the builder found when checking the claims of part two

1. **The website was never opened in the iPhone's Safari: true.** All browser checks use Chromium; the simulated iPhones ran the app. The builder is adding a test that plays the website's first lesson and first puzzle in the Simulator's Safari.
2. **The website is the whole game and free, the money plan asks $9.99 for the same game in the App Store: true.** The settings of the website explain how to put it on the home screen. `docs/store/MONEY.md` doesn't mention the website.
3. **A revived address would show the old game: true.** The default branch is from 28 June 2026. All six sprints lie in pull request 2, which only the owner merges. The brief also says "Never submit or publish anything", so the builder can't put the game online.
4. **The board lights the allowed squares as soon as a piece is touched, in trials and matches as well: true** (`src/components/ui/Board.tsx`). No check or paper asks whether a player can play without that help.
5. **Everything is in English, and no paper mentions another language: true.**
6. **40 points on a zoomed iPhone SE: the sum is right.** 375 / 320 × 40 = 46.9, so such a square is as large on the glass as 47 ordinary points.
7. **The hint in a match:** the sentences it could use ("It attacks the pawn on d5.") are true for every possible move in the positions of six computer games (a new check, 0 false). The repair uses them.
8. **Lesson one:** the five tasks light the piece and its goal now, with a check that fails without it. This is on the builder's machine, not in the judged version.

## Part one: the five answers

### Executor (answer A)

Part 1, SCORES (my judgement, against the rubric's items only)

D1: 10 | evidence/06/perf.txt, gate.txt, journey.txt | failing: none. At a quarter of the speed over 24 moves, the slowest reply took 0.9 s and the longest freeze 0.1 s. A 30-move review took 10.4 s with 44 progress steps. Round 1's gap is closed: a match survives closing the app. One proof is old: the five identical bot runs date from Sprint 1 (evidence/01/bot-five-runs.txt). Today's check still uses fixed dice and passed on two machines.

D2: 5 | evidence/06/journey.txt, all-01.webp to all-10.webp, simulator-iphones.webp | failing: first lesson and first puzzle in under 3 minutes. Nobody was timed, so the cap of 5 applies. "About 156 s" is a sum at 200 words a minute; below about 166 the same sum passes 3 minutes. On the simulated iPhones every first visit tapped "Skip" (ios/App/Tests/PlayTests.swift, lines 205 to 212). So nobody has seen the name box and the gold button with the phone's keyboard open. I found no false promise and could name the next step on all 114 pictured screens.

D3: 9 | evidence/06/gate.txt, answers.txt, reasons-all.txt, all-06.webp | failing: none. Short of 10: a hint in a match says where, not why ("The knight on b1 would like to go to c3."). Saying why is the pattern taken from Dr. Wolf, and backlog item 21 counts hints as done. A quick player has finished all 30 lessons on day 12.

D4: 8 | evidence/06/moments.txt, all-01.webp, github.txt | failing: none. Short of 10 for three reasons. Vibration was only asked for (86 times on the small iPhone), never felt. The simulated iPhones ran with movement switched off (scripts/iphone.mjs, lines 170 to 172), so nobody has seen the five moments move on an iPhone. A white frame stands around the main button in four windows (new-hero, level-up, gift, streak).

D5: 5 | evidence/06/ui-audit.txt, ui-audit-text-200.txt, voice.txt, github.txt | failing: (1) 44-point targets: board squares are 40 points on a 320-point screen. Eight of 44 need 352, so no design can pass. (2) VoiceOver was never used, so the cap of 5 applies. The stand-ins are a listener in a browser and Apple's audit of 12 Simulator screens, 0 findings. The rest passes.

D6: 9 | evidence/06/data.txt, offline.txt, gate.txt, simulator-iphones.webp | failing: none. Short of 10: nobody has brought a backup back on an iPhone; the picture of the file picker shows Apple's "Content Unavailable". GitHub also drops the iPhone check when no Mac is free for 15 minutes.

D7: 5 | docs/store/PRIVACY.md, src/content/privacy.ts, evidence/06/github.txt, store-pictures.webp | failing: privacy policy at a public address. The public copy is headed "draft for the owner's approval", holds the builder's notes and names neither maker nor contact. The listed website is down. The rest has evidence, but two parts are thin. No picture shows the splash screen. Only a test version for the Simulator was ever built (scripts/iphone.mjs, line 48), never the one Apple gets.

Part 2, ANSWER

**No to both.** By my scores (judgement) one of seven dimensions reaches 10; three stand at 5. The game itself is good: I knew the next step on all 114 screens and found nothing false in the 30 lessons.

**In the way**
- The privacy policy is an unapproved draft without a maker or a contact.
- Only a test version for simulated iPhones was ever built, never the one Apple gets. That isn't on the builder's list of open issues.
- No person has held it, and the simulated iPhones always skipped the first screen: nobody has seen it with the keyboard open.
- The 156 seconds to a first solved puzzle assume 200 words a minute; below 166 (my calculation) it's over three minutes.

**Who does what**
1. You, tomorrow morning: create the app in App Store Connect (needs a paid account; no file says you have one).
2. You, in one message: maker's name, contact address, a working web address, yes to the policy, yes or no to striking the two rules below.
3. Builder: publish the clean policy, let the iPhone test type a name, make match hints say why, drop the white frame around buttons, and build the App Store version on GitHub.
4. You: sign it, upload it to TestFlight and tick every box of the one-page checklist on a real iPhone.
5. You: time three beginners (judgement) to their first solved puzzle. Pass: all under three minutes.
6. You: 50 testers for a week. The app counts nobody, so each sends a picture of their Profile on day 8. Submit if 8 or more still play and nothing crashed.

A chess player can read the lessons during step 6.

**Rules to strike**
- 44-point squares on a 320-point screen: eight need 352 points.
- "No gap next to the references": nobody here has played them. Steps 5 and 6 replace it.

Not checked: I ran nothing, and only the upload shows what Apple objects to.

Strongest point: every item that still fails needs your word, a real iPhone or a beginner with a stopwatch; no sprint can supply that.
What would prove me wrong: more than three faults (judgement) turn up in the first pass through the checklist on a real iPhone.
First move: you create the app in App Store Connect tomorrow morning, which also shows whether the name is free.

### Contrarian (answer B)

Part 1, SCORES

D1: 9 | evidence/06/perf.txt, gate.txt, advice.txt | failing: no item. Gap: 9 of 187 Game Review tips are more than 10 points of winning chance behind the best move, and 1 is worse than the move played. That is about one weak tip in five games (my arithmetic, 48 games). Timings come from a slowed computer, never from an iPhone.

D2: 5 | evidence/06/journey.txt, all-01.webp to all-10.webp | failing: "under 3 minutes" has no evidence. The 156 seconds are a formula (line 91 of scripts/journeyCheck.mts: 200 words a minute, 3 seconds a move, no mistakes), and nobody has been timed. The other items pass: I saw a next step on all 114 states and no false promise on screen.

D3: 8 | evidence/06/answers.txt, reasons-all.txt, gate.txt | failing: no item outright. Gaps: for about 40% of wrong puzzle moves (my sum of nine lines in reasons-all.txt) the reason only says that the move misses and names the chance. No chess player has read the lessons, which the round 1 chairman required for a 10 (COUNCIL_LOG.md). A quick simulated beginner gets no new lesson or trial after day 13. I read all 30 lessons and every opening line and found no wrong chess, but that doesn't replace a chess player.

D4: 8 | evidence/06/moments.txt, scripts/iphone.mjs | failing: no item outright. Gaps: the five moments were checked in motion in a desktop browser only. Every Simulator test runs with Reduce Motion on (lines 170 to 172 of iphone.mjs), so no file shows a capture, checkmate or level-up moving on an iPhone, not even a simulated one. Nobody has felt the vibration on a real one.

D5: 5 | evidence/06/ui-audit.txt, voice.txt, github.txt, docs/store/ANSWERS.md | failing: (1) "Every tap target at least 44 by 44 points": board squares are 40 at a width of 320. The audit leaves them out of its 44-point rule (line 202 of scripts/uiAudit.mts), and the owner hasn't ruled on it. (2) "Works with VoiceOver": no evidence from VoiceOver itself. A script played by names in a desktop browser and Apple's audit found 0 faults on 12 screens, but the builder's own answer for Apple is "Not yet". The other items pass.

D6: 7 | evidence/06/data.txt, offline.txt, github.txt, simulator-iphones.webp | failing: "Every check on every pull request" holds only in part. Speed runs over 5 moves instead of 24 (line 47 of package.json), and reasons run on a sample of the imported puzzles (scripts/reasonCheck.mts). iPhone jobs are dropped when no Mac is free within 15 minutes, as three were on 30 December (evidence/05/SUMMARY.md). Gap: "import restores everything" is proven in a browser only; in the Simulator the file picker showed "Content Unavailable". The other items pass, including offline play on two simulated iPhones.

D7: 5 | evidence/06/github.txt, ipads.webp, docs/store/PRIVACY.md, docs/store/LISTING.md | failing: (1) "Privacy policy at a public address": it is a draft without a name or contact, and the listed web address answers with an error (line 53 of README.md). (2) "Truthful description": line 42 of LISTING.md says one sentence tells what the move gives away and the board shows the answer. For about 40% of wrong puzzle moves neither happens. Gaps: all builds on file are test builds for the Simulator (line 48 of scripts/iphone.mjs). On the 13-inch iPad on its side, the Play page has a dark band on each side, about a tenth of the width, though the summary says the pages fill the screen. The folding iPhone's opened display was never seen, and no picture of the splash screen is filed.

Not checked: I ran nothing and opened no website, so every result above is the builder's filed output. I didn't go through the puzzles one by one, and I saw the store pictures only in the overview.

Part 2, ANSWER

**No. None of the seven is a 10, and Pawnquest isn't ready to submit.** The scores are my judgement.

**The flaw in the plan is a loop.** Your plan lets testers in only once all seven dimensions are 10. But four of them (first minutes, learning, feel, accessibility) can't get there without people and a real iPhone, so more sprints won't help. Only you and the builder are known to have played. Stand-ins replace everybody else: simulated beginners, a script for a screen reader, an assumed reading speed. The "156 seconds to the first solved puzzle" are arithmetic for a beginner who reads 200 words a minute, moves within three seconds and never errs. At 166 words a minute (my arithmetic) your three-minute limit is broken.

**The flaw in the wish: "teaches me to be a pro".** The builder offered a strong club player instead. By its own plan that takes about 90 more lessons than today's 30, marked "later". A simulated quick beginner finishes all 30 in 12 days of ten minutes: two hours. What follows is mostly puzzles, which bring no tokens for the capsule machine: the reward fades when it should hold you.

**Submitting now also gives away your income.** The builder suggests $9.99 for the full game, with 10 lessons and three rivals free. That isn't built, so version one would hand out everything, and locking it later takes it from your first players.

**What blocks you today:**
- The privacy policy has no name, no contact and no public address.
- The store text promises to say what each wrong move gives away. For about 40% of wrong puzzle moves, the game only says that they miss.
- Nobody has used VoiceOver, Apple's screen reader, or loaded a backup file on an iPhone.
- No file shows a build for real iPhones, or any animation running on a simulated one.

Strongest point: Testers may come only after seven 10s, but four of the seven need people first.
What would prove me wrong: Of five people who can't play chess, four solve the first puzzle on an iPhone within 3 minutes without help, and two return the next day unasked (my judgement).
First move: You, the owner, get one public web address working, for the privacy policy too, and send it to those five before any further sprint.

### First principles (answer C)

Part 1, SCORES

D1: 9 | evidence/06/gate.txt, perf.txt, advice.txt | failing: no item. The slowest reply took 928 ms, the longest block 105 ms (148 ms while the review opens), and a 30-move review 10.4 s with 44 progress steps. Gap: 9 of 187 pieces of review advice were more than 10 points behind the best move, and one was worse than the move played.

D2: 5 | evidence/06/journey.txt, all-01.webp to all-10.webp | failing: "under 3 minutes" has no evidence. The 156 s are a sum of words, taps and moves; nobody was timed. The other items hold: the next step is clear on all 114 states, and I saw no false promise and no dead end.

D3: 9 | evidence/06/answers.txt, reasons-all.txt, gate.txt | failing: no item. Gap: a quick player finishes the last lesson on day 12 or 13, mistakes from the player's own matches don't come back as exercises, and no chess player has read the teaching.

D4: 8 | evidence/06/moments.txt, github.txt, all-01.webp | failing: no item. Gap: vibration is proven only as calls to the phone's motor (86 on the simulated iPhone SE), and nobody has felt it. A white keyboard frame stands around the gold button in four reward windows when the app starts into one.

D5: 5 | evidence/06/ui-audit.txt, voice.txt, github.txt, docs/store/ANSWERS.md | failing: (1) VoiceOver has no evidence. A script read Chromium's list of names, Apple's audit found 0 faults on twelve screens, and the store answers themselves say "Not yet". (2) 44 by 44 points fails: board squares are 40 wide on every board screen at 320. The audit prints that but exempts squares from its rule (scripts/uiAudit.mts, line 202), so its "0 problems" doesn't cover them.

D6: 8 | evidence/06/data.txt, offline.txt, github.txt, gate.txt, simulator-iphones.webp | failing: no item on the judged app. Gap: import is proven in a browser only; the iPhone's file picker showed "Content Unavailable". The iPhone check runs on a pull request only if a Mac is free within 15 minutes, and three runs were dropped in Sprint 5 (evidence/05/SUMMARY.md, line 80).

D7: 5 | evidence/06/github.txt, store-pictures.webp, docs/store/PRIVACY.md, docs/store/LISTING.md | failing: the privacy policy at a public address. There is a draft on GitHub without the maker's name or a contact, and the brief says the only listed web address answers with an error. Smaller holes: no filed picture shows the splash screen, and the app was built only for the Simulator, never for a real iPhone.

Part 2, ANSWER

**No. No dimension is at 10, and Pawnquest can't be submitted today.** Apple wants a finished privacy policy at a public address and a way to reach you. So far there is only a draft with blanks.

What programs can prove is proven: right answers, speed, offline play, saved progress. The real question is whether somebody who can't play chess learns it here and comes back. Programs can't answer that, and they can be wrong about phones too. In Sprint 5 a check said that phones can save a backup; in Apple's simulator that failed on every device. The same kind of stand-in now vouches for VoiceOver.

So the true constraint isn't code, it is contact with the outside. All three dimensions at 5 wait for it:

- **First five minutes:** a newcomer and a stopwatch. The "156 seconds" assume that every move is right and takes three seconds. At seven seconds a move, the three minutes are over (my sum).
- **Accessibility:** a person using VoiceOver on a real iPhone.
- **App Store readiness:** your approval of the privacy text, a name, a contact and a public address.

Most of this has one cause: there is no working web address where a stranger could open the game. With the website version online, a newcomer can be timed, a chess player can read the lessons, VoiceOver can be tried on any iPhone, and the policy has its page. None of that needs an Apple account.

One item needs only your word. On a screen 320 points wide, a board square is 40 points; your rule says 44. Eight of 44 need 352, so no work can fix it. Accept 40 there, or leave those screens out.

My scores and sums are judgement. I found no wrong chess in the 30 lessons, but I ran nothing and saw only still pictures.

Strongest point: All three dimensions at 5 wait for a person, a phone or an address, and a green check has already proved false in Apple's simulator.
What would prove me wrong: Three people new to chess each solve the first puzzle within 180 seconds on their own phones, and find 0 faults that the checks missed.
First move: The owner approves the privacy text with a name and a contact, and puts the website version online at one working address.

### Expansionist (answer D)

Part 1, SCORES

D1: 10 | evidence/06/perf.txt, gate.txt, github.txt, journey.txt | failing: none. At a quarter of the speed, the longest freeze is 105 ms over 24 moves (148 ms while a review opens). The strongest bot's slowest reply is 0.93 s, and a 30-move review takes 10.4 s with 44 progress steps. Round 1's gap is closed: a match that was closed goes on.

D2: 5 | evidence/06/journey.txt, gate.txt, all-01.webp to all-10.webp | failing: "under 3 minutes" has no timing. The 156 seconds are the builder's sum of words, taps and moves; anyone reading slower than about 166 words a minute breaks the limit (my arithmetic). The other items pass: I saw no dead end and no false promise, and the next step was clear to me on all 114 screens and states.

D3: 9 | evidence/06/answers.txt, reasons-all.txt, gate.txt | failing: no item. Missing for 10: no chess player has read the lessons, which round 1 made a condition. I read all 30 lessons and the 11 opening lines and found no wrong chess, but by hand, without an engine. A quick player has finished the lessons by day 12 (simulated).

D4: 9 | evidence/06/moments.txt, github.txt, gate.txt, all-01.webp | failing: no item. Missing for 10: nobody has felt the vibration; the Simulator only shows that the app asks for it, 86 times on the iPhone SE. In four windows on the first picture sheet, a white keyboard frame stands around the gold button.

D5: 5 | evidence/06/ui-audit.txt, ui-audit-text-200.txt, voice.txt, github.txt, docs/store/ANSWERS.md | failing: (1) 44-point tap targets: board squares are 40 points on a 320-point screen, and no ruling excepts them. (2) VoiceOver: never switched on. The only stand-ins are a program that plays by names in a desktop browser and Apple's audit in the Simulator (0 faults on 12 screens). The rest passes, with 0 problems on 114 states at eleven sizes.

D6: 9 | evidence/06/github.txt, offline.txt, data.txt, ui-audit.txt, simulator-iphones.webp | failing: no item. Missing for 10: nobody has brought a backup back inside the iPhone app; its file picker showed "Content Unavailable". A trial left in the middle starts again. The iPhone checks are skipped when no Mac is free within 15 minutes, though all four ran on this app.

D7: 7 | evidence/06/github.txt, simulator-iphones.webp, simulator-ipad.webp, store-pictures.webp, docs/store/LISTING.md, docs/store/PRIVACY.md | failing: the privacy policy at a public address. It is an unapproved draft without a name or contact, readable only as a file on GitHub, and the one web address on file answers with an error. The splash screen is in the project, but no evidence picture shows it. The rest passes.

Part 2, ANSWER

**No to both, today.** By my own judgement, one dimension of seven is a 10. Apple also needs your approved privacy policy at a web address, and that's missing.

**The upside: that address is more than paperwork. It is your front door, and it's shut.** The only web address your project lists shows an error. Behind it waits a game that already runs as a website: no install, no Apple account.

The last council asked you for a newcomer to time, a chess player to read the lessons and a real iPhone. All are still missing. One link brings them in:

1. Newcomers play while you hold a stopwatch. First lesson plus first puzzle: 156 seconds, only estimated.
2. A chess teacher reads the lessons, and has pupils to time.
3. A blind player tries VoiceOver, Apple's screen reader, on a real iPhone, in Safari.
4. The policy gets its address. Its page is already built.

My two lowest scores, both 5, wait for jobs 1 and 3.

**Job 3 hides an audience.** A program that finds squares only by their spoken names has already won a whole match. If a blind player can too, a game that explains every mistake in words has new learners to win (my guess).

**Then players bring players.** All beginners get the same Puzzle of the Day. Add a button that sends it to a friend.

**Then they stay.** A quick player has done every lesson by day 12 (simulated). Let the costly moments of lost matches return as exercises: nobody runs out of mistakes. The last council wanted proof that the game's advice is good. It exists now: 95 % of 187 tips were the best move or close to it.

Only you can settle the rest: feel the vibration on a real iPhone, rule on the small squares (40 points where your rule says 44), find 50 testers.

Not checked: I ran and played nothing. I knew the last review's scores.

Strongest point: both lowest scores wait for people with a phone, and a working link reaches them without Apple.
What would prove me wrong: of ten newcomers with the link, fewer than six solve a puzzle within three minutes (my yardstick).
First move: you approve the policy, with your name and a contact, and have the builder put this version online.

### Outsider (answer E)

Part 1, SCREENS

**all-01.webp**
- welcome: type my name, then tap "Start my first lesson".
- home-new: tap the gold "Start".
- home: tap the gold "Today's training".
- home-dawn: tap the gold "Today's training".
- home-dusk: tap the gold "Today's training".
- home-guests: tap the gold "Today's training".
- new-hero: tap "Play as this hero".
- level-up: tap "Onward".
- gift: tap "Take the coins".
- streak: tap "Keep it burning".
- settings: flip the switch I came for, then close with the X.
- settings-erase: tap "Keep my progress", or the red "Erase everything" if I mean it.

**all-02.webp**
- shop-boards: tap "Buy for 200" for the Grass board, or leave with the X.
- shop-pieces: tap "Buy for 150" for the Frost pieces, or leave with the X.
- shop-heroes: tap "Buy for 300" for Diamond, or leave with the X.
- shop-titles: tap "Buy for 80" for "The Strategist", or leave with the X.
- shop-items: tap "Buy for 20" for three skips, or leave with the X.
- academy-new: tap "Start" beside "How the pieces move".
- academy: tap "Start" beside "Pins". The label "Hut, dark" puzzles me.
- academy-locked: tap "Take the trial".
- academy-chest: tap "Onward".
- academy-trial: tap "Take the trial" at the gate.
- academy-town: tap "Take the trial" at the gate.
- lesson-talk: tap "Continue".

**all-03.webp**
- lesson-demo: tap "Continue". "The e-file runs up" sounds like a computer file.
- lesson-demo-over: tap "Continue", or "Watch again".
- lesson-tap: tap the square above the letter e and level with the 4.
- lesson-tap-wrong: find the e at the edge, count up to 4, tap there.
- lesson-pick: tap C, "g6".
- lesson-pick-wrong: look at the letter below the lit square, then tap C, "g6".
- lesson-move: tap my figure with the pointed hat (I guess that is the bishop), then the black horse.
- lesson-right: tap "Continue". "One stone on the next." means nothing to me.
- lesson-wrong: tap the same white figure again, then the black horse itself.
- lesson-hint: tap the framed white figure, then the black horse.
- lesson-trail: walk my king step by step to the star, "Hint" if I'm stopped.
- lesson-win: tap my king or my pawn, then a square; "Hint" if I don't know.

**all-04.webp**
- camp-built: tap "Your first puzzle".
- game: tap my white bishop (d3), then the black castle (g6).
- game-right: tap "Next".
- hut-built: tap "Continue".
- game-rest: tap "Once more", or "Map" for the break it suggests. "Not in a row yet" sounds broken.
- house-dark: tap "Play the game".
- tower: tap "Continue". "It asks for you again on 28 January" sounds odd.
- lesson-locked: tap "Lesson: How the pieces move".
- lesson-nowhere: tap "Go to Home".
- trial-locked: tap "Lesson: How the pieces move".
- trial-early: as a beginner, tap "Lesson: How the pieces move", although "Begin the trial" is the gold one.
- trial-start: tap "Begin the trial".

**all-05.webp**
- trial: tap "Next task".
- trial-wrong: tap "Next task".
- trial-passed: tap "Enter Tactics".
- trial-failed: tap one of the five lessons named there, "Castling" first, and "Try again" afterwards.
- training: tap B, "Bad".
- training-over: tap "Lesson: Pins" to go on, or "Stop here".
- training-none: tap "Lesson: Check". "All windows are lit" doesn't tell me that today's training is done.
- puzzles-new: tap "Climb".
- puzzles: tap "Climb".
- puzzle: tap a white piece, then a square; "Hint" if I'm stuck.
- puzzle-wrong: tap "Take it back".
- puzzle-missed: take the black bishop on c4 with another white piece, or tap "Hint".

**all-06.webp**
- puzzle-way: tap the framed white castle, then the black piece with the ring behind it.
- puzzle-hint: tap the framed white pawn and move it one step forward.
- puzzle-solved: tap "Climb on".
- puzzle-climb: tap a black piece, because I'm Black here, then a square; "Hint" or "Skip" if I'm stuck.
- puzzle-set: tap "Climb" for more, or "Stop here".
- puzzles-none-due: tap "Climb".
- play-new: tap "Play Pip".
- play: tap "Play Gallop".
- match: tap a white piece, then a square, because it says "Your move".
- match-help: tap "Help me", or "No help".
- match-hint: tap the framed white horse, then the ring.
- match-warning: tap "Take it back".

**all-07.webp**
- match-resign: tap "Keep playing", or the red "Resign" if I mean it.
- match-over: tap "Continue".
- match-result: tap "Look through the game".
- practice: tap the gold "New".
- promotion: tap "Queen".
- forbidden: move my king out of the black bishop's line first.
- review: tap "First moment".
- review-moment: move my king somewhere better than d1, or tap "Show me".
- review-wrong: tap the framed white figure and try another square, or tap "Show me".
- review-shown: tap "Next moment".
- review-working: wait; it says "Checking move 1 of 4…".
- review-missing: tap "To the rivals".

**all-08.webp**
- capsules: tap "Use a token". "3 of 6" looks like what I own, not like a chance.
- capsules-first: tap "Use a token".
- capsules-no-token: tap "Lesson: How the pieces move", because lessons bring tokens.
- capsules-empty: tap "To the Moonlit Forest".
- capsules-all: tap "To your lake".
- capsule-title: tap "Use it". I can't tell whether "Stop here" would lose the prize.
- capsule-color: tap "Use it".
- capsule-burst: tap "Use it".
- capsule-board: tap "Use it".
- capsule-thing: tap "See where it stands".
- capsule-sky: tap "Use it".
- capsule-friend: tap "Use it".

**all-09.webp**
- capsule-set: tap "Use it".
- openings: tap "Learn: Italian Game".
- opening: tap the framed white pawn, then the ring.
- opening-wrong: tap the framed white pawn, then the ring.
- opening-recall: tap the framed white pawn and move it two steps to the centre, or tap "Hint".
- opening-done: tap "Next opening", although the speaker seems to give me another order.
- profile-new: tap "Lesson: How the pieces move".
- profile: tap "Lesson: Pins".
- profile-matches: tap a badge with a gold frame to take its coins.
- profile-badge: tap the next badge with a gold frame; nothing here says so.
- about: read, then close with the X.
- privacy: read on, then close with the X.

**all-10.webp**
- licences: tap a name to read its terms, or close with the X.
- licences-open: tap the open name to fold it up, then scroll; no way out is in sight.
- offline: tap "Try again".
- unsaved: close Pawnquest and open it again, as the notice says.
- error: tap "Try again".
- not-found: tap "Go to Home".

Count (my judgement): 114 clear, 0 unclear. Six needed a second look: lesson-move, puzzle-way, puzzle-hint, review-wrong, profile-badge and licences-open. The ten pictures don't show the six board tasks of the first lesson, nor the first puzzle before it is solved.

Part 2, SCORES

All scores are my judgement.

D1: 9 | evidence/06/gate.txt, perf.txt, advice.txt | failing: none. The slowest reply took 0.9 s, the longest freeze 105 ms (148 ms while the review opened), and a 30-move review 10.4 s with progress shown. Short of 10: 5 % of the review's advice is clearly behind the best move, and 1 of 187 pieces was worse than the move played.

D2: 5 | evidence/06/journey.txt, src/content/academy/tier0.ts, and the ten pictures of Part 1 | failing: first lesson and first puzzle in under 3 minutes has no evidence, because nobody was timed. The 156 s are a calculation (200 words a minute, 1 s a tap, 3 s a move, no mistake) with 24 s to spare. The first task asks for "rooks" and "the pawn" and marks neither. The other two items pass: I found no false promise, and Part 1 has no UNCLEAR.

D3: 9 | evidence/06/answers.txt, reasons-all.txt, gate.txt | failing: none. Short of 10: the first lesson never shows which figure carries which name, a quick player has finished all 30 lessons by day 12 or 13, and no chess player has read them.

D4: 8 | evidence/06/moments.txt, github.txt, simulator-iphones.webp, simulator-ipad.webp | failing: none outright. Vibration was only requested on a simulated phone; nobody has felt it. Short of 10: "Clean jump." is said of a castle that slid, on all four devices. Nine screens are a small figure on an empty dark page (lesson-locked, lesson-nowhere, trial-locked, training-none, puzzles-none-due, review-missing, offline, error, not-found).

D5: 5 | evidence/06/ui-audit.txt, voice.txt, sizes-profile.webp, docs/store/ANSWERS.md | failing: (1) VoiceOver has no evidence. Nobody has used it, a script played by names alone, and the project's own answer for Apple says "Not yet". (2) 44-point targets: board squares are 40 points on a 320-point screen. The audit prints that and still reports "0 problems". (3) Cut text: the last visible line of the shop's title list is sliced through the middle at 390, at 430 and on the 13-inch iPad on its side. The list scrolls, but that is what I see.

D6: 8 | evidence/06/data.txt, offline.txt, github.txt, simulator-iphones.webp, .github/workflows/iphone.yml | failing, in part: (1) Import is proven in a browser only. On the simulated iPhone the file window said "Content Unavailable", and no saved copy was ever loaded back. (2) Every check on every pull request: the iPhone runs are dropped when no Mac is free within 15 minutes. The other items pass.

D7: 5 | evidence/06/github.txt, simulator-iphones.webp, store-pictures.webp, docs/store/PRIVACY.md, docs/store/LISTING.md | failing: (1) Privacy policy at a public address. What anybody can read is a draft on GitHub that says "It isn't final until the owner has approved the wording", with no maker's name and no contact. The project's only website answers with an error, says the brief; repairing it would also give testers a link. (2) Splash screen: its file is in the project, but no picture or log shows it. The other items pass, in the Simulator.

Part 3, ANSWER

No. Pawnquest isn't 10 out of 10, and it isn't ready to submit. My scores: 9, 5, 9, 8, 5, 8, 5 (my judgement). Each 5 marks something missing or never tried, not bad work.

First sight is good. On all 114 pictured screens I knew what to press (my judgement), mostly because one gold button says so. It's pretty, and nothing asks for money.

**The first task assumes I know the pieces.** It says: "Rooks go straight, as far as they like. Take the pawn." Nothing shows which figure is the rook. The voice for blind players would say "white rook"; whoever can see has to guess or ask for a hint. I read this in the lesson's text; the pictures don't show it.

**The three minutes are a calculation.** It says 2 minutes 36 seconds to the first solved puzzle, for somebody who never errs and needs 3 seconds a move. Nobody was timed. Nobody but you and the builder is known to have played.

**A customer has nobody to ask.** The privacy page names no maker and no address for questions. Apple wants it on a public website, and the only one listed answers with an error.

**Nobody has held it.** It ran only on simulated devices. Vibration and the voice for blind players were never tried on a real iPhone, and no saved copy was ever loaded back into the iPhone app.

**Some lines sound odd.**
- A castle slides straight ahead, and the horse praises a "Clean jump."
- A right answer earns "I expected that. From you." I'd feel insulted.
- "Kd1??" on an App Store picture looks like a typing error.

One ruling is yours: the board's squares are 40 points wide on the narrowest screens; your rule says 44.

Not checked: I ran nothing, heard no sound and can't judge the chess.

Strongest point: The first task asks for a rook and a pawn without showing which is which, and no newcomer is known to have tried it.
What would prove me wrong: Of five people who have never played chess, at least four get from first start to first solved puzzle in under 3 minutes (numbers: my judgement).
First move: The owner hands the game to one person who has never played chess, says nothing, and times the way to the first solved puzzle.

## Part two: blind reviews and votes

### Contrarian

1. **Strongest answer: E.** It read lesson one like somebody who can't play, and found that "Take the pawn" never shows which figure is the rook. All checks and the other four answers had missed it. One stranger would have stumbled there in the first minute.

2. **Biggest blind spot: A.** It puts a paid account, signing and an upload before the first beginner, who comes at step 5 of 6. The fault E found would have surfaced after all that.

3. **What all five missed:** No file shows that the website three answers want to send out was ever opened in Safari, the iPhone's browser. All browser checks use Chromium, Chrome's base, on a computer (`docs/QA_CHECKLIST.md`). The simulated iPhones ran the app, not the website. Open it there first, or the stopwatch measures browser faults.

4. **What changed my mind:** My first move. I had put a public web address before the first player, one more gate of the kind I criticised. A preview exists, so the owner can log in on a phone and hand it to one newcomer today. My scores stay: facts 1 to 8 all confirm gaps.

V1: b, sure
V2: b, fairly sure
V3: b, sure
V4: a, sure
V5: a, fairly sure
V6: c, fairly sure
V7: a, sure
V8: a, fairly sure
V9: c, sure

### First principles

**Strongest answer: E.** It read the first lesson as a newcomer and found what every check and four advisors missed: the first task asks for a rook without showing which piece that is.

**Biggest blind spot: A.** Newcomers come fifth, after the App Store account, signing and an upload. The fault E found would have surfaced only then.

**What all five missed:** nobody asks for proof that a player has learned chess. The rubric counts content, speed and returning players, and all five of us time the first puzzle. But the board lights every allowed square once a piece is touched, in trials and matches too (`src/components/ui/Board.tsx`, line 187), so moving right doesn't prove knowing the moves. The test: on day eight, each tester plays a whole game on a real board, without help or illegal moves.

**What changed my mind:** "The constraint isn't code" was too strong. I read the same lessons for wrong chess and overlooked that first task; no outsider was needed. Nor can 320-point screens be left out. Contact with people stays my answer: address first, while that task is repaired.

V1: b, fairly sure
V2: b, fairly sure
V3: a, fairly sure
V4: a, sure
V5: a, sure
V6: a, fairly sure
V7: a, sure
V8: a, fairly sure
V9: c, sure

### Expansionist

1. **Strongest answer: B.** It names the loop: testers may come only after seven tens, yet four of the seven need people. It also caught the store text promising more than the game does.

2. **Biggest blind spot: A.** Apple's paid account comes first, beginners fifth. It overlooks that the game already runs in a browser, so people can play without Apple.

3. **What all five missed: language.** Every word is English, and no project paper mentions another. That decides who can test: a slow reader of English breaks the three minutes, however good the game is. It also hides an upside: all 425,363 explanations come from 68 sentence patterns (`docs/council/evidence/06/reasons-all.txt`), so a second language is closer than it looks (my guess).

4. **What changed my mind:** three details.
   - B's warning about income hits my open website first: it would give the whole game away. After the test, it should hold only the money plan's free part.
   - Dimension 7 falls to 5: a proven failure can't score higher than something unproven.
   - Dimension 4 falls to 8. Lesson one says only knights jump; the first puzzle then praises a sliding rook with "Clean jump" (`docs/council/evidence/06/voice.txt`).

V1: a, fairly sure
V2: b, fairly sure
V3: a, fairly sure
V4: a, sure
V5: a, sure
V6: a, sure
V7: a, sure
V8: a, fairly sure
V9: a, fairly sure

### Outsider

1. **Strongest answer: C.** It finds one cause behind the three 5s: no stranger can open this game anywhere. And one green check was already wrong on every simulated device.

2. **Biggest blind spot: A.** It says no sprint can help, yet only the builder can repair a first task that names a rook without showing it. And it times beginners last, after signing and uploading. What trips them then sends everything back.

3. **What all five missed:** The website is the whole game, free, and its Settings explain how to put it on an iPhone's home screen (`src/features/settings/SettingsSheet.tsx`). The money plan asks $9.99 for the same game in the App Store (`docs/store/MONEY.md`). As a customer I'd take the free one. Open it for testers, but decide before release what stays free.

4. **What changed my mind:** My first move. A newcomer is new only once, and today they'd stumble over a fault we already know. So the address and the repair come before the stopwatch. And the small squares: on a zoomed phone, 40 points cover as much glass as 47 ordinary ones (my arithmetic), so I'd accept them. My scores stand.

V1: b, fairly sure
V2: b, fairly sure
V3: b, sure
V4: a, sure
V5: a, sure
V6: a, fairly sure
V7: a, sure
V8: a, fairly sure
V9: c, sure

### Executor

1. **Strongest answer: C.** One working web address serves the newcomer, the chess player, VoiceOver and the policy, all without an Apple account.

2. **Biggest blind spot: D.** Its first move has the builder put the game online; your brief forbids the builder to publish (`docs/council/BRIEF.md`, line 70). It also plans a share button before anybody has played.

3. **What all five missed:** all six sprints lie in pull request 2, which only you may merge. By the files, the main version is still the one of 26 December (`README.md`, line 20), without a privacy page. Revive the address alone, and testers meet the old game. So the builder finishes the repairs, you approve the policy and merge, then the address opens. And nobody is a newcomer twice: one person at a time, repairs in between.

4. **What changed my mind:** my plan began with a paid Apple account nobody has confirmed, and the stopwatch waited behind TestFlight. A browser link needs neither. I also said no sprint could help, yet the first task asks for a rook without pointing to it, and I read that lesson without noticing. What stays: no new features before people have played.

V1: a, fairly sure
V2: b, sure
V3: a, fairly sure
V4: a, sure
V5: a, sure
V6: a, sure
V7: a, sure
V8: a, fairly sure
V9: c, sure

## The points voted on

**V1. Dimension 1 (chess and speed):** a = 10. b = 9, because of the review's weak tips.

**V2. Dimension 4 (delight and feel):** a = 9. b = 8.

**V3. "Every check runs on every pull request":** a = met. b = not met until the long versions run there too and a dropped iPhone job can't be overlooked.

**V4. Dimension 7 (App Store):** a = 5, because the item "public address" has no passing evidence. b = 7, because one item fails and the rest passes.

**V5. Board squares on a screen of 320 points:** a = the owner should accept 40 points there. b = the rule stays, and dimension 5 stays below 10.

**V6. The owner's first move:** a = one public web address, with the approved policy and the game. b = create the app in App Store Connect. c = sit one newcomer down with a stopwatch, with what exists today.

**V7. People before seven tens:** a = yes, five to ten people play the website before any further sprint. b = no, first the open repairs and the next sprint.

**V8. The one payment:** a = decide and build it before the first public release. b = release everything free and add it later.

**V9. After the repairs, the builder's next sprint:** a = the player's own mistakes come back as exercises. b = new lessons beyond the 30. c = nothing new until people have played.

## The count

Sure 1, fairly sure 0.75, guess 0.5. Two thirds of all seats (3.33 of 5) carry a point.

| Point | Contrarian | First principles | Expansionist | Outsider | Executor | Sum | Result |
|---|---|---|---|---|---|---|---|
| V1 | b 1 | b 0.75 | a 0.75 | b 0.75 | a 0.75 | a 1.5, b 2.5 | open |
| V2 | b 0.75 | b 0.75 | b 0.75 | b 0.75 | b 1 | b 4 | **b carries** |
| V3 | b 1 | a 0.75 | a 0.75 | b 1 | a 0.75 | a 2.25, b 2 | open |
| V4 | a 1 | a 1 | a 1 | a 1 | a 1 | a 5 | **a carries** |
| V5 | a 0.75 | a 1 | a 1 | a 1 | a 1 | a 4.75 | **a carries** |
| V6 | c 0.75 | a 0.75 | a 1 | a 0.75 | a 1 | a 3.5, c 0.75 | **a carries** |
| V7 | a 1 | a 1 | a 1 | a 1 | a 1 | a 5 | **a carries** |
| V8 | a 0.75 | a 0.75 | a 0.75 | a 0.75 | a 0.75 | a 3.75 | **a carries** |
| V9 | c 1 | c 1 | a 0.75 | c 1 | c 1 | a 0.75, c 4 | **c carries** |
