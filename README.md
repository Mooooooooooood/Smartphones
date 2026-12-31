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

| Measured on 31 December 2026, on this branch | Result | Default branch, 26 December |
|---|---|---|
| Types, lint, both builds, 22 suites, security audit | Pass, and run on every pull request | 13 suites passed, run by hand only |
| Text too small, too pale, cut off or hard to tap | 0 findings on 115 screens and states at eleven sizes, also with text at 200 % and with plain letters | 8,281 on 41 screens (counted on 29 December) |
| Puzzles and taught moves where a strong engine knows a better one | 0 of 9,053, checked on every pull request | At least 14 of 60 puzzles refused an equal or better move |
| Days until the Puzzle of the Day repeats | 400 | 19 (median) |
| Longest freeze while the strongest bot moves | 0.11 s in 24 moves, with the processor slowed to a quarter | 16.4 s at full speed |
| Game Review of a 30-move game | 11 s, slowed to a quarter | About 200 s at full speed |
| Offline after one visit to Home | Every page, lesson, puzzle, match and opening | Only screens already opened online |
| Export, reset, import | Restores everything | Lost openings progress, name and avatar |
| From the first start to a first solved puzzle | About 2 minutes 40, estimated from words, taps and moves | No way from the first lesson to a puzzle |
| On an iPhone and iPad | Builds with Xcode 27 on every pull request. In the Simulator the first visit passes on the smallest, the largest and the folding iPhone and on the 13-inch iPad; a lesson, a puzzle and a match also without any network on the first two | Not tried |

### What's in it

| Area | Today |
|---|---|
| Academy | 30 lessons in 4 worlds. Each ends in a small game with new tasks every time, and stands on the map as a building that grows when the skill still holds after days and weeks. Each world ends in a trial of ten tasks on the board |
| Puzzles | 8,095 puzzles rated 100 to 2000: 1,200 easy ones made for the first weeks, most others from Lichess's open collection. Sets of ten at the player's level, a Puzzle of the Day from a calendar of its own, and missed ones that come back after 1, 3, 7, 21 and 60 days |
| Reasons | Every wrong move is answered with one sentence, and with the opponent's reply on the board when it loses something |
| Play | 6 rivals on a built-in chess engine, each 300 to 550 points stronger than the one before and three of them with a favourite piece, a coach who warns in matches against the three weaker ones, a practice board, and a Game Review that lets the player find the better move |
| Openings | 6 repertoires with 11 lines, played along the lights, then from memory, then again days later |
| Progress | XP, levels, runs of days, coins, shop, achievements, hero pieces, backup export and import |
| Capsule machine | 70 prizes in seven machines of ten: friends, boards, chess sets, hero colours and things that fill seven landscapes. Only learning and first wins bring tokens for it. The odds stand on the machine, and nothing comes twice |

### Known issues

1. **The teaching is checked by machines only.** Every move, puzzle and sentence is
   tested, but no chess player has read the lessons yet.
2. **Nobody has held the app on a real iPhone.** Vibration and VoiceOver can only be
   judged there.
3. **The privacy policy and the store texts are drafts** in [`docs/store/`](docs/store/).
   They need the owner's approval, a contact and a public address.
4. **The address listed on GitHub is down.** `smartphones-psi.vercel.app` returned
   a 404 error (`DEPLOYMENT_NOT_FOUND`) on 30 December.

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

For the iPhone and iPad app, follow [`docs/PACKAGING.md`](docs/PACKAGING.md).

## Checks
```bash
node scripts/gate.mjs                     # types, lint, both builds, security audit, every test:* suite
npm run build:static && npm run build     # the browser checks below need both builds, in this order
npm run check:ui                          # 115 screens and states at eleven sizes: text, tap targets, contrast, overlaps
npm run check:text                        # the same with the phone's text size at 150 and 200 %
npm run check:plain                       # the same with the plain letters from the settings, at 100 and 200 %
npm run check:between                     # the same at the phone's text sizes in between
npm run check:moments                     # capture, check, checkmate, level, streak: picture, sound, vibration
npm run check:data                        # saved progress, backups, old databases
npm run check:journey                     # days with the game: misses that come back, buildings that grow, a trial, a match
npm run check:offline                     # the whole app without a network after one visit
npm run check:board                       # touch, mouse and keyboard on the board
npm run check:voice                       # lessons, a puzzle and a whole match by names alone, the way a screen reader finds them
npm run check:perf                        # timings with the processor slowed to a quarter; run it alone
npm run check:answers                     # Stockfish 16 looks at every puzzle and every move the app teaches
npm run check:advice                      # and at the advice the Game Review gives after 48 games
npm run check:reasons                     # is the sentence after every possible wrong move true? (ten minutes)
npm run check:iphone                      # on a Mac with Xcode 27: the app on four devices in the Simulator, the website in Safari
```
Most take about a minute, and GitHub runs all of them on every pull request. By hand, after a change
in the engine or the rivals: `npm run strength` measures how strong they are (half an hour). The browser
checks need Chromium once: `npx playwright install chromium`. For a manual pass on a phone, use
[`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md).

## Architecture
```
src/
  domain/          game logic, mostly pure functions
    chess/         rules over chess.js, engine search and evaluation, bots, replay, analysis
    progression/   XP levels, ratings, ranks, days played, capsules
    academy/       lesson, trial and tier unlocking
    puzzles/       why a move is right or wrong, in one sentence
    training/      tasks on a board, daily quests, Puzzle of the Day, rating ladder, spaced repetition
  content/         lessons, trials, puzzles, openings, opponents, shop, capsules, achievements
  data/            db.ts (Dexie v7) + repositories + backup
  state/           gameStore, profileStore (Zustand)
  features/        screens: home, academy, puzzles, play, openings, capsules, profile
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
- **A run of days:** +1 on each day with a lesson, a solved puzzle or a match. Up to two days off in a row cost nothing, after more the run starts again. Days played in all and the longest run never go away, and 3, 7, 14, 30, 50, 75, 100 and 150 days played bring gifts of 30 to 350 coins.
- **Buildings:** a finished lesson is a camp, its small game won makes it a hut, reviews after 1 and 3 days a house, after 7 and 21 more days a tower. A miss brings the review back tomorrow, but no building ever falls.
- **Puzzle rating:** only the first try at a puzzle counts, and nobody climbs with a hint. A match with help doesn't raise the strength either.
- **Unlocking:** a world's lessons can be taken in any order, and its trial is open from the start. Passing the trial (8 of 10) opens the next world. Lessons left out stay open.
- **Coins:** lesson 10, puzzle solved for the first time 5 (ten a day), win 15, draw 10, loss 5 (two matches a day; one given up within ten moves is none), trial 50, opening 40, Puzzle of the Day 20, badge 30. Daily quests add 20 / 15 / 10, and the daily chest adds 25.
- **Tokens:** one for each finished lesson, each skill that still holds after a week, each trial and the first win over each rival: 70 in all, as many as there are capsules. They can't be bought, not even with coins, and nothing expires.
