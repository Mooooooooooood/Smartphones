# Council log

Newest round last. The council advises, the owner decides. Scores come from the council, never from the builder.

## Round 1, 30 December 2026: not 10/10, not ready to submit

- **Question:** is Pawnquest 10/10 on each dimension, and is it ready to submit to the App Store? (`rounds/01-brief.md`)
- **Judged:** the state after Sprint 3, commit `cb376e3`.
- **Who:** five advisors, each alone with a fresh context, then a blind review of all five answers, then a chairman who took no part. All answers, votes and the facts that turned up in between: `rounds/01-answers-and-votes.md` and `rounds/01-new/`.

### Scores of the five seats

| Seat | 1 Chess | 2 First minutes | 3 Learning | 4 Delight | 5 Polish | 6 Reliability | 7 App Store |
|---|---|---|---|---|---|---|---|
| Contrarian | 8 | 3 | 1 | 5 | 4 | 5 | 1 |
| First principles | 9 | 4 | 2 | 5 | 4 | 5 | 1 |
| Expansionist | 8 | 4 | 2 | 5 | 4 | 5 | 1 |
| Outsider | 9 | 4 | 2 | 5 | 4 | 5 | 1 |
| Executor | 9 | 4 | 2 | 5 | 4 | 5 | 1 |
| **Chairman** | **9** | **4** | **2** | **5** | **4** | **5** | **1** |

### The count

"Sure" counts 1, "fairly sure" 0.75, "guess" 0.5; 3.33 of 5 carry a point.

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

V1: first iPhone build before more learning work. V2: on GitHub's Macs first. V3: repair wrong content first and publish it. V4: a chess player must read every lesson before dimension 3 can be 10. V5: own costly match moments become exercises now (a) or later (b). V6: capsule machine in Sprint 5. V7: ask the owner to rule on 40-point squares on 320-point screens. V8: dimension 1 is 10 (a) or 9 at most (b).

### The verdict, in the chairman's words

#### Decision

No, Pawnquest isn't 10/10: none of the seven dimensions reaches 10. It isn't ready to submit: an iPhone app, a privacy policy and store texts are missing.

#### Scores

| Dimension | Score | Still failing | File |
|---|---|---|---|
| 1 Chess and responsiveness | 9 | None (gap: see V8) | `rounds/01-new/perf-long-game.txt`, `src/state/gameStore.ts` |
| 2 First five minutes | 4 | First lesson and puzzle in under 3 minutes (never timed). No false promises ("A new one every day" repeats). Next step clear on every screen (one question shows no board) | `evidence/03/puzzles.webp`, `evidence/03/lesson-question.webp` |
| 3 Learning value and depth | 2 | All five: verified content, reasons for wrong moves, 365 different daily puzzles, every rating tier reachable, new content on day 30 | `evidence/03/trial.webp`, `evidence/03/puzzle.webp`, `BASELINE.md` |
| 4 Delight and feel | 5 | Haptic (vibration) for each big moment (can't work on iPhones yet) | `src/lib/haptics.ts` |
| 5 Polish and accessibility | 4 | 44-point tap targets (board squares: 40 on the narrowest screen). VoiceOver, Apple's screen reader (never tried) | `evidence/03/ui-audit.txt`, `evidence/03/SUMMARY.md` |
| 6 Reliability, offline and data | 5 | iOS build plays with the network off (none exists) | `rounds/01-brief.md` |
| 7 App Store readiness | 1 | Every item | `rounds/01-brief.md` |

Dimension 8: not yet scored.

#### The points voted on

- **V1, iPhone build now: accepted.** Four scores wait for it, and the plan leaves no sprint for repairs.
- **V2, on GitHub's Macs: accepted.** Yours isn't connected. No file shows that GitHub's are free.
- **V3, repair before adding: accepted.** You publish the repairs by merging.
- **V4, a chess player reads every lesson and trial: needed before dimension 3 reaches 10.** Chess programs check moves, not sentences. Proof: the first trial refuses a right answer nobody had named. Castling (king and rook move together) is also illegal on the game's first move (`src/content/academy/boss.ts`).
- **V5, own mistakes return as exercises: accepted, later.** Sprint 4 is full, and the game's own chess program isn't a proven judge.
- **V6, capsule machine: Sprint 5, after the privacy policy.** You asked three times, but no rubric item needs it.
- **V7, asking you to except 40-point squares: accepted.** Eight squares of 44 points need 352. At 320 they can't fit, at 375 they do. Failed until you rule.
- **V8, dimension 1: stays 9.** A whole match now holds every limit, but closing the app still loses it.

#### The five changes that matter most

1. **First iPhone build.** On the smallest and largest simulated iPhone, a lesson, a puzzle and a match run offline with 0 crashes. Builder.
2. **Repair the wrong chess.** 0 of about 15 listed faults remain, each trial question has one right answer, and no lesson praises a move that allows instant checkmate, as one does today (`src/content/academy/tier2.ts`). Builder; you merge.
3. **Teach from zero, and say why.** Lesson one says who begins, that players take turns and how you win. All six pieces move on a board. Every wrong move gets a reason. 365 different daily puzzles. Builder; then a chess player you find reports 0 errors.
4. **First minutes.** Lesson one leads to an easy puzzle, and a match survives closing the app. A newcomer solves a puzzle in under 3 minutes. Builder; you time it.
5. **Privacy policy and store texts.** The policy opens in the app and at one public address; the store texts are on file. Builder drafts; you approve and supply the address.

#### What this order gives up

The 5,426 new puzzles and the capsule machine come later. The look gets no more polish.

#### The strongest objection left standing

A simulated iPhone can't show vibration, and its VoiceOver isn't a phone's. So the early build can't lift dimensions 4 and 5; only a real iPhone can. Meanwhile wrong lessons stay in the game.

#### What would overturn this verdict

The first iPhone build plays a lesson, a puzzle and a match offline with 0 new faults. Then repairing the lessons should have come first.

#### First move

The builder runs today's version offline on a simulated iPhone on GitHub's Mac and files the log and pictures.

#### Not checked

I ran nothing. I checked the chess by hand, but not the 26 computer-made puzzles. No file shows the bot checks after the rival's repair. The advisors didn't get the builder's list of 105 faults; the next council must.

### Checked by the builder

- Every figure in the verdict was compared with the files. One needs a word: "you publish the repairs by merging" is right for the default branch; the preview of this branch shows them after each push.
- "Castling is also illegal on the game's first move": right, and new. That trial question had two right answers. Repaired the same day, with the other wrong chess in lessons and trials.
- "No file shows the bot checks after the rival's repair": they had run and passed, but the file was missing. It is `rounds/01-new/gate-after-the-fix.txt` (21 of 21).
- "No file shows that GitHub's are free": GitHub's own page on runners says so for public repositories, read on 30 December 2026.

### Waiting for the owner

1. A ruling on board squares of 40 points on screens 320 points wide (eight squares can't be wider there; from 375 points on they have 44 or more).
2. A chess player who reads every lesson and trial.
3. A newcomer to time from first launch to first solved puzzle.
4. A real iPhone, for vibration and VoiceOver.

## Round 2, 31 December 2026: not 10/10, not ready to submit

- **Question:** is Pawnquest 10/10 on each dimension, and is it ready to submit to the App Store? (`rounds/02-brief.md`)
- **Judged:** the state after Sprint 6, commit `f5c8fc1`.
- **Who:** five advisors, each alone with a fresh context, then a blind review of all five answers, then a chairman who took no part. All answers, votes and the facts that turned up in between: `rounds/02-answers-and-votes.md`.

### Scores of the five seats

| Seat | 1 Chess | 2 First minutes | 3 Learning | 4 Delight | 5 Polish | 6 Reliability | 7 App Store |
|---|---|---|---|---|---|---|---|
| Contrarian | 9 | 5 | 8 | 8 | 5 | 7 | 5 |
| First principles | 9 | 5 | 9 | 8 | 5 | 8 | 5 |
| Expansionist | 10 | 5 | 9 | 8 | 5 | 9 | 5 |
| Outsider | 9 | 5 | 9 | 8 | 5 | 8 | 5 |
| Executor | 10 | 5 | 9 | 8 | 5 | 9 | 5 |
| **Chairman** | **9** | **5** | **9** | **8** | **5** | **8** | **5** |

In the first part the Expansionist gave dimension 4 a 9 and dimension 7 a 7, and lowered both after reading the others.

### The count

"Sure" counts 1, "fairly sure" 0.75, "guess" 0.5; 3.33 of 5 carry a point. Of the 45 votes 24 were sure, 21 fairly sure and none a guess.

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

V1: dimension 1 is a 10 (a) or a 9 because of the review's weak tips (b). V2: dimension 4 is a 9 (a) or an 8 (b). V3: "every check runs on every pull request" is met (a) or not, because the longest checks run shortened (b). V4: dimension 7 is a 5 without a finished policy (a) or a 7 (b). V5: the owner accepts 40-point squares on the narrowest screen (a) or the rule stays (b). V6: the owner's first move is a public web address (a), the app in App Store Connect (b) or a newcomer with a stopwatch (c). V7: people play the website before any further sprint (a) or not (b). V8: the one payment is in the first public release (a) or added later (b). V9: what comes next is own mistakes as exercises (a), new lessons (b) or nothing new until people have played (c).

### The verdict, in the chairman's words

#### Decision

No, Pawnquest isn't 10/10: none of the seven dimensions reaches 10. It isn't ready to submit: Apple needs a finished privacy policy at a public address, and the app has only ever been built for iPhones simulated on a Mac.

#### Scores

| Dimension | Score | Still failing | File |
|---|---|---|---|
| 1 Chess and responsiveness | 9 | None. Gap: 9 of 187 review tips are weak, 1 is worse than the move played | `evidence/06/advice.txt` |
| 2 First five minutes | 5 | First lesson and first puzzle in under 3 minutes: never timed, only estimated. The first task names a rook without showing it | `evidence/06/journey.txt`, `src/content/academy/tier0.ts` |
| 3 Learning value and depth | 9 | None. Gap: no chess player has read the lessons; match hints give no reason | `evidence/06/SUMMARY.md`, `src/features/play/Match.tsx` |
| 4 Delight and feel | 8 | None. Gap: nobody has felt the vibration or seen the big moments move on an iPhone | `evidence/06/moments.txt`, `scripts/iphone.mjs` |
| 5 Polish and accessibility | 5 | Works with VoiceOver, Apple's screen reader: never tried. Tap targets of 44 points: board squares are 40 on the narrowest screen | `docs/store/ANSWERS.md`, `evidence/06/ui-audit.txt` |
| 6 Reliability, offline and data | 8 | None. Gap: nobody has loaded a backup back on an iPhone, not even a simulated one | `evidence/06/simulator-iphones.webp` |
| 7 App Store readiness | 5 | Privacy policy at a public address: only an unapproved draft. Truthful description: about 40% of wrong puzzle moves don't get the answer it promises | `docs/store/PRIVACY.md`, `docs/store/LISTING.md`, `evidence/06/reasons-all.txt` |
| 8 Player proof | not yet scored | | |

#### The points voted on

- **V1, dimension 1 (open): 9.** About one weak tip in five games.
- **V2, dimension 4: 8, accepted.** The horse even praises a sliding rook with "Clean jump."
- **V3, every check on every pull request (open): met.** All ten runs passed on the judged version; shortened checks still count (`evidence/06/github.txt`). Gap: GitHub dropped three iPhone runs on 30 December (`evidence/05/SUMMARY.md`), so dimension 6 gets 8.
- **V4, dimension 7: 5, accepted.** Publicly there is only an unapproved draft: no passing evidence.
- **V5, 40-point squares: accepted.** Eight of 44 need 352 points, the screen has 320. Until you say yes, it fails.
- **V6, a public web address first: accepted.** It needs your approval and merge: your main version is still the old game (`README.md`).
- **V7, people before more sprints: accepted.** Dimensions 2 to 5 can't reach 10 without them.
- **V8, the payment before public release: accepted.** What was free can't fairly be locked later. Decide now, build it after the testers. Decide also what the free website keeps.
- **V9, nothing new until people have played: accepted.** Nobody knows yet what they need.

#### The five changes that matter most

1. **Repair what the council found.** Lesson one lights every piece it names, a match hint says why, the store text is true. Pull request 2 is all green, including the website's first puzzle in a simulated iPhone's Safari. Builder.
2. **Open one web address.** After your approval and merge, the policy and today's game open on a stranger's phone without a login. Owner.
3. **Time newcomers.** Of five people who can't play chess, one at a time, without help, at least four solve the first puzzle within 180 seconds of starting. Owner.
4. **Test on a real iPhone.** All 14 boxes of `docs/QA_CHECKLIST.md` are ticked, especially vibration, VoiceOver and a backup brought back. The builder supplies a version for real iPhones; the owner signs and tests it.
5. **Have a chess player read all 30 lessons and four trials.** Of the errors they list, 0 remain. The owner finds the reader, the builder repairs.

#### What this order gives up

New lessons, your own mistakes as exercises, other languages, income and an App Store date all wait.

#### The strongest objection left standing

None of this proves that anybody learns chess. The board lights every allowed square once a piece is touched, even in trials (`src/components/ui/Board.tsx`). A tester can pass everything without knowing how a knight moves.

#### What would overturn this verdict

The first pass through the checklist on a real iPhone finds more than three faults the checks missed. Then dimensions 4 and 6 are too high, and the iPhone comes before the website.

#### First move

You read the policy and send the builder one message: approval, the maker's name, a contact for questions (both become public), yes or no to 40-point squares.

#### Not checked

I ran nothing, opened no website and saw only still pictures. I read eight of the 30 lessons. Nobody knows whether Apple accepts the upload or the name is free.

### Checked by the builder

- Every figure in the verdict was compared with the files, and all of them hold: 9 of 187 tips more than 10 points behind the best move, 1 of 187 worse than the move played, 14 boxes, three runs dropped on 30 December.
- "Only ever been built for iPhones simulated on a Mac" was right for the judged version. The repairs add a build for real iPhones, unsigned.
- The repairs of change 1 were made after the verdict and have not been judged. What they are and what holds each of them is in `sprints/06.md`, "Repairs after the council".

### Waiting for the owner

1. The privacy policy: approval, the maker's name and a contact (both become public).
2. Yes or no to board squares of 40 points on screens 320 points wide.
3. Merging pull request 2 and one public web address.
4. Five newcomers and a stopwatch.
5. A real iPhone, for vibration, VoiceOver and a backup brought back.
6. A chess player who reads all 30 lessons and four trials.
7. Whether the first public release asks for money, and what the website keeps free (`docs/store/MONEY.md`).
