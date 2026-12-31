/**
 * The small game at the end of every lesson: each skill of the Academy makes endless tasks of its own. Trials and today's
 * training use the same ones. Everything that is said about an answer is read off the board;
 * `npm run test:drills` solves hundreds of tasks for each skill again by other means.
 */
import type { Chess, Color, PieceSymbol, Square } from "chess.js";
import { OPENINGS } from "@/content/openings";
import type { Puzzle, PuzzleBook, PuzzleTheme } from "@/content/puzzles";
import { boardOf, PIECE_NAMES as NAMES, SIDE_NAMES, WORTH } from "@/domain/chess/men";
import { uciOf, type SMove } from "@/domain/chess/search";
import { legal, pinned, play, wayOut, whyMate, whyNot } from "@/domain/puzzles/explain";
import { shortest, type Task } from "@/domain/training/task";
import { movesToGo, winners, type Helper } from "./endgames";

export interface Kit {
  /** 0 up to 1, like Math.random. */
  random: () => number;
  book: PuzzleBook;
  /** The player's puzzle rating: the puzzles stay below it. */
  rating: number;
  /** For trials and training: a few moves at most, and the question doesn't name the idea. */
  short?: boolean;
}
type Make = (kit: Kit) => Task;
type Random = Kit["random"];

const SQUARES = Array.from({ length: 64 }, (_, i) => ("abcdefgh"[i % 8] + (8 - (i >> 3))) as Square);
const EMPTY = "8/8/8/8/8/8/8/8 w - - 0 1";
const file = (s: string) => s.charCodeAt(0) - 97;
const row = (s: string) => Number(s[1]);
const far = (a: string, b: string) => Math.max(Math.abs(file(a) - file(b)), Math.abs(row(a) - row(b)));
const other = (side: Color): Color => (side === "w" ? "b" : "w");
const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? "" : "s"}`;
const one = <T,>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];
export function some<T>(random: Random, list: readonly T[], n = list.length): T[] {
  const rest = [...list];
  return Array.from({ length: n }, () => rest.splice(Math.floor(random() * rest.length), 1)[0]);
}
/** Tries until something fits. The tests make sure that it soon does. */
function until<T>(make: () => T | null | undefined | false): T {
  for (let i = 0; i < 50_000; i++) {
    const made = make();
    if (made) return made;
  }
  throw new Error("No position fits.");
}
/** A position from the puzzles, nearly all of them from real games. */
const real = ({ random, book }: Kit, make: (game: Chess, puzzle: Puzzle) => Task | null | undefined | false) =>
  until(() => { const p = one(random, book.puzzles); return make(boardOf(p.fen), p); });

const fenOf = (men: Record<string, string>, turn: Color = "w", rights = "-", passing = "-") =>
  `${[0, 1, 2, 3, 4, 5, 6, 7].map((r) => SQUARES.slice(r * 8, r * 8 + 8).map((s) => men[s] ?? "1").join("").replace(/1+/g, (x) => String(x.length))).join("/")} ${turn} ${rights} ${passing} 0 1`;
const kingOf = (game: Chess, side: Color) => game.findPiece({ type: "k", color: side })[0] as Square;
const menOf = (game: Chess, side: Color) => game.board().flat().filter((p) => p?.color === side) as { square: Square; type: PieceSymbol; color: Color }[];
/** Kings apart, no pawn on the first or last row, and nobody in check. */
const quiet = (game: Chess) => {
  const [w, b] = [kingOf(game, "w"), kingOf(game, "b")];
  return far(w, b) > 1 && !game.attackers(w, "b").length && !game.attackers(b, "w").length && !game.board().flat().some((p) => p?.type === "p" && /[18]/.test(p.square[1]));
};
const safe = (fen: string, m: SMove) => !whyNot(fen, uciOf(m), []);
const view = (game: Chess) => game.turn() === "b";

/** Puzzles of one theme, a little below the player's level. */
const theme = (theme: PuzzleTheme, ask: string): Make => ({ random, book, rating, short }) => {
  const all = book.puzzles.filter((p) => p.theme === theme && p.line.length < (short ? 4 : 6)).sort((a, b) => a.rating - b.rating);
  const most = Math.max(40, all.filter((p) => p.rating < rating - 100).length);
  const { fen, line, last } = one(random, all.slice(Math.max(0, most - 60), most));
  const side = fen.split(" ")[1] as Color;
  return { kind: "move", ask: `${SIDE_NAMES[side]} to move. ${short ? "Find the move that wins." : ask}`, fen, line, last, black: side === "b" };
};
const either = (random: Random, chance: number, a: () => Task, b: () => Task) => (random() < chance ? a() : b());
/** The letter of the next file, to one side or the other. */
const beside = (random: Random, square: string) => String.fromCharCode(square.charCodeAt(0) + (random() < 0.5 ? 1 : -1));

/** A position from the first moves of an opening. */
function early(random: Random): { game: Chess; last: string } {
  const moves = one(random, one(random, OPENINGS).lines);
  const game = boardOf("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  const played = moves.slice(0, 2 + Math.floor(random() * (moves.length - 2))).map((m) => game.move(m.san));
  return { game, last: played.at(-1)!.from + played.at(-1)!.to };
}

/** Can a king walk to `to` with every step bringing him nearer, over open squares only? */
function straight(from: Square, to: string, open: (s: Square) => boolean): boolean {
  let ring = [from];
  for (let n = far(from, to); n-- && ring.length; ) ring = SQUARES.filter((s) => far(s, to) === n && ring.some((r) => far(r, s) === 1) && open(s));
  return ring.length > 0;
}

/** The rule of the square in numbers: steps of a white pawn to its queen, and of Black's king to the same square. */
function race(pawn: string, king: string) {
  const end = pawn[0] + "8";
  const steps = 8 - row(pawn) - (row(pawn) === 2 ? 1 : 0);
  return { steps, king: far(king, end) };
}

const DRILLS: Record<string, Make> = {
  coordinates({ random }) {
    const square = one(random, SQUARES);
    const black = random() < 0.25;
    if (random() < 0.6)
      return { kind: "tap", ask: `Tap ${square}.`, fen: EMPTY, black, squares: [square], no: (s) => `That is ${s}. ${s[0] === square[0] ? `The letter is right, now count to ${square[1]}.` : `Find the letter ${square[0]} at the edge first.`}` };
    const [f, r] = [one(random, [..."abcdefgh"].filter((x) => x !== square[0])), one(random, [..."12345678"].filter((x) => x !== square[1]))];
    return {
      kind: "pick", ask: "What is the lit square called?", fen: EMPTY, black, show: [square],
      choices: some(random, [square, f + square[1], square[0] + r, f + r]).map((s) => ({ say: s, no: s === square ? undefined : s[0] === square[0] ? "The letter is right. Now read the number at the edge." : "Look at the letter below the lit square." })),
    };
  },

  "how-pieces-move": ({ random }) => until(() => {
    const man = one(random, [..."NNRBQK"]);
    const [from, a, b, ...walls] = some(random, SQUARES, 5);
    if (walls.some((s) => /[18]/.test(s))) return null;
    const fen = fenOf({ [from]: man, [walls[0]]: "p", [walls[1]]: "p" });
    if (man === "K" && boardOf(fen).attackers(from, "b").length) return null;
    const way = shortest(fen, [a, b], 3);
    return way.length > 1 && { kind: "trail", ask: `The ${NAMES[man.toLowerCase() as PieceSymbol]} collects both stars in ${way.length} moves.`, fen, stars: [a, b] };
  }),

  captures: ({ random }) => either(random, 0.2, () => until(() => {
    // The black pawn has just run past.
    const pawn = one(random, [..."bcdefg"]);
    const past = beside(random, pawn);
    const [king, lone] = [one(random, SQUARES.filter((s) => row(s) < 3)), one(random, SQUARES.filter((s) => row(s) > 6 && far(s, `${past}7`) > 2))];
    const fen = fenOf({ [king]: "K", [lone]: "k", [`${pawn}5`]: "P", [`${past}5`]: "p" }, "w", "-", `${past}6`);
    return quiet(boardOf(fen)) && { kind: "move", ask: "Black's pawn ran past yours. Take it in passing.", fen, last: `${past}7${past}5`, line: [`${pawn}5${past}6`], no: "Only now you may take it: go one step diagonally, behind the black pawn." };
  }), () => until(() => {
    const man = one(random, [..."PNBRQ"]);
    const name = NAMES[man.toLowerCase() as PieceSymbol];
    const [king, lone, from, a, b, c] = some(random, SQUARES, 6);
    const [x, y, z] = some(random, [..."pnbrq"], 3);
    const fen = fenOf({ [king]: "K", [lone]: "k", [from]: man, [a]: x, [b]: y, [c]: z });
    const game = boardOf(fen);
    if (!quiet(game) || (man === "P" && row(from) > 6)) return null;
    const takes = legal(game).filter((m) => m.captured);
    return takes.length === 1 && takes[0].from === from && safe(fen, takes[0]) && { kind: "move", ask: `Take the one black piece your ${name} can reach.`, fen, line: [uciOf(takes[0])], no: `Nothing is taken that way. Follow the paths of your ${name}.` };
  })),

  check: (kit) => real(kit, (game, { fen, last }) => {
    if (!game.inCheck()) return null;
    const me = game.turn();
    const by = game.attackers(kingOf(game, me), other(me));
    const board = { fen, last, black: view(game) };
    if (kit.random() < 0.4)
      return { kind: "tap", ask: "Your king is in check. Tap the piece that attacks him.", ...board, squares: by, no: (s) => { const p = game.get(s as Square); return !p ? "Nobody stands there." : p.color === me ? "That is one of yours." : `The ${NAMES[p.type]} on ${s} doesn't reach your king.`; } };
    if (by.length > 1) return null;
    const [ask, again, fits] = one(kit.random, [
      ["You are in check. Take the piece that attacks you.", "take the attacker", (m: SMove) => m.to === by[0]],
      ["You are in check. Step in between.", "block the line", (m: SMove) => m.piece !== "k" && m.to !== by[0]],
      ["You are in check. Walk away with your king.", "move the king to a free square", (m: SMove) => m.piece === "k" && !m.captured],
    ] as const);
    const right = legal(game).filter((m) => fits(m) && safe(fen, m)).map(uciOf);
    return right.length > 0 && { kind: "move", ask, ...board, line: [right[0]], also: right, no: `That helps as well, but this time ${again}.` };
  }),

  checkmate: (kit) => either(kit.random, 0.5, () => theme("mate-in-1", "One move is checkmate.")(kit), () => {
    const mate = kit.random() < 0.5;
    return real(kit, (game, { theme, line }) => {
      if (mate !== (theme === "mate-in-1")) return null;
      play(game, line[0]);
      if (!game.inCheck() || game.isCheckmate() !== mate) return null;
      const why = mate ? whyMate(game) : wayOut(game);
      return {
        kind: "pick", ask: `${SIDE_NAMES[game.turn()]}'s king is in check. Is it checkmate?`, fen: game.fen(), last: line[0].slice(0, 4), black: !view(game), why,
        choices: [{ say: "Checkmate", no: mate ? undefined : why }, { say: "He gets away", no: mate ? "He can't step away, and nobody can help him." : undefined }],
      };
    });
  }),

  castling: ({ random }) => {
    const long = random() < 0.4;
    const [between, crossed] = long ? [["b1", "c1", "d1"], ["d1", "c1"]] : [["f1", "g1"], ["f1", "g1"]];
    const want = one(random, ["yes", "way", "check", "cross"]);
    return until(() => {
      const men: Record<string, string> = { e1: "K", a1: "R", h1: "R", a2: "P", b2: "P", g2: "P", h2: "P", g8: "k", f7: "p", g7: "p", h7: "p" };
      const free = some(random, SQUARES.filter((s) => !men[s]), 6);
      [..."PNBqrb"].forEach((man, i) => { if (man !== "P" || !/[18]/.test(free[i][1])) men[free[i]] = man; });
      if (want === "way") men[one(random, between)] = one(random, ["B", "N"]);
      const fen = fenOf(men, "w", "KQ");
      const game = boardOf(fen);
      if (game.attackers("g8", "w").length) return null;
      const stands = between.find((s) => men[s]);
      const by = game.attackers("e1", "b")[0];
      const hit = crossed.find((s) => game.attackers(s as Square, "b").length);
      const causes = [stands && "way", by && "check", hit && "cross"].filter(Boolean);
      if (causes.length > 1 || (causes[0] ?? "yes") !== want) return null;
      const name = (s: string) => NAMES[game.get(s as Square)!.type];
      const hitter = hit && game.attackers(hit as Square, "b")[0];
      const why = stands ? `The ${name(stands)} on ${stands} is in the way.` : by ? `Black's ${name(by)} on ${by} gives check. The king may not castle out of it.` : hit ? `Black's ${name(hitter!)} attacks ${hit}, and the king would have to cross it.` : "The way is free, and nobody attacks the squares the king crosses.";
      return {
        kind: "pick", ask: `May White castle with the rook on ${long ? "a1" : "h1"}? Neither has moved yet.`, fen, why,
        choices: [
          { say: "Yes", no: want === "yes" ? undefined : why },
          { say: "Way blocked", no: want === "way" ? undefined : "Nothing stands between king and rook." },
          { say: "King in check", no: want === "check" ? undefined : "Nobody attacks the king where he stands." },
          { say: "Way attacked", no: want === "cross" ? undefined : `No black piece attacks ${crossed.join(" or ")}.` },
        ],
      };
    });
  },

  promotion: ({ random }) => until(() => {
    const men: Record<string, string> = {};
    for (const f of some(random, [..."abcdefgh"], 3)) men[`${f}7`] = "P";
    const free = some(random, SQUARES.filter((s) => !men[s]), 4);
    ["K", "k", one(random, [..."rbnq"]), one(random, [..."rbn"])].forEach((man, i) => { men[free[i]] = man; });
    const fen = fenOf(men);
    const game = boardOf(fen);
    if (!quiet(game)) return null;
    const taker = (uci: string) => { const next = boardOf(fen); play(next, uci); return legal(next).find((m) => m.to === uci.slice(2, 4)); };
    const all = legal(game).filter((m) => m.promotion === "q").map(uciOf);
    const right = all.filter((u) => !taker(u) && !whyNot(fen, u, []));
    return right.length > 0 && right.length < 3 && all.length > right.length && {
      kind: "move", ask: "Make a queen that nobody can take.", fen, line: [right[0]], also: right,
      no: (uci) => { const m = uci[4] ? taker(uci) : undefined; return m ? { text: `Black's ${NAMES[m.piece]} takes your new ${NAMES[uci[4] as PieceSymbol]}.`, reply: uciOf(m) } : { text: "Bring a pawn to the last row, and make it a queen." }; },
    };
  }),

  stalemate: ({ random }) => {
    const want = one(random, ["mate", "stale", "on"]);
    return until(() => {
      const lone = one(random, SQUARES.filter((s) => /[ah]|[18]/.test(s)));
      const king = one(random, SQUARES.filter((s) => far(s, lone) === 2 || far(s, lone) === 3));
      const [man, more] = some(random, SQUARES.filter((s) => s !== lone && s !== king), 2);
      const fen = fenOf({ [lone]: "k", [king]: "K", [more]: one(random, ["B", "N"]), [man]: one(random, ["Q", "Q", "R"]) }, "b");
      const game = boardOf(fen);
      if ((game.isCheckmate() ? "mate" : game.isStalemate() ? "stale" : "on") !== want) return null;
      const way = want === "on" ? wayOut(game) : "";
      return {
        kind: "pick", ask: "Black to move. Checkmate, stalemate, or does it go on?", fen,
        why: want === "mate" ? whyMate(game) : want === "stale" ? "No legal move and no check: a draw, however far White is ahead." : way,
        choices: [
          { say: "Checkmate", no: want === "mate" ? undefined : want === "stale" ? "Nobody attacks the king, so it isn't checkmate." : way },
          { say: "Stalemate", no: want === "stale" ? undefined : want === "mate" ? "The king is attacked. In a stalemate he isn't." : way },
          { say: "It goes on", no: want === "on" ? undefined : "Look again: Black has no legal move." },
        ],
      };
    });
  },

  "t1-piece-values": ({ random }) => either(random, 0.4, () => until(() => {
    const [a, t] = [one(random, [..."NBRQ"]), one(random, [..."nbrq"])];
    const [king, lone, from, to] = some(random, SQUARES, 4);
    const pawn = `${beside(random, to)}${row(to) + 1}`;
    if (!SQUARES.includes(pawn as Square) || [king, lone, from].includes(pawn as Square)) return null;
    const fen = fenOf({ [king]: "K", [lone]: "k", [from]: a, [to]: t, [pawn]: "p" });
    const game = boardOf(fen);
    if (!quiet(game) || game.attackers(to, "b").length !== 1 || !legal(game).some((m) => m.from === from && m.to === to)) return null;
    const [gets, gives] = [WORTH[t as PieceSymbol], WORTH[a.toLowerCase() as PieceSymbol]];
    const why = `White gets ${gets} points and gives ${gives}.`;
    const truth = Math.sign(gets - gives);
    return { kind: "pick", ask: `White's ${NAMES[a.toLowerCase() as PieceSymbol]} takes the ${NAMES[t as PieceSymbol]}, the pawn takes back. How is that for White?`, fen, show: [from, to], why, choices: [{ say: "Good", no: truth > 0 ? undefined : why }, { say: "Bad", no: truth < 0 ? undefined : why }, { say: "Even", no: truth ? why : undefined }] };
  }), () => until(() => {
    const [n, m] = [2 + Math.floor(random() * 2), 2 + Math.floor(random() * 2)];
    const places = some(random, SQUARES, 2 + n + m);
    const white = Array.from({ length: n }, () => one(random, [..."PNBRQ"]));
    const black = Array.from({ length: m }, () => one(random, [..."pnbrq"]));
    const fen = fenOf(Object.fromEntries(["K", "k", ...white, ...black].map((man, i) => [places[i], man])));
    if (!quiet(boardOf(fen))) return null;
    const sum = (men: string[]) => men.map((x) => WORTH[x.toLowerCase() as PieceSymbol]).sort((a, b) => b - a);
    const [w, b] = [sum(white), sum(black)];
    const total = (v: number[]) => v.reduce((x, y) => x + y, 0);
    if (Math.abs(total(w) - total(b)) > 4) return null;
    const why = `White: ${w.join(" + ")} = ${total(w)}. Black: ${b.join(" + ")} = ${total(b)}.`;
    const truth = Math.sign(total(w) - total(b));
    return { kind: "pick", ask: "Who has more points on the board?", fen, why, choices: [{ say: "White", no: truth > 0 ? undefined : why }, { say: "Black", no: truth < 0 ? undefined : why }, { say: "Both the same", no: truth ? why : undefined }] };
  })),

  "t1-hanging-pieces": (kit) => either(kit.random, 0.4, () => theme("hanging-piece", "Take what nobody protects.")(kit), () => real(kit, (game, { fen, last }) => {
    const them = other(game.turn());
    const pieces = menOf(game, them).filter((p) => p.type !== "k" && p.type !== "p");
    const bare = pieces.filter((p) => !game.attackers(p.square, them).length);
    // A pinned man protects nothing, so positions with one are left out.
    return pieces.length > 2 && bare.length === 1 && !menOf(game, them).some((p) => pinned(game, them, p.square)) && {
      kind: "tap", ask: `One of ${SIDE_NAMES[them]}'s pieces has no protection. Tap it.`, fen, last, black: view(game), squares: [bare[0].square], why: `Nothing would take back on ${bare[0].square}.`,
      no: (s) => {
        const p = game.get(s as Square);
        const guard = p && game.attackers(s as Square, them)[0];
        return !p ? "Nobody stands there." : p.color !== them ? "That is one of yours." : p.type === "k" ? "A king is never taken." : p.type === "p" ? "That is only a pawn. Look for a bigger piece." : `The ${NAMES[game.get(guard!)!.type]} on ${guard} protects it.`;
      },
    };
  })),
  "t1-forks": theme("fork", "Attack two at once."),
  "t1-pins": (kit) => either(kit.random, 0.5, () => theme("pin", "Use the pin.")(kit), () => real(kit, (game, { fen, last }) => {
    const them = other(game.turn());
    const held = menOf(game, them).filter((p) => pinned(game, them, p.square));
    if (held.length !== 1 || held[0].type === "p") return null;
    const { square, type } = held[0];
    return { kind: "tap", ask: `One of ${SIDE_NAMES[them]}'s pieces is pinned to its king. Tap it.`, fen, last, black: view(game), squares: [square], why: `If the ${NAMES[type]} left its line, its king would be in check.`, no: (s) => { const p = game.get(s as Square); return !p ? "Nobody stands there." : p.color !== them ? "That is one of yours." : p.type === "k" ? "He is the one behind it. What stands in front of him?" : `The ${NAMES[p.type]} on ${s} is free to go.`; } };
  })),
  "t1-skewers": theme("skewer", "Attack what stands in front."),
  "t1-discovered-attacks": theme("discovered-attack", "Step aside and open a line."),
  "t1-removing-the-defender": theme("remove-defender", "Take the protector away."),
  "t1-mate-in-one": theme("mate-in-1", "One move is checkmate."),

  "t2-center": (kit) => real(kit, (game, { fen, last }) => {
    const me = game.turn();
    const target = one(kit.random, ["d4", "e4", "d5", "e5"] as const);
    const by = game.attackers(target, me);
    return game.get(target)?.color !== me && by.length > 1 && by.length < 4 && {
      kind: "tap", all: true, ask: `Tap all your pieces that attack ${target}. There are ${by.length}.`, fen, last, black: view(game), show: [target], squares: by, why: `${count(by.length, "attacker")} on ${target}: that is how you hold the centre.`,
      no: (s) => { const p = game.get(s as Square); return !p ? "Nobody stands there." : p.color !== me ? `That is ${SIDE_NAMES[p.color]}'s.` : `The ${NAMES[p.type]} on ${s} doesn't reach ${target}.`; },
    };
  }),

  "t2-develop": ({ random }) => until(() => {
    const { game, last } = early(random);
    const fen = game.fen();
    const home = game.turn() === "w" ? "1" : "8";
    const fresh = (m: SMove) => (m.piece === "n" ? ["b", "g"] : m.piece === "b" ? ["c", "f"] : []).some((f) => m.from === f + home);
    const right = legal(game).filter((m) => fresh(m) && !/[ah]/.test(m.to) && safe(fen, m)).map(uciOf);
    return right.length > 1 && {
      kind: "move", ask: "Bring out a knight or a bishop, but not to the edge.", fen, last, black: view(game), line: [right[0]], also: right, why: "One more piece in the game.",
      no: (uci) => ({ text: fresh(legal(game).find((m) => uciOf(m) === uci)!) ? `On ${uci.slice(2, 4)} it reaches fewer squares than in the middle.` : "That can wait. First bring out the knights and bishops that are still at home." }),
    };
  }),

  "t2-castle-early": ({ random }) => either(random, 0.5, () => until(() => {
    const { game, last } = early(random);
    const castles = legal(game).filter((m) => m.piece === "k" && Math.abs(file(m.from) - file(m.to)) === 2).map(uciOf);
    return castles.length > 0 && { kind: "move", ask: "The way is free. Castle now.", fen: game.fen(), last, black: view(game), line: [castles[0]], also: castles, why: "The king is safe, and the rook joins the game.", no: "Castling is a king's move: two squares towards the rook." };
  }), () => until(() => {
    const { game, last } = early(random);
    const me = game.turn();
    const home = me === "w" ? "1" : "8";
    const between = [`f${home}`, `g${home}`].filter((s) => game.get(s as Square));
    return game.getCastlingRights(me).k && between.length > 0 && between.every((s) => game.get(s as Square)!.color === me) && { kind: "tap", all: true, ask: `What stands between your king and the rook on h${home}? Tap it all.`, fen: game.fen(), last, black: view(game), squares: between, why: "Once it has moved out, you can castle.", no: (s) => (game.get(s as Square) ? "That one isn't in the way." : "Nobody stands there.") };
  })),

  "t2-open-files": (kit) => { const tap = kit.random() < 0.5; return real(kit, (game, { fen, last }) => {
    const me = game.turn();
    const pawns = game.board().flat().filter((p) => p?.type === "p").map((p) => p!);
    const open = [..."abcdefgh"].filter((f) => !pawns.some((p) => p.square[0] === f));
    if (open.length !== 1 || pawns.length < 8) return null;
    const [f] = open;
    const board = { fen, last, black: view(game) };
    if (tap)
      return { kind: "tap", ask: "Which file is open? Tap any square of it.", ...board, squares: SQUARES.filter((s) => s[0] === f), why: `Not a single pawn stands on the ${f}-file.`, no: (s) => { const p = pawns.find((p) => p.square[0] === s[0])!; return `The ${s[0]}-file isn't open: there is a pawn on ${p.square}.`; } };
    if (menOf(game, me).some((p) => p.type === "r" && p.square[0] === f) || game.inCheck()) return null;
    const right = legal(game).filter((m) => m.piece === "r" && m.to[0] === f && !m.captured && safe(fen, m)).map(uciOf);
    return right.length > 0 && { kind: "move", ask: `Put a rook on the open ${f}-file.`, ...board, line: [right[0]], also: right, why: `From ${right[0].slice(2, 4)} the rook looks down the whole file.`, no: `Rooks belong on open files. Here that is the ${f}-file.` };
  }); },

  "t2-active-bishops": (kit) => real(kit, (game, { fen, last }) => {
    const me = game.turn();
    const both = menOf(game, me).filter((p) => p.type === "b").map((p) => ({ at: p.square, n: legal(game).filter((m) => m.from === p.square).length })).sort((a, b) => b.n - a.n);
    if (both.length !== 2 || both[0].n - both[1].n < 3 || game.inCheck()) return null;
    const why = `The bishop on ${both[0].at} reaches ${count(both[0].n, "square")}, the one on ${both[1].at} ${both[1].n || "none"}.`;
    return { kind: "tap", ask: "Which of your bishops can go to more squares? Tap it.", fen, last, black: view(game), squares: [both[0].at], why, no: (s) => (s === both[1].at ? why : "Your bishops, please. Count where each of them can go.") };
  }),

  "t2-pawn-structure": (kit) => {
    const want = one(kit.random, ["isolated", "doubled", "passed"]);
    return real(kit, (game, { fen, last }) => {
      const side = one(kit.random, ["w", "b"] as const);
      const pawns = menOf(game, side).filter((p) => p.type === "p").map((p) => p.square);
      const enemies = menOf(game, other(side)).filter((p) => p.type === "p").map((p) => p.square);
      const neighbour = (s: string) => pawns.find((p) => Math.abs(file(p) - file(s)) === 1);
      const ahead = (a: string, b: string) => (side === "w" ? row(b) > row(a) : row(b) < row(a));
      const stopper = (s: string) => enemies.find((e) => Math.abs(file(e) - file(s)) < 2 && ahead(s, e));
      const twin = (s: string) => pawns.find((p) => p !== s && p[0] === s[0]);
      const right = pawns.filter((s) => (want === "isolated" ? !neighbour(s) : want === "passed" ? !stopper(s) : twin(s)));
      if (pawns.length < 4 || right.length !== (want === "doubled" ? 2 : 1)) return null;
      const what = SIDE_NAMES[side];
      return {
        kind: "tap", ask: want === "doubled" ? `Two ${what.toLowerCase()} pawns are doubled. Tap one of them.` : `One ${what.toLowerCase()} pawn is ${want === "isolated" ? "isolated" : "a passed pawn"}. Tap it.`, fen, last, black: view(game), squares: right,
        why: want === "isolated" ? "No friend on the files beside it: only pieces can protect it." : want === "passed" ? "No enemy pawn can stop it any more." : "They stand on one file and can't protect each other.",
        no: (s) => (!pawns.includes(s as Square) ? `Look at ${what}'s pawns.` : want === "isolated" ? `It has a neighbour: the pawn on ${neighbour(s)}.` : want === "passed" ? `The pawn on ${stopper(s)} can still stop it.` : "It is alone on its file."),
      };
    });
  },

  "t2-outposts": (kit) => real(kit, (game, { fen, last }) => {
    if (game.turn() !== "w") return null;
    const pawns = (side: Color) => menOf(game, side).filter((p) => p.type === "p").map((p) => p.square);
    const [mine, theirs] = [pawns("w"), pawns("b")];
    const guard = (s: string) => mine.find((p) => Math.abs(file(p) - file(s)) === 1 && row(p) === row(s) - 1);
    const chaser = (s: string) => theirs.find((p) => Math.abs(file(p) - file(s)) === 1 && row(p) > row(s));
    const right = SQUARES.filter((s) => (row(s) === 5 || row(s) === 6) && !game.get(s) && guard(s) && !chaser(s));
    return right.length > 0 && right.length < 4 && theirs.length > 3 && {
      kind: "tap", ask: "Where is an outpost on the fifth or sixth row? Tap it.", fen, last, squares: right, why: "A pawn protects it, and Black's pawns can't attack it any more.",
      no: (s) => (row(s) !== 5 && row(s) !== 6 ? `${s} is on row ${row(s)}. Look on the fifth and sixth.` : game.get(s as Square) ? "Somebody already stands there." : chaser(s) ? `Black's pawn on ${chaser(s)} can chase a knight away from there.` : `None of your pawns protects ${s}.`),
    };
  }),

  "t3-king-activity": ({ random }) => until(() => {
    const [king, star, a, b, c] = some(random, SQUARES, 5);
    if (/[18]/.test(b + c)) return null;
    const black = { [a]: one(random, [..."rbn"]), [b]: "p", [c]: "p" };
    const alone = boardOf(fenOf(black));
    const open = (s: Square) => !alone.attackers(s, "b").length;
    // Nothing to think about where a straight way is free.
    if (![3, 4].includes(far(king, star)) || !open(king) || straight(king, star, open)) return null;
    const fen = fenOf({ [king]: "K", ...black });
    const way = shortest(fen, [star], 5);
    return way.length > far(king, star) && { kind: "trail", ask: `Your king reaches the star in ${way.length} moves. Mind the black pieces.`, fen, stars: [star] };
  }),

  "t3-opposition": ({ random }) => until(() => {
    const fen = fenOf(pawnEnding(random));
    if (!movesToGo(fen)) return null;
    const [only, ...more] = winners(fen);
    if (more.length || boardOf(fen).get(only.slice(0, 2) as Square)?.type !== "k") return null;
    const [mine, lone] = [only.slice(2, 4), kingOf(boardOf(fen), "b")];
    const facing = (file(mine) === file(lone) && Math.abs(row(mine) - row(lone)) === 2) || (row(mine) === row(lone) && Math.abs(file(mine) - file(lone)) === 2);
    return facing && { kind: "win", only: true, ask: "Only one step wins. Face the other king.", fen, why: "One square between the kings, and Black has to give way." };
  }),

  "t3-square-rule": ({ random }) => until(() => {
    const [pawn, lone, king] = some(random, SQUARES, 3);
    const turn = one(random, ["w", "b"] as const);
    if (/[178]/.test(pawn[1]) || row(king) > 2 || far(king, pawn) < 3 || king[0] === pawn[0] || far(lone, pawn) < 2) return null;
    const { steps, king: way } = race(pawn, lone);
    const caught = way <= steps + (turn === "b" ? 1 : 0);
    const fen = fenOf({ [pawn]: "P", [lone]: "k", [king]: "K" }, turn);
    // A king right in front of the pawn or beside it is no race, and neither is one that is hopelessly far away.
    if (!quiet(boardOf(fen)) || Math.abs(way - steps) > 2 || (lone[0] === pawn[0] && row(lone) > row(pawn)) || row(lone) < row(pawn)) return null;
    const why = `The pawn needs ${count(steps, "step")}, the king ${way}, and ${SIDE_NAMES[turn]} moves first.`;
    return { kind: "pick", ask: `The pawn runs. ${SIDE_NAMES[turn]} moves first. Does the black king catch it?`, fen, show: [`${pawn[0]}8`], why, choices: [{ say: "He catches it", no: caught ? undefined : why }, { say: "It gets through", no: caught ? why : undefined }] };
  }),

  "t3-king-pawn": ({ random, short }) => until(() => {
    const fen = fenOf(pawnEnding(random));
    const n = movesToGo(fen);
    if (n < (short ? 3 : 5) || n > (short ? 12 : 9)) return null;
    const good = winners(fen).length;
    return good * 2 <= legal(boardOf(fen)).length && (short ? { kind: "win", only: true, ask: "Which move keeps the win?", fen, why: "Now the pawn gets through, whatever Black does." } : { kind: "win", ask: "Bring the pawn home. Your king leads the way.", fen, why: "A new queen, and nobody can take her." });
  }),

  "t3-promotion": ({ random }) => until(() => {
    const pawns = some(random, [..."abcdefgh"], 3).map((f) => f + (2 + Math.floor(random() * 4)));
    const [lone, king] = some(random, SQUARES.filter((s) => !pawns.includes(s)), 2);
    const fen = fenOf({ ...Object.fromEntries(pawns.map((p) => [p, "P"])), [lone]: "k", [king]: "K" });
    if (!quiet(boardOf(fen)) || row(king) > 1 || row(lone) < 3 || pawns.some((p) => far(p, lone) < 2 || p[0] === king[0])) return null;
    const free = pawns.filter((p) => { const r = race(p, lone); return r.king > r.steps; });
    const said = (p: string) => { const r = race(p, lone); return `It needs ${count(r.steps, "step")} to the last row, and the king needs ${r.king}.`; };
    // The other pawns may bar his way to one that he would catch.
    if (pawns.some((p) => !free.includes(p) && !straight(lone, `${p[0]}8`, (s) => !pawns.some((q) => q !== p && far(q, s) === 1 && row(q) < row(s) && q[0] !== s[0])))) return null;
    return free.length === 1 && { kind: "tap", ask: "White moves. One pawn can't be caught by the king. Tap it.", fen, squares: free, why: said(free[0]), no: (s) => (pawns.includes(s) ? `${said(s)} He catches it.` : "Look at the pawns, and count their steps.") };
  }),

  "t3-queen-mate": mating("Q", "Checkmate with king and queen.", [3, 6]),
  "t3-rook-mate": mating("R", "Checkmate with king and rook.", [4, 8]),
};

/** King and pawn against king, the kings near the pawn. */
function pawnEnding(random: Random): Record<string, string> {
  const pawn = one(random, [..."bcdefg"]) + one(random, [..."2345"]);
  const close = SQUARES.filter((s) => s !== pawn && far(s, pawn) < 4);
  const king = one(random, close);
  const lone = one(random, close.filter((s) => far(s, king) > 1));
  return { [pawn]: "P", [king]: "K", [lone]: "k" };
}

function mating(man: "Q" | "R", ask: string, [least, most]: [number, number]): Make {
  return ({ random, short }) => until(() => {
    const [king, lone, at] = some(random, SQUARES, 3);
    const fen = fenOf({ [king]: "K", [lone]: "k", [at]: man });
    if (!quiet(boardOf(fen))) return null;
    const n = movesToGo(fen);
    return n >= (short ? 1 : least) && n <= (short ? 2 : most) && { kind: "win", ask, fen };
  });
}

/** Which tables a skill needs before it can make tasks. */
export const NEEDS: Record<string, Helper> = { "t3-opposition": "p", "t3-king-pawn": "p", "t3-queen-mate": "q", "t3-rook-mate": "r" };
export const drill = (skill: string, kit: Kit): Task => DRILLS[skill](kit);
export const SKILLS = Object.keys(DRILLS);
