import { EMPTY, START, world } from "./lesson";

/** The rules. Square names come second, so the first lesson does without them. */
export const FOUNDATIONS = world(0, 50, [
  {
    id: "how-pieces-move", title: "How the pieces move", guide: "knight",
    steps: [
      { kind: "talk", title: "Trap the other king", text: "Then you win. White begins, and the sides take turns, one move each. The light pieces are yours, six kinds of them. Try every one." },
      { kind: "move", ask: "Your rook goes straight, as far as it likes. Take the pawn.", fen: "7k/8/p7/8/8/8/8/R3K3 w - - 0 1", show: ["a1", "a6"], line: ["a1a6"], no: "The rook can get to the pawn in one move.", why: "Straight ahead or to the side, until something is in the way." },
      { kind: "move", ask: "Your bishop goes diagonally. Take the pawn.", fen: "7k/8/8/8/5p2/8/8/2B1K3 w - - 0 1", show: ["c1", "f4"], line: ["c1f4"], no: "The bishop can get to the pawn in one move.", why: "A bishop stays on squares of one colour all game long." },
      { kind: "move", ask: "Your queen does both, straight and diagonally. Take the pawn.", fen: "7k/8/8/3p4/8/8/8/3QK3 w - - 0 1", show: ["d1", "d5"], line: ["d1d5"], no: "The queen can get to the pawn in one move.", why: "Rook and bishop in one: she is the strongest piece." },
      { kind: "move", ask: "Your king takes one step in any direction. Take the pawn.", fen: "7k/8/8/8/4p3/4K3/8/8 w - - 0 1", show: ["e3", "e4"], line: ["e3e4"], no: "The pawn is only one step away from your king.", why: "He may never step where he could be taken. The whole game is about him." },
      { kind: "move", ask: "Your knight jumps: two straight, one sideways. Take the pawn.", fen: "7k/8/8/8/2PPP3/2PNP3/2PPPp2/K7 w - - 0 1", show: ["d3", "f2"], line: ["d3f2"], no: "With the knight, please: two steps to the right, one down.", why: "I am the only one who jumps over others." },
      { kind: "move", ask: "Pawns walk straight ahead, and two steps only the first time.", fen: START, show: ["e2", "e4"], line: ["e2e4"], no: "The lit pawn, please: two steps forward.", why: "Pawns never go back. This one makes room for bishop and queen." },
    ],
  },
  {
    id: "coordinates", title: "Square names", guide: "bishop",
    steps: [
      { kind: "talk", title: "Every square has a name", text: "The files run up the board, a to h. The rows run across, 1 to 8. The letter comes first, then the number." },
      { kind: "demo", ask: "The e-file runs up, row 4 runs across.", fen: EMPTY, show: ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "a4", "b4", "c4", "d4", "f4", "g4", "h4"], note: "They cross on e4. That is how every square gets its name." },
      { kind: "tap", ask: "Your turn. Tap e4.", fen: EMPTY, squares: ["e4"], no: "Find the letter e at the edge first, then count up to 4.", hint: "Letter e at the edge, then four squares up.", why: "File e, row 4." },
      { kind: "tap", ask: "Tap a1.", fen: EMPTY, squares: ["a1"], no: "Letter a is at the left edge, number 1 at the bottom.", why: "The corner on White's left. It is always dark." },
      { kind: "pick", ask: "What is the lit square called?", fen: EMPTY, show: ["g6"], why: "File g, row 6.", choices: [{ say: "f6", no: "Look at the letter below the lit square." }, { say: "g5", no: "The letter is right. Now read the number at the edge." }, { say: "g6" }, { say: "b6", no: "Look at the letter below the lit square." }] },
    ],
  },
  {
    id: "captures", title: "Captures", guide: "rook",
    steps: [
      { kind: "talk", title: "Take, and stand there", text: "You take a piece by moving onto its square. It leaves the board, and yours stands there instead. You may take, but you don't have to." },
      { kind: "move", ask: "The knight stands in your bishop's way. Take it.", fen: "4k3/8/8/2n5/8/4B3/8/4K3 w - - 0 1", line: ["e3c5"], no: "Your bishop gets there in one move, along its diagonal.", why: "The knight leaves the board, and your bishop has its place." },
      { kind: "move", ask: "Pawns take differently: one step diagonally ahead. Take the pawn.", fen: "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: "d7d5", line: ["e4d5"], no: "Your pawn on the e-file can take it: one step diagonally.", why: "Straight ahead a pawn only walks. It can't take that way." },
      { kind: "demo", ask: "One odd rule: a pawn that runs past yours can be taken.", fen: "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1", line: ["d7d5", "e5d6"], note: "Taken as if it had made one step, and only right away. It is called en passant." },
      { kind: "move", ask: "Black's pawn ran past yours. Take it in passing.", fen: "4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 1", last: "c7c5", line: ["d5c6"], no: "Go one step diagonally, onto the empty square behind the black pawn.", why: "Next move it would have been too late." },
    ],
  },
  {
    id: "check", title: "Check", guide: "queen",
    steps: [
      { kind: "talk", title: "Your king is attacked", text: "That is called check, and you may not leave him in it. Take the attacker, step in between, or walk away." },
      { kind: "tap", ask: "Your king is in check. Tap the piece that attacks him.", fen: "4k2r/8/8/8/1b6/6n1/8/4K3 w - - 0 1", squares: ["b4"], no: "That one doesn't reach your king. Follow the lines.", why: "The bishop looks along its diagonal, straight at your king." },
      { kind: "move", ask: "Way one: take the piece that attacks you.", fen: "6k1/4r3/8/8/1B6/8/3P1P2/3QKB2 w - - 0 1", line: ["b4e7"], no: "That helps as well. But taking the attacker wins a rook.", why: "The attacker is gone, and nothing can take back." },
      { kind: "move", ask: "Way two: step in between.", fen: "4r1k1/8/8/8/8/8/3P1P2/3QKB2 w - - 0 1", line: ["f1e2"], no: "Put a piece between the rook and your king.", why: "The bishop is a shield now, and your queen protects it." },
      { kind: "move", ask: "Way three: walk away with your king.", fen: "6k1/8/8/8/8/7P/5PP1/r5K1 w - - 0 1", line: ["g1h2"], no: "Your king needs a square that the rook can't reach.", why: "The pawn on h3 had made room for him." },
    ],
  },
  {
    id: "checkmate", title: "Checkmate", guide: "king",
    steps: [
      { kind: "talk", title: "How a game is won", text: "Check, and nothing helps any more: that is checkmate, and the game is over. The king himself is never taken." },
      { kind: "demo", ask: "Watch the rook.", fen: "6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1", line: ["d1d8"], note: "Checkmate. His own pawns shut the king in, and nobody can take the rook." },
      { kind: "move", ask: "Your king guards the way out. Checkmate with the rook.", fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1", line: ["h1h8"] },
      { kind: "move", ask: "The bishop stands behind your queen. Find the checkmate.", fen: "6k1/5p1p/6p1/8/8/2Q5/1B6/6K1 w - - 0 1", line: ["c3g7"] },
      { kind: "pick", ask: "Black's king is in check. Is it checkmate?", fen: "3R2k1/5p1p/6p1/8/8/8/8/6K1 b - - 0 1", last: "d1d8", why: "The king steps to g7.", choices: [{ say: "Checkmate", no: "Look at g7: nobody attacks that square." }, { say: "He gets away" }] },
    ],
  },
  {
    id: "castling", title: "Castling", guide: "rook",
    steps: [
      { kind: "talk", title: "Two pieces, one move", text: "Once in a game the king takes two steps towards a rook, and the rook jumps to his other side. No other move does that." },
      { kind: "demo", ask: "White castles to one side, Black to the other.", fen: "r3k2r/pppq1ppp/2nb1n2/3pp3/3PP3/2NB1N2/PPPQ1PPP/R3K2R w KQkq - 0 1", line: ["e1g1", "e8c8"], note: "The king is safe behind his pawns, and the rook comes into the game." },
      { kind: "move", ask: "Castle: your king goes two squares towards the rook.", fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 6 5", line: ["e1g1"], no: "Move the king two squares to the right. The rook follows by itself.", why: "Your king has a house now." },
      { kind: "talk", title: "When it isn't allowed", text: "The king or that rook has moved before. Somebody stands between them. The king is in check, or would cross an attacked square or land on one." },
      { kind: "pick", ask: "May White castle with the rook on h1? Neither has moved yet.", fen: "4k3/8/b7/8/8/8/PPP2PPP/4K2R w K - 0 1", why: "Black's bishop on a6 attacks f1, and the king would have to cross it.", choices: [{ say: "Yes", no: "Follow the bishop on a6 down its diagonal." }, { say: "Way blocked", no: "Nothing stands between king and rook." }, { say: "King in check", no: "Nobody attacks the king where he stands." }, { say: "Way attacked" }] },
    ],
  },
  {
    id: "promotion", title: "Promotion", guide: "pawn", theme: "promotion",
    steps: [
      { kind: "talk", title: "Every pawn's dream", text: "We can't go back. So on the last row a pawn turns into a new piece: queen, rook, bishop or knight." },
      { kind: "move", ask: "One more step. Take a queen, she can do the most.", fen: "8/4P3/8/8/8/8/8/k5K1 w - - 0 1", line: ["e7e8q"], no: "Your pawn stands one step before the last row.", why: "You may have two queens, or three. Nobody counts." },
      { kind: "move", ask: "Where does your new queen stand safely?", fen: "2r3k1/1P6/8/8/8/8/8/6K1 w - - 0 1", line: ["b7c8q"] },
      { kind: "tap", ask: "Which pawn needs only two more moves to become a queen?", fen: "6k1/8/1P6/4P3/6P1/P7/8/6K1 w - - 0 1", squares: ["b6"], no: "Count its steps to row 8.", why: "To b7, to b8. Count that before every race." },
    ],
  },
  {
    id: "stalemate", title: "Stalemate", guide: "king",
    steps: [
      { kind: "talk", title: "A draw by accident", text: "Somebody can't move, but his king isn't in check: that is stalemate, and nobody wins. It has saved many a lost game." },
      { kind: "demo", ask: "Black to move. His king isn't in check.", fen: "7k/8/5KQ1/8/8/8/8/8 b - - 0 1", show: ["g8", "g7", "h7"], note: "But every square around him is attacked. Stalemate: White was too greedy." },
      { kind: "move", ask: "Now do it better: checkmate, not stalemate.", fen: "7k/8/5K2/6Q1/8/8/8/8 w - - 0 1", line: ["g5g7"] },
      { kind: "pick", ask: "Black to move. Checkmate, stalemate, or does it go on?", fen: "k7/2Q5/8/8/8/8/8/6K1 b - - 0 1", why: "No legal move and no check: a draw, although White has a queen more.", choices: [{ say: "Checkmate", no: "Nobody attacks the king, so it isn't checkmate." }, { say: "Stalemate" }, { say: "It goes on", no: "Look again: the queen attacks every square around him." }] },
    ],
  },
]);
