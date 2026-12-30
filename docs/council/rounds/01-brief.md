# Council round 1: the brief

**Question.** Is Pawnquest 10/10 on each dimension, and is it ready to submit to the App Store?

**What is judged.** Commit `cb376e3` of 30 December 2026, after three sprints. Pawnquest is a retro pixel-art game that teaches chess: academy lessons, trials, puzzles, openings, matches against six computer rivals, a game review. It runs as a website, saves on the device only and has no accounts, ads, purchases or tracking. It is meant to become an iPhone app through Capacitor. How many people play it is not known.

**What the owner asked for.** The brief in `BRIEF.md`. Later also: graphics that amaze, everything in its right place, movement and icons that please, an academy that is fun and leads to mastery, rewards that draw the player back, and a capsule machine.

## What to read

| File | What it is |
|---|---|
| `docs/council/RUBRIC.md` | The only yardstick |
| `docs/council/evidence/01/SUMMARY.md` | Sprint 1: the chess engine off the screen's thread, checks on every pull request |
| `docs/council/evidence/02/SUMMARY.md` | Sprint 2: saved progress, offline use, security updates |
| `docs/council/evidence/03/SUMMARY.md` | Sprint 3: the new look. 20 pictures lie beside it, each with a screen at 320, 390, 430, iPad 820 and iPad 1180 |
| `docs/council/REFERENCES.md` | What the best chess and pixel games do, and Apple's rules |
| `docs/council/PROGRESS.md`, `BACKLOG.md`, `sprints/04.md` | What was done, and what is planned. Plans are not evidence |

The pictures in `evidence/01` and `evidence/02` show the old look. Only those in `evidence/03` show the state judged.

## Open issues, as the builder lists them

The list may be incomplete.

1. Every timing was taken on a slowed desktop processor. The filed run of the current build covers five moves of one match and one review.
2. Nobody has timed a new player from first launch to the first solved puzzle.
3. Some chess content is wrong: a lesson whose move loses, trials and puzzles that refuse a right answer, a question about a position that isn't shown. No second engine has checked the whole of it.
4. A wrong move in a puzzle is answered with "There is something stronger here".
5. There are 60 puzzles. The Puzzle of the Day comes back after 19 days (median). A perfect solver ends at a rating of 1356, and the top tier starts at 1800.
6. Vibration uses a browser function. The web view on iPhones doesn't have it.
7. VoiceOver itself has not been used. After a right answer in a lesson the keyboard loses its place, and screens have no titles of their own.
8. On a phone of 320 points a square of the board is 40 points wide.
9. Nothing has run on an iPhone, in the iOS Simulator or in Safari. No iOS project exists, because no Mac has been available.
10. There is no privacy policy, no `docs/store/` folder and no store screenshot of the new look.
11. No tester has played it. Dimension 8 needs evidence that only the owner can supply.

## Facts that bind the decision

- The owner submits, not the builder. Submitting, buying, signing and anything with an Apple account is outside the builder's reach.
- This run allows at most six sprints and two council rounds. Three sprints and this round are used.
- The order planned next: Sprint 4 learning, Sprint 5 rewards, first minutes, privacy and store texts, Sprint 6 the iPhone app.
