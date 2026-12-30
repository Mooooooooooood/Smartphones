/** When is an answer the only right one? The rule that the import and the check share. */
import { Chess } from "chess.js";
import type { Stockfish } from "./stockfish.mts";

/** Nodes per position when all puzzles are looked at: a few minutes on four processors. */
export const QUICK = 15_000;

/** Chance to win, from -1 to 1, for a lead in centipawns (the curve Lichess fitted to its games). */
export const chance = (cp: number) => 2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1;

/** What speaks against the answer, or null. The player may also give any checkmate, so a second mate at the end does no harm. */
export async function clearlyBest(engine: Stockfish, fen: string, line: string[], nodes: number, gap = 0.5): Promise<string | null> {
  const game = new Chess(fen);
  for (const [i, uci] of line.entries()) {
    if (i % 2 === 0) {
      const after = new Chess(game.fen());
      after.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      if (!after.isCheckmate()) {
        // Which man a pawn becomes is asked separately, so a rook in place of a queen is no other answer.
        const same = (o: { uci: string }) => o.uci.slice(0, 4) === uci.slice(0, 4);
        const all = await engine.ask(game.fen(), { nodes, best: uci[4] ? 5 : 2 });
        const [best, second] = [all[0], all.find((o) => !same(o))];
        if (!same(best)) return `another move is better: ${best.uci} instead of ${uci} in ${game.fen()}`;
        if (second && chance(best.cp) - chance(second.cp) < gap && !(best.mate === 1)) return `another move is nearly as good: ${second.uci} (${second.cp}) beside ${uci} (${best.cp}) in ${game.fen()}`;
      }
    }
    game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  }
  return null;
}
