import type { BuddyPiece } from "@/lib/playerIdentity";

/** Lessons name their speaker by piece; these are the characters behind the names. */
export const CAST: Record<BuddyPiece, string> = { pawn: "pip", knight: "gallop", rook: "bramble", bishop: "bea", queen: "vera", king: "cassius" };
export const nameOf = (who: string) => who[0].toUpperCase() + who.slice(1);

/** What a guide says to a right answer. The work is praised, never the talent. */
const CHEERS: Record<string, string[]> = {
  pip: ["We did that. Well, you did.", "One step closer to the crown.", "I saw it too. A bit later.", "Small steps count."],
  gallop: ["Nicely ridden.", "Straight over the fence.", "That is how we ride.", "They never saw it coming."],
  bramble: ["That holds.", "One stone on the next.", "Solid as my north wall.", "Neat. I like neat."],
  bea: ["Quietly done.", "You looked at the whole line.", "Calm eyes see more.", "Yes. Along the light."],
  vera: ["Good. Go on.", "I expected nothing less.", "Not bad. I say that once a year.", "You may keep that one."],
  cassius: ["Well ruled.", "Slow and right beats quick.", "The old king nods.", "That is how games are won."],
};
/** The same words for the same position, another time for the next one. */
export const cheer = (who: string, fen: string) => CHEERS[who][[...fen].reduce((sum, c) => sum + c.charCodeAt(0), 0) % CHEERS[who].length];
