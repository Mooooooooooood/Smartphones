# The builder's 105 faults of round 1, and what became of them

The full text of each stands in `01-new/wrong-content-and-copy.txt`, in the same order. Checked again one by one on 30 December 2026, by reading the code and searching for the old words; seven were still there and were repaired that day (34, 35, 48 for skips, 59, 76, 98, 104). The review of Sprint 6 then found that five entries promised more than was true (5, 24, 32, 46, 105) and that the checks named for 17 and 98 looked past the fault. All seven are repaired, each with a check that failed before. **104 are repaired. One waits for the owner: a contact address (7).** "Gone" means that the thing itself was removed. The last column names the check that fails when it comes back. "Seen" means that no check holds it, only the code and the pictures.

## The 13 that blocked a release

| # | Was wrong | Now | Held by |
|---|---|---|---|
| 1 | "Challenge real players" | gone | `test:store` |
| 2 | The daily chest showed gems nobody got | shows its 25 coins | `test:store` (no gems) |
| 3 | "Next world coming soon!" | a passed trial leads into the next world | `test:store`, `check:journey` |
| 4 | "Open in Safari" inside the iPhone app | only on the web | `check:data` (as the app) |
| 5 | "Backup saved", but the iPhone app cancelled it | opens the share sheet, then asks the player to look whether the file has arrived | `check:data`, on the iPhone `PlayTests.swift` |
| 6 | Store pictures with false texts | taken from the running app, in five sizes | `test:store` |
| 7 | No privacy policy, no contact | the policy is in the app. **The contact waits for the owner** | `test:store` prints it |
| 8 | An opening wiped the saved progress | every store waits until it has read what is saved | `check:data` |
| 9 | Three impossible positions | gone | `test:puzzles` |
| 10 | A puzzle taught a losing move | gone | `check:answers` |
| 11 | A lesson praised a move that allows mate | new position | `check:answers` |
| 12 | A trial refused a right answer | trials are tasks on the board | `test:lessons`, `test:drills` |
| 13 | "How pieces move" showed only the knight | all six move, on the board | `test:lessons` |

## The 62 a player would notice

| # | Was wrong | Now | Held by |
|---|---|---|---|
| 14, 15 | A gem and a star counter that meant nothing | gone | `test:store` (gems); seen |
| 16 | A typeface whose 5 looked like S | another typeface, and plain letters to choose | seen |
| 17 | Every locked world named the same trial | the next world names the trial that opens it, those further away say how many lead there | `check:journey`, all three worlds |
| 18 | "Fresh every day", but it came back after 4 days | 400 days without a repeat | `test:puzzles` |
| 19 | A schedule that didn't exist | 1, 3, 7, 21, 60 days, for every miss | `test:review`, `check:journey` |
| 20 | "Works offline", but only the pages seen | every page after one visit | `check:offline` |
| 21 | Reset and export left half of it out | all tables and settings | `check:data` |
| 22 | Vibration did nothing on iPhones | Apple's own, through the plugin | `check:moments`; nobody has felt it |
| 23, 24 | Quests ticked for one move, not for a replayed lesson | real matches, any lesson, played again too | `check:board`, `test:economy` |
| 25 | A map of stages that didn't exist | the Academy's own map | seen |
| 26 | "Puzzles to master" that weren't due | only what is due | `check:journey` |
| 27 | Two ratings with one name | "puzzle strength", "match strength" | seen |
| 28 | A lost streak still shown | runs follow the calendar | `test:economy` |
| 29, 31 | XP beside a coin, a daily title over 60 puzzles | gone | seen |
| 30, 32 | XP promised twice, a rating lost in silence | a replay speaks of no XP, the note after a puzzle says what a wrong first try has cost | `check:journey` |
| 33 | Tiers nobody could reach | puzzles up to 2000 | `test:ladder` |
| 34 | Strengths of the rivals typed in by hand | measured in 1,080 games and made even: `../evidence/06/strength.txt`. Against people nobody has measured them | `npm run strength`, by hand |
| 35 | Rivals who promise a style and play alike | the rook, the knight and the bishop have a rival who prefers them | `test:bot` |
| 36 | A blunder called "calm" | what it cost, and what was better | `test:engine`, `test:reasons` |
| 37, 38, 39, 40, 41 | Five lessons with false sentences | rewritten | `check:answers`, `test:lessons`; no chess player has read them |
| 42, 43, 44, 45 | Right answers refused, puzzles from random games, one text for 26, doubles | 8,095 puzzles, each with one answer | `check:answers`, `test:puzzles` |
| 46 | Earned badges locked again | what was earned stays earned | `test:economy`, `test:content`, `check:journey` |
| 47, 48 | Locked things that said nothing | they say what opens them | `check:journey` |
| 49, 50 | Hints that ran out or vanished | free help after two misses, hints stay | `check:journey` |
| 51 | Lists without an end | sets of ten with a result | `check:journey` |
| 52 | Explanations that closed themselves | nothing closes by itself | seen |
| 53, 74 | An opening trainer that only said no | shows each line, then asks, and explains | `check:journey`, `test:openings` |
| 54, 55 | No word that the trial is open, stars that never grew | the next step is always the gold button, stars are gone | `test:content`; seen |
| 56, 57, 58 | Lessons and matches lost by leaving | both go on. A trial or an opening line left in the middle starts again | `check:journey` |
| 59 | Only the last matches could be opened | all of them | `check:journey` |
| 60 | "Match ended draw" | the reason in one sentence | seen |
| 61, 62 | Dead ends after a trial and a match | each leads on | `check:journey` |
| 63 | The framework's white error page | our own | `check:ui` (`error`) |
| 64, 65, 66, 67, 68 | Five windows, a lesson about square names, no puzzle after it, a first puzzle too hard | one window, how pieces move, straight to an easy puzzle | `check:journey` |
| 69 | A daily puzzle for the wrong level | an easy and a harder one | `test:puzzles` |
| 70, 71, 72, 73 | "Not quite, try again" everywhere | one true sentence for each wrong move | `test:reasons`, `test:lessons` |
| 75 | A forbidden move said nothing | the board names the piece that forbids it | `check:board` |

## The 30 small ones

| # | Was wrong | Now |
|---|---|---|
| 76 | No licences | every licence that ships, core-js included (`test:store`) |
| 77 to 81, 83 to 86, 88, 97, 99, 100 | Small untrue or idle words on screens that no longer exist | gone |
| 82, 94 | "Branching lines" that weren't, random replies | eleven lines, the unseen one comes next (`check:journey`) |
| 87 | Always a queen | a choice of four pieces (`check:board`) |
| 89 to 93 | Wrong terms and a question without a board | rewritten, every question has its board (`test:lessons`) |
| 95, 96 | Every line counted as perfect, a bar that ended early | a slip brings it back tomorrow, the bar ends with the line (`check:journey`) |
| 98 | A title that couldn't be taken off, prices without a word | "Your rank", "80 coins to go" (`check:journey`) |
| 101 | A freeze that covered a month | gone, two days off are free (`test:economy`) |
| 102 | Failed saving in silence | a notice, and it is tried again (`check:data`) |
| 103 | "Engine-free" in the press text | rewritten |
| 104 | "Grandmaster" after eight lessons | "Sovereign"; no tier or hero carries a title that chess awards (`test:ladder`, `test:economy`) |
| 105 | Words over words in store pictures | new pictures, and a check that finds words over words, words that touch and a crown in front of words (`check:ui`) |
