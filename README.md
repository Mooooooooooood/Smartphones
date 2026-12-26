# Pawnquest — Retro Chess Quest

**Learn chess as a pixel quest.** A cozy retro pixel-art chess adventure for
mobile — an Academy, daily puzzles with Smart Review, and replayable battles
against guide bots. No accounts, no ads, and progress stays on your device. See
[`docs/PRESS.md`](docs/PRESS.md) for the press kit, the in-app `/about` page for
the landing screen, and `marketing/store/` + `public/screenshots/` for store art.

A mobile-first chess learning PWA. Original branding and UI. Built in controlled sprints.

## Status

**Sprint 29 is on the default branch. Sprint 30, a faster chess engine and a Hint
button, is finished and passes all 13 test suites, but it has not been merged.**
It has been waiting on the `claude/zealous-brahmagupta-3x7jsi` branch since 7 July 2026.
The app is not ready to release until the known issues below are fixed. Last
checked on 26 December 2026.

| Check | Default branch (Sprint 29) | Sprint 30 branch |
|---|---|---|
| Typecheck and lint | Pass | Pass |
| Production build and static export | Pass, 52 pages | Pass, 52 pages |
| Automated checks, 13 suites | All 718 pass | All 727 pass |
| Main screens at 390 and 430 px wide | No console errors, no sideways scrolling | Same |
| Longest freeze while Onyx, the strongest bot, moves | 16.4 seconds | 1.6 seconds |
| Game Review of a 30-move game | About 200 seconds | 20–26 seconds |

- Timings were measured on a server, not on a phone. The slower Sprint 30 figures
  are with the processor slowed to a quarter of its speed.
- One check in `test:bot` uses unseeded random games and fails about 1 run in 250.
- Capacitor is configured for iOS and Android, but the native projects have not
  been generated yet.

### What's in it

| Area | Today |
|---|---|
| Academy | 30 interactive lessons in 4 tiers, each tier ending in a 5-question trial |
| Puzzles | 60 puzzles rated 400–1270, Puzzle of the Day, Rated Climb, and Smart Review of missed puzzles |
| Play | 6 bots on a built-in chess engine, a practice board, and Game Review with accuracy and move quality |
| Openings | 6 repertoires with 11 lines, plus spaced-repetition review |
| Progress | XP, levels, streaks, coins, shop, achievements, avatar pieces, backup export and import |

### Known issues

These are on the default branch. Sprint 30 improves only the first one.

1. **The screen freezes while the engine thinks.** The two strongest bots, Sable
   and Onyx, block the app for 3–16 seconds a move in the opening, and one
   ordinary middlegame position took 43 seconds. Sprint 30 rewrites the search in
   `src/domain/chess/search.ts` to fix the long freezes. The engine still shares a
   thread with the screen, so freezes of up to 2 seconds remain in matches and
   Game Review.
2. **Offline covers only the screens already opened online.** After a single
   visit to Home, lessons, puzzles, matches and openings do not load without a
   connection.
3. **There are too few puzzles for the features built on them.** Puzzle of the
   Day uses only 37 of the 60 puzzles in a year and usually repeats within three
   weeks. Even a perfect player's rating stops near 1,350, so the Master (1500)
   and Grandmaster (1800) tiers cannot be reached.
4. **Home shows things that do not exist.** The Play card says "Challenge real
   players", and the daily chest shows 5 gems that are never given. The Journey
   Map also stops at the end of Tier 0.
5. **Backups are incomplete.** Openings progress, player name and avatar choices
   are not exported, and "Reset all progress" does not clear them.
6. **Maintenance is behind.** Next.js and Capacitor need security updates, and no
   checks run automatically on GitHub.
7. **The address listed on GitHub is down.** `smartphones-psi.vercel.app` returns
   a 404 error (`DEPLOYMENT_NOT_FOUND`).

### Proposed next

| Step | Goal | Done when |
|---|---|---|
| Merge Sprint 30 | Ship the faster engine that is already built | It is on the default branch and all 13 suites pass there |
| Sprint 31: Make it trustworthy | Move the engine to its own thread, then fix issues 2, 4, 5, 6 and 7 | On a mid-range phone, matches and Game Review never freeze the screen. Every screen opens offline after one visit. All checks run on each pull request. The listed address opens the app |
| Sprint 32: Test with players | 50 beginners for two weeks, with no new features until the results are in. The app promises no tracking, so results come from asking the testers | It is known how many still play on day 7. At least 8 of 50 means Sprint 33 goes ahead |
| Sprint 33: Deepen the puzzles | Import about 5,000 rated puzzles from the Lichess open database, covering 400–2000. The "original puzzles" copy would need to change | Puzzle of the Day does not repeat within a year, and every rating tier can be reached |

## Requirements
- Node.js 20.9+ and npm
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
npx tsc --noEmit
npm run lint
npm run build
npm run test:rules   # also: a11y bot pwa lessons polish content identity economy review engine ladder openings
```
Most suites finish in seconds; `test:bot` and `test:openings` take a minute or
more. For a manual pass on a phone, use [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md).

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
  components/      boards and shared UI; pixel/ holds the pixel-art kit
  lib/             device settings in localStorage: sound, theme, identity, openings progress
  app/             routes + layout + globals.css
public/            manifest, service worker (sw.js), icons, audio, screenshots
scripts/           test suites and asset generators
```

## Progression rules
- **XP curve:** cumulative XP to reach level N = `50·N·(N−1)` → 0 / 100 / 300 / 600 / 1000 …
- **XP is awarded once** per lesson, puzzle and trial (guarded in the store and persisted). Matches award XP every time.
- **Streak:** +1 on each new consecutive day with a lesson, solved puzzle or game. Skipping a day resets it unless the player holds a Streak Freeze.
- **Stars:** 3 if every answer in a lesson is right first time, otherwise 2.
- **Unlocking:** each lesson unlocks the next. Finishing a tier's lessons unlocks its trial, and passing the trial (4 of 5) opens the next tier.
- **Coins:** lesson 10, first puzzle solve 5, win 15, draw 5, trial 50, opening 40, Puzzle of the Day 20. Daily quests add 20 / 15 / 10, and the daily chest adds 25.
