# Backlog

Ranked by expected gain per effort. Gain runs from 1 to 5: how far the item moves its rubric line, 5 meaning a player or an App Store reviewer would stop there today. Effort: S = 1, M = 2, L = 3 points. The estimates are mine. An item keeps its number for life, so other files can point to it; "Sprint" is the plan, and it differs from the ranking only where items share files or depend on each other.

Rubric lines are lettered in the order of `RUBRIC.md`:

| | a | b | c | d | e | f | g |
|---|---|---|---|---|---|---|---|
| **1 Chess** | suites pass, seeded | engine off the screen's thread | no block over 200 ms | strongest bot within 3 s | 30-move review within 30 s | | |
| **2 First minutes** | lesson and puzzle in 3 min | no false promises | next step clear everywhere | | | | |
| **3 Learning** | all content verified | reasons for wrong moves | daily puzzle, 365 days | every tier reachable | new content on day 30 | | |
| **4 Delight** | five moments | characters react | one pixel-art system | Reduce Motion | | | |
| **5 Polish** | nothing clipped | 44 pt targets | minimum and 200% text | contrast | VoiceOver | not only colour | |
| **6 Reliability** | no console errors | offline | export and import | database upgrade | `npm audit` | checks on every PR | |
| **7 App Store** | iOS project and Xcode | phones and iPad | feels like an app | privacy policy | listing texts | privacy, age, accessibility answers | screenshots |

| # | Opportunity | Rubric | Gain | Effort | Gain per effort | Check that proves it | Sprint |
|---|---|---|---|---|---|---|---|
| 1 | Load the profile before anything is saved. Today, finishing an opening on a page opened directly overwrites all progress with an empty profile | 6c | 5 | S | 5.0 | `check:data`: finish an opening on a fresh page load, XP, coins and streak are kept | 2 |
| 2 | Make true or remove: "Challenge real players", gems that are never awarded, "Next world coming soon!", wrong unlock rules, web-only tips inside the iOS app | 2b | 5 | S | 5.0 | `test:honest`: no listed phrase left, every reward shown is the reward paid | 5 |
| 3 | Privacy policy: draft for approval, page in the app, no data collected | 7d | 5 | S | 5.0 | Page reachable from Settings and About; network audit shows 0 outside requests | 5 |
| 4 | Every check on every pull request | 6f | 4 | S | 4.0 | Green GitHub run on PR 2 | 1 |
| 5 | Update Next.js, Capacitor and the rest until `npm audit` is clean | 6e | 4 | S | 4.0 | `npm audit --audit-level=high` in the gate | 2 |
| 6 | Backup, reset and import cover openings progress, name, avatar and settings | 6c | 4 | S | 4.0 | `check:data`: export, reset, import, compare every key | 2 |
| 7 | Home and Profile crash and redraw once the player has a name (React error 418) | 6a | 4 | S | 4.0 | Screen audit with a named player: 0 console errors | 2 |
| 8 | Puzzle of the Day on a fixed schedule instead of a hash | 3c | 4 | S | 4.0 | `test:content`: 365 days in a row, 365 different puzzles | 3 |
| 9 | Simulated beginner, 10 minutes a day for 30 days | 3e | 4 | S | 4.0 | `test:day30`: still unseen lessons, puzzles or openings on day 30 | 3 |
| 10 | Shape as well as colour for right, wrong, last move, check and capture | 5f | 4 | S | 4.0 | Greyscale screenshots, every state still told apart | 4 |
| 11 | `docs/store/`: name, subtitle, keywords, description, reviewer notes, App Privacy, age rating, accessibility labels | 7e | 4 | S | 4.0 | `test:store`: lengths within Apple's limits, every claim linked to a check | 5 |
| 12 | Store screenshots from the current build at Apple's current sizes, iPad included | 7g | 4 | S | 4.0 | `npm run shots`: five per size, more than half show play | 6 |
| 13 | Bot checks with seeded dice that play the six real opponents | 1a | 3 | S | 3.0 | `test:bot` gives identical output five times in a row | 1 |
| 14 | Database upgrade from version 1 keeps progress | 6d | 3 | S | 3.0 | `check:data`: write a version 1 database, open the app, compare | 2 |
| 15 | Count misses: a missed opening move or puzzle comes back tomorrow, and the screen says when | 3b | 3 | S | 3.0 | `test:review`: a miss is due next day, a hit moves on | 3 |
| 16 | Reduce Motion also stops sliding pieces, the Academy map and frozen confetti | 4d | 3 | S | 3.0 | `check:ui` with Reduce Motion: no running animation | 4 |
| 17 | Bots and guides react in character during play, at most every third move, with an off switch | 4b | 3 | S | 3.0 | `test:bots`: lines for capture, check, mate and draw, never at the player's expense | 6 |
| 18 | One pixel-art system: lesson cards, the review board's library pieces, pop-ups | 4c | 3 | S | 3.0 | Screenshots; no rounded stock card left in lessons | 6 |
| 19 | Engine in a Web Worker for bot moves, hints and Game Review, with visible review progress | 1c | 5 | M | 2.5 | `check:perf`: 200 ms, 3 s, 30 s at a quarter of the speed | 1 |
| 20 | Whole app offline after one visit: precache every page, script, sound and puzzle file | 6b | 5 | M | 2.5 | `check:offline`: visit Home once, cut the network, play a lesson, a puzzle, a match and an opening | 2 |
| 21 | A reason for every wrong move, from board facts: undefended piece, mate allowed, fork, better capture missed. The same words in puzzles, lessons, hints and review | 3b | 5 | M | 2.5 | `test:reasons`: every legal wrong move in every puzzle gets a true, specific reason | 3 |
| 22 | Boards that VoiceOver and switches can play: every square a named button, moves announced | 5e | 5 | M | 2.5 | `check:voice`: finish a lesson, a puzzle and a match move by keyboard and names only | 4 |
| 23 | Welcome that ends in a first move and leads into lesson 1, then a first puzzle | 2a | 5 | M | 2.5 | `check:journey`: first launch to first solved puzzle under 3 minutes at 320 and 390 px | 5 |
| 24 | Capture, check, checkmate, level-up and streak: own animation, sound and haptic, off with Reduce Motion | 4a | 5 | M | 2.5 | `check:moments`: each event fires its three effects; frames filed as evidence | 6 |
| 25 | iOS project in the repo with current Capacitor: page routing, safe areas once, splash, native haptics, backup through the share sheet, zoom | 7c | 5 | M | 2.5 | `cap sync ios` passes; `check:shell` runs the bundle at a custom address with the network off | 6 |
| 26 | Text, buttons and board marks meet WCAG AA in both themes | 5d | 4 | M | 2.0 | `check:ui`: 0 low contrast | 4 |
| 27 | Every control at least 44 by 44 points, board as wide as the phone | 5b | 4 | M | 2.0 | `check:ui`: 0 small tap targets | 4 |
| 28 | Pop-ups that hold focus, screens with their own titles, switches that say on or off | 5e | 4 | M | 2.0 | axe: 0 findings; focus check on every pop-up | 4 |
| 29 | Zoom allowed, and lesson, hint and feedback text follows the system text size to 200% | 5c | 4 | M | 2.0 | `check:ui` at 200%: nothing clipped or overlapping | 4 |
| 30 | A clear next step on every screen, and plain words at the end of a match (why a stalemate is a draw) | 2c | 4 | M | 2.0 | The Outsider names the next step from screenshots alone | 5 |
| 31 | Ask before Leave and Resign, and offer to resume a match after a reload | 2a | 4 | M | 2.0 | `test:match`: reload mid-match, resume the same position | 5 |
| 32 | Build and run on the smallest and largest iPhone and an iPad, network off | 7b | 4 | M | 2.0 | Simulator screenshots from a Mac | 6 |
| 33 | Correct `docs/PACKAGING.md`: Xcode 26, Node 22, Swift packages, no service worker inside the app | 7a | 2 | S | 2.0 | Every command in it was run, or is marked for the Mac | 6 |
| 34 | Matches won with hints don't raise the rating | 3d | 2 | S | 2.0 | `test:match`: hinted win pays XP, rating stays | 5 |
| 35 | About 5,000 rated puzzles from 400 to 2000 out of Lichess's public-domain file, with multi-move answers; correct the "original puzzles" wording | 3d | 5 | L | 1.7 | `test:content`: every line legal and confirmed by the engine, count per rating band, a perfect solver reaches 1800 | 3 |
| 36 | Nothing below 11 px and layouts that hold at 320, 390, 430 and iPad width, with the lower third of Play in use | 5a | 5 | L | 1.7 | `check:ui`: 0 small, cut-off or overlapping text, 0 sideways scroll | 4 |
| 37 | Game Review leads to the three moments that mattered and says the score in words | 3b | 3 | M | 1.5 | `test:review` picks the largest swings; screenshots | later |
| 38 | More board tasks per lesson: today 29 of 30 lessons have one | 3e | 3 | L | 1.0 | `test:lessons`: at least three board tasks in every lesson | later |
| 39 | Delete the nine component files nothing uses | 4c | 1 | S | 1.0 | Build and gate pass without them | 4 |

## Where the known issues went

README issues 1 to 7 are items 19; 20; 35, 8 and 9; 2; 6; 5 and 4; and, for the dead web address, 3 (a public address is needed for the policy anyway).

Sources: `REFERENCES.md`, `BASELINE.md`, the screen audit (`npm run check:ui`) and a read-only sweep of the code on 29 December 2026.
