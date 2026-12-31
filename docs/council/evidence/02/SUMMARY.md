# Sprint 2 evidence: progress is never lost, and the whole app works offline

Contract: `docs/council/sprints/02.md`. Measured on 29 December 2026 on the cloud machine, after the fixes of the quick review. "Before" is version `be16a16`, tested with the checks of the first round (35 for data, 25 for offline use; both files are shorter than the "after" files because the checks grew since). GitHub runs the same checks on every push (`github.txt`).

| Claim | Before | After | File |
|---|---|---|---|
| No screen, opened directly, can wipe or shrink saved progress | 11 of 35 checks failed: finishing an opening from its own address set XP, streak, ratings, coins and purchases back to the start | 61 of 61 pass | `data-before.txt`, `data-after.txt` |
| If the stored profile can't be read, nothing is written over it, and the player is told what to do | overwritten, no message | nothing written, message shown, repaired by the next good read | same, `unsaved.jpg` |
| A save that fails is tried again with the next one | lost | stored with the next save | `data-after.txt` |
| Two tabs open at once | the second one overwrote what the first had earned | each action starts from what is stored | `data-after.txt` |
| Export, reset, import restores every table and all 20 settings | openings progress, name and avatar lost | identical | `data-after.txt` |
| Reset leaves nothing of the player behind | name and openings stayed | same as a first launch, plus sound, haptics and theme | same |
| Broken, foreign and newer backup files are refused and change nothing; the oldest kind of backup still imports | first part passed already | 6 kinds refused, old kind restored | same |
| Databases of versions 1 to 6 open in today's app with every row | passed already, now checked on every push | all six, and the next reward adds to the old progress | same |
| The website works offline after one visit to Home | 13 files kept; lesson, puzzle, match, review and opening all failed | 106 files, 4.5 MB kept; all of them work; all 49 pages read as they do online | `offline-before.txt`, `offline-after.txt` |
| The same for the exported app, served as plain files | failed the same way | passes the same way | same |
| A phone with signal but no internet does not hang | board not shown after 6 s | shown within 6 s | same |
| A new release takes over as soon as it is complete; an open tab keeps its own files and can finish its match; a release that can't be fetched whole is refused | the new release arrived with the next page, but nothing was kept for playing offline | all pass, 6 runs in a row | same |
| Known security holes (`npm audit`) | 24: 5 critical, 9 high, 10 moderate | 0, development tools included | `npm-audit.txt` |
| No console errors, now with a player who has a name | React error 418 on Home and Profile | 0 over 41 screens at four sizes, plus 390 px at night | `ui-audit.txt` |
| Full gate, now with the security audit | 18 of 18 | 19 of 19 | `gate.txt` |

Two rows have no "before" file: the backup row and React error 418 were seen by hand in Sprint 2 and only their "after" is on file.

## Found and fixed on the way

- **Lost taps.** A quick player's tap on the square where a piece was still sliding did nothing. `npm run check:board` tries it with real touches (`board.txt`); it failed first.
- **The quest "Play a Match"** was paid after one move on the practice board. It now counts finished matches only.
- **The slowest review** took 29.4 of the allowed 30 seconds. The search now needs far fewer board moves: 441,445 for the review that `test:engine` counts, with a limit of 600,000, and the 30-move review takes 13 seconds (`../01/perf-after.txt`). When it was changed, best moves and scores were compared with the old search on 60 game positions and 60 puzzles and none differed; that comparison was run once and is not on file.
- **After the quick review:** an update could be missed while an old tab stayed open, a failed save was forgotten, two tabs could overwrite each other, the oldest backups were refused, and the iPhone app would have said "Backup saved" without saving. All five are fixed; `data-after.txt` and `offline-after.txt` hold a check for each.
- **GitHub's first run of the offline check failed once.** The fault was in the check: it looked for a match before it was saved. Fixed and explained in `4f4f295`.

## Screens changed

`offline.jpg`, `not-found.jpg`, `error.jpg` (new, in the game's style), `unsaved.jpg` (new warning line), `settings.jpg` (backup), `home.jpg`, `profile.jpg` (stored name). Each shows 320, 390, 430 and iPad 820 px. They still have small text, a cut-off tab bar at 320 px and a narrow column on iPad (Sprint 3). `ui-audit.txt` lists 8,281 such problems: 7,819 on the 39 screens counted before (7,838 then), and 462 on the two screens added now.

## Not proven here

- Playing with the network off on an iPhone: needs the iOS project (Sprint 6, "pending on the Mac"). Until then rubric line 6b is half open.
- The browser used is Chromium. Safari's offline storage was not tested; Safari may also delete a website's data after seven days without a visit, unless the app was added to the Home Screen.
- How the iPhone app keeps its data: nothing ran on iOS. The share sheet was tested with a stand-in.
- Updates and a dead network were tested on the exported app only, not on the website build.
