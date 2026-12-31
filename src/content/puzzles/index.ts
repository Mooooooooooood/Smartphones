/**
 * Every puzzle of the app. Up to 400 they are our own, on boards with few pieces, for the first weeks: some made by hand,
 * most by scripts/easyPuzzles.mts, and their difficulty is a guess. The rest is from Lichess's open puzzle file (CC0),
 * chosen by scripts/importPuzzles.mts, with ratings from real players.
 */
export type PuzzleTheme =
  | "mate-in-1" | "back-rank" | "checkmate-pattern" | "mate-in-2"
  | "hanging-piece" | "fork" | "pin" | "skewer" | "discovered-attack" | "remove-defender" | "promotion";

export interface Puzzle {
  id: string;
  theme: PuzzleTheme;
  rating: number;
  /** The position with the player to move. */
  fen: string;
  /** The solution in UCI: the player's move, the answer, the player's move … */
  line: string[];
  /** The opponent's move that led here. */
  last?: string;
}

export const THEME_LABELS: Record<PuzzleTheme, string> = {
  "mate-in-1": "Mate in one",
  "back-rank": "Back rank",
  "checkmate-pattern": "Famous mates",
  "mate-in-2": "Mate in two",
  "hanging-piece": "Free pieces",
  fork: "Forks",
  pin: "Pins",
  skewer: "Skewers",
  "discovered-attack": "Hidden attacks",
  "remove-defender": "Remove the guard",
  promotion: "New queens",
};
export const PUZZLE_THEMES = Object.keys(THEME_LABELS) as PuzzleTheme[];

/** What to look for in a set about one idea. */
export const THEME_INTROS: Record<PuzzleTheme, string> = {
  "mate-in-1": "One move ends the game.",
  "back-rank": "The king is shut in on his last row.",
  "checkmate-pattern": "A mate that players know by name.",
  "mate-in-2": "Two moves, and the king can't get away.",
  "hanging-piece": "A piece stands there without a guard. Take it.",
  fork: "Attack two pieces with one move.",
  pin: "One of them can't move without losing more.",
  skewer: "Attack the big one, then take what stands behind it.",
  "discovered-attack": "Move one piece and let the one behind it strike.",
  "remove-defender": "Take away the guard first.",
  promotion: "A pawn is on its way to the last row.",
};

/** id, position, solution, rating, theme, the opponent's last move. The format of easy.json and lichess.json. */
function read(text: string): Puzzle {
  const [id, place, line, rating, theme, last] = text.split(",");
  return { id, theme: theme as PuzzleTheme, rating: Number(rating), fen: `${place} 0 1`, line: line.split(" "), last };
}

export const HANDMADE: Puzzle[] = [
  "b05-hanging-rook-takes-bishop,r3k3/pp3ppp/8/8/2b5/8/PP3PPP/2R1K3 w - -,c1c4,100,hanging-piece",
  "b06-hanging-pawn-takes-queen,4k3/pp3ppp/8/3q4/4P3/8/PP3PPP/4K2R w - -,e4d5,110,hanging-piece",
  "b04-hanging-knight-takes-bishop,4k3/pp3ppp/8/3b4/8/4N3/PP3PPP/4K3 w - -,e3d5,120,hanging-piece",
  "b20-undefended-bishop-takes-rook,4k3/1p3ppp/8/8/r7/8/1PB2PPP/4K3 w - -,c2a4,130,hanging-piece",
  "b21-undefended-bishop-takes-knight,6k1/2p2ppp/n7/8/8/8/2P2PPP/4KB2 w - -,f1a6,140,hanging-piece",
  "b19-undefended-rook-takes-bishop,2r1k3/pp1n1ppp/8/8/2B5/8/PP3PPP/R3K3 b - -,c8c4,150,hanging-piece",
  "b31-new-queen,8/P1k2ppp/8/8/8/8/5PPP/6K1 w - -,a7a8q,230,promotion",
  "b22-pattern-rook-mate,7k/8/6K1/8/8/8/8/R7 w - -,a1a8,240,mate-in-1",
  "b16-backrank-rook-d8,6k1/5ppp/8/8/8/8/8/3R2K1 w - -,d1d8,240,back-rank",
  "b01-mate1-rook-backrank,6k1/5ppp/8/8/8/8/8/R5K1 w - -,a1a8,250,back-rank",
  "b17-backrank-queen-a8,6k1/5ppp/8/8/8/8/8/Q5K1 w - -,a1a8,250,back-rank",
  "b02-mate1-queen-support,6k1/1Q6/5K2/8/8/8/8/8 w - -,b7g7,260,mate-in-1",
  "b03-mate1-rook-corner,1k6/ppp5/8/8/8/8/8/4R1K1 w - -,e1e8,270,back-rank",
  "b18-backrank-rook-f8,5rk1/8/8/8/8/8/PPP5/1K6 b - -,f8f1,270,back-rank",
  "b23-pattern-queen-mate-edge,k7/8/1K6/8/8/8/8/6Q1 w - -,g1g8,280,mate-in-1",
  "b27-remove-defender-qxe8,4r1k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - -,e1e8,290,back-rank",
  "b07-fork-knight-king-rook,r3k3/pp3ppp/5n2/1N6/8/8/PP3PPP/4K2R w - -,b5c7 e8d7 c7a8,340,fork",
  "b08-fork-pawn-two-knights,4k3/pp3ppp/3n1n2/8/4P3/8/PP3PPP/4K2R w - -,e4e5 f6d5 e5d6,350,fork",
  "b09-fork-knight-king-queen,4k3/pp3p1p/8/3q4/6N1/8/PP3PPP/4K3 w - -,g4f6 e8e7 f6d5,360,fork",
  "b12-pin-pawn-takes-bishop,r2k4/ppp3pp/3b4/8/4P3/8/PP4PP/3R1BK1 w - -,e4e5 d8c8 e5d6,370,pin",
  "b13-skewer-rook-king-queen,4q3/pp4pp/8/4k3/8/8/PP4PP/R5K1 w - -,a1e1 e5d6 e1e8,380,skewer",
  "b14-skewer-rook-king-queen-2,8/pp3rpp/8/3k4/8/1P6/P4PPP/5BK1 w - -,f1c4 d5d4 c4f7,390,skewer",
  "b15-skewer-rook-rank,8/pp3ppp/8/8/4k2r/8/1P3PPP/R5K1 w - -,a1a4 e4d3 a4h4,390,skewer",
  "b24-pattern-queen-mate-corner,5rk1/5ppp/8/8/8/3Q4/2B2PPP/6K1 w - -,d3h7,390,mate-in-1",
  "b10-pin-win-knight,r3k3/pp4pp/3p4/4n3/8/8/PP3PPP/1N2R1K1 w - -,f2f4 e8d7 f4e5,580,pin",
  "b11-pin-pawn-takes-knight,r3k3/pp1p2pp/4n3/8/3b4/5N2/PP4PP/4RB1K w - -,f3d4,590,pin",
  "b28-discovered-knight-double-check,2q1k3/pp3ppp/8/8/4N3/8/PP3PPP/4R1K1 w - -,e4d6 e8f8 d6c8,700,discovered-attack",
  "b30-discovered-rook-wins-queen,3q1k2/pp3ppp/8/8/3N4/8/PP3PPP/3R2K1 w - -,d4e6 f7e6 d1d8,740,discovered-attack",
  "b26-remove-defender-rxc8,r5k1/pp3ppp/2n5/1B2b3/8/8/PP3PPP/4RNK1 w - -,b5c6 b7c6 e1e5,760,remove-defender",
  "b25-remove-defender-rxd8,5rk1/4qppp/5n2/6B1/8/3Q3P/2B2PP1/6K1 w - -,g5f6 g7f6 d3h7,780,remove-defender",
  "b29-discovered-bishop-check,q5k1/pp4pp/4N3/8/8/1B6/PP4PP/6K1 w - -,e6c7 g8f8 c7a8,800,discovered-attack",
].map(read);

export interface PuzzleBook {
  /** All puzzles for climbing and practice. */
  puzzles: Puzzle[];
  /** One for each day, in this order; they appear nowhere else. */
  daily: Puzzle[];
  /** The same for beginners. */
  easyDaily: Puzzle[];
  /** Any puzzle by its id. */
  find: (id: string) => Puzzle | undefined;
}

let book: Promise<PuzzleBook> | undefined;
/** The whole collection. If its files can't be loaded, the hand-made puzzles still work, and the next call tries again. */
export function loadPuzzles(): Promise<PuzzleBook> {
  const bind = (puzzles: Puzzle[], daily: Puzzle[], easyDaily: Puzzle[]): PuzzleBook => {
    const byId = new Map([...daily, ...easyDaily, ...puzzles].map((p) => [p.id, p]));
    return { puzzles, daily, easyDaily, find: (id) => byId.get(id) };
  };
  return (book ??= Promise.all([import("./easy.json"), import("./lichess.json")]).then(
    ([{ default: easy }, { default: real }]) => bind([...HANDMADE, ...easy.puzzles.map(read), ...real.puzzles.map(read)], real.daily.map(read), easy.daily.map(read)),
    () => {
      book = undefined;
      return bind(HANDMADE, HANDMADE, HANDMADE);
    },
  ));
}
