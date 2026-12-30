# Art direction

What the game should look and feel like, and the rules that keep it that way. `src/app/globals.css`, `scripts/art/` and `src/components/ui/` follow this page. `npm run test:art`, `check:ui`, `check:text` and `check:moments` guard it.

## The idea

- **Product:** learn chess, from the first square to strong play, as a quest through painted worlds.
- **Character:** warm, brave, a little funny.
- **World:** a chess kingdom of lacquered wood and ivory under an open sky. Its people are the pieces.
- **Moments:** the painted scene behind each screen, and the five big moments of play (capture, check, checkmate, level, streak), and the capsule machine.
- **Signature:** turned chess pieces with faces. Guides, rivals and the player's own hero are all pieces that could stand on the board.

## One pixel

- One art pixel is `--px`: 2 points on phones, 3 on iPad. Sprites, frames, shadows and speech tails all use it. Two pixel sizes on one screen look cheap ([Reynolds](https://www.gamedeveloper.com/art/pixel-artist-renounces-pixel-art)).
- Six exceptions, each with a reason: on the folding iPhone, opened, letters and buttons stay as they are on a phone, while landscapes and board take 3 points for each pixel to fill the screen; while a capsule falls the camera steps closer, and the whole landscape with it, from 2 to 3 to 4; large iPads show maps and landscapes at 4 or 5 so that they fill the screen; the one big figure of a moment (level, new hero, chest, streak) is drawn at twice the size, alone on its panel; a phone of 320 points gets a board at 1.5, or it would not fit; small pictures of a piece set in the shop list are drawn at 1.
- Sprites are never scaled, turned or softened. A second size is a second drawing.
- Light comes from the upper left. Ramps go from dark to light and shift in hue on the way ([Slynyrd](https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes)). All colours live in `scripts/art/palettes.mjs`.
- Figures have a dark outline and a light edge on the lit side, so they stand out on any square and at night. Dithering is for skies only ([Pixel Parmesan](https://pixelparmesan.com/blog/dithering-for-pixel-artists)).
- Everything is painted by scripts, with `npm run art`. Shapes are modelled as solids, drawn very small and lit in steps, the way [Dead Cells](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-) was made. No outside art is used. All pictures together stay under 1 MB.

## Pieces and board

- Height order pawn, rook, knight, bishop, queen, king, with a different top for each, as in a [tournament set](https://handbook.fide.com/chapter/ChessEquipmentWithoutElectronicComponenets032026).
- Every set on every board reaches 3:1 against both squares, and so do the two sides against each other. Where a dark piece rises above its own square it has a thin rim of light, so that a queen in front of a king stays a queen.
- Every mark (last move, target, capture, check, hint, right, wrong) has its own shape as well as its colour.
- On phones the board fills the width. Short phones shrink the landscape above it first; the shortest have squares of exactly 44 points. Board, words and buttons fit on one screen from 375 × 667 points up.
- The digits of the rows lie on top of the pieces.

## Screen

- One painted scene, one main action. The main action is gold, 56 points high, at the bottom where the thumb is. Nothing else is gold except rewards.
- Interface panels are night violet, speech is dark ink on warm paper. Text never stands straight on a scene. The one exception is the game's name, which has a dark outline all around.
- Colour never carries a meaning alone: done is a green tick, chosen is a white frame, closed is a lock.
- Spacing in steps of 4 points, touch targets of 44 or more, five tabs, a label with every icon.
- iPad gets its own layout: board left and talk right when it lies on its side, larger pixels when it stands.
- The folding iPhone has its clock and its camera at the side when it is closed ([Apple](https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo)). Nothing but the night colour lies in that strip. Opened, the board grows to 576 points and the text doesn't.

## Type

- Jersey 15 to read, Jersey 10 for small labels and titles, both only in sizes that hit whole pixels. They have true lower case and clear digits, so `Bb5` and `O-O` can't be misread.
- At most three sizes on a screen. Nothing under 11 points. Text follows the phone's text size up to 200 %, and titles grow less than text.
- Short sentences. No exclamation marks, no emoji, no promises that a check can't prove.

## Movement

- Things move in small steps, like the pictures. Loops are few, start at different times and rest between rounds. The world moves on Home and on the maps; during the player's turn only the coach blinks.
- The size of a show follows the deed: a move 150 ms, a capture 300, a check 200, checkmate about 2 seconds, a level 1 second, a capsule 2.2 to 2.9 seconds from the token to the prize. Sound and picture start together ([Vlambeer's order](http://theengineeringofconsciousexperience.com/jan-willem-nijman-vlambeer-the-art-of-screenshake/): sound and hit first, shake last).
- Nothing blocks a tap. A tap ends the show.
- Never more than three flashes a second, and the board itself never flashes or rocks ([WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)).
- With Reduce Motion nothing moves. The same message arrives as a picture, a sound, a vibration and words ([Apple's criteria](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria/)).

## Adding something

- **A piece set, board or hero colour:** a ramp in `palettes.mjs`, a line in `pieces.mjs` or `cast.mjs`, an entry in `src/content/shop.ts`, then `npm run art` and `npm run test:art`.
- **A prize for the capsule machine:** a picture in `prizes.mjs`, or a set, board, colour or title as above with the price `Infinity`, then a line in `src/content/capsules.ts`. A machine holds ten, and there are as many prizes as tokens to earn: `npm run test:capsules` counts.
- **A character:** its solids and face in `cast.mjs`, its words in `src/content/guides.ts` or `opponents.ts`.
- **A world:** terrain, plants and light in `worlds.mjs`, its name and lessons in `src/content/academy/worlds.ts`.
- **An icon:** a drawing in `objects.mjs` (coloured) or `glyphs.mjs` (one colour), used through `<Icon>` or `<Sign>`. No emoji, no icon library, no SVG.
