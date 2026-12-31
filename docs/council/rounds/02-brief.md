# Council round 2: the brief

**Question.** Is Pawnquest 10/10 on each dimension, and is it ready to submit to the App Store?

**What is judged.** Commit `f5c8fc1` of 31 December 2026, after six sprints. Pawnquest is a retro pixel-art game that teaches chess: academy lessons, trials, puzzles, openings, matches against six computer rivals, a game review, and a capsule machine paid with learning. It runs as a website and as an iPhone and iPad app through Capacitor, saves on the device only and has no accounts, ads, purchases or tracking. Nobody but the owner and the builder is known to have played it.

**What the owner asked for.** The brief in `BRIEF.md`. Later also, four times in the same words: graphics that amaze, everything in its right place, movement and icons that please, a game "that teaches me to be a pro and for fun too", an academy that is fun, educational and rewarding, a capsule machine ("gacha"), ways to earn money once it is an app, and rewards that are hard to put down. The builder has answered: prizes by chance, but only for learning and never for money; "Learning: strong club player, yes. Pro, no."

## What to read

| File | What it is |
|---|---|
| `docs/council/RUBRIC.md` | The only yardstick |
| `docs/council/evidence/06/SUMMARY.md` | Sprint 6: the iPhone app, licences, store pictures, and every number of the present version. 19 pictures beside it; `all-01` to `all-10` show all 114 screens and states, `simulator-iphones` and `simulator-ipad` the app in Apple's Simulator |
| `docs/council/evidence/05/SUMMARY.md` | Sprint 5: first minutes, privacy and store texts, rewards, names for VoiceOver |
| `docs/council/evidence/04/SUMMARY.md` | Sprint 4: lessons, trials, puzzles, reasons, skills that come back |
| `docs/council/evidence/01` to `03` | The first three sprints, judged in round 1. Their pictures show older versions |
| `docs/council/rounds/02-faults.md` | The builder's list of 105 faults of round 1, and what became of each |
| `docs/council/COUNCIL_LOG.md` | The verdict of round 1 |
| `docs/council/REFERENCES.md` | What the best chess and pixel games do, and Apple's rules |
| `docs/store/` | Store texts, reviewer notes, answers for Apple's forms, the privacy policy's draft, a page on money, the store pictures |
| `docs/council/PROGRESS.md`, `BACKLOG.md` | What was done, and what is planned. Plans are not evidence |

## Open issues, as the builder lists them

The list may be incomplete.

1. **The iPhone app has been seen in Apple's Simulator only,** on GitHub's Macs. The judged version passed the first visit on the smallest and the largest iPhone, the folding one (closed) and the 13-inch iPad, and lesson, puzzle and match with every web address refused on the first two (`evidence/06/github.txt`). The opened display of the folding iPhone was never seen. The file picker opened but had no files to show, so nobody has picked a backup in it.
2. **Nobody has timed a newcomer.** First start to first solved puzzle is estimated from words, taps and moves: about 156 seconds.
3. **No chess player has read the lessons.** Programs checked every move, puzzle and rule-like sentence; they can't judge whether a lesson teaches well.
4. **Nobody has held it.** Vibration, the silent switch and VoiceOver were never tried on a real iPhone. The stand-ins: the app's calls to the phone's motor, and a listener that plays by names alone.
5. **Squares of the board are 40 points wide on a screen of 320 points.** Eight can't be wider there. iPhones that run iOS 16 are at least 375 points wide, unless their owner chose the zoomed display. The owner has been asked for a ruling and has not answered.
6. **The privacy policy is a draft** without the maker's name and an address for questions. The app shows it, and anybody can read it without a login in the public repository (`docs/store/PRIVACY.md` on GitHub). The owner has not approved the wording or named a public address. `smartphones-psi.vercel.app`, the only address the repository lists, answers with an error.
7. **The rivals' strengths** are measured between computers only. Nobody knows how they feel to people.
8. **The 1,200 easy puzzles have ratings from a formula,** not from players. The beginners who "solve 58 to 99 %" are simulated.
9. A trial or an opening line that is left in the middle starts again.
10. A finished match doesn't store whether help was used.
11. A database that never answers leaves a loading picture. Safari may delete a website's progress after seven days without a visit. iOS may empty the installed app's web storage when space runs out; the app keeps a copy of its own outside and brought it back in the Simulator.
12. On a phone ten times slower than the test machine, 10 of 60 verdicts of a Game Review differ from those on a fast one. At seven times slower none does. In a sample of 187 stops, 5 % of the review's advice was more than 10 points of winning chance behind Stockfish's best move, and one piece of advice was worse than the move played (`evidence/06/advice.txt`).
13. Not built: purchases, reminders, Android, the player's own mistakes as exercises, worlds beyond the first four. A quick player has finished all 30 lessons after 12 days; puzzles last longer.
14. In some pictures a white frame stands around the main button of a window. It is the frame for keyboards. On a phone it goes with the first tap, so a player sees it only when the app starts straight into such a window (backlog 73).
15. No tester has played it. Dimension 8 needs evidence that only the owner can supply.

## Facts that bind the decision

- The owner submits, not the builder. Submitting, buying, signing and anything with an Apple account is outside the builder's reach.
- With this round the run's six sprints and two council rounds are used. What fails goes to the top of the backlog for the next run.
- "If two council rounds in a row fail to raise the lowest score, stop and report what is blocking." The lowest score of round 1 was 1, for App Store readiness.
