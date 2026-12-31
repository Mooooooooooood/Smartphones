/** Judges what the app says about a move: replays every claim on the board, without the code that made it. */
import { Chess, SQUARES, type Move, type Square } from "chess.js";
import { does, whyNot, whyRight } from "../src/domain/puzzles/explain.ts";
import type { Puzzle } from "../src/content/puzzles/index.ts";

const other = (c: "w" | "b") => (c === "w" ? "b" : "w");
/** Would the king of this man be attacked if the man weren't there? */
function isPinned(game: Chess, square: Square): boolean {
  const man = game.get(square);
  if (!man) return false;
  const without = new Chess(game.fen(), { skipValidation: true });
  without.remove(square);
  const king = without.findPiece({ type: "k", color: man.color })[0];
  return without.attackers(king, other(man.color)).length > game.attackers(king, other(man.color)).length;
}
const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" } as const;
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

/** Characters that fit in two lines below the board on the smallest iPhone. */
export const TWO_LINES = 90;

/** What is false in what was said about `uci`, or null. Knows the rules of chess and the English of the sentences, nothing else. */
export function falseClaim(fen: string, uci: string, line: string[]): string | null {
  const said = whyNot(fen, uci, line);
  if (!said || said.text.length < 20) return "no reason";
  if (said.text.length > TWO_LINES) return `too long: ${said.text}`;
  const wrong = (what: string) => `${what}: "${said.text}"`;
  if (/\bm[ae]n\b/.test(said.text)) return wrong("beginners know pieces, not men");
  const game = new Chess(fen);
  const me = game.turn();
  const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const text = said.text;
  if (/^A queen is worth more/.test(text)) return move.promotion && move.promotion !== "q" && uci.slice(0, 4) === line[0].slice(0, 4) ? null : wrong("no smaller man");
  if (/stalemate/.test(text)) return game.isStalemate() ? null : wrong("not stalemate");
  if (/neither side/.test(text)) return game.isInsufficientMaterial() ? null : wrong("somebody can still win");

  if (said.reply) {
    const legal = game.moves({ verbose: true }).find((m) => m.lan === said.reply);
    if (!legal) return wrong(`the answer ${said.reply} isn't legal`);
    if (/answers with checkmate/.test(text)) {
      game.move(legal);
      return game.isCheckmate() && text.includes(`${NAMES[legal.piece]} to ${legal.to}`) ? null : wrong("no mate");
    }
    const grown = text.match(/^\w+'s pawn becomes a (\w+) on (\w\d)\.$/);
    if (grown) return legal.promotion && NAMES[legal.promotion] === grown[1] && legal.to === grown[2] ? null : wrong("no such new piece");
    const fled = text.match(/^The (\w+) you attack moves away to (\w\d)\./);
    if (fled) return NAMES[legal.piece] === fled[1] && legal.to === fled[2] && game.attackers(legal.from, me).includes(move.to) && !legal.captured ? null : wrong("no such flight");
    if (/slips away to/.test(text)) return legal.piece === "k" && !legal.captured && move.san.includes("+") && text.includes(legal.to) ? null : wrong("no such escape");
    if (/steps in between/.test(text)) return legal.piece !== "k" && !legal.captured && move.san.includes("+") && text.includes(NAMES[legal.piece]) ? null : wrong("nothing steps in between");
    // Everything else with an answer says that a piece is taken.
    if (!legal.captured) return wrong("nothing is taken");
    if (!text.includes(`${NAMES[legal.piece]} takes`)) return wrong(`it is the ${NAMES[legal.piece]} that takes`);
    if (!text.includes(`your ${NAMES[legal.captured]}`) && !text.includes(`Your ${NAMES[legal.captured]}`)) return wrong(`a ${NAMES[legal.captured]} is taken`);
    if (/^Check, but/.test(text)) return legal.to === move.to ? null : wrong("another piece is taken");
    // A real loss: at least two points less than before, even if I take back at once.
    game.move(legal);
    const back = game.moves({ verbose: true }).some((m) => m.to === legal.to && m.captured);
    const loss = WORTH[legal.captured] - (back ? WORTH[legal.promotion ?? legal.piece] : 0) - (move.captured ? WORTH[move.captured] : 0);
    return loss >= 2 ? null : wrong(`only ${loss} points lost`);
  }

  // Nothing punishes the move, so the text says what it missed.
  const idle = text.match(/^On (\w\d) your (\w+) attacks nothing\./);
  if (idle && (idle[1] !== move.to || idle[2] !== NAMES[move.piece] || game.board().flat().some((p) => p && p.color !== me && game.attackers(p.square, me).includes(move.to)))) return wrong("it attacks something");
  if (/doesn't attack the king/.test(text) && game.isCheck()) return wrong("it is check");
  const misses = text.match(/^That (\w+) move misses the chance\./);
  if (misses && misses[1] !== NAMES[move.piece]) return wrong(`a ${NAMES[move.piece]} moved`);
  if (/^That wins a/.test(text)) {
    if (!move.captured) return wrong("nothing was won");
    if (!text.includes(NAMES[move.captured])) return wrong(`it took a ${NAMES[move.captured]}`);
  }
  if (/even trade/.test(text)) {
    const back = game.moves({ verbose: true }).some((m) => m.to === move.to && m.captured);
    if (!move.captured || !back) return wrong("no trade");
  }
  if (/check/.test(text.split(/[.:]/)[0]) && /^(That|A) check/.test(text) && !game.isCheck()) return wrong("no check");

  // What the right move does.
  const right = new Chess(fen);
  const best = right.move({ from: line[0].slice(0, 2), to: line[0].slice(2, 4), promotion: line[0][4] });
  const them = me === "w" ? "b" : "w";
  const end = new Chess(fen);
  for (const u of line) end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  if (/checkmate/i.test(text) && !end.isCheckmate()) return wrong("there is no checkmate");
  if (/left a (\w+) undefended/.test(text)) {
    const free = best.captured && !right.moves({ verbose: true }).some((m) => m.to === best.to && m.captured);
    if (!free || !text.includes(NAMES[best.captured!])) return wrong("not free");
  }
  if (/attacks two pieces at once/.test(text)) {
    const hit = right.board().flat().filter((p) => p && p.color === them && right.attackers(p.square, me).includes(best.to));
    if (hit.length < 2) return wrong("it attacks fewer than two");
  }
  if (/become a queen/.test(text) && !line.some((u, i) => i % 2 === 0 && u[4] === "q")) return wrong("no pawn becomes a queen");
  const pinned = text.match(/(\w+) on (\w\d) is pinned/);
  if (pinned && ![new Chess(fen), right].some((g) => {
    const p = g.get(pinned[2] as Square);
    return p && p.color === them && NAMES[p.type] === pinned[1] && isPinned(g, pinned[2] as Square);
  })) return wrong("not pinned");
  if (/A check wins something/.test(text) && !best.san.includes("+")) return wrong("the answer is no check");
  if (/a threat with no answer/.test(text) && (best.captured || best.san.includes("+"))) return wrong("the answer is more than a threat");
  if (/One capture/.test(text) && !best.captured) return wrong("the answer is no capture");
  if (/One move is checkmate/.test(text) && !best.san.includes("#")) return wrong("not in one move");
  const count = text.match(/Checkmate in (\d) moves: start with a (check|quiet move)/);
  if (count && (Number(count[1]) !== (line.length + 1) / 2 || (count[2] === "check") !== right.isCheck())) return wrong("another way to mate");
  return null;
}

/** What is false in the fact about a quiet move, or null. Nothing to say is no fault. */
export function falseFact(fen: string, uci: string): string | null {
  const text = does(fen, uci);
  if (!text) return null;
  const [was, now] = [new Chess(fen), new Chess(fen)];
  const m = now.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const them = other(m.color);
  const wrong = (what: string) => `${what}: "${text}"`;
  const seen = (g: Chess, s: Square) => new Set(g.moves({ square: s, verbose: true }).map((x) => x.to)).size;
  const twice = new Chess(now.fen().replace(/ [wb] (\S+) \S+/, ` ${m.color} $1 -`)); // the same side moves again
  let s: RegExpMatchArray | null;
  if ((s = text.match(/^It takes the (\w+) on (\w\d)\.$/))) return m.to === s[2] && m.captured && NAMES[m.captured] === s[1] && was.get(m.to) ? null : wrong("takes something else");
  if ((s = text.match(/^From (\w\d) it reaches (\d+) squares, from (\w\d) only (\d+)\.$/))) return s[1] === m.to && s[3] === m.from && !was.isCheck() && +s[2] === seen(twice, m.to) && +s[4] === seen(was, m.from) && +s[2] >= +s[4] + 2 ? null : wrong("counted wrong");
  if ((s = text.match(/^From (\w\d) it guards (\w\d)(?: and (\w\d))?\.$/))) return m.piece === "p" && s[1] === m.to && SQUARES.filter((x) => now.attackers(x, m.color).includes(m.to)).join() === [s[2], s[3]].filter(Boolean).join() ? null : wrong("guards other squares");
  const named = text.match(/ the (\w+) on (\w\d)\.$/);
  const man = named && now.get(named[2] as Square);
  if (named && NAMES[man!.type] !== named[1]) return wrong("another man stands there");
  if (/^The king goes to safety/.test(text)) return /^O-O/.test(m.san) ? null : wrong("no castling");
  if (/^It gives check/.test(text)) return now.isCheck() ? null : wrong("no check");
  if (/^It attacks/.test(text)) {
    const [board, , castling] = now.fen().split(" ");
    const again = new Chess(`${board} ${m.color} ${castling} - 0 1`); // the attacker moves twice
    return man!.color === them && again.moves({ verbose: true }).some((x) => x.from === m.to && x.to === named![2]) ? null : wrong("no attack");
  }
  if (/^It protects/.test(text)) return man!.color === m.color && now.attackers(named![2] as Square, m.color).includes(m.to) && was.attackers(named![2] as Square, them).length > was.attackers(named![2] as Square, m.color).length ? null : wrong("no protection that was needed");
  if (/^On \w\d nothing attacks it/.test(text)) return text.includes(m.to) && was.attackers(m.from, them).length && !now.attackers(m.to, them).length ? null : wrong("not safer");
  return wrong("unknown sentence");
}

/** What is false in the praise after the last move, or null. Every sentence has to be one that this function knows how to check. */
export function falsePraise(p: Pick<Puzzle, "fen" | "line">): string | null {
  const text = whyRight(p);
  const end = new Chess(p.fen);
  const me = end.turn();
  const them = other(me);
  const moves: Move[] = p.line.map((u) => end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
  const before = new Chess(p.fen);
  const first = new Chess(moves[0].after);
  const from = moves[0].to;
  const wrong = (what: string) => `${what}: "${text}"`;
  const is = (g: Chess, square: string, color: "w" | "b", name: string) => { const m = g.get(square as Square); return m?.color === color && NAMES[m.type] === name; };
  const men = (g: Chess, color: "w" | "b", name: string) => g.board().flat().flatMap((m) => (m && m.color === color && NAMES[m.type] === name ? [m.square] : []));
  const neighbours = (s: string) => [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => String.fromCharCode(s.charCodeAt(0) + x) + (Number(s[1]) + y))).filter((n) => n !== s && /^[a-h][1-8]$/.test(n));

  if (/checkmate/i.test(text) !== end.isCheckmate()) return wrong("checkmate or not");
  if (text.length > TWO_LINES) return wrong(`too long (${text.length})`);
  for (const said of text.match(/[^.]+\./g) ?? []) {
    const s = said.trim();
    let m: RegExpMatchArray | null;
    if ((m = s.match(/^Checkmate with the (\w+) on (\w\d)\.$/))) { if (moves.at(-1)!.to !== m[2] || !is(end, m[2], me, m[1])) return wrong("another piece mates"); }
    else if ((m = s.match(/^Your (\w+) on (\w\d) protects it from the king\.$/))) { if (!is(end, m[2], me, m[1]) || !end.attackers(moves.at(-1)!.to, me).includes(m[2] as Square)) return wrong("no protection"); }
    else if ((m = s.match(/^The king is shut in by his own pieces(?: on ([\w, ]+))?\.$/))) {
      const king = end.findPiece({ type: "k", color: them })[0];
      const own = neighbours(king).filter((n) => end.get(n as Square)?.color === them).sort();
      if (own.length < 2 || (m[1] && m[1] !== own.join(", ").replace(/, ([^,]*)$/, " and $1"))) return wrong(`his own men are on ${own}`);
    } else if (/^The king's own pieces stand on every square around him\.$/.test(s)) { if (neighbours(end.findPiece({ type: "k", color: them })[0]).some((n) => end.get(n as Square)?.color !== them)) return wrong("there is room"); }
    else if (/^Nothing helps against two checks at once\.$/.test(s)) { if (end.attackers(end.findPiece({ type: "k", color: them })[0], me).length < 2) return wrong("one check"); }
    else if (/^Every square around the king is covered\.$/.test(s)) continue; // true of every checkmate
    else if ((m = s.match(/^The (\w+) on (\w\d) attacks (?:the ([\w, ]+)|(two|three) (\w+)s) at once\.$/))) {
      const hit = first.board().flat().filter((x) => x && x.color === them && first.attackers(x.square, me).includes(from)).map((x) => NAMES[x!.type]);
      const claimed = m[3] ? m[3].split(/, | and /) : Array(m[4] === "two" ? 2 : 3).fill(m[5]);
      if (m[2] !== from || !is(first, from, me, m[1]) || claimed.length < 2 || !claimed.every((n) => hit.includes(n)) || (m[4] && hit.filter((n) => n === m![5]).length < claimed.length)) return wrong(`it attacks ${hit}`);
    } else if ((m = s.match(/^The (\w+) stepped aside: now your (\w+) attacks the (\w+)\.$/))) {
      const opened = men(first, them, m[3]).some((t) => first.attackers(t, me).some((a) => a !== from && is(first, a, me, m![2]) && !before.attackers(t, me).includes(a)));
      if (!opened || NAMES[moves[0].piece] !== m[1]) return wrong("no line opened");
    } else if ((m = s.match(/^The (\w+) attacks the (\w+), and behind it stands a (\w+)\.$/))) {
      const lined = men(first, them, m[2]).some((front) => {
        if (!first.attackers(front, me).includes(from)) return false;
        const step = [0, 1].map((i) => Math.sign(front.charCodeAt(i) - from.charCodeAt(i)));
        for (let s = [front.charCodeAt(0) + step[0], front.charCodeAt(1) + step[1]]; /^[a-h][1-8]$/.test(String.fromCharCode(...s)); s = [s[0] + step[0], s[1] + step[1]]) {
          const man = first.get(String.fromCharCode(...s) as Square);
          if (man) return man.color === them && NAMES[man.type] === m![3];
        }
        return false;
      });
      if (!lined) return wrong("nothing behind it");
    } else if ((m = s.match(/^The (\w+) you took protected the (\w+) on (\w\d)\.$/))) { if (!is(before, from, them, m[1]) || !is(before, m[3], them, m[2]) || !before.attackers(m[3] as Square, them).includes(from)) return wrong("no protection"); }
    else if ((m = s.match(/^The (\w+) on (\w\d) was pinned: behind it stood its king\.$/))) { if (![before, first].some((g) => is(g, m![2], them, m![1]) && isPinned(g, m![2] as Square))) return wrong("not pinned"); }
    else if ((m = s.match(/^The (\w+) on (\w\d) is pinned, so it couldn't protect (\w\d)\.$/))) { if (!is(first, m[2], them, m[1]) || !isPinned(first, m[2] as Square) || m[3] !== from || !first.attackers(from, them).includes(m[2] as Square)) return wrong("not so"); }
    else if ((m = s.match(/^Nothing protected the (\w+) on (\w\d)\.$/))) { if (!is(before, m[2], them, m[1]) || m[2] !== from || first.attackers(from, them).length) return wrong("it was protected"); }
    else if ((m = s.match(/^(?:Your pawn becomes a new queen|You win an? (\w+), and your pawn becomes a queen)\.$/))) {
      if (!moves.some((x) => x.color === me && x.promotion === "q")) return wrong("no new queen");
      if (m[1] && !moves.some((x) => x.color === me && x.captured && NAMES[x.captured] === m![1])) return wrong("not taken");
    } else if (/^You win more than you give\.$/.test(s)) {
      const sum = (color: "w" | "b") => moves.reduce((n, x) => n + (x.color === color && x.captured ? WORTH[x.captured] : 0), 0);
      const back = Math.max(0, ...end.moves({ verbose: true }).map((x) => (x.captured ? WORTH[x.captured] - (end.attackers(x.to, me).length ? WORTH[x.piece] : 0) : 0)));
      if (sum(me) - sum(them) - back < 2) return wrong("no gain");
    } else if ((m = s.match(/^You win ([\w ,]+?)(?: for ([\w ,]+))?\.$/))) {
      const count = (words: string, color: "w" | "b") => words.split(/, | and /).every((w) => {
        const [n, name] = w.split(" ");
        return moves.filter((x) => x.color === color && x.captured && NAMES[x.captured] === name.replace(/s$/, "")).length + (color === them ? 1 : 0) >= (n === "a" ? 1 : n === "two" ? 2 : 3);
      });
      if (!count(m[1], me) || (m[2] && !count(m[2], them))) return wrong("not what was taken");
    } else return wrong(`unknown sentence "${s}"`);
  }
  return text ? null : "no explanation";
}
