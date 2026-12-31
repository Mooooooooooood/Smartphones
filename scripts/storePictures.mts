/** Which pictures the store page shows, in this order. `npm run shots` takes them, `npm run test:store` compares them with docs/store/LISTING.md. */

/**
 * The sizes App Store Connect asks for today: width, height, and how many pixels make a point. Where the
 * app needs its whole screen, it stands in the picture a little smaller, by a factor that keeps the pixels of figures and buttons whole.
 * The closed folding iPhone gives an app 382 points beside its clock and its camera.
 */
export const SIZES: Record<string, [width: number, height: number, scale: number, app?: number, room?: number]> = {
  "iphone-6.9": [1290, 2796, 3],
  "iphone-6.3": [1206, 2622, 3, 5 / 2],
  "iphone-duo-outer": [1398, 2034, 3, 5 / 2, 382],
  "iphone-duo-inner": [2007, 2853, 3, 5 / 2],
  "ipad-13": [2064, 2752, 2],
};

/** `state`: the screen, one of scripts/uiStates.mts. Around it a landscape, mirrored where the moon would stand behind the words, and somebody from the cast. */
export const PICTURES: { words: string; state: string; art: string; mirrored?: true; who: string; mood: string }[] = [
  { words: "Learn chess as a pixel quest", state: "home-dusk", art: "world-meadow", who: "pip", mood: "happy" },
  { words: "Every wrong move gets a reason", state: "puzzle-wrong", art: "world-forest", mirrored: true, who: "gallop", mood: "think" },
  { words: "A friend warns you before a slip", state: "match-warning", art: "world-autumn", mirrored: true, who: "bea", mood: "shock" },
  { words: "You learn by moving the pieces", state: "lesson-right", art: "world-meadow", who: "pip", mood: "happy" },
  { words: "What you learn grows into a town", state: "academy-town", art: "world-snow", who: "bramble", mood: "happy" },
  { words: "Prizes are earned, never sold", state: "capsules", art: "stage-crystal", who: "vex", mood: "happy" },
  { words: "Six rivals, from gentle to strong", state: "play", art: "stage-citadel", who: "onyx", mood: "smug" },
  { words: "See where the game turned", state: "review-moment", art: "stage-stones", who: "cassius", mood: "think" },
];
