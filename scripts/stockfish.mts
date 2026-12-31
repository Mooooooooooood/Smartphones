/**
 * Stockfish as a second opinion on the app's answers. A tool for checks and imports only: it is not shipped with the
 * app and not a dependency. Install it with `apt-get install stockfish` or `brew install stockfish`.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { availableParallelism } from "node:os";
import { createInterface } from "node:readline";

export interface Opinion {
  uci: string;
  /** Centipawns for the side to move. */
  cp: number;
  /** Moves until mate: positive for the side to move, undefined when there is none in sight. */
  mate?: number;
}

/** `strength`: plays like somebody with this number on Stockfish's own scale, 1320 at the least. */
export function start(strength?: number) {
  const engine = spawn(existsSync("/usr/games/stockfish") ? "/usr/games/stockfish" : "stockfish", { stdio: ["pipe", "pipe", "inherit"] });
  engine.on("error", () => { throw new Error("Stockfish isn't installed. On Ubuntu: apt-get install stockfish"); });
  const lines = createInterface({ input: engine.stdout });
  const send = (...commands: string[]) => engine.stdin.write(commands.join("\n") + "\n");
  send("setoption name Threads value 1", "setoption name Hash value 8");
  if (strength) send("setoption name UCI_LimitStrength value true", `setoption name UCI_Elo value ${strength}`);
  return {
    /** The best moves, best first. Counted in nodes and from an empty memory, so the same question always gets the same answer. */
    ask: (fen: string, { best = 2, nodes = 200_000, only = [] as string[] } = {}) => new Promise<Opinion[]>((resolve) => {
      const found: Opinion[] = [];
      const read = (line: string) => {
        const info = line.match(/ multipv (\d+) score (cp|mate) (-?\d+)\b(?! (?:lower|upper)bound).* pv (\w+)/);
        if (info) {
          const n = Number(info[3]);
          found[Number(info[1]) - 1] = info[2] === "cp" ? { uci: info[4], cp: n } : { uci: info[4], cp: n > 0 ? 30_000 - n : -30_000 - n, mate: n };
        } else if (line.startsWith("bestmove")) {
          lines.off("line", read);
          resolve(found.filter(Boolean));
        }
      };
      lines.on("line", read);
      send("ucinewgame", `setoption name MultiPV value ${best}`, `position fen ${fen}`, `go nodes ${nodes}${only.length ? ` searchmoves ${only.join(" ")}` : ""}`);
    }),
    /** The move it plays. With a limited strength that isn't always the best one it saw. */
    play: (fen: string, nodes: number) => new Promise<string>((resolve) => {
      const read = (line: string) => { const move = line.match(/^bestmove (\w+)/); if (move) { lines.off("line", read); resolve(move[1]); } };
      lines.on("line", read);
      send(`position fen ${fen}`, `go nodes ${nodes}`);
    }),
    close: () => engine.kill(),
  };
}

export type Stockfish = ReturnType<typeof start>;

/** Runs `job` over all items, with one Stockfish on each processor. Results keep their order. */
export async function withStockfish<T, R>(items: T[], job: (engine: Stockfish, item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(items.length, availableParallelism()) }, async () => {
    const engine = start();
    while (next < items.length) {
      const i = next++;
      results[i] = await job(engine, items[i], i);
    }
    engine.close();
  }));
  return results;
}
