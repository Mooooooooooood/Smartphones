import { getDb, save } from "./db";

const ACTIVE_GAME_KEY = "activeGamePgn";

export const saveActiveGame = (pgn: string) => save(() => getDb().kv.put({ key: ACTIVE_GAME_KEY, value: pgn }));

export async function loadActiveGame(): Promise<string | null> {
  try {
    const row = await getDb().kv.get(ACTIVE_GAME_KEY);
    return typeof row?.value === "string" ? row.value : null;
  } catch {
    return null;
  }
}
