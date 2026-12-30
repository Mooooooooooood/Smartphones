import type { BuddyPiece } from "@/lib/playerIdentity";

/** Lessons name their speaker by piece; these are the characters behind the names. */
export const CAST: Record<BuddyPiece, string> = { pawn: "pip", knight: "gallop", rook: "bramble", bishop: "bea", queen: "vera", king: "cassius" };
export const nameOf = (who: string) => who[0].toUpperCase() + who.slice(1);
