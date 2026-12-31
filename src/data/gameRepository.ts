import type { Color } from "chess.js";
import { opponentById } from "@/content/opponents";
import { getDb, save } from "./db";

/** The practice board's game, and the match that isn't over yet. */
const ACTIVE_GAME_KEY = "activeGamePgn";
const ACTIVE_MATCH_KEY = "activeMatch";

export interface ActiveMatch {
  pgn: string;
  opponentId: string;
  userColor: Color;
  helped: number;
  startedAt: number;
}

export const saveActiveGame = (pgn: string) => save(() => getDb().kv.put({ key: ACTIVE_GAME_KEY, value: pgn }));
export const saveActiveMatch = (match: ActiveMatch | null) => save(() => (match ? getDb().kv.put({ key: ACTIVE_MATCH_KEY, value: match }) : getDb().kv.delete(ACTIVE_MATCH_KEY)));

const load = async (key: string): Promise<unknown> => {
  try {
    return (await getDb().kv.get(key))?.value;
  } catch {
    return undefined;
  }
};

export async function loadActiveGame(): Promise<string | undefined> {
  const pgn = await load(ACTIVE_GAME_KEY);
  return typeof pgn === "string" ? pgn : undefined;
}

/** Nothing when there is none, or when a backup brought one that makes no sense here. */
export async function loadActiveMatch(): Promise<ActiveMatch | undefined> {
  const m = ((await load(ACTIVE_MATCH_KEY)) ?? {}) as Partial<ActiveMatch>;
  const { pgn, opponentId = null, userColor, helped, startedAt } = m;
  if (typeof pgn === "string" && opponentById(opponentId) && (userColor === "w" || userColor === "b") && typeof helped === "number" && typeof startedAt === "number") return m as ActiveMatch;
}
