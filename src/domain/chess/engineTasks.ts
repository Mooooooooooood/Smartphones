import { solve, type Helper } from "@/domain/academy/endgames";
import { does, warning, whyRight } from "@/domain/puzzles/explain";
import { analyzeGame, type AnalyzeOpts } from "./analysis";
import { chooseOpponentMove, type BotStrength } from "./bot";
import { searchBestMove, type SearchOpts } from "./search";

type Progress = (done: number, total: number) => void;

/** What the engine can be asked to do, shared by its worker and by the fallback on the page. */
export const ENGINE_TASKS = {
  move: (fen: string, strength: BotStrength) => chooseOpponentMove(fen, strength),
  hint: (fen: string, opts: SearchOpts) => {
    const best = searchBestMove(fen, opts);
    return best && { ...best, why: whyRight({ fen, line: [best.uci] }) || does(fen, best.uci) };
  },
  warning: (fen: string, uci: string) => warning(fen, uci),
  review: (moves: string[], opts: Omit<AnalyzeOpts, "onProgress">, onProgress?: Progress) => analyzeGame(moves, { ...opts, onProgress }),
  endgame: (kind: Helper) => solve(kind),
};

export type EngineTask = keyof typeof ENGINE_TASKS;
export interface EngineRequest { id: number; task: EngineTask; args: unknown[] }
export type EngineReply = { id: number; progress: [number, number] } | { id: number; result: unknown };

export const runTask = async (task: EngineTask, args: unknown[], onProgress?: Progress): Promise<unknown> =>
  (ENGINE_TASKS[task] as (...a: unknown[]) => unknown)(...args, onProgress);
