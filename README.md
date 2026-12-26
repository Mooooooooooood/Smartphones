# Pawnquest — Retro Chess Quest

**Learn chess as a pixel quest.** A cozy retro pixel-art chess adventure for
mobile — an Academy, daily puzzles with Smart Review, and replayable battles
against guide bots. No accounts, no ads, and progress stays on your device. See
[`docs/PRESS.md`](docs/PRESS.md) for the press kit, the in-app `/about` page for
the landing screen, and `marketing/store/` + `public/screenshots/` for store art.

A mobile-first chess learning PWA. Original branding and UI. Built in controlled sprints.

## Status

**Sprint 29 is complete, but the app is not ready to release.** The planned
features are in place; the known issues below need fixing first. Last checked on
26 December 2026, against code last changed on 28 June 2026.

| Check | Result |
|---|---|
| Typecheck and lint | Pass |
| Production build and static export | Pass, 52 pages |
| Automated checks | 718 across 13 suites, all passing. One check in `test:bot` uses unseeded random games and fails about 1 run in 250 |
| Main screens at 390 and 430 px wide | No console errors, no sideways scrolling |
| iOS and Android apps | Capacitor is configured; the native projects have not been generated yet |

### What's in it

| Area | Today |
|---|---|
| Academy | 30 interactive lessons in 4 tiers, each tier ending in a 5-question trial |
| Puzzles | 60 puzzles rated 400–1270, Puzzle of the Day, Rated Climb, and Smart Review of missed puzzles |
| Play | 6 bots on a built-in chess engine, a practice board, and Game Review with accuracy and move quality |
| Openings | 6 repertoires with 11 lines, plus spaced-repetition review |
| Progress | XP, levels, streaks, coins, shop, achievements, avatar pieces, backup export and import |

### Known issues

1. **The screen freezes while the engine thinks.** The two strongest bots, Sable
   and Onyx, block the app for 3–16 seconds a move in the opening, and one
   ordinary middlegame position took 43 seconds. Game Review needs about 200
   seconds for a 30-move game. These were measured on a server, so expect phones
   to be slower. The cause is in `src/domain/chess/search.ts`: it asks chess.js
   for full move details at every step, and its time limit does not hold once
   reached.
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

### Proposed next (not started)

| Sprint | Goal | Done when |
|---|---|---|
| 30: Make it trustworthy | Fix issues 1, 2, 4, 5 and 6 | On a mid-range phone, bots reply within 2 seconds and Game Review never freezes the screen. Every screen opens offline after one visit. All checks run on each pull request |
| 31: Deepen the puzzles | Import about 5,000 rated puzzles from the Lichess open database, covering 400–2000. The "original puzzles" copy would need to change | Puzzle of the Day does not repeat within a year, and every rating tier can be reached |
| 32: Test with players | 50 players for two weeks, with no new features until the results are in | The share still playing on day 7 is known and decides what comes next |

An engine prototype for Sprint 30 gave identical move scores to the current code
at depths 1 and 2 in four test positions. It cut the 43-second search to 1.8
seconds and the 30-move Game Review to about 10 seconds.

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
