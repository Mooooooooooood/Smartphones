# Pawnquest

**Learn chess as a pixel quest.** A pixel-art chess adventure for phones and iPad: lessons on a
real board, puzzles at your level and six computer rivals. No accounts, no ads, and progress stays
on the device.

![Home, a match, a puzzle and the Academy](docs/pawnquest.png)

The look and its rules are in [`docs/ART_DIRECTION.md`](docs/ART_DIRECTION.md), the press text in
[`docs/PRESS.md`](docs/PRESS.md).

## Status

**Not ready to release yet.** Work towards the App Store runs on the
`claude/council-loop` branch ([pull request 2](https://github.com/Mooooooooooood/Smartphones/pull/2)),
one theme per sprint, judged against a fixed rubric.
[`docs/council/PROGRESS.md`](docs/council/PROGRESS.md) says where it stands and what comes next.
The branch includes Sprint 30 (faster engine, Hint button), which was finished in July but never merged.

| Measured on 30 December 2026, on this branch | Result | Default branch, 26 December |
|---|---|---|
| Types, lint, both builds, 16 suites, security audit | Pass, and run on every pull request | 13 suites passed, run by hand only |
| Text too small, too pale, cut off or hard to tap | 0 findings on 72 screens, also with text at 200 % | 8,281 on 41 screens (counted on 29 December) |
| Longest freeze while the strongest bot moves | Under 0.1 s with the processor slowed to a quarter | 16.4 s at full speed |
| Game Review of a 30-move game | 11 s, slowed to a quarter | About 200 s at full speed |
| Offline after one visit to Home | Every page, lesson, puzzle, match and opening | Only screens already opened online |
| Export, reset, import | Restores everything | Lost openings progress, name and avatar |
| On an iPhone | Not tried yet | Not tried |

### What's in it

| Area | Today |
|---|---|
| Academy | 30 interactive lessons in 4 tiers, each tier ending in a 5-question trial |
| Puzzles | 60 puzzles rated 400–1270, Puzzle of the Day, Rated Climb, and Smart Review of missed puzzles |
| Play | 6 bots on a built-in chess engine, a practice board, and Game Review with accuracy and move quality |
| Openings | 6 repertoires with 11 lines, plus spaced-repetition review |
| Progress | XP, levels, streaks, coins, shop, achievements, avatar pieces, backup export and import |

### Known issues

1. **There are too few puzzles for the features built on them.** Puzzle of the
   Day usually repeats within three weeks, and even a perfect player's rating
   stops near 1,350, so the Master (1500) and Grandmaster (1800) tiers cannot be
   reached.
2. **Some of the teaching is wrong or thin.** A strong engine disagrees with a few
   puzzles and lessons, and a wrong move in a puzzle gets no reason yet.
3. **VoiceOver works on the board, but not yet in the whole app.** Screens have no
   titles of their own, and a lesson's board loses its place after a right answer.
4. **There is no privacy policy, and no iOS project yet.**
5. **The address listed on GitHub is down.** `smartphones-psi.vercel.app` returned
   a 404 error (`DEPLOYMENT_NOT_FOUND`) on 26 December.

[`docs/council/BACKLOG.md`](docs/council/BACKLOG.md) has the full, ranked list.

## Requirements
- Node.js 24 and npm (the website alone builds from 20.9; Capacitor's tool needs 24)
- Network access during `npm run dev` / `npm run build` (fonts are fetched once via `next/font/google`)

## Install & run
```bash
npm install
npm run dev          # → http://localhost:3000
# production:
npm run build
npm start
```

To package the app for iOS or Android, follow [`docs/PACKAGING.md`](docs/PACKAGING.md).

## Checks
```bash
node scripts/gate.mjs                     # types, lint, both builds, security audit, every test:* suite
npm run build:static && npm run build     # the browser checks below need both builds, in this order
npm run check:ui                          # 72 screens and states at seven sizes: text, tap targets, contrast, overlaps
npm run check:text                        # the same with the phone's text size at 150 and 200 %
npm run check:moments                     # capture, check, checkmate, level, streak: picture, sound, vibration
npm run check:data                        # saved progress, backups, old databases
npm run check:offline                     # the whole app without a network after one visit
npm run check:board                       # touch, mouse and keyboard on the board
npm run check:perf                        # timings with the processor slowed to a quarter; run it alone
```
Each takes about a minute or less, and GitHub runs all of them on every pull request. The browser
checks need Chromium once: `npx playwright install chromium`. For a manual pass on a phone, use
[`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md).

## Architecture
```
src/
  domain/          game logic, mostly pure functions
    chess/         rules over chess.js, engine search and evaluation, bots, replay, analysis
    progression/   XP levels, ratings, ranks, streaks
    academy/       lesson, trial and tier unlocking
    puzzles/       answer checking and tactic detection
    training/      daily quests, Puzzle of the Day, rating ladder, spaced repetition
  content/         lessons, trials, puzzles, openings, opponents, shop, achievements
  data/            db.ts (Dexie v7) + repositories + backup
  state/           gameStore, profileStore, puzzleStore (Zustand)
  features/        screens: home, academy, puzzles, play, openings, profile
  components/      ui/ holds the board, the screens' frame, sprites and controls
  art/             the painted pictures, written by scripts/art (`npm run art`)
  lib/             device settings in localStorage: sound, theme, identity, openings progress
  app/             routes + layout + globals.css; sw.js/ builds the service worker
public/            manifest, icons, audio, screenshots
scripts/           test suites; art/ paints every picture of the game
```

## Progression rules
- **XP curve:** cumulative XP to reach level N = `50·N·(N−1)` → 0 / 100 / 300 / 600 / 1000 …
- **XP is awarded once** per lesson, puzzle and trial (guarded in the store and persisted). Matches award XP every time.
- **Streak:** +1 on each new consecutive day with a lesson, solved puzzle or game. Skipping a day resets it unless the player holds a Streak Freeze.
- **Stars:** 3 if every answer in a lesson is right first time, otherwise 2.
- **Unlocking:** each lesson unlocks the next. Finishing a tier's lessons unlocks its trial, and passing the trial (4 of 5) opens the next tier.
- **Coins:** lesson 10, first puzzle solve 5, win 15, draw 5, trial 50, opening 40, Puzzle of the Day 20. Daily quests add 20 / 15 / 10, and the daily chest adds 25.
