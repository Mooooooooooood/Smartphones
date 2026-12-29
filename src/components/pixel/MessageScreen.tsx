import type { ReactNode } from "react";
import ChessBuddy, { type BuddyPiece } from "@/components/characters/ChessBuddy";
import GameCard from "@/components/ui/GameCard";

/** A whole screen with one message: a guide, a title, a sentence, and what to do next. */
export default function MessageScreen({ piece, title, text, children }: { piece: BuddyPiece; title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center">
      <GameCard variant="accent" glow className="w-full max-w-xs p-6 text-center">
        <div className="px-inset tab-bob mx-auto flex h-24 w-24 items-center justify-center">
          <ChessBuddy piece={piece} size={72} />
        </div>
        <h1 className="mt-4 px-title text-[1.05rem] text-cream">{title}</h1>
        <p className="mb-4 mt-1.5 text-[0.8rem] text-muted">{text}</p>
        <div className="space-y-2">{children}</div>
      </GameCard>
    </div>
  );
}
