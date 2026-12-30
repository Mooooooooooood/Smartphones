"use client";

import { setBoardSkinId, useBoardSkinId } from "@/lib/boardSkin";
import { burst, friend, sky } from "@/lib/choices";
import { setPieceSet, usePieceSet } from "@/lib/pieceSet";
import { setPlayerColor, usePlayerColor, type PlayerColorId } from "@/lib/playerColor";
import { setPlayerTitle, usePlayerTitle } from "@/lib/playerTitle";

/** What the player uses of each kind, whether it was bought or came out of a capsule. */
export const useWardrobe = () => ({
  board: useBoardSkinId(),
  set: usePieceSet(),
  color: usePlayerColor(),
  title: usePlayerTitle(),
  friend: friend.useValue(),
  sky: sky.useValue(),
  burst: burst.useValue(),
});
export type Wearable = keyof ReturnType<typeof useWardrobe>;

export const wear: Record<Wearable, (id: string) => void> = {
  board: setBoardSkinId,
  set: setPieceSet,
  color: (id) => setPlayerColor(id as PlayerColorId),
  title: setPlayerTitle,
  friend: friend.set,
  sky: sky.set,
  burst: burst.set,
};
