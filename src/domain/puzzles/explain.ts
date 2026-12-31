/**
 * Why a move is wrong and why the answer works, in one or two plain sentences. Only facts read off the board:
 * `npm run test:reasons` replays every claim.
 */
import { Chess, SQUARES, type Color, type PieceSymbol, type Square } from "chess.js";
import { boardOf, PIECE_NAMES as NAMES, SIDE_NAMES, WORTH } from "@/domain/chess/men";
import { genMoves, isLegal, makeMove, unmakeMove, uciOf, type SMove } from "@/domain/chess/search";

export interface Reason {
  text: string;
  /** The opponent's answer that shows it on the board (UCI). */
  reply?: string;
  /** Points it costs, if any. */
  cost?: number;
}

export const play = (game: Chess, uci: string) => game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
const other = (side: Color): Color => (side === "w" ? "b" : "w");
const kingOf = (game: Chess, side: Color) => game.findPiece({ type: "k", color: side })[0] as Square | undefined;
const list = (words: string[]) => words.join(", ").replace(/, ([^,]*)$/, " and $1");
const points = (m: Pick<SMove, "captured" | "promotion">) => (m.captured ? WORTH[m.captured] : 0) + (m.promotion === "q" ? WORTH.q - WORTH.p : 0);

// The engine's moves instead of chess.js's own: a reason must be there at once on a slow phone, too.
export const legal = (game: Chess) => genMoves(game).filter((m) => isLegal(game, m));
/** Looks at the board after a legal move, and takes the move back. */
function after<T>(game: Chess, m: SMove, look: () => T): T {
  makeMove(game, m);
  const seen = look();
  unmakeMove(game);
  return seen;
}
const mates = (game: Chess) => legal(game).find((m) => after(game, m, () => game.isCheckmate()));
const takesBack = (game: Chess, m: SMove) => after(game, m, () => legal(game).some((n) => n.captured && n.to === m.to));
/** What the side to move can take for nothing. */
export const free = (game: Chess) => legal(game).filter((m) => m.captured && !takesBack(game, m));

/** Points that the side to move can win by taking, when the other side takes back as well as it can. From `enough` on, more makes no difference. */
function spoils(game: Chess, depth = 4, enough = Infinity): number {
  let best = 0;
  if (!depth) return best;
  for (const m of genMoves(game).filter(points).sort((a, b) => points(b) - points(a))) {
    if (points(m) <= best || best >= enough) break;
    if (!makeMove(game, m)) continue;
    best = Math.max(best, points(m) - (game.isCheckmate() ? 0 : spoils(game, depth - 1, points(m) - best)));
    unmakeMove(game);
  }
  return best;
}

/** Men of the other side that the man on `square` attacks and that can't shrug it off: the king, a bigger one, or one without protection. */
function targets(game: Chess, square: Square): Square[] {
  const me = game.get(square)!;
  const them = other(me.color);
  return game.board().flat().flatMap((p) => {
    if (!p || p.color !== them || p.type === "p" || !game.attackers(p.square, me.color).includes(square)) return [];
    return p.type === "k" || WORTH[p.type] > WORTH[me.type] || !game.attackers(p.square, them).length ? [p.square] : [];
  });
}

/** A man of `side` that may not leave its line, because its king stands behind it. */
export function pinned(game: Chess, side: Color, square: Square): boolean {
  const king = kingOf(game, side);
  const man = game.get(square);
  if (!king || !man || man.color !== side || man.type === "k") return false;
  const without = new Chess(game.fen(), { skipValidation: true });
  without.remove(square);
  return without.attackers(king, other(side)).length > game.attackers(king, other(side)).length;
}

/** Why a piece may not go where it could: its king would be attacked, or can't castle. `by` attacks. Nothing for squares it doesn't reach anyway. */
export function barred(game: Chess, from: Square, to: Square): { text: string; by?: Square } | null {
  const me = game.turn();
  const king = kingOf(game, me);
  const man = game.get(from);
  if (!king || man?.color !== me) return null;
  const hunter = (board: Chess, square: Square) => board.attackers(square, other(me))[0] as Square | undefined;
  const the = (by: Square) => `the ${NAMES[game.get(by)!.type]} on ${by}`;
  const The = (by: Square) => `The${the(by).slice(3)}`;
  const move = genMoves(game).find((m) => m.from === from && m.to === to);
  if (move) {
    if (isLegal(game, move)) return null;
    const now = hunter(game, king);
    if (now && from !== king) return { text: `First your king: ${the(now)} attacks him.`, by: now };
    const then = boardOf(game.fen());
    then.remove(from);
    if (move.captured) then.remove(game.get(to) ? to : ((to[0] + from[1]) as Square)); // in passing the pawn stands beside
    then.put(man, to);
    const by = hunter(then, from === king ? to : king)!;
    return { text: `Not there: ${the(by)} would attack your king.`, by };
  }

  // Castling, when king and rook stand where a game begins.
  const row = me === "w" ? "1" : "8";
  if (from !== king || king !== `e${row}` || !(to === `g${row}` || to === `c${row}`)) return null;
  const short = to[0] === "g";
  const rook = game.get(`${short ? "h" : "a"}${row}` as Square);
  if (rook?.type !== "r" || rook.color !== me) return null;
  if (!game.getCastlingRights(me)[short ? "k" : "q"]) return { text: "Your king or this rook has moved before, so you can't castle any more." };
  if ((short ? ["f", "g"] : ["d", "c", "b"]).some((f) => game.get(`${f}${row}` as Square))) return { text: "First the squares between king and rook must be empty." };
  const now = hunter(game, king);
  if (now) return { text: `${The(now)} gives check, and a king in check may not castle.`, by: now };
  const crossed = `${short ? "f" : "d"}${row}` as Square;
  const by = hunter(game, crossed);
  if (by) return { text: `${The(by)} attacks ${crossed}, and your king may not cross it.`, by };
  const there = hunter(game, to);
  return there ? { text: `Not there: ${the(there)} would attack your king.`, by: there } : null;
}

/** What is wrong with a legal move that isn't the answer. `line` is the solution from here on; without it only a punishment counts. */
export function whyNot(fen: string, uci: string, line: string[]): Reason | null {
  const game = boardOf(fen);
  const me = game.turn();
  const them = SIDE_NAMES[other(me)];
  const deadBefore = game.isInsufficientMaterial();
  const move = play(game, uci);
  const mine = NAMES[move.piece];
  if (kingOf(game, other(me))) {
    if (game.isStalemate()) return { text: `${them} has no move left, and that is stalemate. The game is a draw.`, cost: 50 };
    if (game.isInsufficientMaterial() && !deadBefore) return { text: "Now neither side has enough pieces left to win. The game is a draw." };
  }

  if (line[0]?.length === 5 && move.promotion !== "q" && uci.slice(0, 4) === line[0].slice(0, 4)) return { text: `A queen is worth more than a ${NAMES[move.promotion!]}.` };

  const answers = legal(game);
  const mate = mates(game);
  if (mate) return { text: `${them} answers with checkmate: ${NAMES[mate.piece]} to ${mate.to}.`, reply: uciOf(mate), cost: 100 };

  const end = boardOf(fen);
  for (const u of line) play(end, u);
  const toMate = line.length > 0 && end.isCheckmate();
  let parry: Reason | undefined;
  if (game.isCheck()) {
    const taker = answers.filter((m) => m.captured && m.to === move.to).sort((a, b) => WORTH[a.piece] - WORTH[b.piece]).find((m) => !takesBack(game, m) || WORTH[m.piece] < WORTH[m.captured!]);
    const step = answers.find((m) => m.piece === "k" && !m.captured);
    const block = answers.find((m) => m.piece !== "k" && !m.captured);
    if (taker) parry = { text: `Check, but ${them}'s ${NAMES[taker.piece]} takes your ${NAMES[taker.captured!]}.`, reply: uciOf(taker) };
    else if (step) parry = { text: `Check, but the king slips away to ${step.to}.`, reply: uciOf(step) };
    else if (block) parry = { text: `Check, but ${them}'s ${NAMES[block.piece]} steps in between.`, reply: uciOf(block) };
    if (toMate && parry) return parry;
  }

  // The answer that costs the most, unless it walks into checkmate.
  let loss = 0;
  let worst: SMove | undefined;
  for (const m of answers) {
    const most = points(m) - points(move);
    if (!points(m) || most <= loss) continue;
    const lost = after(game, m, () => most - spoils(game, 4, most - loss));
    if (lost > loss && !after(game, m, () => mates(game))) [loss, worst] = [lost, m];
  }
  if (worst && loss >= 2) {
    const simple = points(worst) - (takesBack(game, worst) ? WORTH[worst.promotion ?? worst.piece] : 0) - points(move);
    if (simple >= 2)
      return {
        reply: uciOf(worst),
        cost: loss,
        text: worst.promotion ? `${them}'s pawn becomes a ${NAMES[worst.promotion]} on ${worst.to}.`
          : worst.to === move.to ? `Your ${NAMES[worst.captured!]} isn't safe on ${worst.to}: ${them}'s ${NAMES[worst.piece]} takes it.`
          : `${them}'s ${NAMES[worst.piece]} takes your ${NAMES[worst.captured!]} on ${worst.to}.`,
      };
  }
  if (!line.length) return null;

  const won = points(move) - Math.max(0, loss + points(move));
  const wins = move.captured && won >= 1;
  if (toMate) {
    const better = line.length > 1 ? "You can force checkmate here." : "There is a checkmate here.";
    if (wins) return { text: `That wins a ${NAMES[move.captured!]}, but the king is worth more. ${better}` };
    if (game.isCheck()) return { text: `That check isn't the last word. ${better}` };
    return { text: `That doesn't attack the king. ${better}` };
  }
  if (!move.captured) {
    if (parry) return { ...parry, text: `${parry.text} ${goal(fen, line)}` };
    // What the move attacks may still have a safe place to go to.
    for (const from of targets(game, move.to)) {
      const flight = answers.find((m) => m.from === from && !m.captured && after(game, m, () => spoils(game, 2) === 0));
      if (flight) return { text: `The ${NAMES[flight.piece]} you attack moves away to ${flight.to}. ${goal(fen, line)}`, reply: uciOf(flight) };
    }
    if (move.piece !== "k" && !game.board().flat().some((p) => p && p.color !== me && game.attackers(p.square, me).includes(move.to))) return { text: `On ${move.to} your ${mine} attacks nothing. ${goal(fen, line)}` };
  }
  const verdict = wins ? `That wins a ${NAMES[move.captured!]}, but there is more here.`
    : move.captured && answers.some((m) => m.captured && m.to === move.to) ? "That is only an even trade."
    : game.isCheck() ? "You can do better than that check."
    : `That ${mine} move misses the chance.`;
  return { text: `${verdict} ${goal(fen, line)}` };
}

/** What a coach says about a move in a match: only when it costs something that another move keeps. */
export function warning(fen: string, uci: string): Reason | null {
  const said = whyNot(fen, uci, []);
  if (!said?.cost) return null;
  const game = boardOf(fen);
  const men = (side: Color) => game.board().flat().reduce((sum, p) => sum + (p?.color === side ? WORTH[p.type] : 0), 0);
  if (!said.reply && men(game.turn()) <= men(other(game.turn()))) return null; // stalemate is a gift for whoever is behind
  const most = said.cost - 2;
  return legal(game).some((m) => (whyNot(fen, uciOf(m), [])?.cost ?? 0) <= most) ? said : null;
}

/** What a move does on the board: the most telling fact, or nothing. */
export function does(fen: string, uci: string): string {
  const before = boardOf(fen);
  const game = boardOf(fen);
  const me = game.turn();
  const them = other(me);
  const move = play(game, uci);
  if (move.isKingsideCastle() || move.isQueensideCastle()) return "The king goes to safety.";
  if (game.isCheck()) return "It gives check.";
  const at = (s: Square) => `the ${NAMES[game.get(s)!.type]} on ${s}`;
  const again = legal(boardOf(game.fen().replace(/ [wb] (\S+) \S+/, ` ${me} $1 -`))); // if the other side did nothing
  const hit = targets(game, move.to).filter((s) => again.some((m) => m.from === move.to && m.to === s)).sort((a, b) => WORTH[game.get(b)!.type] - WORTH[game.get(a)!.type]);
  if (hit.length) return `It attacks ${at(hit[0])}.`;
  if (before.attackers(move.from, them).length && !game.attackers(move.to, them).length) return `On ${move.to} nothing attacks it.`;
  const kept = game.board().flat().find((p) => p?.color === me && p.type !== "k" && p.square !== move.to && before.attackers(p.square, them).length > before.attackers(p.square, me).length && game.attackers(p.square, me).includes(move.to));
  if (kept) return `It protects ${at(kept.square)}.`;
  // Quiet moves: what they take, guard or reach.
  if (move.captured && !move.isEnPassant()) return `It takes the ${NAMES[move.captured]} on ${move.to}.`;
  if (move.promotion) return "";
  if (move.piece === "p") return `From ${move.to} it guards ${list(SQUARES.filter((s) => game.attackers(s, me).includes(move.to)))}.`;
  const room = (moves: SMove[], from: Square) => moves.filter((m) => m.from === from).length;
  const [was, now] = [room(legal(before), move.from), room(again, move.to)];
  return now >= was + 2 && !before.isCheck() ? `From ${move.to} it reaches ${now} squares, from ${move.from} only ${was}.` : "";
}

/** What to look for, without giving the move away. */
export function goal(fen: string, line: string[]): string {
  const game = boardOf(fen);
  const them = other(game.turn());
  const whose = SIDE_NAMES[them];
  const held = game.board().flat().find((p) => p && line.some((u) => u.slice(2, 4) === p.square) && pinned(game, them, p.square));
  const best = play(game, line[0]);
  const end = new Chess(game.fen(), { skipValidation: true });
  for (const u of line.slice(1)) play(end, u);
  if (end.isCheckmate()) return line.length > 1 ? `Checkmate in ${(line.length + 1) / 2} moves: start with a ${/[+#]/.test(best.san) ? "check" : "quiet move"}.` : "One move is checkmate.";
  if (line.some((u, i) => i % 2 === 0 && u[4] === "q")) return "One of your pawns can become a queen.";
  if (best.captured && !legal(game).some((m) => m.captured && m.to === best.to)) return `${whose} left a ${NAMES[best.captured]} undefended.`;
  if (targets(game, best.to).length > 1) return "One move attacks two pieces at once.";
  if (held) return `${whose}'s ${NAMES[held.type]} on ${held.square} is pinned.`;
  if (best.san.includes("+")) return "A check wins something here.";
  if (best.captured) return "One capture wins more than it costs.";
  return "Find a threat with no answer.";
}

const neighbours = (square: Square) => {
  const [f, r] = [square.charCodeAt(0), Number(square[1])];
  return [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [f + x, r + y])).filter(([x, y]) => (x !== f || y !== r) && x >= 97 && x <= 104 && y >= 1 && y <= 8).map(([x, y]) => (String.fromCharCode(x) + y) as Square);
};

/** One way out of a check, or simply a move that is still there. */
export function wayOut(game: Chess): string {
  const all = legal(game);
  const m = all.find((m) => m.piece !== "k" && m.captured) ?? all.find((m) => m.piece !== "k") ?? all[0];
  if (m.piece !== "k" && game.inCheck()) return m.captured ? `The ${NAMES[m.piece]} on ${m.from} takes the ${NAMES[m.captured]}.` : `The ${NAMES[m.piece]} on ${m.from} steps in between on ${m.to}.`;
  return m.captured ? `The ${NAMES[m.piece]} can take the ${NAMES[m.captured]} on ${m.to}.` : `The ${NAMES[m.piece]} can go to ${m.to}.`;
}

/** Why nothing helps the king any more. */
export function whyMate(game: Chess): string {
  const side = game.turn();
  const king = kingOf(game, side)!;
  const by = game.attackers(king, other(side));
  const own = neighbours(king).filter((s) => game.get(s)?.color === side);
  if (own.length === neighbours(king).length) return "The king's own pieces stand on every square around him.";
  if (by.length > 1) return "Nothing helps against two checks at once.";
  const guard = neighbours(king).includes(by[0]) ? game.attackers(by[0], other(side))[0] : undefined;
  if (guard) return `Your ${NAMES[game.get(guard)!.type]} on ${guard} protects it from the king.`;
  if (own.length > 1) return `The king is shut in by his own pieces${own.length < 4 ? ` on ${list(own.sort())}` : ""}.`;
  return "Every square around the king is covered.";
}

/** The idea behind the first move: a sentence about the board right after it, or nothing. */
function idea(fen: string, line: string[]): string {
  const before = boardOf(fen);
  const game = boardOf(fen);
  const me = game.turn();
  const first = play(game, line[0]);
  const name = NAMES[first.promotion ?? first.piece];
  const mine = line.slice(2).filter((_, i) => i % 2 === 0);
  const later = mine.map((u) => u.slice(2, 4) as Square);
  const at = (s: Square) => NAMES[game.get(s)!.type];
  const hit = targets(game, first.to).sort((a, b) => WORTH[game.get(a)!.type] - WORTH[game.get(b)!.type]);
  if (hit.length > 1 && mine.some((u) => u.startsWith(first.to) && hit.includes(u.slice(2, 4) as Square))) {
    const names = [...new Set(hit.map(at))];
    return `The ${name} on ${first.to} attacks ${names.length > 1 ? `the ${list(names)}` : `${["", "", "two", "three"][hit.length]} ${names[0]}s`} at once.`;
  }

  // A line that opened behind the man that moved.
  for (const p of game.board().flat()) {
    if (!p || p.color === me || p.type === "p") continue;
    const slider = game.attackers(p.square, me).find((s) => s !== first.to && !before.attackers(p.square, me).includes(s));
    if (slider && (p.type === "k" || later.includes(p.square))) return `The ${name} stepped aside: now your ${at(slider)} attacks the ${at(p.square)}.`;
  }

  // Something behind the man that was attacked.
  for (const front of hit) {
    const without = new Chess(game.fen(), { skipValidation: true });
    without.remove(front);
    const behind = later.find((s) => game.get(s)?.color === other(me) && !game.attackers(s, me).includes(first.to) && without.attackers(s, me).includes(first.to));
    if (behind) return `The ${name} attacks the ${at(front)}, and behind it stands a ${at(behind)}.`;
  }

  if (first.captured) {
    const guarded = later.find((s) => before.get(s)?.color === other(me) && before.attackers(s, other(me)).includes(first.to));
    if (guarded) return `The ${NAMES[first.captured]} you took protected the ${NAMES[before.get(guarded)!.type]} on ${guarded}.`;
    if (pinned(before, other(me), first.to)) return `The ${NAMES[first.captured]} on ${first.to} was pinned: behind it stood its king.`;
    if (!legal(game).some((m) => m.captured && m.to === first.to)) {
      const guard = game.attackers(first.to, other(me)).find((s) => pinned(game, other(me), s));
      if (guard) return `The ${at(guard)} on ${guard} is pinned, so it couldn't protect ${first.to}.`;
      if (!game.attackers(first.to, other(me)).length) return `Nothing protected the ${NAMES[first.captured]} on ${first.to}.`;
    }
  }
  const held = later.find((s) => pinned(game, other(me), s));
  if (held) return `The ${at(held)} on ${held} was pinned: behind it stood its king.`;
  return "";
}

/** Why the answer works, once the whole line is on the board. Empty when there is nothing to show for it. */
export function whyRight({ fen, line }: { fen: string; line: string[] }): string {
  const game = boardOf(fen);
  const me = game.turn();
  const moves = line.map((u) => play(game, u));
  const last = moves.at(-1)!;
  if (game.isCheckmate()) return `Checkmate with the ${NAMES[last.promotion ?? last.piece]} on ${last.to}. ${whyMate(game)}`;

  const won = moves.flatMap((m) => (m.color === me && m.captured ? [m.captured] : []));
  const lost = moves.flatMap((m) => (m.color !== me && m.captured ? [m.captured] : []));
  // What the other side can still take back.
  const back = legal(game).filter((m) => m.captured).map((m) => ({ m, net: after(game, m, () => points(m) - spoils(game)) })).sort((a, b) => b.net - a.net)[0];
  if (back?.net > 0) lost.push(back.m.captured!);
  const crowned = moves.some((m) => m.color === me && m.promotion === "q") && !(back?.net > 0 && back.m.to === last.to && last.promotion);
  for (const kind of [...lost]) {
    const i = won.indexOf(kind);
    if (i < 0) continue;
    won.splice(i, 1);
    lost.splice(lost.indexOf(kind), 1);
  }
  const total = (men: PieceSymbol[]) => men.reduce((sum, k) => sum + WORTH[k], 0);
  if (total(won) - total(lost) + (crowned ? 8 : 0) < 2) return "";
  const some = (men: PieceSymbol[]) => list([...new Set(men)].sort((a, b) => WORTH[b] - WORTH[a]).map((k) => { const n = men.filter((m) => m === k).length; return n > 1 ? `${["", "", "two", "three"][n] ?? n} ${NAMES[k]}s` : `a ${NAMES[k]}`; }));
  const gain = !crowned ? `You win ${some(won)}${lost.length ? ` for ${some(lost)}` : ""}.`
    : won.length === 1 && !lost.length ? `You win ${some(won)}, and your pawn becomes a queen.` : "Your pawn becomes a new queen.";
  const how = idea(fen, line);
  // Two lines below the board of the smallest iPhone.
  const fits = how.length + gain.length < 90;
  return `${how} ${fits ? gain : crowned ? "Your pawn becomes a new queen." : "You win more than you give."}`.trim();
}
