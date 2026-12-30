# Pawnquest: press kit

**One line.** Learn chess as a pixel quest: lessons, puzzles, openings and six rivals, on your phone and without a network.

**In short.** An Academy starts from how the pieces move. Puzzles adapt to the player, and every wrong move gets one plain
sentence that says why. What was missed comes back the next day, then after 3, 7, 21 and 60 days. Six rivals wait for a match,
which can be looked through move by move afterwards. Progress stays on the device.

| | |
|---|---|
| Lessons | 30 in four worlds, each world closed by a trial |
| Puzzles | more than 8,000, rated 100 to 2000, and one for every day of the year |
| Openings | six, first shown, then played from memory |
| Rivals | six. In games between computers each is 300 to 550 points stronger than the one before, and the strongest holds its own against Stockfish set to 1800. Nobody has measured them against people |
| Accounts, ads, tracking | none |

**Where things come from.** Pixel art, texts and code are made for Pawnquest. Most puzzles come from real games, out of the
open puzzle collection of lichess.org (public domain); a chess engine confirmed every one of them. The typeface is Jersey
(SIL Open Font License).

**Pictures.** App icon `public/icon-512.png`, share picture (1200×630) `public/og-image.png`: `npm run art` paints both.
Screens of the app `public/screenshots/*.png`, renewed with `npm run shots`.

**Technology.** Next.js, React, TypeScript, Tailwind, Zustand, IndexedDB through Dexie, chess.js, Capacitor for iPhone and
iPad. No server.
