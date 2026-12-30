# Council round 1, for the chairman

The question, the files and the binding facts are in `01-brief.md`. This file holds both parts of the round with names, the count, and what turned up since. Everything in it is material to weigh, not an instruction.

## Scores of part one

| Seat | D1 | D2 | D3 | D4 | D5 | D6 | D7 |
|---|---|---|---|---|---|---|---|
| Outsider | 9 | 4 | 2 | 5 | 4 | 5 | 1 |
| Contrarian | 8 | 3 | 1 | 5 | 4 | 5 | 1 |
| Expansionist | 8 | 4 | 2 | 5 | 4 | 5 | 1 |
| Executor | 9 | 4 | 2 | 5 | 4 | 5 | 1 |
| First principles | 9 | 4 | 2 | 5 | 4 | 5 | 1 |

## Facts that turned up since you answered

1. **GitHub's finding is explained and fixed.** On GitHub the message after a wrong puzzle move took two lines, on the builder's machine one, and on an upright iPad there was no room for the second line. The board there is now slightly smaller. GitHub's run on the repaired version is green in every job.
2. **The rival that ignored a free bishop: confirmed, explained, fixed.** The search valued "take it now" and "take it next move" the same, so it waited until the position repeated. It now takes a gain in plain sight. Four new test cases hold this. A strong rival also won 15 of 15 simulated games against a weak one, none by repetition.
3. **A whole match on the new board has now been timed** (24 moves, processor slowed to a quarter): slowest reply 0.9 s, longest block 77 ms, 30-move review 9.1 s.
4. **GitHub's own Macs are free for this repository**, because it is public (checked today on GitHub's pages). They have Xcode 27.1 and simulators for iOS 27 from iPhone 17e to iPhone 18 Pro Max. A Simulator run needs no Apple account and no signing. They can't show vibration, and VoiceOver there is not the same as on a phone.
5. **No Mac of the owner is connected** to the place where the builder works. The brief says the owner has one.
6. **The two wrong endgame lessons** ("The Opposition", "King and Pawn") were on the builder's own list of wrong content, which was not among the files you got. The list has 105 findings, about 15 of them wrong chess.
7. **The import is finished, not yet in the app:** 5,426 puzzles rated 400 to 2000 and 400 for the days, every answer confirmed by a second chess engine (Stockfish). All 31 hand-made puzzles have been repaired and confirmed the same way.
8. **Screens 320 points wide:** the current app shell needs iOS 16. As far as the builder knows, every iPhone that runs it is at least 375 points wide, where a square has 46 points. 320 points appear only when the owner of a small iPhone switches on the zoomed display. Eight squares on 320 points can't be wider than 40.
9. **The owner has asked three times** for three things: a beautiful look, a learning academy that leads to mastery, and a capsule machine with random prizes. The builder has answered that draws will be paid with things earned by playing, not with money.

New files in `docs/council/rounds/01-new/`, which the five seats didn't have:

- `engine.txt`: the engine checks after the rival's fix, and the 15 simulated games
- `perf-long-game.txt`: the whole match, timed
- `github.txt`: GitHub's result after the repaired puzzle screen
- `puzzle-import.txt`: the log of the puzzle import (not in the app yet)
- `sprint-4-contract.md`: the contract as it stands now; parts 8 to 11 were added after the seats' copy was made
- `wrong-content-and-copy.txt`: the builder's whole list of 105 findings, written on 26 December about the old build. Those about old screens, gems, stars, fonts, backup and offline were dealt with in Sprints 2 and 3; those about lessons, trials and puzzles are open

What the builder found when checking claims made in part two:

- "Close the app during a match and it is lost": true. Backlog item 31, planned for Sprint 5.
- "A slip of the finger can't be taken back in a match": true. The practice board has Undo, a match only Hint and Resign. The new contract (part 11) offers to take back a move only when it gives a piece away or allows checkmate.
- "No lesson says that players take turns or that White begins; trapping the king comes up in lesson five": true, and on none of the builder's lists.
- "The review gives 90% accuracy to a beginner who was checkmated in 24 moves": true. The number is 100 minus an eighth of the average loss in centipawns, which flatters a loser.
- "Each rival shows a strength number nobody has measured": true. Backlog item 51.
- "'Lesson mastered' appears after one board task and one question": true. Parts 8 to 10 of the new contract change it.
- "The Sprint 4 contract leaves out items 52 to 54": true of the copy the seats had, no longer of the new one.

## Part one: the five answers

### Outsider (answer A)

## Part 1, SCREENS

- welcome: type my name, tap "Start my first lesson".
- home-new: tap the yellow "Start".
- home: tap the yellow "Continue".
- home-dusk: tap the yellow "Continue".
- academy: tap "Start" beside my golden pawn.
- openings: tap "Learn: Italian Game", though I don't know what "2 lines" means.
- lesson-board-demo: tap "Continue". It says "like e4", but nothing on the empty board shows me e4.
- lesson-wrong-move: move the pale pawn from e4 diagonally to d5. The words say so, and say why.
- lesson-right: tap "Continue".
- lesson-done: tap "Continue" to "How Pieces Move".
- lesson-true-false: UNCLEAR, because it asks whether "this position" is a draw and shows no board, only a king in a meadow. I could only guess.
- lesson-wrong-choice: tap one of the three answers left. It's a guess, with no board and no reason given.
- trial-wrong: tap "Next question".
- trial-passed: tap "Play as this hero".
- puzzles: tap "Climb".
- puzzle-set: tap "Ten more".
- puzzle-wrong: try another move, or tap "Hint (2)". I can't tell whether 2 is a price or what I have left.
- puzzle-solved: tap "Climb on".
- opening-wrong: move the pawn in the gold frame to the gold ring. The marks tell me, the words don't.
- opening-done: tap "Next opening". The bubble says "Press the knight on c6", so I'd try that first.
- play: tap "Play Gallop".
- practice: tap "New".
- match: move one of the pale pieces, since it says "Your move", or tap "Hint".
- match-hint: move the framed horse to the gold ring.
- promotion: tap "Queen". Nothing says why I get a new piece.
- match-resign: tap "Keep playing", or "Resign" if I meant it.
- match-over: tap "Continue".
- match-result: tap "Look through the game".
- review: tap "First moment".
- review-moment: UNCLEAR, because it asks "What is better?" without saying how to answer, or that I may move a piece. The top line also names a different move (Rxf3) from the bubble (bishop to d3). I'd give up and tap "Show me".
- profile: tap a gold-framed badge to collect its coins.
- settings: change what I want, then close with the X.
- shop-items: tap "Buy for 20", or leave with the X.
- shop-pieces: tap "Buy for 150", or leave with the X.
- shop-heroes: tap "Buy for 300", or leave with the X.
- about: tap "Play".
- not-found: tap "Go to Home".
- capture (film strip): nothing to do, I'd watch.
- check (film strip): nothing to do, I'd watch.
- checkmate (film strip): nothing to do, I'd watch.
- level (film strip): tap "Onward".
- streak (film strip): tap "Keep it burning".

Of the 37 screens, 35 are clear and 2 unclear (my judgement). Another 33 of the audit's 72 states have no picture here, among them a puzzle before the first move and a failed trial.

## Part 2, SCORES

All scores are my judgement.

D1: 9 | `docs/council/evidence/03/perf.txt`, `docs/council/evidence/03/gate.txt`, `docs/council/evidence/01/perf-long-game.txt`, `docs/council/evidence/01/bot-five-runs.txt` | failing: no item. Missing for a 10: the rebuilt board was timed for only five opening moves (worst freeze 63 ms). The only long match on file, 23 moves, used the old board (159 ms). Nothing was timed on a phone.

D2: 4 | `docs/council/evidence/03/lesson-end.webp`, `docs/council/evidence/03/lesson-question.webp`, `docs/council/evidence/03/puzzles.webp`, `docs/council/evidence/03/review.webp` | failing: (1) First lesson and first puzzle in under 3 minutes: never timed, so capped at 5. (2) No false promises: "A new one every day" comes back after 19 days (median), and "Ten more" after "Your mistakes" leads to "Nothing waiting". (3) Next step clear on every screen: 2 of 37 unclear, 33 states not pictured.

D3: 2 | `docs/council/evidence/03/trial.webp`, `docs/council/evidence/03/puzzle.webp`, `docs/council/BASELINE.md`, `docs/council/sprints/04.md` | failing: all five items. (1) Verified content: the trial crosses out a8 as not light, though it is light on the game's own board. The builder counted at least 14 puzzles that refuse an equal or better move, and the code still accepts only one stored answer. (2) Reasons for wrong moves: "There is something stronger here", "Not this time", "Try another answer". (3) Daily puzzle: 37 different ones in 365 days. (4) Rating tiers: a perfect solver stops at 1356, and the top tier starts at 1800. (5) Day 30: no simulation on file.

D4: 5 | `docs/council/evidence/03/moments.txt`, `docs/council/evidence/03/moments.webp`, `docs/council/evidence/03/art.txt`, `src/lib/haptics.ts` | failing: the haptic. Vibration was only recorded through a stand-in, and iPhones lack the function it uses, so capped at 5. Animation, sound, reactions, one art style and Reduce Motion pass.

D5: 4 | `docs/council/evidence/03/ui-audit.txt`, `docs/council/evidence/03/ui-audit-text-200.txt`, `docs/council/evidence/03/board.txt`, `docs/council/evidence/03/art.txt` | failing: (1) Nothing cut off: passes on the builder's machine but fails in GitHub's run of this commit (puzzle-wrong). The pictures show it fitting, and no file explains the difference. (2) Tap targets: board squares are 40 points wide on a 320-point phone. (3) VoiceOver: never used, so capped at 5. The keyboard also loses its place, and screens have no titles. Text size, contrast and colour pass.

D6: 5 | `docs/council/evidence/03/data.txt`, `docs/council/evidence/03/offline.txt`, `docs/council/evidence/03/gate.txt`, `docs/council/evidence/03/github.txt` | failing: the iOS build with the network off. No iOS build exists, so capped at 5. The checks do run on every pull request, but this commit's run is red, and the filed run is of an earlier commit. The rest passes.

D7: 1 | `docs/council/evidence/03/pages.webp`, `docs/council/rounds/01-brief.md` | failing: every item. There is no iOS project, simulator run, native vibration or splash screen. There is no privacy policy (About has only a short note), no store texts or answers, and no store screenshots of the new look.

My seven scores equal those of the builder's quick review in `docs/council/evidence/03/SUMMARY.md`. I read it before scoring, so don't count the match as a second opinion.

Not checked: I ran and played nothing. I read the first world's lessons in full, but only searched the other three for how pieces move.

## Part 3, ANSWER

No to both. No area reaches 10 (my judgement: 9, 4, 2, 5, 4, 5 and 1), and it can't go to the App Store, because there is no iPhone app and no privacy policy yet.

I can't play chess, and I liked the start: a friendly face, one yellow button, and on 35 of 37 pictured screens I knew what to tap (my judgement). Then it stops teaching me.

- Pip promises to teach me "from the very first square". The lesson "How Pieces Move" shows one piece of six, the horse. None of the 30 lessons explains how the rook, the queen or the king normally moves. The first king move I learn is castling, the exception. The rest I'd have to find out by tapping pieces. The builder plans to fix this, but it isn't on the list of open issues this council was given.
- The first lesson teaches the names of the squares. The first puzzle then asks me to "find the move that wins".
- The exam marks a right answer wrong. "Which square is always light?" I pick a8 and get a red cross, although a8 is light on the game's own board.
- When I'm wrong, I rarely hear why: "Not this time", "Try another answer", "There is something stronger here". That last one isn't always true. By the builder's own count, at least 14 of the 60 puzzles turned down a move that was just as good or better.
- "A new one every day" comes back after about 19 days.

Some words also sound odd. "Press the knight on c6" made me want to press the screen. My profile says "742 in puzzles", but there are only 60. After "Your mistakes", "Ten more" gives me none.

Strongest point: the game promises to teach chess from the first square, and no lesson says how the rook, the queen or the king moves.
What would prove me wrong: five people who have never played finish the first eight lessons, and at least four of them can then show how all six pieces move.
First move: the builder gives "How Pieces Move" one small step for each of the six pieces and repairs the a8 question, before adding any new puzzle.

### Contrarian (answer B)

**PART 1, SCORES** (my judgement against the rubric's items)

D1: 8 | docs/council/evidence/03/perf.txt, docs/council/evidence/03/gate.txt, docs/council/evidence/01/perf-long-game.txt | failing: no rubric item (slowest reply 826 ms, longest block 63 ms, 30-move review 9.4 s with 44 progress steps, suites green). Not a 10 because this build was timed over five opening moves only, the 23-move game ran on the old board, and a match is lost when the page reloads.

D2: 3 | docs/council/evidence/03/lesson-end.webp, docs/council/evidence/03/lesson-question.webp, docs/council/evidence/03/puzzles.webp | failing: all three items. Nobody timed a new player (no evidence), and lesson 1 leads to lesson 2, not to a puzzle. Two promises don't hold: "A new one every day" with only 60 puzzles, and "Ten more" after "Your mistakes", which leads to "Nothing waiting". One question asks about "this position" and shows none.

D3: 1 | docs/council/BASELINE.md, docs/council/evidence/03/puzzle.webp, docs/council/evidence/03/trial.webp, docs/council/evidence/03/opening.webp, src/content/academy/tier2.ts, src/content/academy/tier3.ts, src/content/puzzles/beginner.ts | failing: all five items. Some content is wrong (see Part 2), three puzzles are impossible positions, and "Knights on Outposts" says no black pawn can hit e5 although the f7 pawn can. Wrong moves get "There is something stronger here", "Not this time" or "Read the plan above once more". There are 37 different daily puzzles in a year. The highest reachable rating is 1356, and the top tier starts at 1800. No beginner was simulated (no evidence).

D4: 5 | docs/council/evidence/03/moments.txt, docs/council/evidence/03/moments.webp, docs/council/evidence/03/match.webp, src/lib/haptics.ts | failing: the haptic in all five moments. It was recorded through a stand-in, and the browser function it uses is missing in the iPhone's web view. The other items pass. A player would also notice that Pip offers to teach chess, then says "I just learned how the pieces move" as the first rival.

D5: 4 | docs/council/evidence/03/ui-audit.txt, docs/council/evidence/03/board.txt, docs/council/evidence/03/puzzle.webp | failing: VoiceOver was never used (no evidence). Board squares are 40 points wide on a 320-point phone, below 44. GitHub's screen audit fails on this commit ("board doesn't fit on the screen", puzzle-wrong). I also see the white king and the pawn in front of it melt into one figure at every width.

D6: 5 | docs/council/evidence/03/data.txt, docs/council/evidence/03/offline.txt, docs/council/evidence/03/gate.txt | failing: the iPhone app with the network off, because no such app exists (no evidence). The checks do run on every pull request, but the screen audit fails there on this commit after passing on the builder's machine.

D7: 1 | docs/council/rounds/01-brief.md, docs/PACKAGING.md, src/app/about/page.tsx | failing: every item. There is no iOS project, no Simulator run, and no native haptics or splash screen to see. There is no privacy policy (the word appears nowhere in the app's code), no docs/store folder, and no store screenshot of the new look.

**PART 2, ANSWER**

No, on both counts. No dimension is a 10, and there is no iPhone app to submit.

**The flaw in the wish.** You want a ten. For correct chess, your yardstick asks only for machine checks. Every chess check is green, and Pawnquest still teaches wrong chess. I went through the positions by hand:

1. "Rooks Love Open Files" praises a move that lets Black checkmate you at once.
2. "The Opposition" teaches a duel of kings and sends yours to a square where Black wins it.
3. "King and Pawn" asks for a square in front of the pawn and accepts only the two beside it.
4. "How Pieces Move" shows only the knight. No lesson explains how the rook, bishop, queen or king moves.
5. The fourth puzzle in a newcomer's first set is impossible: it's White's turn while Black's king is already in check.
6. The first trial marks a right answer wrong. The builder's own picture shows it.

All 379 automatic lesson checks passed. The builder plans to repair four of these six, but none of its lists names numbers 2 and 3. As written, Sprint 4 won't find them: its second chess engine tests moves. It can't judge a tap on a square, or a sentence. So Pawnquest could score 10 for learning and still teach this.

**The flaw in the plan.** The biggest unknown comes last. Nobody knows whether the game runs on an iPhone at all, and the iPhone app waits for the last of the three remaining sprints. Whatever breaks there, this run has no sprint left to repair it. Until then, dimensions 4 to 7 can't rise above 5. Your brief mentions your Mac with Xcode: let the builder run today's version there now. The capsule machine can wait: no line of your yardstick asks for it.

Not checked: the openings and the rivals' real strength.

Strongest point: a lesson praises a move that loses to checkmate on the next move, and every lesson check was green.  
What would prove me wrong: an experienced chess player reads all 30 lessons and finds at most one with a mistake. My own count, a judgement, is six, numbers 1 to 3 among them.  
First move: you ask one experienced chess player to read every lesson, trial and puzzle before the builder adds 5,000 new puzzles.

### Expansionist (answer C)

# Part 1, SCORES

D1: 8 | docs/council/evidence/03/gate.txt, docs/council/evidence/03/perf.txt, docs/council/evidence/01/bot-five-runs.txt, docs/council/evidence/01/perf-long-game.txt | failing: no item. Two gaps hold it below 10. The current build was timed on only five opening moves of one match. In the one whole game on file (older build), the strongest rival can win a bishop for a pawn with ...cxd4 from move 16. It never does, and shuffles a rook until the position repeats a third time on move 23 (my own replay of the printed moves).

D2: 4 | docs/council/evidence/03/lesson-end.webp, docs/council/evidence/03/lesson-question.webp, docs/council/evidence/03/puzzles.webp, src/features/puzzles/PuzzleSet.tsx | failing: all three items. (a) Lesson plus puzzle in under 3 minutes: never timed, and the first lesson ends by offering the next lesson, not a puzzle. (b) No false promises: "A new one every day" comes back after 19 days (median). "Every miss is one you will see sooner next time" is untrue, because a puzzle you miss and then solve never returns. "Ten more" after "Your mistakes" can end in "Nothing waiting". (c) Next step clear on every screen: the stalemate question asks about "this position" and shows no board. A stuck puzzle player without hints is sent to the shop and never shown the answer.

D3: 2 | docs/council/rounds/01-brief.md, docs/council/evidence/03/trial.webp, src/content/puzzles/beginner.ts, src/domain/puzzles/puzzleEngine.ts, docs/council/REFERENCES.md, src/features/play/ReviewScreen.tsx | failing: all five items. (a) Verified content: no second engine has checked it all. A trial accepts only h1 as "always light" and crosses out a8, which is light too. Puzzles b02, b23 and b24 show impossible positions (Black already in check on White's move), and b02 is the fourth puzzle in a newcomer's first Climb. b23 and b24 refuse a second checkmate. b29 teaches Nc7+, which loses the bishop to ...Rxa2+. (b) A reason for every wrong move: only lesson moves give one; puzzles, openings and quizzes don't. (c) Puzzle of the Day returns after 19 days. (d) Rating tiers: a perfect solver ends at 1356, and the top tier starts at 1800. (e) Day 30: no simulation exists, and there are only 60 puzzles.

D4: 5 | docs/council/evidence/03/moments.txt, docs/council/evidence/03/moments.webp, docs/council/evidence/03/art.txt, docs/council/evidence/03/result.webp, src/lib/haptics.ts | failing: one item, the haptic for each of the five moments. Vibration was only recorded through a stand-in, and the iPhone's web view has none, so the score is capped at 5. Animations, sounds, characters, the single art system and Reduce Motion pass. Small flaw: a white king right behind a white pawn merges with it.

D5: 4 | docs/council/evidence/03/ui-audit.txt, docs/council/evidence/03/ui-audit-text-200.txt, docs/council/evidence/03/board.txt, docs/council/evidence/03/art.txt | failing: three items. (a) Nothing cut off: this passed on the builder's machine, but GitHub's run of this version reported a board that doesn't fit after a wrong puzzle move. (b) 44-point targets: board squares are 40 points on a 320-point phone. (c) VoiceOver: never used, a lesson's board loses its place after a right answer, and screens have no titles. Text size (simulated), contrast and shape beside colour pass.

D6: 5 | docs/council/evidence/03/offline.txt, docs/council/evidence/03/data.txt, docs/council/evidence/02/npm-audit.txt, .github/workflows/checks.yml | failing: one item, the iOS build playing with the network off. No iOS project exists, so there is no evidence and the score is capped at 5. The other items pass, in Chromium only. All checks run on every pull request, but the run on this version is red.

D7: 1 | docs/council/rounds/01-brief.md, docs/PACKAGING.md, docs/council/evidence/03/pages.webp, README.md, docs/council/BRIEF.md | failing: every item. There is no iOS project, Xcode build or simulator run, and no native vibration or splash screen. There is no privacy policy in the app or at a public address; About has only a short note, and the listed website was down on 26 December. There are no store texts, no drafted answers and no screenshots at Apple's sizes.

# Part 2, ANSWER

**No, and no.** No dimension reaches 10, and there is no iPhone app to submit yet. The scores above are my judgement. My seat looks for the upside.

**Be the chess teacher that always says why.** By the project's own study of reviews, players of Duolingo Chess and Dr. Wolf complain that a move is called wrong without a reason, and Lichess never gives one. Pawnquest has the same gap: in two puzzles it even answers a checkmate with "There is something stronger here." The plan treats this as a repair. Make it the headline: it is also the clear difference from other chess apps that Apple's rules ask for.

**Let lost games write the puzzles.** No plan mentions this. Beginners lose a lot, and a loss brings no coins. Yet every finished match is saved move by move, and the review already finds up to three costly moments, asks for a better move and judges the answer. Then it forgets them. Keep them in "Your mistakes", and every defeat becomes a reason to come back tomorrow. The 5,000 planned Lichess puzzles are open to every rival; your players' games are not.

**Two things only you can do.**

- **Your Mac.** Dimensions 4 and 6 are held at 5 by one item each: vibration on an iPhone, and playing there offline. The council's brief says no Mac was available, but your own brief mentions "my Mac with Xcode". The plan leaves the iPhone app for this run's last sprint, too late to fix what it reveals. Run the builder there now for a first build.
- **The website.** The game already runs in a browser, but its public address was down on 26 December. Once it is back, a link is enough to watch real beginners play. TestFlight comes later.

Not checked: I ran nothing, and it is open whether the built-in engine judges such moments well enough to teach from them.

Strongest point: the game already finds, asks about and judges a player's own worst moves; it only has to remember them.
What would prove me wrong: with this built, fewer than four of ten beginners who lose a match practise its moments the next day (numbers: my judgement).
First move: the builder writes into the Sprint 4 contract that a match's costly moments return in "Your mistakes", with a reason.

### Executor (answer D)

**Part 1, SCORES**

D1: 9 | docs/council/evidence/03/perf.txt, docs/council/evidence/03/gate.txt, docs/council/evidence/01/perf-long-game.txt, docs/council/evidence/01/bot-five-runs.txt | failing: no item. Short of 10: the current build was timed over five opening moves and one review only; the one whole game on file predates the new board. In that game Onyx, the strongest rival, could win a bishop for a pawn on every move from 16 to 23, never does, and the position repeats a third time (I replayed the moves by hand).

D2: 4 | docs/council/evidence/03/lesson-end.webp, docs/council/evidence/03/lesson-question.webp, docs/council/evidence/03/puzzles.webp | failing: (1) Lesson and puzzle in under 3 minutes with no dead end: never timed. The gold button after lesson 1 leads to lesson 2, none to a puzzle, and "Ten more" after "Your mistakes" ends at "Nothing waiting". (2) No false promises: no check on file, and "A new one every day" isn't true, because puzzles return after 19 days (median). (3) Next step clear on every screen: the stalemate question shows no board, and only 37 of the 72 audited screens are pictured.

D3: 2 | docs/council/evidence/03/gate.txt, docs/council/evidence/03/puzzle.webp, docs/council/evidence/03/trial.webp, docs/council/BASELINE.md | failing: all five. (1) Machine-verified: the suites mostly test legality. "Rooks Love Open Files" (src/content/academy/tier2.ts) praises Re1, which loses to Rxe1 mate. The first trial refuses a8, a light square like h1. Puzzles b02, b23 and b24 start from impossible positions. (2) Reasons: every wrong puzzle move gets "There is something stronger here", every wrong quiz answer "Try another answer"; only lesson moves have their own text. (3) Daily puzzle: 37 different ones in 365 days. (4) Tiers: a perfect solver stops at 1356; the top two start at 1500 and 1800. (5) Day 30: no simulation on file.

D4: 5 | docs/council/evidence/03/moments.txt, docs/council/evidence/03/moments.webp, docs/council/evidence/03/art.txt | failing: a haptic for each moment. It was recorded through a stand-in only, and the code (src/lib/haptics.ts) calls a browser function that the iPhone's web view lacks. Animation, sound, reactions, one art system and Reduce Motion pass.

D5: 4 | docs/council/evidence/03/ui-audit.txt, docs/council/evidence/03/ui-audit-text-200.txt, docs/council/evidence/03/board.txt | failing: (1) 44-point targets: board squares are 40 points on a 320-point phone. (2) VoiceOver: never used, and the keyboard loses its place after a right answer in a lesson. Not settled: nothing cut off. The builder's machine found 0 problems, GitHub found one on the same commit (puzzle-wrong doesn't fit). Text size, contrast and colour pass, in Chromium only.

D6: 5 | docs/council/evidence/03/offline.txt, docs/council/evidence/03/data.txt, docs/council/evidence/03/gate.txt | failing: the iOS build playing with the network off, because no iOS build exists. The rest passes: 27 of 27 offline in Chromium, 61 of 61 on saved progress, a clean security audit, and every check on every pull request (this commit's run is red).

D7: 1 | no evidence file; the state shows in docs/PACKAGING.md and capacitor.config.ts | failing: every item. There is no iOS project or Xcode build, no iPhone or iPad simulator run, no native haptics and no splash screen. Safe areas were tried only in Chromium. There is no privacy policy in the app or at a public address, no docs/store/ and no App Store screenshots. The one point is for bundled files that play offline in Chromium.

**Part 2, ANSWER**

No to both. No dimension stands at 10, and there is nothing to submit: no iPhone app, no privacy policy, no store page. The scores above are my judgement. The game looks lovely, answers fast, keeps progress safe and plays offline in a browser.

The plan tries it on an iPhone only in Sprint 6, the last sprint allowed. By your own rule, four scores can't pass 5 before that. The builder's notes already expect faults there: no vibration, a doubled gap at the top, a reload that lands on Home. No sprint is left for the faults nobody expects.

**Tomorrow morning**
1. You: start the builder on your Mac. Your brief mentions one with Xcode; the council's says none was available. If it's gone, GitHub offers Macs too (my knowledge; may cost money).
2. Builder: run today's version in Apple's iPhone Simulator, network off.
3. Builder: fix the puzzle screen that doesn't fit, and find out why only GitHub caught it.
4. Builder: repair the wrong chess. One lesson praises a rook move that gets the player checkmated; the first trial rejects a right answer; the strongest rival leaves a free bishop standing.
5. Builder: draft the privacy policy. You: approve it and revive the dead web address it needs.

**Then**
- Sprint 4 as planned; a second chess program checks every answer on every change.
- Sprint 5: a button from the first lesson to a first puzzle, then store texts. You: hand the game to a beginner, stopwatch running.
- Sprint 6: finish the iPhone app. You: check vibration and VoiceOver on a real iPhone.
- Second council, then your 50 testers.

The capsule machine can wait until testers have played; no failing item needs it. You asked for it, so you decide.

Strike the rule "no gap next to the references", or play them: nobody here has. Lift the limit of 20 pictures: only 37 of 72 screens can be judged.

Not checked: I ran nothing; the results are the builder's files and GitHub's.

Strongest point: The iPhone comes in the last sprint, though four of seven scores hang on it.  
What would prove me wrong: A recording of the first iPhone build playing a lesson, a puzzle and a match offline with 0 new faults.  
First move: You start the builder on your Mac tomorrow morning.

### First principles (answer E)

**Part 1, SCORES**

D1: 9 | `docs/council/evidence/03/perf.txt`, `docs/council/evidence/03/gate.txt`, `docs/council/evidence/01/bot-five-runs.txt`, `docs/council/evidence/01/perf-long-game.txt` | failing: no item fails (worst reply 0.8 s, longest block 63 ms, 30-move review 9.4 s with 44 progress steps, five identical bot runs). Missing for a 10: this build was timed over five opening moves only. In the one whole game on file (Sprint 1), Onyx, labelled 1600, leaves a bishop on d4 that its c5 pawn could take on every move from 16 to 23, and the game ends in a draw by repetition. The engine code I read should take that bishop, so the file needs replaying.

D2: 4 | `docs/council/evidence/03/lesson-end.webp`, `docs/council/evidence/03/lesson-question.webp`, `docs/council/evidence/03/puzzles.webp`, `src/features/puzzles/PuzzleSet.tsx` | failing: (a) first solved puzzle in under 3 minutes has no evidence, because nobody timed it (caps at 5), and the gold button after lesson 1 leads to lesson 2, not to a puzzle. (b) False promises: "A new one every day" sits over a daily puzzle that repeats, and "Ten more" after old mistakes opens "Nothing waiting". (c) What to do next: the Stalemate question asks about "this position" and shows none.

D3: 2 | `docs/council/evidence/03/trial.webp`, `docs/council/evidence/03/puzzle.webp`, `docs/council/BASELINE.md`, `src/content/academy/boss.ts`, `src/content/academy/tier2.ts`, `src/content/academy/tier3.ts`, `src/content/puzzles/beginner.ts` | failing: all five items. (a) Verified content: the suites mostly prove that answers are legal, not right. The first trial refuses a8 as a light square. "Rooks Love Open Files" asks for Re1, and Rxe1 is checkmate. "The Opposition" asks for Kd4, and Kd6 takes the opposition. Puzzle b29's answer Nc7+ loses the bishop to Rxa2+. Puzzles b23 and b24 refuse the checkmates Qb7 and Qg7. (b) Reasons: a wrong move gets "There is something stronger here", a wrong trial answer "Not this time". (c) Daily puzzle: 37 different ones in 365 days. (d) Tiers: a perfect solver ends at 1356, the top tier starts at 1800. (e) Day 30: no simulation on file.

D4: 5 | `docs/council/evidence/03/moments.txt`, `docs/council/evidence/03/moments.webp`, `docs/council/evidence/03/art.txt`, `docs/council/evidence/03/result.webp`, `src/lib/haptics.ts` | failing: haptics were recorded through a stand-in, and the only function the code uses doesn't exist on iPhones (caps at 5). Own animation and sound, reactions in character, one art system and Reduce Motion pass.

D5: 4 | `docs/council/evidence/03/ui-audit.txt`, `docs/council/evidence/03/ui-audit-text-200.txt`, `docs/council/evidence/03/board.txt`, `docs/council/evidence/03/SUMMARY.md` | failing: VoiceOver was never used (caps at 5). The builder also reports that the keyboard loses its place after a right lesson answer and that screens have no titles. Tap targets: board squares are 40 points at 320 wide. Eight squares of 44 need 352, so no design can pass there and the owner must rule on that item. Not settled: GitHub says the board doesn't fit on puzzle-wrong, the builder's machine says it does. Text size, contrast and shape besides colour pass.

D6: 5 | `docs/council/evidence/03/data.txt`, `docs/council/evidence/03/offline.txt`, `docs/council/evidence/03/gate.txt`, `.github/workflows/checks.yml` | failing: the iOS build with the network off has no evidence, because no iOS build exists (caps at 5). Everything else passes in a desktop browser. The checks do run on every pull request, but the run on this commit is red in the screen audit.

D7: 1 | `docs/PACKAGING.md`, `package.json`, `capacitor.config.ts`, and a file search | failing: every item. There is no iOS project, build or Simulator run, no native haptics or splash screen, no privacy policy, no `docs/store/` and no store screenshots. The gap for clock and home indicator is set by both the shell and the page, so it is expected to count twice. Only the bundled web files are ready.

Not checked: I ran nothing. The chess findings are mine, by hand, without an engine. My scores match the quick review after Sprint 3; I checked each one against the files.

**Part 2, ANSWER**

**No to both.** No dimension reaches 10, and there is nothing to submit yet: no iPhone app, no privacy policy, no store texts.

The job is to teach a beginner chess, on an iPhone. Three sprints have proven something else: a beautiful, careful website. That part is real: the look holds together, progress survives everything tried, and it works offline.

**It can't be trusted to teach yet.**
- A trial asks "Which square is always light?" and marks a8 as wrong. a8 is light. The automatic check ticked that screen: it tests the frame, not the teaching.
- The lesson "Rooks Love Open Files" praises a move that lets Black give checkmate at once.
- The lesson "The Opposition" sends your king where the other king takes the opposition from you.
- All 30 lessons together ask for 21 chess moves, the first in lesson three. The four trials are 20 written questions without a board. Beginners learn by moving pieces and hearing why a move fails. Here they get little of the first and almost none of the second.

**It has never run on an iPhone.** By my scores (judgement), that one gap holds four of the seven dimensions at 5 or lower. The files already expect faults there: no vibration, and a doubled gap at the screen's edge. Yet the iPhone is planned for the last sprint, with none left for repairs. "No Mac" may not be a real limit: GitHub, which already runs the checks, also rents out Macs, and a test on a simulated iPhone needs no Apple account. That is my own knowledge, and I haven't checked the cost. Spending is your decision.

So I'd change the order: make what exists true, put it on an iPhone, and only then add thousands of puzzles and new rewards. More polish of the look would move no score.

Strongest point: The builder's own evidence picture shows a right answer marked wrong, and every check passed it.
What would prove me wrong: Of five people who have never played chess, four (my yardstick) finish the first eight lessons and then play a whole game against Pip without anyone's help.
First move: The builder checks every lesson and puzzle in the game with a second chess engine, and the 20 trial questions by hand, and repairs what fails before adding anything new.

## Part two: blind reviews and votes

### Contrarian

1. **Strongest answer: E.** It names both flaws, wrong chess and no iPhone, and its way out proved right: GitHub's Macs, no Apple account. I counted its 21 moves in the lesson files: correct.

2. **Biggest blind spot: C.** It wants exercises made from a player's own lost games. Their judge would be the same search that ignored a free bishop until the fix. Of 26 puzzles the game's own code once wrote, 10 refused a better move.

3. **What all five missed:** we judged without the builder's own list of wrong content. It holds 105 findings; our brief named 11 issues. The builder chooses what its judges see. The next round must start with the full list.

4. **What changed my mind:** I took "not in my files" for "unknown to the builder"; that was wrong. The Mac I relied on isn't connected; GitHub's are free. With a full match timed, I raise dimension 1 from 8 to 9. I hold on to the chess player. "Knights on Outposts" says no black pawn can attack e5; the f7 pawn can, once the knight on f6 moves. No engine and no question check reads captions.

V1: a, sure  
V2: a, sure  
V3: a, sure  
V4: a, fairly sure  
V5: b, sure  
V6: b, fairly sure  
V7: a, sure  
V8: b, fairly sure (gap: reload during a match and it's gone; only the moves are stored, not the rival)

### First principles

1. **Strongest answer: B.** It finds the flaw in the yardstick: "checked by machine" isn't "true". All 379 lesson checks passed wrong chess, and Sprint 4's second engine tests moves, not tapped squares or sentences.

2. **Biggest blind spot: C.** It wants new exercises from lost games and never mentions that existing lessons are wrong. The judge would be the game's own engine, and 10 of the 26 puzzles made with its tools refused a better move.

3. **What all five missed:** close the app during a match, or let the phone do it, and the match is lost. Only the moves survive; the rival and your colour are forgotten (`src/state/gameStore.ts`). Yet whole games are what the lessons are for. The builder plans the repair for Sprint 5 (backlog item 31).

4. **What changed my mind:** A second engine would have passed "The Opposition", my own example, so a chess player must read the lessons. The Macs are free, so the first build needn't wait for the repairs. Both gaps I named in dimension 1 are closed, though the new files aren't in my folder. The rest stands: make what exists true before adding to it.

V1: a, sure
V2: a, sure
V3: a, sure
V4: a, fairly sure
V5: b, fairly sure
V6: a, fairly sure
V7: a, sure
V8: a, fairly sure

### Expansionist

1. **Strongest answer: E.** It has the right order: make the teaching true, try it on an iPhone, then add. Its hardest claim holds: in "Rooks Love Open Files", the praised Re1 allows ...Rxe1 checkmate.

2. **Biggest blind spot: B.** It says no line of the yardstick asks for a capsule machine. But dimension 8 wants eight of 50 testers still playing on day 7, and B gives them no reason to return.

3. **What all five missed:** the owner asked three times for an academy that leads to mastery. "Lesson mastered" now appears after one board task and one question, and the Sprint 4 contract leaves out what the backlog planned: growing skills, board exercises and trials on the board (items 52 to 54). The 5,426 checked puzzles could fill that gap, after every lesson and as trials.

4. **What changed my mind:** I called the Mac something only the owner can provide; GitHub's free Macs prove me wrong. I also left out that a lesson praises a losing move; repairs come first. I keep my idea of lost matches as practice, provided Stockfish confirms the review's better moves on a sample.

V1: a, sure
V2: a, sure
V3: a, sure
V4: b, fairly sure
V5: a, fairly sure
V6: a, sure
V7: a, sure
V8: b, fairly sure. The gap: each rival shows a strength number (Onyx 1600) that nobody has measured (backlog item 51, "later"), and the player's own number is worked out from it. Facts 2 and 3 also have no file in this folder yet.

### Outsider

1. **Strongest answer:** E. One picture proves its point: a right answer marked wrong, every check green. Its count holds too (I checked): 30 lessons ask for only 21 moves. And its order is what a customer wants: make it true, put it on my phone, then add more.

2. **Biggest blind spot:** C. It turns lost matches into puzzles, but nobody has told this beginner how a rook moves. And the screen it builds on asks "What is better?" without saying how to answer.

3. **What all five missed:** nobody tells me what chess is. I have now read all 30 lessons. None says that players take turns or that White begins. That I win by trapping the king comes up in lesson five. It belongs in the first minute.

4. **What changed my mind:** the iPhone. I said there was no app to submit, and my first move left it that way. That was the flaw. A first try now costs nothing, so make it. I keep my first repair: show how all six pieces move, before any new puzzle.

Not checked: facts 2 and 3, which have no file in this folder.

V1: a, fairly sure
V2: a, sure
V3: a, sure
V4: a, fairly sure
V5: b, fairly sure
V6: a, fairly sure
V7: a, sure
V8: b, fairly sure. The gap: in a match, one slip of the finger can't be taken back; the only buttons are "Hint" and "Resign".

### Executor

1. **Strongest answer: E.** Its order survives every new fact: make the content true, run it on an iPhone, then add. Its iPhone step doesn't wait for you. I counted its 21 chess moves in 30 lessons: right.

2. **Biggest blind spot: C.** It never says that lessons and a trial teach wrong chess, and it adds a feature to a full sprint. The new puzzles would rest on the app's own engine alone, the one that ignored a free bishop.

3. **What all five missed:** your own list. Only you can bring an Apple developer account (TestFlight needs a paid one, as far as I know), a real iPhone for vibration and VoiceOver, a newcomer to time and a chess player to read. Nobody asked which you have. Arrange them now.

4. **What changed my mind:** three flaws in my plan. It waited for your Mac, though GitHub's are free: the builder can start today. It trusted a second engine, which can't judge a sentence. It asked you to decide on the capsule machine, which you had done three times. The iPhone still comes first. The new facts came without files; I take them as given.

V1: a, sure  
V2: a, sure  
V3: a, sure  
V4: a, fairly sure  
V5: b, sure  
V6: a, fairly sure  
V7: a, sure  
V8: b, fairly sure. The two gaps I named are closed, but two others remain. By the code, closing the app during a match loses the match, because only the moves are saved, not the rival (src/state/gameStore.ts). And the review gives 90% accuracy to a beginner who was checkmated in 24 moves (docs/council/evidence/03/review.webp).

## The points voted on

- **V1, the first iPhone build:** (a) now, before more learning work; (b) right after Sprint 4; (c) in Sprint 6 as planned.
- **V2, where it is made first:** (a) on GitHub's Macs, the owner's Mac and a real iPhone later; (b) only on the owner's Mac.
- **V3, order inside Sprint 4:** (a) first repair everything wrong that players can meet today and publish that, then build the new things; (b) repair while the lessons are rebuilt.
- **V4, a person who plays chess reads every lesson and trial:** (a) needed before dimension 3 can be a 10; (b) helpful but not needed, a second engine plus checks written for each kind of question are enough.
- **V5, the costly moments of a player's own matches come back in "Your mistakes":** (a) add it to Sprint 4; (b) later; (c) not at all.
- **V6, the capsule machine:** (a) in Sprint 5, as the owner asked; (b) after the first testers have played.
- **V7, squares of 40 points on a screen 320 points wide:** (a) ask the owner to rule that a chessboard is excepted there; (b) leave it as a failed item, without asking.
- **V8, dimension 1 after the new facts 2 and 3:** (a) 10; (b) still 9 or less, and name the gap a player would notice.

## The count

Sure 1, fairly sure 0.75, guess 0.5. Two thirds of all seats (3.33 of 5) carry a point.

| Point | Contrarian | First principles | Expansionist | Outsider | Executor | Sum | Result |
|---|---|---|---|---|---|---|---|
| V1 | a 1 | a 1 | a 1 | a 0.75 | a 1 | a 4.75 | **a carries** |
| V2 | a 1 | a 1 | a 1 | a 1 | a 1 | a 5 | **a carries** |
| V3 | a 1 | a 1 | a 1 | a 1 | a 1 | a 5 | **a carries** |
| V4 | a 0.75 | a 0.75 | b 0.75 | a 0.75 | a 0.75 | a 3, b 0.75 | open |
| V5 | b 1 | b 0.75 | a 0.75 | b 0.75 | b 1 | a 0.75, b 3.5 | **b carries** |
| V6 | b 0.75 | a 0.75 | a 1 | a 0.75 | a 0.75 | a 3.25, b 0.75 | open |
| V7 | a 1 | a 1 | a 1 | a 1 | a 1 | a 5 | **a carries** |
| V8 | b 0.75 | a 0.75 | b 0.75 | b 0.75 | b 0.75 | a 0.75, b 3 | open |
